package access

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"
)

func TestHashVerifies(t *testing.T) {
	t.Parallel()
	hash, err := Hash("correct horse")
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(hash, "correct") || strings.ContainsAny(hash, "$ \"'#") {
		t.Fatalf("hash %q leaks the password or isn't safe in a .env", hash)
	}
	if !Verify(hash, "correct horse") || Verify(hash, "correct horse ") || Verify(hash, "") {
		t.Fatal("only the right password verifies")
	}
	again, err := Hash("correct horse")
	if err != nil {
		t.Fatal(err)
	}
	if again == hash {
		t.Fatal("two hashes of one password share a salt")
	}
}

func TestCheckRefusesAHashThatIsNotOne(t *testing.T) {
	t.Parallel()
	for _, bad := range []string{"", "hunter2", "pbkdf2-sha256:0:AAAA:AAAA", "pbkdf2-sha256:600000:!!:!!", "pbkdf2-sha256:99999999:AAAA:AAAA"} {
		if Check(bad) == nil {
			t.Errorf("Check(%q) accepted it", bad)
		}
	}
	hash, err := Hash("x")
	if err != nil {
		t.Fatal(err)
	}
	if err := Check(hash); err != nil {
		t.Fatal(err)
	}
}

func TestSignin(t *testing.T) {
	t.Parallel()
	hash, err := Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 10, 9, 0, 0, 0, time.UTC)
	g := New(hash, nil)
	g.now = func() time.Time { return now }

	// A wrong password waits longer each time, and a right one in the wait is refused too.
	_, wait, err := g.Signin("nope")
	if !errors.Is(err, ErrWrong) || wait <= 0 {
		t.Fatalf("wrong password: %v, wait %v", err, wait)
	}
	if _, w, err := g.Signin("open sesame"); !errors.Is(err, ErrWait) || w <= 0 {
		t.Fatal("a try inside the wait is refused")
	}
	now = now.Add(time.Minute)
	_, w2, _ := g.Signin("nope")
	if w2 <= wait {
		t.Fatalf("the wait should grow: %v then %v", wait, w2)
	}
	now = now.Add(time.Hour)
	cookie, _, err := g.Signin("open sesame")
	if err != nil {
		t.Fatal("the right password signs in")
	}

	r := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/", nil)
	if g.Signed(r) {
		t.Fatal("no cookie, no sign-in")
	}
	r.AddCookie(cookie)
	if !g.Signed(r) {
		t.Fatal("the cookie signs in")
	}
	if !cookie.HttpOnly || cookie.SameSite != http.SameSiteStrictMode {
		t.Fatal("cookie must be HttpOnly and SameSite=Strict")
	}
	// A cookie signed with another key is nobody's.
	other := New(hash, nil)
	r2 := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/", nil)
	c2, _, _ := other.Signin("open sesame")
	r2.AddCookie(c2)
	if g.Signed(r2) {
		t.Fatal("another process's cookie must not sign in")
	}
	now = now.Add(13 * time.Hour)
	if g.Signed(r) {
		t.Fatal("a session ends after 12 hours")
	}
}

func TestToken(t *testing.T) {
	t.Parallel()
	g := New("", nil)
	tok := g.Token()
	if !g.CheckToken(tok) || g.CheckToken("") || g.CheckToken(tok+"x") || g.CheckToken("a.b.c") {
		t.Fatal("only a token this guard made checks")
	}
	if New("", nil).CheckToken(tok) {
		t.Fatal("another guard's token must not check")
	}
}

// A key the memory keeps lets a restart keep the owner signed in; a changed
// password, which is a new hash, signs everyone out.
func TestSessionKeyKept(t *testing.T) {
	t.Parallel()
	hash, err := Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	key := []byte("a key the memory kept, 32 bytes!")
	cookie, _, err := New(hash, key).Signin("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	r := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/", nil)
	r.AddCookie(cookie)
	if !New(hash, key).Signed(r) {
		t.Fatal("a restart with the same key and password keeps the owner signed in")
	}
	newHash, err := Hash("another")
	if err != nil {
		t.Fatal(err)
	}
	if New(newHash, key).Signed(r) {
		t.Fatal("a new password ends every session")
	}
	if New(hash, nil).Signed(r) {
		t.Fatal("a guard with no kept key has a key of its own")
	}
}

// A session ends after 12 hours without use (docs/screens/settings.md), not
// 12 hours after signing in: using it renews it, and its token stays.
func TestSessionSlides(t *testing.T) {
	t.Parallel()
	hash, err := Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	now := time.Date(2026, 12, 10, 9, 0, 0, 0, time.UTC)
	g := New(hash, nil)
	g.now = func() time.Time { return now }
	cookie, _, err := g.Signin("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	req := func(c *http.Cookie) *http.Request {
		r := httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/", nil)
		r.AddCookie(c)
		return r
	}
	token := g.CSRF(req(cookie))
	for range 3 {
		now = now.Add(11 * time.Hour)
		w := httptest.NewRecorder()
		r := req(cookie)
		if !g.Signed(r) {
			t.Fatal("11 hours after the last use is still signed in")
		}
		g.Touch(w, r)
		got := w.Result().Cookies()
		if len(got) != 1 {
			t.Fatalf("a used session is given a renewed cookie, got %d", len(got))
		}
		cookie = got[0]
		if !g.CheckCSRF(req(cookie), token) {
			t.Fatal("renewing keeps the session's token")
		}
	}
	now = now.Add(13 * time.Hour)
	if g.Signed(req(cookie)) {
		t.Fatal("13 hours without use ends the session")
	}
	w := httptest.NewRecorder()
	g.Touch(w, req(cookie))
	if len(w.Result().Cookies()) != 0 {
		t.Fatal("a session that has ended is not renewed")
	}
}

func TestSignout(t *testing.T) {
	t.Parallel()
	w := httptest.NewRecorder()
	New("", nil).Signout(w, httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/signout", nil))
	c := w.Result().Cookies()
	if len(c) != 1 || c[0].Name != Cookie || c[0].MaxAge >= 0 || c[0].Value != "" {
		t.Fatalf("sign-out clears the cookie: %+v", c)
	}
}
