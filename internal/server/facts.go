package server

import (
	"encoding/json"
	"log/slog"
	"net/http"
	"net/url"
	"slices"
	"strings"
	"unicode"

	"go.yaml.in/yaml/v3"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/memory"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// facts serves the owner's facts about things (ADR 0028): the page sets one
// with a POST to /facts, and asks for them all as the config's `things:` at
// /things.yaml, to keep in git and put back. A fact in the config can't be
// changed here, since the config wins.
//
// Setting a fact changes only the memory, never a source, so it is not a
// control (ADR 0021). Where the owner can sign in, it still asks for them, as
// a control does, with the page's token; where nobody can, it asks only that
// the page is Overlook's own (the Origin check), as the setup page's try does.
//
// ponytail: with no sign-in, a website the owner visits through a name that
// points at Overlook's address (DNS rebinding) could set a name or mark a
// client known; the setup code is what stops that for the setup page, and
// there is no such code here. Set a password, which makes this need the owner
// signed in, to close it.
func facts(mux *http.ServeMux, g *access.Guard, reader *snapshot.Reader, m *memory.Memory) {
	mux.HandleFunc("GET /things.yaml", func(w http.ResponseWriter, _ *http.Request) {
		var held []memory.Fact
		if m != nil {
			held = m.Facts()
		}
		out, err := yaml.Marshal(struct {
			Things []snapshot.Said `yaml:"things"`
		}{Things: append([]snapshot.Said{}, snapshot.Hand(held)...)})
		if err != nil {
			slog.Warn("handing back the owner's facts", "error", err)
			http.Error(w, "Overlook couldn't write them", http.StatusInternalServerError)
			return
		}
		w.Header().Set("Content-Type", "text/yaml; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		_, _ = w.Write(out)
	})
	mux.HandleFunc("POST /facts", func(w http.ResponseWriter, r *http.Request) {
		if origin, err := url.Parse(r.Header.Get("Origin")); err != nil || origin.Host != r.Host {
			http.Error(w, "only Overlook's own page may set a fact", http.StatusForbidden)
			return
		}
		var body struct {
			Token string `json:"token"`
			Op    string `json:"op"`
			Thing string `json:"thing"`
			Fact  string `json:"fact"`
			Value string `json:"value"`
		}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&body); err != nil {
			http.Error(w, "that isn't a fact", http.StatusBadRequest)
			return
		}
		if g != nil {
			if !g.Signed(r) {
				http.Error(w, "sign in first", http.StatusUnauthorized)
				return
			}
			if !g.CheckCSRF(r, body.Token) {
				http.Error(w, "that page has expired", http.StatusForbidden)
				return
			}
		}
		if m == nil {
			http.Error(w, "Overlook has no memory to keep it in", http.StatusServiceUnavailable)
			return
		}
		if msg := wrong(body.Op, body.Thing, body.Fact, body.Value); msg != "" {
			http.Error(w, msg, http.StatusBadRequest)
			return
		}
		if reader.Owns(body.Thing, body.Fact) {
			http.Error(w, "the config says that, and the config wins", http.StatusConflict)
			return
		}
		if err := apply(m, body.Op, body.Thing, body.Fact, body.Value); err != nil {
			slog.Warn("keeping a fact", "error", err)
			http.Error(w, "Overlook couldn't keep that", http.StatusServiceUnavailable)
			return
		}
		reader.Refresh()
		w.WriteHeader(http.StatusNoContent)
	})
}

// one is the facts a thing has one of; "not" has many.
var one = []string{"name", "known", "person", "check", "same"}

// wrong says why a fact isn't one Overlook keeps, or nothing.
func wrong(op, thing, fact, value string) string {
	if !slices.Contains([]string{"say", "add", "forget"}, op) || (op == "add") != (fact == "not") {
		return "that isn't something to do with a fact"
	}
	if !slices.Contains(one, fact) && fact != "not" {
		return "that isn't a fact Overlook keeps"
	}
	if _, err := config.Address(thing); err != nil {
		return err.Error()
	}
	if strings.HasPrefix(thing, "person/") && fact != "name" {
		return "a person is only named"
	}
	if len(value) > 200 || strings.ContainsFunc(value, unicode.IsControl) {
		return "that value is too long, or holds a control character"
	}
	if op != "forget" && value == "" {
		return "that fact has no value"
	}
	if fact == "same" || fact == "not" {
		if a, err := config.Address(value); err != nil || strings.HasPrefix(a, "person/") {
			return "that isn't the address of a thing"
		}
	}
	return ""
}

// apply does op on the memory, and, where a person is forgotten, takes them
// from every thing that belonged to them.
func apply(m *memory.Memory, op, thing, fact, value string) error {
	switch op {
	case "say":
		return m.Say(thing, fact, value)
	case "add":
		return m.Add(thing, fact, value)
	}
	if err := m.Forget(thing, fact, value); err != nil {
		return err
	}
	if name, ok := strings.CutPrefix(thing, "person/"); ok {
		for _, f := range m.Facts() {
			if f.Fact == "person" && f.Value == name {
				if err := m.Forget(f.Thing, "person", ""); err != nil {
					return err
				}
			}
		}
	}
	return nil
}
