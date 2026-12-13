package server

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/memory"
)

// shop is a signed-in owner of an Overlook with one source that takes a
// restart and a stop, granted as the test says.
type shop struct {
	h      http.Handler
	cookie *http.Cookie
	sent   *atomic.Int32
	mem    *memory.Memory
}

func newShop(t *testing.T, grant control.Grant) *shop {
	t.Helper()
	sent := &atomic.Int32{}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPost {
			sent.Add(1)
		}
		w.WriteHeader(http.StatusNoContent)
	}))
	t.Cleanup(srv.Close)
	done := func(context.Context, fetch.Source, string) fetch.Outcome {
		return fetch.Outcome{Done: sent.Load() > 0, Said: "fixture.control.done"}
	}
	src := fetch.Source{URL: srv.URL, Write: http.Header{"X-Key": {"w"}}, Controls: []fetch.Control{
		{ID: "restart", Level: fetch.Disruptive, Method: "POST", Path: "/{thing}/restart", Kind: "guest", Check: done},
		{ID: "stop", Level: fetch.Stopping, Method: "POST", Path: "/{thing}/stop", Kind: "guest", Check: done},
	}}
	if err := src.Check(); err != nil {
		t.Fatal(err)
	}
	m, err := memory.Open(t.TempDir(), memory.Keep{Clients: 90 * 24 * time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = m.Close() })
	hash, err := access.Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	g := access.New(hash, nil)
	svc := control.New(t.Context(), []control.Target{{Source: "Fixture", Adapter: "fixture", Src: src, Grant: grant}}, m)
	svc.Every, svc.Timeout = 5*time.Millisecond, 200*time.Millisecond
	svc.Names = func(_, _, thing string) (string, bool) {
		return map[string]string{"web": "Web server"}[thing], thing == "web"
	}
	mux := http.NewServeMux()
	if err := signin(mux, g, m); err != nil {
		t.Fatal(err)
	}
	controls(mux, g, svc)
	s := &shop{h: mux, sent: sent, mem: m}
	// Sign in as the owner does: the page's token, then the password.
	page := httptest.NewRecorder()
	mux.ServeHTTP(page, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/signin", nil))
	token := tokenOf.FindStringSubmatch(page.Body.String())[1]
	rec := post(t, mux, "https://overlook.example.com", map[string]string{"token": token, "password": "open sesame"})
	if rec.Code != http.StatusNoContent {
		t.Fatalf("sign-in: %d", rec.Code)
	}
	s.cookie = rec.Result().Cookies()[0]
	return s
}

func (s *shop) do(t *testing.T, method, path string, signed bool, body any, mod func(*http.Request)) *httptest.ResponseRecorder {
	t.Helper()
	raw, _ := json.Marshal(body)
	r := httptest.NewRequestWithContext(t.Context(), method, path, strings.NewReader(string(raw)))
	r.Host = "overlook.example.com"
	if method == http.MethodPost {
		r.Header.Set("Origin", "https://overlook.example.com")
	}
	if signed {
		r.AddCookie(s.cookie)
	}
	if mod != nil {
		mod(r)
	}
	rec := httptest.NewRecorder()
	s.h.ServeHTTP(rec, r)
	return rec
}

func (s *shop) state(t *testing.T, signed bool) (st struct {
	Password bool             `json:"password"`
	Signed   bool             `json:"signed"`
	Token    string           `json:"token"`
	Offers   []control.Offer  `json:"offers"`
	Running  []control.Run    `json:"running"`
	Finished []control.Result `json:"finished"`
},
) {
	t.Helper()
	rec := s.do(t, http.MethodGet, "/controls", signed, nil, nil)
	if rec.Code != 200 || rec.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("/controls: %d %v", rec.Code, rec.Header())
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &st); err != nil {
		t.Fatal(err)
	}
	return st
}

func (s *shop) lastRecord(t *testing.T) memory.Entry {
	t.Helper()
	lines := s.mem.Entries(time.Now().Add(-time.Hour), 1)
	if len(lines) == 0 {
		t.Fatal("nothing in the record")
	}
	return lines[0]
}

// Nothing is offered until granted; the page learns whether to offer a
// sign-in, and gets its token only when signed in.
func TestControlsOfferedOnlyWhenGranted(t *testing.T) {
	t.Parallel()
	none := newShop(t, nil)
	if st := none.state(t, true); len(st.Offers) != 0 || !st.Signed {
		t.Errorf("no grant: %+v", st)
	}
	s := newShop(t, control.Grant{"disruptive"})
	out := s.state(t, false)
	if len(out.Offers) != 1 || out.Offers[0].ID != "restart" || out.Signed || out.Token != "" || !out.Password {
		t.Errorf("signed out: %+v", out)
	}
	if in := s.state(t, true); !in.Signed || in.Token == "" {
		t.Errorf("signed in: %+v", in)
	}
}

