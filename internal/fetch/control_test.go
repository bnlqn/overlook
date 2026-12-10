package fetch

import (
	"context"
	"encoding/json"
	"io"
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

// A control may carry a fixed JSON body, with the thing in it escaped as a
// JSON string's content, so that a thing's name can't leave the string it is in.
func TestDoBody(t *testing.T) {
	t.Parallel()
	var body, kind string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		b, _ := io.ReadAll(r.Body)
		body, kind = string(b), r.Header.Get("Content-Type")
		w.WriteHeader(http.StatusNoContent)
	}))
	t.Cleanup(srv.Close)
	block := Control{ID: "block", Level: Stopping, Method: http.MethodPost, Path: "/cmd", Body: `{"cmd":"block-sta","mac":"{thing}"}`, Kind: "client", Check: unseen}
	s := open(t, Source{URL: srv.URL, Write: http.Header{"X-Key": {"write"}}, Controls: []Control{block}})
	if err := s.Do(context.Background(), block, `aa:bb"},{"cmd":"x`); err != nil {
		t.Fatal(err)
	}
	var got struct{ Cmd, MAC string }
	if err := json.Unmarshal([]byte(body), &got); err != nil || got.Cmd != "block-sta" || got.MAC != `aa:bb"},{"cmd":"x` || kind != "application/json" {
		t.Errorf("sent %q as %q: %v", body, kind, err)
	}
	// A body that isn't JSON, or holds the thing twice, is refused at the check.
	for name, b := range map[string]string{"not json": `{"a":`, "twice": `{"a":"{thing}","b":"{thing}"}`} {
		c := block
		c.Body = b
		if err := (Source{Controls: []Control{c}}).CheckControls(); err == nil {
			t.Errorf("%s was accepted", name)
		}
	}
}

// A source that logs in sends a control with its session, and logs in again
// once if the source refuses it, as a read does.
func TestDoWithLogin(t *testing.T) {
	t.Parallel()
	var logins, posts int
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/auth" {
			logins++
			_, _ = w.Write([]byte(`{"sid":"s` + string(rune('0'+logins)) + `"}`))
			return
		}
		posts++
		// The first session is lapsed.
		if r.Header.Get("X-Sid") != "s2" {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}))
	t.Cleanup(srv.Close)
	pause := Control{ID: "pause", Level: Gentle, Method: http.MethodPost, Path: "/pause", Kind: "resolver", Check: unseen}
	s := open(t, Source{
		URL: srv.URL, Write: http.Header{"Accept": {"application/json"}}, Controls: []Control{pause},
		Login: &Login{Path: "/auth", Credentials: map[string]string{"password": "x"}, Take: func(_ http.Header, b []byte) (http.Header, error) {
			var a struct{ SID string }
			err := json.Unmarshal(b, &a)
			return http.Header{"X-Sid": {a.SID}}, err
		}},
	})
	if err := s.Do(context.Background(), pause, ""); err != nil {
		t.Fatal(err)
	}
	if logins != 2 || posts != 2 {
		t.Errorf("%d logins and %d sends, want 2 and 2", logins, posts)
	}
}
