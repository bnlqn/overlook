package server

import (
	"encoding/json"
	"net/http"
	"slices"
	"strings"
	"testing"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// readGaps is the gaps settings.json answers for an Overlook with a
// password, targets and sources as the last read found them.
func readGaps(t *testing.T, read []snapshot.SourceRead, targets []control.Target) []failGap {
	t.Helper()
	hash, err := access.Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	settings(mux, access.New(hash, nil), nil, control.New(t.Context(), targets, nil), config.Config{}, "/etc/overlook",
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
