package fetch

import (
	"context"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
)

// restart is a control a test source declares.
var restart = Control{ID: "restart", Level: Disruptive, Method: http.MethodPost, Path: "/containers/{thing}/restart", Kind: "guest", Check: unseen}

func unseen(context.Context, Source, string) Outcome { return Outcome{} }

type seen struct {
	mu   sync.Mutex
	sent []string
	keys []string
}

func (s *seen) handler() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		s.mu.Lock()
		s.sent = append(s.sent, r.Method+" "+r.URL.EscapedPath())
		s.keys = append(s.keys, r.Header.Get("X-Key"))
		s.mu.Unlock()
		if r.Method == http.MethodPost {
			w.WriteHeader(http.StatusNoContent)
		}
	})
}

// A declared control is sent as its list says, with the write key and never
// the read key, and nothing the list doesn't hold can be sent.
func TestDo(t *testing.T) {
	t.Parallel()
	var got seen
	srv := httptest.NewServer(got.handler())
	t.Cleanup(srv.Close)
	s := open(t, Source{
		URL: srv.URL, Header: http.Header{"X-Key": {"read"}},
		Write: http.Header{"X-Key": {"write"}}, Controls: []Control{restart},
	})
	if err := s.Do(context.Background(), restart, "web 1/x"); err != nil {
		t.Fatal(err)
	}
	if want := "POST /containers/web%201%2Fx/restart"; got.sent[0] != want || got.keys[0] != "write" {
		t.Errorf("sent %q with key %q, want %q with the write key", got.sent[0], got.keys[0], want)
	}

	for name, c := range map[string]Control{
		"another path":   {ID: "restart", Method: "POST", Path: "/containers/{thing}/kill"},
		"another method": {ID: "restart", Method: "DELETE", Path: "/containers/{thing}/restart"},
		"an unlisted id": {ID: "kill", Method: "POST", Path: "/containers/{thing}/restart"},
	} {
		if err := s.Do(context.Background(), c, "web"); err == nil {
			t.Errorf("%s was sent", name)
		}
	}
	// The plain client still reads only.
	if _, err := s.Text(context.Background(), "/x"); err != nil {
		t.Error(err)
	}
	if len(got.sent) != 2 {
		t.Errorf("the source was reached %d times: %v", len(got.sent), got.sent)
	}
}

// With no write key the source can't send a control, whatever its list holds.
func TestDoNeedsAWriteKey(t *testing.T) {
	t.Parallel()
	var got seen
	srv := httptest.NewServer(got.handler())
	t.Cleanup(srv.Close)
	s := open(t, Source{URL: srv.URL, Header: http.Header{"X-Key": {"read"}}, Controls: []Control{restart}})
	if s.CanWrite() {
		t.Error("a source with no write key can write")
	}
	if err := s.Do(context.Background(), restart, "web"); err == nil || len(got.sent) != 0 {
		t.Errorf("sent without a write key: %v, %v", err, got.sent)
	}
}

// A list that holds something never allowed, or something half written, is
// refused when the source is checked.
func TestCheckControls(t *testing.T) {
	t.Parallel()
	for name, c := range map[string]Control{
		"deletes":      {ID: "x", Level: Gentle, Method: "DELETE", Path: "/a", Check: unseen},
		"no level":     {ID: "x", Method: "POST", Path: "/a", Check: unseen},
		"no slash":     {ID: "x", Level: Gentle, Method: "POST", Path: "a", Check: unseen},
		"no id":        {Level: Gentle, Method: "POST", Path: "/a", Check: unseen},
		"a get":        {ID: "x", Level: Gentle, Method: "GET", Path: "/a", Check: unseen},
		"unknown undo": {ID: "x", Level: Gentle, Method: "POST", Path: "/a", Undo: "nope", Check: unseen},
		"no check":     {ID: "x", Level: Gentle, Method: "POST", Path: "/a"},
	} {
		if err := (Source{URL: "http://a.example.com", Controls: []Control{c}}).CheckControls(); err == nil {
			t.Errorf("%s was accepted", name)
		}
	}
	good := []Control{
		{ID: "stop", Level: Stopping, Method: "POST", Path: "/a", Undo: "start", Check: unseen},
		{ID: "start", Level: Gentle, Method: "POST", Path: "/b", Check: unseen},
	}
	if err := (Source{Controls: good}).CheckControls(); err != nil {
		t.Error(err)
	}
}
