package server

import (
	"encoding/json"
	"errors"
	"io/fs"
	"log/slog"
	"net/http"
	"net/url"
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
	record := func(outcome string) {
		if m == nil {
			return
		}
		if _, err := m.Asked(memory.Entry{At: time.Now(), Who: access.Who(), Control: "signin", Outcome: outcome}); err != nil {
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
		if origin, err := url.Parse(r.Header.Get("Origin")); err != nil || origin.Host != r.Host {
			http.Error(w, "only Overlook's own sign-in page may sign in", http.StatusForbidden)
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
			// Secure over HTTPS, which a proxy that ends it says in this
			// header; a client that forges it only tightens its own cookie.
			cookie.Secure = r.TLS != nil || strings.EqualFold(r.Header.Get("X-Forwarded-Proto"), "https")
			http.SetCookie(w, cookie)
			record("done")
			w.WriteHeader(http.StatusNoContent)
		case errors.Is(err, access.ErrWait):
			http.Error(w, "wait", http.StatusTooManyRequests)
		default:
			record("refused")
			http.Error(w, "wrong", http.StatusUnauthorized)
		}
	})
	return nil
}
