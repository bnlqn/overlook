package access

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

// The token against forged requests belongs to one session: another
// session's, another process's and none at all are refused.
func TestCSRF(t *testing.T) {
	t.Parallel()
	hash, err := Hash("open sesame")
	if err != nil {
		t.Fatal(err)
	}
	g := New(hash, nil)
	now := time.Date(2026, 12, 10, 9, 0, 0, 0, time.UTC)
	g.now = func() time.Time { return now }
	in := func() *http.Request {
		c, _, err := g.Signin("open sesame")
		if err != nil {
			t.Fatal(err)
		}
		r := httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/control", nil)
		r.AddCookie(c)
		return r
	}
	r := in()
	tok := g.CSRF(r)
	if tok == "" || !g.CheckCSRF(r, tok) {
		t.Fatal("a signed-in session's own token checks")
	}
	if g.CheckCSRF(r, "") || g.CheckCSRF(r, tok+"x") {
		t.Fatal("a token that isn't the session's is refused")
	}
	// A later sign-in is a session of its own, with a token of its own.
	now = now.Add(time.Second)
	if g.CheckCSRF(in(), tok) {
		t.Fatal("one session's token must not serve another")
	}
	if g.CSRF(httptest.NewRequestWithContext(t.Context(), http.MethodGet, "/", nil)) != "" {
		t.Fatal("no session, no token")
	}
	if g.CheckCSRF(httptest.NewRequestWithContext(t.Context(), http.MethodPost, "/", nil), tok) {
		t.Fatal("a request with no session has no token to check")
	}
}
