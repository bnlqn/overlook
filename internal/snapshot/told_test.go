package snapshot_test

import (
	"slices"
	"testing"

	"github.com/bnlqn/overlook/internal/memory"
	"github.com/bnlqn/overlook/internal/snapshot"
)

func row(kind, id, name string) snapshot.Row {
	return snapshot.Row{Title: snapshot.Text{Name: name}, Thing: &snapshot.Thing{Kind: kind, ID: id}}
}

func homelab() snapshot.Snapshot {
	return snapshot.Decide(snapshot.Snapshot{
		Parts: snapshot.Parts{
			Checks: []snapshot.Check{
				{Key: "a", Name: "media", Source: "Gatus", Run: 3, Problem: true, Results: []snapshot.Result{{OK: false}}},
				{Key: "b", Name: "dns", Source: "Gatus", Results: []snapshot.Result{{OK: true}}},
			},
			Sections: []snapshot.Section{
				{Source: "Proxmox", Rows: []snapshot.Row{row("guest", "105", "media"), row("guest", "106", "wiki")}},
				{Source: "UniFi", Rows: []snapshot.Row{row("client", "00:00:5e:00:53:01", "media"), row("client", "00:00:5e:00:53:02", "Tablet")}},
			},
		},
		Sources: []snapshot.SourceRead{{Name: "Gatus", Kind: "checkengine", Answered: true}},
	})
}

func byThing(s snapshot.Snapshot, thing string) *snapshot.Told {
	for i := range s.Told {
		if s.Told[i].Thing == thing {
			return &s.Told[i]
		}
	}
	return nil
}

func TestAThingWatchedByACheckHasThatChecksState(t *testing.T) {
	t.Parallel()
	got := snapshot.Tell(homelab(), []snapshot.Said{
		{Thing: "guest/Proxmox/105", Check: "Gatus/media"},
		{Thing: "guest/Proxmox/106", Check: "nothing"},
	}, nil)
	if x := byThing(got, "guest/Proxmox/105"); x == nil || x.State != "down" || x.Engine != "Gatus" {
		t.Errorf("a guest watched by a problem: %+v", x)
	}
	if x := byThing(got, "guest/Proxmox/106"); x == nil || x.State != "unknown" {
		t.Errorf("a guest watched by a check no engine has: %+v", x)
	}
}

func TestTheConfigWinsAndSaysSo(t *testing.T) {
	t.Parallel()
	got := snapshot.Tell(homelab(),
		[]snapshot.Said{{Thing: "client/UniFi/00:00:5e:00:53:02", Name: "Noor's tablet"}},
		[]memory.Fact{
			{Thing: "client/UniFi/00:00:5e:00:53:02", Fact: "name", Value: "Kitchen"},
			{Thing: "client/UniFi/00:00:5e:00:53:02", Fact: "person", Value: "Noor"},
			{Thing: "client/UniFi/00:00:5e:00:53:02", Fact: "known", Value: "1"},
		})
	x := byThing(got, "client/UniFi/00:00:5e:00:53:02")
	if x == nil || x.Name != "Noor's tablet" || x.Person != "Noor" || !x.Known {
		t.Fatalf("%+v", x)
	}
	if x.From["name"] != "config" || x.From["person"] != "memory" || x.From["known"] != "memory" {
		t.Errorf("from %v", x.From)
	}
}

func TestPeopleAreThoseTheConfigOrTheMemoryNames(t *testing.T) {
	t.Parallel()
	got := snapshot.Tell(homelab(),
		[]snapshot.Said{{Thing: "person/Kim"}},
		[]memory.Fact{{Thing: "person/Noor", Fact: "name", Value: "Noor"}})
	var names []string
	for _, p := range got.People {
		names = append(names, p.Name+":"+p.From)
	}
	if !slices.Equal(names, []string{"Kim:config", "Noor:memory"}) {
		t.Errorf("people %v", names)
	}
}

func TestThingsOfOneNameInTwoSourcesAreOnlySuggested(t *testing.T) {
	t.Parallel()
	got := snapshot.Tell(homelab(), nil, nil)
	want := []snapshot.Suggestion{{A: "guest/Proxmox/105", B: "client/UniFi/00:00:5e:00:53:01", Why: "name"}}
	if !slices.Equal(got.Suggestions, want) {
		t.Fatalf("suggestions %+v", got.Suggestions)
	}
	// Once the owner says they are the same, or not, it is no longer asked.
	for _, fact := range []memory.Fact{
		{Thing: "guest/Proxmox/105", Fact: "same", Value: "client/UniFi/00:00:5e:00:53:01"},
		{Thing: "client/UniFi/00:00:5e:00:53:01", Fact: "not", Value: "guest/Proxmox/105"},
	} {
		if got := snapshot.Tell(homelab(), nil, []memory.Fact{fact}); len(got.Suggestions) != 0 {
			t.Errorf("%v: still suggested %+v", fact, got.Suggestions)
		}
	}
}

func TestHandBackIsWhatTheMemoryHolds(t *testing.T) {
	t.Parallel()
	got := snapshot.Hand([]memory.Fact{
		{Thing: "client/UniFi/a", Fact: "name", Value: "Tablet"},
		{Thing: "client/UniFi/a", Fact: "known", Value: "1"},
		{Thing: "client/UniFi/a", Fact: "not", Value: "host/x/y"},
		{Thing: "person/Noor", Fact: "name", Value: "Noor"},
	})
	want := []snapshot.Said{
		{Thing: "client/UniFi/a", Name: "Tablet", Known: true},
		{Thing: "person/Noor"},
	}
	if !slices.Equal(got, want) {
		t.Errorf("%+v", got)
	}
}