// A control is taken only from the owner signed in, from Overlook's own
// page, with the session's token: nothing else sends anything to the source.
func TestAControlNeedsTheOwnerTheOriginAndTheToken(t *testing.T) {
	t.Parallel()
	s := newShop(t, control.Grant{"disruptive"})
	token := s.state(t, true).Token
	ask := map[string]any{"token": token, "source": "Fixture", "control": "restart", "thing": "web", "name": "web", "confirmed": true}
	for name, c := range map[string]struct {
		signed bool
		body   any
		mod    func(*http.Request)
		want   int
	}{
		"signed out":      {false, ask, nil, http.StatusUnauthorized},
		"no token":        {true, map[string]any{"source": "Fixture", "control": "restart", "thing": "web", "confirmed": true}, nil, http.StatusForbidden},
		"a forged token":  {true, map[string]any{"token": token + "x", "source": "Fixture", "control": "restart", "thing": "web", "confirmed": true}, nil, http.StatusForbidden},
		"another origin":  {true, ask, func(r *http.Request) { r.Header.Set("Origin", "https://evil.example.com") }, http.StatusForbidden},
		"no origin":       {true, ask, func(r *http.Request) { r.Header.Del("Origin") }, http.StatusForbidden},
		"not confirmed":   {true, map[string]any{"token": token, "source": "Fixture", "control": "restart", "thing": "web"}, nil, http.StatusUnprocessableEntity},
		"not granted":     {true, map[string]any{"token": token, "source": "Fixture", "control": "stop", "thing": "web", "confirmed": true, "typed": "web", "name": "web"}, nil, http.StatusForbidden},
		"not a page body": {true, "not json", nil, http.StatusBadRequest},
	} {
		if rec := s.do(t, http.MethodPost, "/control", c.signed, c.body, c.mod); rec.Code != c.want {
			t.Errorf("%s: %d, want %d", name, rec.Code, c.want)
		}
	}
	if s.sent.Load() != 0 {
		t.Fatal("the source was sent something that should have been refused")
	}
	// The same request, as the page makes it, goes through, and ends with the source's own answer.
	rec := s.do(t, http.MethodPost, "/control", true, ask, nil)
	if rec.Code != http.StatusAccepted {
		t.Fatalf("a good request: %d %s", rec.Code, rec.Body)
	}
	for range 200 {
		if len(s.state(t, true).Finished) > 0 {
			break
		}
		time.Sleep(10 * time.Millisecond)
	}
	if e := s.lastRecord(t); e.Outcome != "done" || e.Who != "owner" || e.Control != "restart" || e.Thing != "web" {
		t.Errorf("the record: %+v", e)
	}
	if s.sent.Load() != 1 {
		t.Errorf("sent %d", s.sent.Load())
	}
}

// Sign-ins are in the record, whether they succeeded or not, and the password
// never is.
func TestSigninsAreInTheRecord(t *testing.T) {
	t.Parallel()
	s := newShop(t, nil)
	lines := s.mem.Entries(time.Now().Add(-time.Hour), 10)
	if len(lines) != 1 || lines[0].Control != "signin" || lines[0].Outcome != "done" || lines[0].Who != "owner" {
		t.Fatalf("%+v", lines)
	}
}

// A stopping control is confirmed by the name the server knows the thing by:
// a request that makes up a name and types it is refused.
func TestStoppingAsksForTheThingsOwnName(t *testing.T) {
	t.Parallel()
	s := newShop(t, control.Grant{"stopping"})
	token := s.state(t, true).Token
	stop := func(name, typed string) int {
		return s.do(t, http.MethodPost, "/control", true, map[string]any{"token": token, "source": "Fixture", "control": "stop", "thing": "web", "name": name, "confirmed": true, "typed": typed}, nil).Code
	}
	if code := stop("x", "x"); code != http.StatusUnprocessableEntity {
		t.Errorf("a made-up name: %d", code)
	}
	if s.sent.Load() != 0 {
		t.Fatal("something was sent")
	}
	if code := stop("", "Web server"); code != http.StatusAccepted {
		t.Errorf("the thing's own name: %d", code)
	}
}

// With nothing granted, the page is told of empty lists, never of nothing,
// because it reads each list as one.
func TestControlsAnswerListsWhenNothingIsGranted(t *testing.T) {
	t.Parallel()
	rec := newShop(t, nil).do(t, http.MethodGet, "/controls", false, nil, nil)
	var raw map[string]json.RawMessage
	if err := json.Unmarshal(rec.Body.Bytes(), &raw); err != nil {
		t.Fatal(err)
	}
	for _, k := range []string{"offers", "running", "finished"} {
		if string(raw[k]) != "[]" {
			t.Errorf("%s: %s, want []", k, raw[k])
		}
	}
}
