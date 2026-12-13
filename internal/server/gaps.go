package server

import (
	"bytes"
	"log/slog"
	"slices"
	"sync"

	"go.yaml.in/yaml/v3"

	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// Gap is something the config lacks for Overlook to do all it can, as
// Settings' Gaps draws it: what it is, how to close it, the lines to paste
// and where in the config they go. Kind tells the page which gap it is, so
// that more kinds can join without the shape changing: a source that fails
// to read will sort first. Lines name variables, never their values, so a
// gap never holds a secret (ADR 0014: Overlook never writes the config, the
// owner pastes them).
type Gap struct {
	Kind    string        `json:"kind"`
	Source  string        `json:"source,omitempty"`
	Adapter string        `json:"adapter,omitempty"`
	Say     snapshot.Text `json:"say"`
	How     snapshot.Text `json:"how"`
	Lines   string        `json:"lines,omitempty"`
	In      string        `json:"in,omitempty"`
	// Error is a failing source's error as its read gave it, short and
	// without the source's address (see fetch.Source).
	Error string `json:"error,omitempty"`
	// Controls are the controls a key that can only read keeps from the
	// owner, by their ids.
	Controls []string `json:"controls,omitempty"`
}

// adapters are every adapter, with what each asks, for the words a failing
// source's gap gives: they don't change while Overlook runs.
var adapters = sync.OnceValues(config.Adapters)

// failing is a gap for each source that didn't answer, with what to do in
// the setup page's words where its fetch could tell why. It has the
// adapter's own words for a certificate, but no host: Settings names no
// address of a source, so a refused source on localhost reads as refused.
func failing(read []snapshot.SourceRead) []Gap {
	all, _ := adapters()
	out := []Gap{}
	for _, x := range read {
		if x.Answered {
			continue
		}
		var a config.Adapter
		if i := slices.IndexFunc(all, func(a config.Adapter) bool { return a.Key == x.Adapter }); i >= 0 {
			a = all[i]
		}
		how := why(x.Why, a, nil)
		if how == nil {
			how = &snapshot.Text{Key: "gaps.source_error", Args: map[string]any{"name": x.Adapter}}
		} else {
			how.Args["name"] = x.Adapter
			delete(how.Args, "host")
		}
		out = append(out, Gap{
			Kind: "source", Source: x.Name, Adapter: x.Adapter, Error: x.Error,
			Say: snapshot.Text{Key: "gaps.source", Args: map[string]any{"name": x.Name}}, How: *how,
		})
	}
	return out
}

// keyReads is a gap for each source that declares controls but whose key can
// only read, naming the controls that keeps from the owner, granted or not.
func keyReads(declared []control.Declared) []Gap {
	out := []Gap{}
	for _, d := range declared {
		if d.Write {
			continue
		}
		if i := slices.IndexFunc(out, func(g Gap) bool { return g.Source == d.Source }); i >= 0 {
			out[i].Controls = append(out[i].Controls, d.ID)
			continue
		}
		out = append(out, Gap{
			Kind: "key", Source: d.Source, Adapter: d.Adapter, Controls: []string{d.ID},
			Say: snapshot.Text{Key: "gaps.key", Args: map[string]any{"name": d.Source}},
			How: snapshot.Text{Key: "gaps.key_how", Args: map[string]any{"name": d.Adapter}},
		})
	}
	return out
}

// levels is the order a grant's levels are written in, gentlest first.
var levels = []fetch.Level{fetch.Gentle, fetch.Disruptive, fetch.Stopping}

// Gaps works out what the config lacks, from what the server already holds:
// each source that doesn't read, first, since what is broken comes before
// what is only off; no password; each source whose key can only read; then
// each source that declares controls none of which is granted, in the
// config's order.
func Gaps(password bool, declared []control.Declared, read []snapshot.SourceRead) []Gap {
	out := failing(read)
	if !password {
		out = append(out, Gap{
			Kind: "password", Say: snapshot.Text{Key: "gaps.password"},
			How:   snapshot.Text{Key: "gaps.password_how", Args: map[string]any{"var": config.PasswordHashVar}},
			Lines: "overlook password\n", In: ".env",
		})
	}
	out = append(out, keyReads(declared)...)
	var order []string
	bySource := map[string][]control.Declared{}
	for _, d := range declared {
		if _, ok := bySource[d.Source]; !ok {
			order = append(order, d.Source)
		}
		bySource[d.Source] = append(bySource[d.Source], d)
	}
	for _, source := range order {
		list := bySource[source]
		if slices.ContainsFunc(list, func(d control.Declared) bool { return d.Granted }) {
			continue
		}
		var grant []string
		for _, l := range levels {
			if slices.ContainsFunc(list, func(d control.Declared) bool { return d.Level == string(l) }) {
				grant = append(grant, string(l))
			}
		}
		lines, err := yamlOf(map[string][]string{"control": grant})
		if err != nil {
			slog.Warn("writing a grant's lines", "source", source, "error", err)
			continue
		}
		in := "sources." + list[0].Adapter
		out = append(out, Gap{
			Kind: "controls", Source: source, Adapter: list[0].Adapter,
			Say: snapshot.Text{Key: "gaps.controls", Args: map[string]any{"name": source}},
			// The words name the place as the config writes it, not as a path.
			How:   snapshot.Text{Key: "gaps.controls_how", Args: map[string]any{"name": source, "in": "sources: " + list[0].Adapter + ":"}},
			Lines: lines, In: in,
		})
	}
	return out
}

// yamlOf is v as the config writes it, with the example config's indent.
func yamlOf(v any) (string, error) {
	var b bytes.Buffer
	enc := yaml.NewEncoder(&b)
	enc.SetIndent(2)
	if err := enc.Encode(v); err != nil {
		return "", err
	}
	return b.String(), enc.Close()
}

// OwnGaps is what Overlook's own part of the config lacks: a folder the
// memory can write in, where why says it has none, and the MCP, while it's
// off. Leaving the MCP off is a fair choice, so its gap only says how.
func OwnGaps(why *snapshot.Text, mcp bool) []Gap {
	out := []Gap{}
	if why != nil && why.Key == "memory.why.folder" {
		lines, err := yamlOf(map[string]map[string]any{"memory": {"path": why.Args["path"]}})
		if err == nil {
			out = append(out, Gap{
				Kind: "memory", Say: snapshot.Text{Key: "gaps.memory"},
				How:   snapshot.Text{Key: "gaps.memory_how", Args: why.Args},
				Lines: lines,
			})
		}
	}
	if !mcp {
		out = append(out, Gap{Kind: "mcp", Say: snapshot.Text{Key: "gaps.mcp"}, How: snapshot.Text{Key: "gaps.mcp_how"}, Lines: "mcp: true\n"})
	}
	return out
}
