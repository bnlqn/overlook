// Package floo reads Floo, which runs web apps in production: each app in
// the organisation the key belongs to, and whether its latest deploy is
// live, still going, or failed. Everything it gives goes in Apps.
package floo

import (
	"cmp"
	"context"
	"errors"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// Area is the adapter's home area.
const Area = "apps"

// Adapter says what this adapter is, for the config and its test.
var Adapter = snapshot.Adapter[Config]{Key: "floo", Area: Area, Read: Read}

// Config is one Floo organisation, under sources.floo in overlook.yaml.
type Config struct {
	Name string `yaml:"name" setup:"text,optional"`
	// Key is a Floo API key with the read scope, from API keys in Floo's
	// settings. Overlook sends it as a bearer token and only reads.
	Key string `yaml:"key" setup:"key"`
	// URL is the API Overlook reads, if not Floo's own.
	URL string `yaml:"url"`

	source fetch.Source
}

// Check fills c's defaults and refuses what can't work.
func (c *Config) Check() error {
	if c.Key == "" {
		return errors.New("key is missing")
	}
	c.Name = cmp.Or(c.Name, "Floo")
	c.URL = cmp.Or(c.URL, "https://api.getfloo.com")
	c.source = fetch.Source{URL: c.URL, Header: http.Header{"Authorization": {"Bearer " + c.Key}}}
	return c.source.Check()
}

// app is one of /v1/apps, which lists the apps of the key's organisation.
// Only the list is read: it already carries each app's deploy state, so no
// app, deploy or log is read on its own.
type app struct {
	Name string `json:"name"`
	// DeployStatus is the latest deploy's state, such as live, building or
	// failed, and is empty for an app never deployed.
	DeployStatus string `json:"deploy_status"`
	// LastDeployOutcome is how the last finished deploy ended, for an app
	// whose latest deploy has no state of its own yet.
	LastDeployOutcome string `json:"last_deploy_outcome"`
	// URL is where the app answers, when it has one.
	URL string `json:"url"`
}

// list is the answer of /v1/apps.
type list struct {
	Apps []app `json:"apps"`
}

// Read reads the apps of the organisation at c.
func Read(ctx context.Context, c Config, _ time.Time) (snapshot.Parts, error) {
	var l list
	// ponytail: the first 100 apps, the most one page holds; follow the
	// pages if an organisation ever has more.
	if err := c.source.JSON(ctx, "/v1/apps?per_page=100", &l); err != nil {
		return snapshot.Parts{}, err
	}
	return parts(l.Apps), nil
}

func parts(apps []app) snapshot.Parts {
	slices.SortFunc(apps, func(a, b app) int { return cmp.Compare(a.Name, b.Name) })

	// A row each, by name: live, deploying in orange, or failed in red,
	// with where the app answers under it. A state Floo adds later is
	// shown as Floo writes it, never guessed at.
	rows := []snapshot.Row{}
	for _, a := range apps {
		if a.Name == "" {
			continue
		}
		row := snapshot.Row{Title: snapshot.Text{Name: a.Name}}
		switch state := strings.ToLower(cmp.Or(a.DeployStatus, a.LastDeployOutcome)); state {
		case "live":
			row.Value = snapshot.Msg("floo.live", nil)
		case "building", "deploying", "pending", "queued":
			row.Value, row.Tone = snapshot.Msg("floo.deploying", nil), "orange"
		case "failed", "error":
			row.Value, row.Tone = snapshot.Msg("floo.failed", nil), "red"
		case "":
			row.Value, row.Tone = snapshot.Msg("floo.no_deploy", nil), "gray"
		default:
			row.Value = &snapshot.Text{Name: cmp.Or(a.DeployStatus, a.LastDeployOutcome)}
		}
		if a.URL != "" {
			row.Detail = &snapshot.Text{Name: a.URL}
		}
		rows = append(rows, row)
	}
	return snapshot.Parts{Sections: []snapshot.Section{{Area: Area, Title: snapshot.Text{Key: "floo.apps"}, Rows: rows}}}
}
