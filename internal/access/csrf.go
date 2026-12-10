package access

import (
	"crypto/subtle"
	"net/http"
)

// CSRF is the token a control's request must carry back: the session's own,
// signed with the guard's key, so that another website can't know it. It is
// empty for a request that isn't signed in.
func (g *Guard) CSRF(r *http.Request) string {
	if !g.Signed(r) {
		return ""
	}
	c, _ := r.Cookie(Cookie)
	return g.sign("csrf:" + c.Value)
}

// CheckCSRF says whether t is the token of the session r is in, compared in
// constant time.
func (g *Guard) CheckCSRF(r *http.Request, t string) bool {
	want := g.CSRF(r)
	return want != "" && subtle.ConstantTimeCompare([]byte(want), []byte(t)) == 1
}

// Who names the owner for the record. There are no accounts (ADR 0023), so it
// is always the owner.
// ponytail: a proxy's header will give the owner's own name when it is built.
func Who() string { return "owner" }
