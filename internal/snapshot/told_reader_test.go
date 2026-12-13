package snapshot

import (
	"testing"
	"time"
)

func TestAFactTheOwnerSetsShowsAtOnceAndAClientMarkedKnownIsNotNew(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	// The source's first read was an hour ago, without it.
	if err := m.Saw("UniFi", []string{"before"}, time.Now().Add(-time.Hour)); err != nil {
		t.Fatal(err)
	}
	r := NewReader([]Source{clients("fresh")}, nil, nil)
	r.Remember(m, nil)
	if !things(r.Snapshot())["fresh"].Seen.New {
		t.Fatal("a client first seen now is new")
	}
	if err := m.Say("client/UniFi/fresh", "known", "1"); err != nil {
		t.Fatal(err)
	}
	if err := m.Say("client/UniFi/fresh", "name", "Spare tablet"); err != nil {
		t.Fatal(err)
	}
	// The snapshot is cached for a while, and a fact is not waited for.
	r.Refresh()
	snap := r.Snapshot()
	if things(snap)["fresh"].Seen.New {
		t.Error("the owner said it is known")
	}
	if len(snap.Told) != 1 || snap.Told[0].Name != "Spare tablet" || snap.Told[0].From["name"] != "memory" {
		t.Errorf("told %+v", snap.Told)
	}
	for _, f := range snap.Findings {
		if f.Kind == NewClients && f.Fails {
			t.Error("a known client is not a finding")
		}
	}
}

// CONTEXT.md, Known: a client the owner has named or marked known.
func TestANamedClientIsKnown(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	r := NewReader([]Source{clients("a", "b")}, nil, nil)
	r.Remember(m, nil)
	r.Say([]Said{{Thing: "client/UniFi/b", Name: "Hall camera"}})
	if err := m.Say("client/UniFi/a", "name", "Spare tablet"); err != nil {
		t.Fatal(err)
	}
	for id, thing := range things(r.Snapshot()) {
		if id != "p" && thing.Seen.New {
			t.Errorf("%s was named, so it is known", id)
		}
	}
}

func TestTheConfigsFactsCannotBeChangedOnThePage(t *testing.T) {
	t.Parallel()
	r := NewReader([]Source{clients("a")}, nil, nil)
	r.Say([]Said{{Thing: "client/UniFi/a", Name: "Hall camera"}})
	if !r.Owns("client/UniFi/a", "name") || r.Owns("client/UniFi/a", "person") || r.Owns("client/UniFi/b", "name") {
		t.Error("the config owns a client's name, and nothing else")
	}
	if got := r.Snapshot().Told; len(got) != 1 || got[0].From["name"] != "config" {
		t.Errorf("told %+v", got)
	}
}
