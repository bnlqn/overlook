package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/memory"
	"github.com/bnlqn/overlook/internal/snapshot"
	"github.com/bnlqn/overlook/web"
)

// owner is Overlook with a memory, and the config saying one thing, asked as
// the page asks.
type owner struct {
	h      http.Handler
	mem    *memory.Memory
	cookie *http.Cookie
	token  string
}

func newOwner(t *testing.T, signIn bool) *owner {
	t.Helper()
	m, err := memory.Open(t.TempDir(), memory.Keep{Clients: time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = m.Close() })
	reader := snapshot.NewReader(nil, nil, nil)
	reader.Remember(m, nil)
	reader.Say([]snapshot.Said{{Thing: "client/UniFi/a", Name: "Hall camera"}})
	mux := http.NewServeMux()
	var g *access.Guard
	o := &owner{h: mux, mem: m}
	if signIn {
		hash, err := access.Hash("open sesame")
		if err != nil {
			t.Fatal(err)
		}
		g = access.New(hash, nil)
		if err := signin(mux, g, m); err != nil {
			t.Fatal(err)
		}
	}
	english, err := web.English()
	if err != nil {
		t.Fatal(err)
	}
	facts(mux, g, reader, m, english)
	settings(mux, g, m, control.New(t.Context(), nil, m), config.Config{MCP: true}, "/etc/overlook", gapsFrom{})
	if signIn {
		page := httptest.NewRecorder()
		mux.ServeHTTP(page, httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/signin", nil))
		in := post(t, mux, "https://overlook.example.com", map[string]string{"token": tokenOf.FindStringSubmatch(page.Body.String())[1], "password": "open sesame"})
		o.cookie = in.Result().Cookies()[0]
		o.token = g.CSRF(&http.Request{Header: http.Header{"Cookie": {o.cookie.String()}}})
	}
	return o
}

func (o *owner) say(t *testing.T, body map[string]string, mod func(*http.Request)) *httptest.ResponseRecorder {
	t.Helper()
	b := map[string]any{}
	for k, v := range body {
		b[k] = v
	}
	return o.to(t, "/facts", b, mod)
}

// to posts body to path as the page does.
func (o *owner) to(t *testing.T, path string, body map[string]any, mod func(*http.Request)) *httptest.ResponseRecorder {
	t.Helper()
	// An owner who signed in speaks as the page does: with the cookie and
	// the token, unless the test sets its own.
	if _, own := body["token"]; !own && o.cookie != nil {
		body["token"] = o.token
		inner := mod
		mod = func(r *http.Request) {
			r.AddCookie(o.cookie)
			if inner != nil {
				inner(r)
			}
		}
	}
	raw, _ := json.Marshal(body)
	r := httptest.NewRequestWithContext(t.Context(), http.MethodPost, path, strings.NewReader(string(raw)))
	r.Host = "overlook.example.com"
	r.Header.Set("Origin", "https://overlook.example.com")
	if mod != nil {
		mod(r)
	}
	rec := httptest.NewRecorder()
	o.h.ServeHTTP(rec, r)
	return rec
}

func TestFactsAreSetByTheOwnerSignedInWhereTheyCanSignIn(t *testing.T) {
	t.Parallel()
	o := newOwner(t, true)
	body := map[string]string{"op": "say", "thing": "client/UniFi/b", "fact": "name", "value": "Noor's tablet", "token": o.token}
	if rec := o.say(t, body, nil); rec.Code != http.StatusUnauthorized {
		t.Errorf("not signed in: %d", rec.Code)
	}
	signed := func(r *http.Request) { r.AddCookie(o.cookie) }
	if rec := o.say(t, map[string]string{"op": "say", "thing": "client/UniFi/b", "fact": "name", "value": "x", "token": "wrong"}, signed); rec.Code != http.StatusForbidden {
		t.Errorf("a wrong token: %d", rec.Code)
	}
	if rec := o.say(t, body, signed); rec.Code != http.StatusNoContent {
		t.Fatalf("signed in: %d %s", rec.Code, rec.Body)
	}
	want := []memory.Fact{{Thing: "client/UniFi/b", Fact: "name", Value: "Noor's tablet"}}
	if got := o.mem.Facts(); !slices.Equal(got, want) {
		t.Errorf("facts %v", got)
	}
}

func TestFactsNeedOverlooksOwnPage(t *testing.T) {
	t.Parallel()
	o := newOwner(t, true)
	body := map[string]string{"op": "say", "thing": "person/Noor", "fact": "name", "value": "Noor"}
	if rec := o.say(t, body, nil); rec.Code != http.StatusNoContent {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
	if rec := o.say(t, body, func(r *http.Request) { r.Header.Set("Origin", "https://elsewhere.example.com") }); rec.Code != http.StatusForbidden {
		t.Errorf("another site: %d", rec.Code)
	}
}

func TestFactsRefuseWhatTheConfigSaysAndWhatIsNotAFact(t *testing.T) {
	t.Parallel()
	o := newOwner(t, true)
	for name, c := range map[string]struct {
		body map[string]string
		code int
	}{
		"the config's":   {map[string]string{"op": "say", "thing": "client/UniFi/a", "fact": "name", "value": "x"}, http.StatusConflict},
		"no such fact":   {map[string]string{"op": "say", "thing": "client/UniFi/b", "fact": "colour", "value": "red"}, http.StatusBadRequest},
		"not an address": {map[string]string{"op": "say", "thing": "b", "fact": "name", "value": "x"}, http.StatusBadRequest},
		"no such op":     {map[string]string{"op": "drop", "thing": "client/UniFi/b", "fact": "name", "value": "x"}, http.StatusBadRequest},
		"too long":       {map[string]string{"op": "say", "thing": "client/UniFi/b", "fact": "name", "value": strings.Repeat("x", 300)}, http.StatusBadRequest},
	} {
		if rec := o.say(t, c.body, nil); rec.Code != c.code {
			t.Errorf("%s: %d, want %d", name, rec.Code, c.code)
		}
	}
	if got := o.mem.Facts(); len(got) != 0 {
		t.Errorf("kept %v", got)
	}
}

// What the page hands back is what the config takes, and means the same.
func TestTheHandBackCanBePutBackInTheConfig(t *testing.T) {
	t.Parallel()
	o := newOwner(t, true)
	for _, b := range []map[string]string{
		{"op": "say", "thing": "client/UniFi/00:00:5e:00:53:01", "fact": "name", "value": "Noor's tablet: the 'good' one"},
		{"op": "say", "thing": "client/UniFi/00:00:5e:00:53:01", "fact": "known", "value": "1"},
		{"op": "say", "thing": "client/UniFi/00:00:5e:00:53:01", "fact": "person", "value": "Noor"},
		{"op": "say", "thing": "guest/Proxmox/105", "fact": "check", "value": "Gatus/media"},
		{"op": "say", "thing": "guest/Proxmox/105", "fact": "same", "value": "host/Beszel/media"},
		{"op": "say", "thing": "person/Noor", "fact": "name", "value": "Noor"},
	} {
		if rec := o.say(t, b, nil); rec.Code != http.StatusNoContent {
			t.Fatalf("%v: %d %s", b, rec.Code, rec.Body)
		}
	}
	rec := get(t, o.h, "/things.yaml")
	if rec.Code != 200 || !strings.HasPrefix(rec.Header().Get("Content-Type"), "text/yaml") {
		t.Fatalf("%d %v", rec.Code, rec.Header())
	}
	path := filepath.Join(t.TempDir(), "overlook.yaml")
	if err := os.WriteFile(path, []byte("sources:\n  gatus:\n    - url: http://gatus:8080\n"+rec.Body.String()), 0o600); err != nil {
		t.Fatal(err)
	}
	c, err := config.Load(path)
	if err != nil {
		t.Fatalf("%v\n%s", err, rec.Body)
	}
	if want := snapshot.Hand(o.mem.Facts()); !slices.Equal(c.Things, want) {
		t.Errorf("put back\n%+v\nwant\n%+v", c.Things, want)
	}
}

// Without a password, a website that rebinds its name to Overlook's address
// passes the Origin check, so no fact is kept, and the answer says why in the
// language asked for. Reading and the hand-back stay.
func TestFactsWithNoPasswordAreRefusedAndNothingIsKept(t *testing.T) {
	t.Parallel()
	o := newOwner(t, false)
	body := map[string]string{"op": "say", "thing": "person/Noor", "fact": "name", "value": "Noor"}
	rec := o.say(t, body, nil)
	if rec.Code != http.StatusForbidden || !strings.Contains(rec.Body.String(), "password") {
		t.Errorf("%d %q", rec.Code, rec.Body)
	}
	de := o.say(t, body, func(r *http.Request) { r.Header.Set("Accept-Language", "de") })
	if de.Code != http.StatusForbidden || strings.Contains(de.Body.String(), "password") || de.Body.String() == "" {
		t.Errorf("in German: %d %q", de.Code, de.Body)
	}
	if got := o.mem.Facts(); len(got) != 0 {
		t.Errorf("kept %v", got)
	}
	if rec := get(t, o.h, "/things.yaml"); rec.Code != http.StatusOK {
		t.Errorf("the hand-back: %d", rec.Code)
	}
}
