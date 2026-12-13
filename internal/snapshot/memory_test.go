package snapshot

import (
	"context"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/memory"
)

func clients(ids ...string) Source {
	return Source{Name: "UniFi", Adapter: "unifi", Area: "network", Clients: true, Read: func(context.Context, time.Time) (Parts, error) {
		var rows []Row
		for _, id := range ids {
			rows = append(rows, Row{Title: Text{Name: id}, Thing: &Thing{Kind: "client", ID: id}})
		}
		// Something that isn't a client is left as it is.
		rows = append(rows, Row{Title: Text{Name: "port"}, Thing: &Thing{Kind: "port", ID: "p"}})
		return Parts{Sections: []Section{{Area: "network", Title: Text{Key: "unifi.clients"}, Rows: rows}}}, nil
	}}
}

func things(s Snapshot) map[string]*Thing {
	out := map[string]*Thing{}
	for _, sec := range s.Sections {
		for _, r := range sec.Rows {
			if r.Thing == nil {
				continue
			}
			out[r.Thing.ID] = r.Thing
		}
	}
	return out
}

func memoryIn(t *testing.T) *memory.Memory {
	t.Helper()
	m, err := memory.Open(t.TempDir(), memory.Keep{Clients: 90 * 24 * time.Hour, Readings: 30 * 24 * time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = m.Close() })
	return m
}

func TestClientsAreNewForSevenDaysUnlessKnown(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	now := time.Now()
	// One first seen ten days ago, one six days ago.
	if err := m.Saw("UniFi", []string{"old"}, now.Add(-10*24*time.Hour)); err != nil {
		t.Fatal(err)
	}
	if err := m.Saw("UniFi", []string{"recent"}, now.Add(-6*24*time.Hour)); err != nil {
		t.Fatal(err)
	}
	r := NewReader([]Source{clients("old", "recent", "fresh")}, nil, nil)
	r.Remember(m, nil)
	got := things(r.Snapshot())
	for id, want := range map[string]bool{"old": false, "recent": true, "fresh": true} {
		s := got[id].Seen
		if s == nil {
			t.Fatalf("%s has no memory", id)
		}
		if s.New != want {
			t.Errorf("%s: new is %t, want %t", id, s.New, want)
		}
	}
	if got["old"].Seen.First.After(now.Add(-9 * 24 * time.Hour)) {
		t.Errorf("old was first seen %v", got["old"].Seen.First)
	}
	if len(got["fresh"].Seen.Hours) != memory.Week || !got["fresh"].Seen.Hours[memory.Week-1] {
		t.Error("a client read now was online this hour")
	}
	if got["p"].Seen != nil {
		t.Error("only a client is remembered")
	}
}

func TestClientsAtASourcesFirstReadAreNotNew(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	// A fresh memory: what the source has at its first read was there before
	// Overlook looked, so it is where new starts from, not new itself.
	first := NewReader([]Source{clients("a", "b")}, nil, nil)
	first.Remember(m, nil)
	for id, th := range things(first.Snapshot()) {
		if th.Seen != nil && th.Seen.New {
			t.Errorf("%s was there at the first read, yet is new", id)
		}
	}
	// A client that comes after the first read, two hours ago, is new.
	m = memoryIn(t)
	if err := m.Saw("UniFi", []string{"a", "b"}, time.Now().Add(-2*time.Hour)); err != nil {
		t.Fatal(err)
	}
	later := NewReader([]Source{clients("a", "c")}, nil, nil)
	later.Remember(m, nil)
	got := things(later.Snapshot())
	if !got["c"].Seen.New {
		t.Error("c came after the first read, so it is new")
	}
	if got["a"].Seen.New {
		t.Error("a was there at the first read")
	}
}

func TestSnapshotSaysWhyThereIsNoMemory(t *testing.T) {
	t.Parallel()
	r := NewReader([]Source{clients("a")}, nil, nil)
	why := &Text{Key: "memory.why.folder"}
	r.Remember(nil, why)
	snap := r.Snapshot()
	if snap.Memory.Kept || snap.Memory.Why == nil || snap.Memory.Why.Key != "memory.why.folder" {
		t.Errorf("memory: %+v", snap.Memory)
	}
	if things(snap)["a"].Seen != nil {
		t.Error("no memory, no first seen")
	}
}

func TestWatchReadsClientSourcesWhetherAnyoneLooksOrNot(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	other := Source{Name: "Other", Adapter: "gatus", Read: func(context.Context, time.Time) (Parts, error) {
		t.Error("only a source that gives clients is read when nobody looks")
		return Parts{}, nil
	}}
	r := NewReader([]Source{clients("a"), other}, nil, nil)
	r.Remember(m, nil)
	ctx, stop := context.WithCancel(context.Background())
	defer stop()
	go r.Watch(ctx, 10*time.Millisecond)
	for range 200 {
		if len(m.Seen("UniFi", []string{"a"}, time.Now())) == 1 {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Error("the client was never seen")
}
