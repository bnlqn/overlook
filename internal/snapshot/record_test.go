package snapshot

import (
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/memory"
)

// What the record holds of the last week is on the timeline as controls,
// each saying who asked and what the source said afterwards; a sign-in is in
// the record and not on the timeline, and a line older than a week is not on
// it either.
func TestTheRecordIsOnTheTimeline(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	now := time.Now()
	id, err := m.Asked(memory.Entry{At: now.Add(-time.Hour), Who: "owner", Source: "UniFi", Control: "reconnect", Level: "disruptive", Thing: "a", Name: "Noor's phone"})
	if err != nil {
		t.Fatal(err)
	}
	if err := m.Ended(id, "done", `{"key":"unifi.control.reconnect.done","args":{"name":"Noor's phone"}}`, 4*time.Second); err != nil {
		t.Fatal(err)
	}
	if _, err := m.Asked(memory.Entry{At: now.Add(-time.Minute), Who: "owner", Control: "signin", Outcome: "done"}); err != nil {
		t.Fatal(err)
	}
	if _, err := m.Asked(memory.Entry{At: now.Add(-30 * time.Minute), Who: "owner", Source: "UniFi", Control: "block", Thing: "b", Name: "Kim's laptop", Outcome: "refused", Said: `{"key":"control.refused.not_offered"}`}); err != nil {
		t.Fatal(err)
	}
	if _, err := m.Asked(memory.Entry{At: now.Add(-9 * 24 * time.Hour), Who: "owner", Source: "UniFi", Control: "reconnect", Thing: "c", Name: "old", Outcome: "done"}); err != nil {
		t.Fatal(err)
	}
	r := NewReader([]Source{clients("a")}, nil, nil)
	r.Remember(m, nil)
	var got []Event
	for _, e := range r.Snapshot().Events {
		if e.Control {
			got = append(got, e)
		}
	}
	if len(got) != 2 {
		t.Fatalf("two controls this week, got %+v", got)
	}
	// Newest first, as the record gives them.
	refused, done := got[0], got[1]
	if refused.Text.Key != "control.refused.not_offered" || refused.Who != "owner" || refused.Source != "UniFi" || refused.Area != "network" {
		t.Errorf("a refusal: %+v", refused)
	}
	if done.Text.Key != "unifi.control.reconnect.done" || done.Text.Args["name"] != "Noor's phone" || !done.At.Before(refused.At) {
		t.Errorf("a control done: %+v", done)
	}
	// A control asked for and not ended says it was asked.
	if _, err := m.Asked(memory.Entry{At: now, Who: "owner", Source: "UniFi", Control: "block", Thing: "b", Name: "Kim's laptop"}); err != nil {
		t.Fatal(err)
	}
	r2 := NewReader([]Source{clients("a")}, nil, nil)
	r2.Remember(m, nil)
	if first := r2.Snapshot().Events[0]; first.Text.Key != "control.asked" || first.Text.Args["name"] != "Kim's laptop" {
		t.Errorf("%+v", first)
	}
}
