package server

import (
	"encoding/json"
	"net/http"
	"slices"
	"strings"
	"testing"

	"go.yaml.in/yaml/v3"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// ownGapsOf is the gaps settings.json answers for an Overlook with config c
// and no memory, for the reason why, a password set and nothing to control.
func ownGapsOf(t *testing.T, c config.Config, why *snapshot.Text) map[string]gapJSON {
	t.Helper()
	hash, err := access.Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	settings(mux, access.New(hash, nil), nil, control.New(t.Context(), nil, nil), c, "/etc/overlook", why, nil)
	var out struct {
		Gaps []gapJSON `json:"gaps"`
	}
	if err := json.Unmarshal(get(t, mux, "/settings.json").Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	gaps := map[string]gapJSON{}
	for _, g := range out.Gaps {
		gaps[g.Kind] = g
	}
	return gaps
}

// A memory with no folder it can write in is a gap whose lines name the
// folder under memory: path:; a memory that failed for another reason isn't,
// since no folder would mend it.
func TestAMemoryWithNoFolderIsAGap(t *testing.T) {
	t.Parallel()
	folder := &snapshot.Text{Key: "memory.why.folder", Args: map[string]any{"path": "/srv/overlook"}}
	g, ok := ownGapsOf(t, config.Config{MCP: true}, folder)["memory"]
	if !ok {
		t.Fatal("no gap for a memory with no folder")
	}
	if g.Say.Key == "" || g.How.Key == "" || g.How.Args["path"] != "/srv/overlook" {
		t.Errorf("its words: %+v", g)
	}
	var lines struct {
		Memory struct {
			Path string `yaml:"path"`
		} `yaml:"memory"`
	}
	if err := yaml.Unmarshal([]byte(g.Lines), &lines); err != nil || lines.Memory.Path != "/srv/overlook" {
		t.Errorf("lines %q: %+v, %v", g.Lines, lines, err)
	}
	for _, why := range []*snapshot.Text{nil, {Key: "memory.why.newer"}, {Key: "memory.why.other"}} {
		if _, ok := ownGapsOf(t, config.Config{MCP: true}, why)["memory"]; ok {
			t.Errorf("a gap for the memory with %+v", why)
		}
	}
}

// The MCP off is a gap whose lines turn it on; on, it isn't.
func TestTheMCPOffIsAGap(t *testing.T) {
	t.Parallel()
	g, ok := ownGapsOf(t, config.Config{}, nil)["mcp"]
	if !ok {
		t.Fatal("no gap for the MCP off")
	}
	var lines struct {
		MCP bool `yaml:"mcp"`
	}
	if err := yaml.Unmarshal([]byte(g.Lines), &lines); err != nil || !lines.MCP || g.Say.Key == "" || g.How.Key == "" {
		t.Errorf("gap %+v: %v", g, err)
	}
	if gaps := ownGapsOf(t, config.Config{MCP: true}, nil); len(gaps) != 0 {
		t.Errorf("gaps with the MCP on: %+v", gaps)
	}
}

// readGaps is the gaps settings.json answers for an Overlook with a
// password, targets and sources as the last read found them.
func readGaps(t *testing.T, read []snapshot.SourceRead, targets []control.Target) []failGap {
	t.Helper()
	hash, err := access.Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	settings(mux, access.New(hash, nil), nil, control.New(t.Context(), targets, nil), config.Config{MCP: true}, "/etc/overlook", nil,
		func() []snapshot.SourceRead { return read })
	var out struct{ Gaps []failGap }
	if err := json.Unmarshal(get(t, mux, "/settings.json").Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	return out.Gaps
}

type failGap struct {
	Kind, Source, Lines, Error string
	Say, How                   snapshot.Text
	Controls                   []string
}

// A source that doesn't read is a gap, before every other, saying what to do
// where its fetch can tell why, and its error as it is where it can't.
func TestAFailingSourceIsAGapFirst(t *testing.T) {
	t.Parallel()
	for _, c := range []struct{ why, adapter, key string }{
		{"key", "fixture", "setup.why.key"},
		{"refused", "fixture", "setup.why.refused"},
		{"timeout", "fixture", "setup.why.timeout"},
		{"no_host", "fixture", "setup.why.no_host"},
		{"certificate", "proxmox", "setup.why.certificate"},
		{"certificate", "gatus", "setup.why.certificate"},
		{"", "fixture", "gaps.source_error"},
	} {
		read := []snapshot.SourceRead{
			{Name: "Hall", Adapter: "fixture", Answered: true},
			{Name: "Shop", Adapter: c.adapter, Error: "HTTP 401", Why: c.why},
		}
		gaps := readGaps(t, read, []control.Target{target("Hall", nil)})
		if len(gaps) != 2 || gaps[0].Kind != "source" || gaps[0].Source != "Shop" || gaps[1].Kind != "controls" {
			t.Fatalf("%s: gaps %+v", c.why, gaps)
		}
		g := gaps[0]
		if !strings.HasPrefix(g.How.Key, c.key) || g.Error != "HTTP 401" || g.Say.Key != "gaps.source" {
			t.Errorf("%s: %+v", c.why, g)
		}
		if _, ok := g.How.Args["host"]; ok {
			t.Errorf("%s: the gap names a host: %+v", c.why, g.How)
		}
	}
}

// A source whose key can only read, with controls declared, is a gap that
// names the controls it keeps from the owner, granted or not.
func TestAKeyThatCanOnlyReadIsAGap(t *testing.T) {
	t.Parallel()
	reads := target("Shop", control.Grant{"restart"})
	reads.Src.Write = nil
	gaps := readGaps(t, nil, []control.Target{reads, target("Hall", control.Grant{"restart"})})
	var got []string
	for _, g := range gaps {
		got = append(got, g.Kind+":"+g.Source)
	}
	if !slices.Equal(got, []string{"key:Shop"}) {
		t.Fatalf("gaps %v", got)
	}
	if g := gaps[0]; !slices.Equal(g.Controls, []string{"restart", "stop"}) || g.Say.Key != "gaps.key" || g.How.Key != "gaps.key_how" || g.Lines != "" {
		t.Errorf("%+v", g)
	}
}
