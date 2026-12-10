package server

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"net/url"
	"time"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/memory"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// recordShown is how many lines of the record the record page in Settings reads.
// ponytail: the last 200, with no paging or filter; add them when a homelab's
// record outgrows one screen of reading.
const recordShown = 200

// line is one line of the record as the page draws it. Said is the page's
// words for how it ended, as JSON, which the page translates.
type line struct {
	At      time.Time       `json:"at"`
	Who     string          `json:"who"`
	Source  string          `json:"source,omitempty"`
	Control string          `json:"control"`
	Level   string          `json:"level,omitempty"`
	Thing   string          `json:"thing,omitempty"`
	Name    string          `json:"name,omitempty"`
	Outcome string          `json:"outcome"`
	Said    json.RawMessage `json:"said,omitempty"`
}

// settings serves what the pages of Settings need that the snapshot doesn't
// hold: where Overlook keeps its files, whether MCP, the password and the
// controls are on, the record, and the switch for lookups, which only the
// owner, signed in, can change (ADR 0023, ADR 0025). Nothing it says is a
// secret: no address of a source, no key and no hash, only whether a password
// is set. The memory is the only place the switch is kept, so without one,
// or without a password, the switch can't be turned and the page says so.
func settings(mux *http.ServeMux, g *access.Guard, m *memory.Memory, svc *control.Service, c config.Config, dir string) {
	mux.HandleFunc("GET /settings.json", func(w http.ResponseWriter, _ *http.Request) {
		out := struct {
			Version  string             `json:"version,omitempty"`
			Folder   string             `json:"folder"`
			MCP      bool               `json:"mcp"`
			Password bool               `json:"password"`
			Memory   map[string]any     `json:"memory"`
			Lookups  bool               `json:"lookups"`
			Controls []control.Declared `json:"controls"`
			Record   []line             `json:"record"`
		}{
			Version: snapshot.Version, Folder: dir, MCP: c.MCP, Password: g != nil,
			Memory:   map[string]any{"kept": m != nil, "clients": int(c.Memory.Clients() / (24 * time.Hour)), "readings": int(c.Memory.Readings() / (24 * time.Hour))},
			Controls: svc.Declared(), Record: []line{},
		}
		if m != nil {
			out.Memory["path"], out.Memory["size"], out.Lookups = m.Path(), m.Size(), m.Lookups()
			for _, e := range m.Entries(time.Now().Add(-c.Memory.Clients()), recordShown) {
				out.Record = append(out.Record, line{At: e.At, Who: e.Who, Source: e.Source, Control: e.Control, Level: e.Level, Thing: e.Thing, Name: e.Name, Outcome: e.Outcome, Said: json.RawMessage(e.Said)})
			}
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "no-store")
		if err := json.NewEncoder(w).Encode(out); err != nil {
			slog.Warn("sending the settings", "error", err)
		}
	})
	mux.HandleFunc("POST /lookups", func(w http.ResponseWriter, r *http.Request) {
		// Asked as a control is, and as a fact is: Overlook's own page, the
		// owner signed in, the session's token, and a password to sign in with,
		// since without one the Origin check alone doesn't stop a website that
		// points its own name at Overlook's address.
		if g == nil {
			http.Error(w, "set a password first", http.StatusForbidden)
			return
		}
		if origin, err := url.Parse(r.Header.Get("Origin")); err != nil || origin.Host != r.Host {
			http.Error(w, "only Overlook's own page may change a setting", http.StatusForbidden)
			return
		}
		var body struct {
			Token string `json:"token"`
			On    bool   `json:"on"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&body); err != nil {
			http.Error(w, "that isn't a setting", http.StatusBadRequest)
			return
		}
		if !g.Signed(r) {
			http.Error(w, "sign in first", http.StatusUnauthorized)
			return
		}
		if !g.CheckCSRF(r, body.Token) {
			http.Error(w, "that page has expired", http.StatusForbidden)
			return
		}
		if m == nil {
			http.Error(w, "Overlook has no memory to keep it in", http.StatusServiceUnavailable)
			return
		}
		value := "off"
		if body.On {
			value = "on"
		}
		// The record first: a change that can't be recorded isn't made.
		if _, err := m.Asked(memory.Entry{At: time.Now(), Who: access.Who(), Control: "lookups", Name: value, Outcome: "done"}); err != nil {
			slog.Warn("recording the lookups' switch", "error", err)
			http.Error(w, "Overlook couldn't keep that", http.StatusServiceUnavailable)
			return
		}
		if err := m.Set("lookups", value); err != nil {
			slog.Warn("keeping the lookups' switch", "error", err)
			http.Error(w, "Overlook couldn't keep that", http.StatusServiceUnavailable)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	})
}
