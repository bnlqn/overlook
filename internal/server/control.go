package server

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/url"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/control"
)

// controls serves what the page needs to draw controls, and takes the owner's
// asking for one (ADR 0021). Reading what is offered is open, as reading is;
// asking is a POST that only Overlook's own page may make, from the owner
// signed in (ADR 0023), carrying the token of that session, so that a website
// the owner visits can neither ask nor learn the token. A request that
// doesn't pass is refused before anything reaches a source; one that passes
// and is refused by the service is recorded.
func controls(mux *http.ServeMux, g *access.Guard, svc *control.Service) {
	mux.HandleFunc("GET /controls", func(w http.ResponseWriter, r *http.Request) {
		out := struct {
			// Password says the owner can sign in, so that a control can show
			// "Sign in" where the owner isn't.
			Password bool             `json:"password"`
			Signed   bool             `json:"signed"`
			Token    string           `json:"token,omitempty"`
			Offers   []control.Offer  `json:"offers"`
			Running  []control.Run    `json:"running"`
			Finished []control.Result `json:"finished"`
		}{Password: g != nil, Offers: svc.Offered(), Running: svc.Running(), Finished: svc.Finished()}
		if g != nil {
			out.Signed, out.Token = g.Signed(r), g.CSRF(r)
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		if err := json.NewEncoder(w).Encode(out); err != nil {
			slog.Warn("sending the controls", "error", err)
		}
	})
	mux.HandleFunc("POST /control", func(w http.ResponseWriter, r *http.Request) {
		if origin, err := url.Parse(r.Header.Get("Origin")); err != nil || origin.Host != r.Host {
			http.Error(w, "only Overlook's own page may ask for a control", http.StatusForbidden)
			return
		}
		if g == nil || !g.Signed(r) {
			http.Error(w, "sign in first", http.StatusUnauthorized)
			return
		}
		var body struct {
			Token     string `json:"token"`
			Source    string `json:"source"`
			Control   string `json:"control"`
			Thing     string `json:"thing"`
			Name      string `json:"name"`
			Confirmed bool   `json:"confirmed"`
			Typed     string `json:"typed"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&body); err != nil {
			http.Error(w, "that isn't a control's request", http.StatusBadRequest)
			return
		}
		if !g.CheckCSRF(r, body.Token) {
			http.Error(w, "that page has expired", http.StatusForbidden)
			return
		}
		id, err := svc.Run(control.Request{
			Source: body.Source, Control: body.Control, Thing: body.Thing, Name: body.Name,
			Confirmed: body.Confirmed, Typed: body.Typed, Who: access.Who(),
		})
		switch {
		case err == nil:
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusAccepted)
			_ = json.NewEncoder(w).Encode(map[string]int64{"id": id})
		case errors.Is(err, control.ErrNotOffered):
			http.Error(w, err.Error(), http.StatusForbidden)
		case errors.Is(err, control.ErrUnconfirmed):
			http.Error(w, err.Error(), http.StatusUnprocessableEntity)
		case errors.Is(err, control.ErrBusy):
			http.Error(w, err.Error(), http.StatusConflict)
		default:
			slog.Warn("taking a control", "error", err)
			http.Error(w, "Overlook couldn't take that", http.StatusServiceUnavailable)
		}
	})
}
