package server

import (
	"encoding/json"
	"errors"
	"io/fs"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/memory"
	"github.com/bnlqn/overlook/web"
)

// signin serves the sign-in page and takes the owner's password (ADR 0023).
// The page carries a token that the password must come back with, and only
// the page itself may post: a website the owner visits can do neither, so it
// can't try passwords through their browser. The password is read from the
// body and goes nowhere but into the comparison: it is never logged, and
// never in the record, which holds each sign-in, and each wrong password
// that wasn't turned away by the wait, with no more than that it happened.
func signin(mux *http.ServeMux, g *access.Guard, m *memory.Memory) error {
	record := func(control, outcome string) {
		if m == nil {
			return
		}
		if _, err := m.Asked(memory.Entry{At: time.Now(), Who: access.Who(), Control: control, Outcome: outcome}); err != nil {
			slog.Warn("recording a sign-in", "error", err)
		}
	}
	page, err := fs.ReadFile(web.FS, "signin.html")
	if err != nil {
		return err
	}
	mux.HandleFunc("GET /signin", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		_, _ = w.Write([]byte(strings.Replace(string(page), `content=""`, `content="`+g.Token()+`"`, 1)))
	})
	mux.HandleFunc("POST /signin", func(w http.ResponseWriter, r *http.Request) {
		if !fromOwnPage(w, r, "only Overlook's own sign-in page may sign in") {
			return
		}
		var body struct {
			Token    string `json:"token"`
			Password string `json:"password"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&body); err != nil || !g.CheckToken(body.Token) {
			http.Error(w, "that page has expired", http.StatusForbidden)
			return
		}
		cookie, wait, err := g.Signin(body.Password)
		w.Header().Set("Retry-After", strconv.Itoa(int(wait/time.Second)+1))
		switch {
		case err == nil:
			w.Header().Del("Retry-After")
			cookie.Secure = access.Secure(r)
			http.SetCookie(w, cookie)
			record("signin", "done")
			w.WriteHeader(http.StatusNoContent)
		case errors.Is(err, access.ErrWait):
			http.Error(w, "wait", http.StatusTooManyRequests)
		default:
			record("signin", "refused")
			http.Error(w, "wrong", http.StatusUnauthorized)
		}
	})
	// Signing out is asked as a control is: Overlook's own page, the owner
	// signed in, the session's token. It goes in the record with the sign-ins.
	mux.HandleFunc("POST /signout", func(w http.ResponseWriter, r *http.Request) {
		if !fromOwnPage(w, r, "only Overlook's own page may sign out") || !signedIn(w, r, g) {
			return
		}
		var body struct {
			Token string `json:"token"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&body); err != nil {
			http.Error(w, "that isn't a sign-out", http.StatusBadRequest)
			return
		}
		if !fresh(w, r, g, body.Token) {
			return
		}
		// signedIn renewed the cookie; the one that clears it is the last word.
		w.Header().Del("Set-Cookie")
		g.Signout(w, r)
		record("signout", "done")
		w.WriteHeader(http.StatusNoContent)
	})
	return nil
}
