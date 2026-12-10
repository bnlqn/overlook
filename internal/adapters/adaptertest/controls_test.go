package adaptertest

import (
	"context"
	"net/http"
	"testing"

	"github.com/bnlqn/overlook/internal/fetch"
)

// A source whose list is sound passes, and each control reaches the source as
// the list says.
func TestControls(t *testing.T) {
	t.Parallel()
	check := func(context.Context, fetch.Source, string) fetch.Outcome { return fetch.Outcome{} }
	Controls(t, fetch.Source{
		URL: "http://pve.example.com", Write: http.Header{"X-Key": {"w"}},
		Controls: []fetch.Control{
			{ID: "start", Level: fetch.Gentle, Method: "POST", Path: "/guests/{thing}/start", Kind: "guest", Undo: "stop", Check: check},
			{ID: "stop", Level: fetch.Stopping, Method: "POST", Path: "/guests/{thing}/stop", Kind: "guest", Check: check},
			{ID: "scan", Level: fetch.Gentle, Method: "PUT", Path: "/scan", Kind: "source", Check: check},
		},
	})
}

// A control's words are each part of them, under its adapter's key.
func TestControlWords(t *testing.T) {
	t.Parallel()
	s := fetch.Source{Controls: []fetch.Control{{ID: "restart"}}}
	english := map[string]any{"docker.control.restart.pill": "Restart", "docker.control.restart.title": "Restart {name}?"}
	got := missingControlWords(english, "docker", s)
	want := []string{"docker.control.restart.signin", "docker.control.restart.about", "docker.control.restart.verb", "docker.control.restart.running"}
	if len(got) != len(want) {
		t.Fatalf("missing %v, want %v", got, want)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Errorf("missing %v, want %v", got, want)
		}
	}
}
