package server

import (
	"encoding/json"
	"net/http"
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
	settings(mux, access.New(hash, nil), nil, control.New(t.Context(), nil, nil), c, "/etc/overlook", why)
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
