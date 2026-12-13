package server

import (
	"net/http"
	"net/url"

	"github.com/bnlqn/overlook/internal/access"
)

// The steps every request that changes anything takes before it is read, in
// the order each handler needs them: Overlook's own page, the owner signed in,
// the session's token. One place says what each is, so that a change to the
// rule, such as accepting a proxy's own host, is made once. Each answers the
// request itself when it refuses, and says whether to go on.

// fromOwnPage refuses, with why, a request that doesn't come from Overlook's
// own page: its Origin must be the host it was sent to. Without one it is
// refused, as a website's forged request is.
func fromOwnPage(w http.ResponseWriter, r *http.Request, why string) bool {
	if origin, err := url.Parse(r.Header.Get("Origin")); err != nil || origin.Host != r.Host {
		http.Error(w, why, http.StatusForbidden)
		return false
	}
	return true
}

// signedIn refuses a request from anyone but the owner, signed in, and renews
// the session of one that is, since a session lasts while it is used. A guard
// that is nil is no password set: nobody can be signed in.
func signedIn(w http.ResponseWriter, r *http.Request, g *access.Guard) bool {
	if g == nil || !g.Signed(r) {
		http.Error(w, "sign in first", http.StatusUnauthorized)
		return false
	}
	g.Touch(w, r)
	return true
}

// fresh refuses a request that doesn't carry the token of the session it is
// in, which a page of another website can't know.
func fresh(w http.ResponseWriter, r *http.Request, g *access.Guard, token string) bool {
	if !g.CheckCSRF(r, token) {
		http.Error(w, "that page has expired", http.StatusForbidden)
		return false
	}
	return true
}
