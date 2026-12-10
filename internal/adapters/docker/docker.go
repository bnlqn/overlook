// Package docker reads a Docker engine through a socket proxy: each
// container, whether it runs, and those that exited, restart or fail their
// health check. Everything it gives goes in Servers.
package docker

import (
	"cmp"
	"context"
	"net/http"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// Area is the adapter's home area.
const Area = "servers"

// Adapter says what this adapter is, for the config and its test.
var Adapter = snapshot.Adapter[Config]{Key: "docker", Area: Area, Read: Read, Source: func(c Config) fetch.Source { return c.source }}

// api is the version of Docker's API read, which Docker 25 and later speak:
// asking for it keeps the answer's shape whatever the engine's version.
const api = "/v1.44"

// Config is one Docker engine, under sources.docker in overlook.yaml.
type Config struct {
	Name string `yaml:"name" setup:"text,optional"`
	// URL is where Overlook reads Docker's API: a socket proxy that lets
	// through only the containers' reads, such as http://socket-proxy:2375.
	// Overlook reads over HTTP only, never from the socket itself.
	URL string `yaml:"url" setup:"text" example:"http://socket-proxy.example.com:2375"`
	// Control is the owner's grant (ADR 0021): restart, or disruptive.
	// Docker's one control only works if the proxy lets restarts through.
	Control control.Grant `yaml:"control"`

	source fetch.Source
}

// Check fills c's defaults and refuses what can't work.
func (c *Config) Check() error {
	// Docker's API has no key, so the socket proxy's own settings are the
	// fence a restart passes, beside the grant and the list. CanWrite wants
	// a header, so Write holds the Accept every read sends too: it is not a
	// key, and nothing secret goes with a restart.
	// ponytail: a proxy that wants a key for writes has no field for it yet;
	// the first one that does gives Docker a second key beside the read.
	c.source = fetch.Source{URL: c.URL, Write: http.Header{"Accept": {"application/json"}}, Controls: []fetch.Control{restart}}
	if err := c.source.Check(); err != nil {
		return err
	}
	c.Name = cmp.Or(c.Name, "Docker")
	return nil
}

// container is one line of /containers/json. Only the list is read, never a
// container's own answer, which holds its environment and so its keys.
type container struct {
	Names []string `json:"Names"`
	Image string   `json:"Image"`
	// Labels hold the Compose project it was started with.
	Labels map[string]string `json:"Labels"`
	// State is running, exited, restarting, paused, created, dead or
	// removing.
	State string `json:"State"`
	// Status is Docker's line for it, such as "Up 2 hours (unhealthy)" or
	// "Exited (1) 3 hours ago", which alone gives its health and exit code.
	Status string `json:"Status"`
}

// Read reads the Docker engine at c: every container, the stopped ones too.
func Read(ctx context.Context, c Config, _ time.Time) (snapshot.Parts, error) {
	var all []container
	if err := c.source.JSON(ctx, api+"/containers/json?all=1", &all); err != nil {
		return snapshot.Parts{}, err
	}
	return parts(all), nil
}

// exited is the exit code in a stopped container's status.
var exited = regexp.MustCompile(`^Exited \((-?\d+)\)`)

func parts(all []container) snapshot.Parts {
	name := func(c container) string {
		if len(c.Names) == 0 {
			return ""
		}
		return strings.TrimPrefix(c.Names[0], "/")
	}
	slices.SortFunc(all, func(a, b container) int { return cmp.Compare(name(a), name(b)) })

	// A row each, by name: its image without its digest, and whether it
	// runs, in red where it went wrong. One that exited cleanly, as a job
	// that has done its work does, is only grey.
	var guests []snapshot.Guest
	running, unhealthy, wrong := 0, 0, false
	for _, c := range all {
		image, _, _ := strings.Cut(c.Image, "@")
		// A container's name is its identifier: its ID changes with each
		// update. A Docker source has no host row yet, so no guest names one.
		row := snapshot.Guest{ID: name(c), Title: snapshot.Text{Name: name(c)}, Is: "docker", Detail: &snapshot.Text{Name: image}, Stack: c.Labels["com.docker.compose.project"]}
		value := func(key string, args map[string]any, tone string) {
			row.Says, row.Tone = snapshot.Msg(key, args), tone
			wrong = wrong || tone == "red" || tone == "orange"
		}
		if c.State == "running" {
			running++
		}
		switch {
		case c.State == "running" && strings.HasSuffix(c.Status, "(unhealthy)"):
			unhealthy++
			value("docker.unhealthy", nil, "red")
		case c.State == "running" && strings.HasSuffix(c.Status, "(health: starting)"):
			value("docker.starting", nil, "blue")
		case c.State == "running" && strings.HasSuffix(c.Status, "(healthy)"):
			value("docker.healthy", nil, "")
		case c.State == "running":
			value("docker.running", nil, "")
		case c.State == "exited":
			code, tone := 0, "red"
			if m := exited.FindStringSubmatch(c.Status); m != nil {
				code, _ = strconv.Atoi(m[1])
			}
			if code == 0 {
				tone = "gray"
			}
			value("docker.exited", map[string]any{"code": code}, tone)
		case c.State == "restarting":
			value("docker.restarting", nil, "orange")
		case c.State == "dead":
			value("docker.dead", nil, "red")
		case c.State == "paused":
			value("docker.paused", nil, "gray")
		case c.State == "created":
			value("docker.created", nil, "gray")
		default:
			row.Says, row.Tone = &snapshot.Text{Name: c.State}, "gray"
		}
		guests = append(guests, row)
	}

	return snapshot.Parts{
		Sections: []snapshot.Section{{Area: Area, Title: snapshot.Text{Key: "docker.containers"}, Rows: snapshot.GuestRows(guests)}},
		Figures:  []snapshot.Figure{Containers(running, len(all), unhealthy, wrong)},
	}
}

// Containers is today's figure for the containers running, of all, with
// those unhealthy, orange when something went wrong. It adds up with every
// other engine's, whichever adapter reads it, such as Portainer's, so each of
// them builds its figure here.
func Containers(running, all, unhealthy int, wrong bool) snapshot.Figure {
	f := snapshot.Figure{
		Area: Area, Icon: "box", Label: snapshot.Text{Key: "docker.containers"}, Value: float64(running),
		Unit:   snapshot.Msg("docker.of_running", map[string]any{"n": all}),
		Detail: snapshot.Msg("docker.unhealthy_n", map[string]any{"n": unhealthy}),
		Adds:   true,
	}
	if wrong {
		f.Tone = "orange"
	}
	return f
}

// restart is Docker's one control: POST /containers/{name}/restart, which
// stops the container and starts it again, and answers only once it has. A
// container's name is its identifier here, as in its row.
var restart = fetch.Control{
	ID: "restart", Level: fetch.Disruptive, Method: http.MethodPost, Path: api + "/containers/{thing}/restart", Kind: "guest",
	Check: func(ctx context.Context, s fetch.Source, thing string) fetch.Outcome {
		var all []container
		if err := s.JSON(ctx, api+"/containers/json?all=1", &all); err != nil {
			return fetch.Outcome{}
		}
		for _, c := range all {
			if len(c.Names) == 0 || strings.TrimPrefix(c.Names[0], "/") != thing {
				continue
			}
			if m := exited.FindStringSubmatch(c.Status); c.State == "exited" && m != nil {
				code, _ := strconv.Atoi(m[1])
				return fetch.Outcome{Said: "docker.control.restart.exited", Args: map[string]any{"code": code}}
			}
			// ponytail: the list gives no start time and a container's own
			// answer holds its environment, so "up for under a minute" is
			// the proof; one that was already that young passes as soon as
			// the request is taken. Better: its StartedAt, if Overlook ever
			// reads a container's own answer with its environment cut.
			if c.State == "running" && recently.MatchString(c.Status) {
				return fetch.Outcome{Done: true, Said: "docker.control.restart.done"}
			}
		}
		return fetch.Outcome{}
	},
}

// recently matches Docker's "Up Less than a second" and "Up 4 seconds", its
// words for a container up under a minute.
var recently = regexp.MustCompile(`^Up (Less than a second|\d+ seconds?)`)
