package server

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"regexp"
	"strings"
	"testing"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/config"
)

var tokenOf = regexp.MustCompile(`name="signin-token" content="([^"]+)"`)

func post(t *testing.T, h http.Handler, origin string, body map[string]string) *httptest.ResponseRecorder {
	t.Helper()
	raw, err := json.Marshal(body)
	if err != nil {
		t.Fatal(err)
	}
	r := httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/signin", strings.NewReader(string(raw)))
	r.Host = "overlook.example.com"
	if origin != "" {
		r.Header.Set("Origin", origin)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, r)
	return rec
}

func TestSignin(t *testing.T) {
	t.Parallel()
	hash, err := access.Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	h, err := New(t.Context(), config.Config{PasswordHash: hash}, t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	page := get(t, h, "/signin")
	m := tokenOf.FindStringSubmatch(page.Body.String())
	if page.Code != http.StatusOK || m == nil {
		t.Fatalf("the sign-in page: %d, no token in %q", page.Code, page.Body.String())
	}
	if page.Header().Get("Cache-Control") != "no-store" {
		t.Error("a page with a token is not kept")
	}
	own := "https://overlook.example.com"
	token := m[1]

	// In order: the last two are about the wait the wrong password started.
	for _, c := range []struct {
		name   string
		origin string
		body   map[string]string
		want   int
	}{
		{"another website", "https://evil.example.net", map[string]string{"token": token, "password": "open sesame"}, http.StatusForbidden},
		{"no origin", "", map[string]string{"token": token, "password": "open sesame"}, http.StatusForbidden},
		{"no token", own, map[string]string{"password": "open sesame"}, http.StatusForbidden},
		{"a wrong password", own, map[string]string{"token": token, "password": "nope"}, http.StatusUnauthorized},
		{"inside the wait", own, map[string]string{"token": token, "password": "open sesame"}, http.StatusTooManyRequests},
	} {
		name := c.name
		rec := post(t, h, c.origin, c.body)
		if rec.Code != c.want {
			t.Errorf("%s: %d, want %d", name, rec.Code, c.want)
		}
		if rec.Header().Get("Set-Cookie") != "" {
			t.Errorf("%s: a cookie was set", name)
		}
		if name == "inside the wait" && rec.Header().Get("Retry-After") == "" {
			t.Error("a refusal in the wait says how long")
		}
	}
}

func TestSigninRight(t *testing.T) {
	t.Parallel()
	hash, err := access.Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	h, err := New(t.Context(), config.Config{PasswordHash: hash}, t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	token := tokenOf.FindStringSubmatch(get(t, h, "/signin").Body.String())[1]
	rec := post(t, h, "https://overlook.example.com", map[string]string{"token": token, "password": "open sesame"})
	if rec.Code != http.StatusNoContent {
		t.Fatalf("right password: %d", rec.Code)
	}
	c := rec.Header().Get("Set-Cookie")
	if !strings.Contains(c, "HttpOnly") || !strings.Contains(c, "SameSite=Strict") || strings.Contains(c, "Secure") {
		t.Errorf("cookie over plain http: %q", c)
	}
}

func TestSigninCookieIsSecureOverHTTPS(t *testing.T) {
	t.Parallel()
	hash, err := access.Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	h, err := New(t.Context(), config.Config{PasswordHash: hash}, t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	token := tokenOf.FindStringSubmatch(get(t, h, "/signin").Body.String())[1]
	raw, _ := json.Marshal(map[string]string{"token": token, "password": "open sesame"})
	r := httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/signin", strings.NewReader(string(raw)))
	r.Host = "overlook.example.com"
	r.Header.Set("Origin", "https://overlook.example.com")
	r.Header.Set("X-Forwarded-Proto", "https")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, r)
	if !strings.Contains(rec.Header().Get("Set-Cookie"), "Secure") {
		t.Errorf("cookie over https: %q", rec.Header().Get("Set-Cookie"))
	}
}

// With no password set there is no sign-in at all.
func TestNoSigninWithoutAPassword(t *testing.T) {
	t.Parallel()
	h, err := New(t.Context(), config.Config{}, t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	if rec := get(t, h, "/signin"); rec.Code != http.StatusNotFound {
		t.Errorf("/signin: %d", rec.Code)
	}
}

// Signing out asks as a control does: Overlook's own page, the owner signed
// in, the session's token. It clears the cookie and goes in the record.
func TestSignout(t *testing.T) {
	t.Parallel()
	s := newShop(t, nil)
	token := s.state(t, true).Token
	out := func(signed bool, token string, mod func(*http.Request)) *httptest.ResponseRecorder {
		return s.do(t, http.MethodPost, "/signout", signed, map[string]string{"token": token}, mod)
	}
	for _, c := range []struct {
		name string
		rec  *httptest.ResponseRecorder
		want int
	}{
		{"from another website", out(true, token, func(r *http.Request) { r.Header.Set("Origin", "https://evil.example.com") }), http.StatusForbidden},
		{"not signed in", out(false, token, nil), http.StatusUnauthorized},
		{"with another session's token", out(true, "nope", nil), http.StatusForbidden},
	} {
		if c.rec.Code != c.want {
			t.Errorf("%s: %d, want %d", c.name, c.rec.Code, c.want)
		}
	}
	rec := out(true, token, nil)
	if rec.Code != http.StatusNoContent {
		t.Fatalf("sign-out: %d", rec.Code)
	}
	if cs := rec.Result().Cookies(); len(cs) != 1 || cs[0].Name != access.Cookie || cs[0].MaxAge >= 0 {
		t.Errorf("the cookie is cleared: %+v", cs)
	}
	if e := s.lastRecord(t); e.Control != "signout" || e.Outcome != "done" || e.Who != "owner" {
		t.Errorf("the record: %+v", e)
	}
}

// The session key is in the memory, so a restart keeps the owner signed in
// (ADR 0023); a use of the page renews the cookie.
func TestARestartKeepsTheOwnerSignedIn(t *testing.T) {
	t.Parallel()
	hash, err := access.Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	dir := t.TempDir()
	start := func() http.Handler {
		h, err := New(t.Context(), config.Config{PasswordHash: hash}, dir)
		if err != nil {
			t.Fatal(err)
		}
		return h
	}
	first := start()
	page := get(t, first, "/signin")
	in := post(t, first, "https://overlook.example.com", map[string]string{"token": tokenOf.FindStringSubmatch(page.Body.String())[1], "password": "open sesame"})
	if in.Code != http.StatusNoContent {
		t.Fatalf("sign-in: %d", in.Code)
	}
	cookie := in.Result().Cookies()[0]
	signed := func(h http.Handler) (bool, *httptest.ResponseRecorder) {
		r := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/controls", nil)
		r.AddCookie(cookie)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, r)
		var st struct {
			Signed bool `json:"signed"`
		}
		if err := json.Unmarshal(rec.Body.Bytes(), &st); err != nil {
			t.Fatal(err)
		}
		return st.Signed, rec
	}
	ok, rec := signed(start())
	if !ok {
		t.Fatal("a restart signed the owner out")
	}
	if len(rec.Result().Cookies()) != 1 {
		t.Error("using the page renews the session's cookie")
	}
}
