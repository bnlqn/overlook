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
// and the controls it is about. Kind tells the page which gap it is. Lines
// name variables, never their values, so a gap never holds a secret (ADR
// 0014: Overlook never writes the config, the owner pastes them).
type Gap struct {
	Kind   string        `json:"kind"`
	Source string        `json:"source,omitempty"`
	Say    snapshot.Text `json:"say"`
	How    snapshot.Text `json:"how"`
	Lines  string        `json:"lines,omitempty"`
	// Error is a failing source's error as its read gave it, short and
	// without the source's address (see fetch.Source).
	Error string `json:"error,omitempty"`
	// Controls are the controls the gap is about, by their ids: those a key
	// that can only read keeps from the owner, or those a grant would give.
	Controls []string `json:"controls,omitempty"`
}

// The kinds of gap, in the order Gaps gives them.
const (
	gapSource   = "source"
	gapPassword = "password"
	gapKey      = "key"
	gapControls = "controls"
	gapMemory   = "memory"
	gapMCP      = "mcp"
)

// adapters are every adapter, with what each asks, for the words a failing
// source's gap gives: they don't change while Overlook runs.
var adapters = sync.OnceValues(config.Adapters)

// reason is what Gaps says to do about a source that doesn't read, by its
// kind (fetch.Why), or where the kind says nothing, to read the error. Where
// the adapter takes a CA or a certificate's name, the words name the config's
// own key for it; the rest are the setup page's, which name no field. Gaps
// names no address of a source, so the setup page's words for localhost and
// .local, which need the host, never apply here.
func reason(kind string, a config.Adapter) snapshot.Text {
	asks := func(field string) bool {
		return slices.ContainsFunc(a.Asks, func(k config.Ask) bool { return k.Field == field })
	}
	key := "setup.why." + kind
	switch kind {
	case "certificate":
		key = map[bool]string{true: "gaps.why.certificate", false: "setup.why.certificate_none"}[asks("ca")]
	case "certificate_name":
		key = map[bool]string{true: "gaps.why.certificate_name", false: "setup.why.certificate_name_none"}[asks("server_name")]
	case "plain", "refused", "no_host", "timeout", "key", "not_found":
	default:
		key = "gaps.source_error"
	}
	return snapshot.Text{Key: key, Args: map[string]any{"name": a.Key}}
}

// failing is a gap for each source that didn't answer, with what to do where
// its fetch could tell why, and its error as it came.
func failing(read []snapshot.SourceRead) []Gap {
	all, _ := adapters()
	out := []Gap{}
	for _, x := range read {
		if x.Answered {
			continue
		}
		a := config.Adapter{Key: x.Adapter}
		if i := slices.IndexFunc(all, func(a config.Adapter) bool { return a.Key == x.Adapter }); i >= 0 {
			a = all[i]
		}
		out = append(out, Gap{
			Kind: gapSource, Source: x.Name, Error: x.Error,
			Say: snapshot.Text{Key: "gaps.source", Args: map[string]any{"name": x.Name}}, How: reason(x.Why, a),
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
			Kind: gapKey, Source: d.Source, Controls: []string{d.ID},
			Say: snapshot.Text{Key: "gaps.key", Args: map[string]any{"name": d.Source}},
			How: snapshot.Text{Key: "gaps.key_how", Args: map[string]any{"name": d.Adapter}},
		})
	}
	return out
}

// levels is the order a grant's levels are written in, gentlest first.
var levels = []fetch.Level{fetch.Gentle, fetch.Disruptive, fetch.Stopping}

// gaps works out what the config lacks, from what the server already holds:
// each source that doesn't read, first, since what is broken comes before
// what is only off; no password; each source whose key can only read; then
// each source that declares controls none of which is granted, in the
// config's order.
func gaps(password bool, declared []control.Declared, read []snapshot.SourceRead) []Gap {
	out := failing(read)
	if !password {
		out = append(out, Gap{
			Kind: gapPassword, Say: snapshot.Text{Key: "gaps.password"},
			How:   snapshot.Text{Key: "gaps.password_how", Args: map[string]any{"var": config.PasswordHashVar}},
			Lines: "overlook password\n",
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
		ids := make([]string, len(list))
		for i, d := range list {
			ids[i] = d.ID
		}
		// Behind a key that can only read, a grant does nothing yet, and the
		// words say so: the key's gap, before this one, says how to mend it.
		how := "gaps.controls_how"
		if !list[0].Write {
			how = "gaps.controls_how_key"
		}
		out = append(out, Gap{
			Kind: gapControls, Source: source, Controls: ids,
			Say: snapshot.Text{Key: "gaps.controls", Args: map[string]any{"name": source}},
			// The words name the place as the config writes it, not as a path.
			How:   snapshot.Text{Key: how, Args: map[string]any{"name": source, "in": "sources: " + list[0].Adapter + ":"}},
			Lines: lines,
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

// ownGaps is what Overlook's own part of the config lacks: a folder the
// memory can write in, where why says it has none, and the MCP, while it's
// off. Leaving the MCP off is a fair choice, so its gap only says how.
func ownGaps(why *snapshot.Text, mcp bool) []Gap {
	out := []Gap{}
	if why != nil && why.Key == "memory.why.folder" {
		lines, err := yamlOf(map[string]map[string]any{"memory": {"path": why.Args["path"]}})
		if err == nil {
			out = append(out, Gap{
				Kind: gapMemory, Say: snapshot.Text{Key: "gaps.memory"},
				How:   snapshot.Text{Key: "gaps.memory_how", Args: why.Args},
				Lines: lines,
			})
		}
	}
	if !mcp {
		out = append(out, Gap{Kind: gapMCP, Say: snapshot.Text{Key: "gaps.mcp"}, How: snapshot.Text{Key: "gaps.mcp_how"}, Lines: "mcp: true\n"})
	}
	return out
}

// AllGaps is every gap, in the order Gaps draws them, from what the server
// holds: whether a password is set, whether the MCP is on, the controls
// declared, the sources as the last read found them, and why there is no
// memory, where there is none.
func AllGaps(password, mcp bool, declared []control.Declared, read []snapshot.SourceRead, nomemory *snapshot.Text) []Gap {
	return append(gaps(password, declared, read), ownGaps(nomemory, mcp)...)
}
