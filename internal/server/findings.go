package server

import (
	"encoding/json"
	"fmt"
	"io/fs"
	"net/http"
	"regexp"
	"strings"

	"github.com/bnlqn/overlook/internal/snapshot"
	"github.com/bnlqn/overlook/web"
)

// findings answers the four addresses an engine runs as checks (ADR 0027),
// each 200 while all is well and 503 while it isn't. They read the snapshot
// and nothing else: Overlook runs no check and sends no alert, it only
// answers one.
//
// Each names what it found, as reading is open. Counts only, while reading
// needs the owner signed in, is for the step that adds `access: reading:`
// (ADR 0023), which doesn't exist yet.
func findings(mux *http.ServeMux, reader *snapshot.Reader, english map[string]any) {
	speak := translations(english)
	answer := func(kind string, arg func(*http.Request) string) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			a := arg(r)
			f, err := snapshot.Find(reader.Snapshot(), kind, a)
			if err != nil {
				status := http.StatusNotFound
				if kind == snapshot.Room {
					status = http.StatusBadRequest
				}
				http.Error(w, err.Error(), status)
				return
			}
			words, language := speak(r.Header.Get("Accept-Language"))
			w.Header().Set("Content-Type", "text/plain; charset=utf-8")
			w.Header().Set("Content-Language", language)
			w.Header().Set("Cache-Control", "no-store")
			status := http.StatusOK
			if f.Fails {
				status = http.StatusServiceUnavailable
			}
			w.WriteHeader(status)
			_, _ = w.Write([]byte(say(words, f.Says) + "\n"))
		}
	}
	query := func(name string) func(*http.Request) string {
		return func(r *http.Request) string { return r.URL.Query().Get(name) }
	}
	mux.HandleFunc("GET /checks/sources", answer(snapshot.Sources, query("source")))
	mux.HandleFunc("GET /checks/new-clients", answer(snapshot.NewClients, query("segment")))
	mux.HandleFunc("GET /checks/notices/{area}", answer(snapshot.Notices, func(r *http.Request) string { return r.PathValue("area") }))
	mux.HandleFunc("GET /checks/room", answer(snapshot.Room, func(r *http.Request) string {
		if d := r.URL.Query().Get("days"); d != "" {
			return d
		}
		return "14"
	}))
}

// slot is a {name} or {name:area} in a message.
var slot = regexp.MustCompile(`\{(\w+)(?::(\w+))?\}`)

// translations gives the words for a request's Accept-Language: the first
// language it lists that has a file in i18n/, over English, which fills each
// key that language lacks, and the code of the one chosen.
//
// ponytail: the list is read in order, not by its weights, which an engine
// that sends more than its own language never does.
func translations(english map[string]any) func(string) (map[string]any, string) {
	return func(header string) (map[string]any, string) {
		for _, part := range strings.Split(header, ",") {
			tag, _, _ := strings.Cut(strings.TrimSpace(part), ";")
			base, _, _ := strings.Cut(strings.ToLower(tag), "-")
			if base == "en" {
				return english, "en"
			}
			if !language.MatchString(base + ".json") {
				continue
			}
			raw, err := fs.ReadFile(web.FS, "i18n/"+base+".json")
			if err != nil {
				continue
			}
			var own map[string]any
			if json.Unmarshal(raw, &own) != nil {
				continue
			}
			words := make(map[string]any, len(english))
			for k, v := range english {
				words[k] = v
			}
			for k, v := range own {
				words[k] = v
			}
			return words, base
		}
		return english, "en"
	}
}

// say writes a message in words as plain text: its values as they are, and
// an area by its word. A finding's message is one string; where a translation gives plural forms, it takes `other`.
func say(words map[string]any, t snapshot.Text) string {
	entry, _ := words[t.Key].(string)
	if forms, ok := words[t.Key].(map[string]any); ok {
		entry, _ = forms["other"].(string)
	}
	if entry == "" {
		return t.Key
	}
	return slot.ReplaceAllStringFunc(entry, func(m string) string {
		g := slot.FindStringSubmatch(m)
		v := t.Args[g[1]]
		if g[2] == "area" {
			if w, ok := words["area."+fmt.Sprint(v)].(string); ok {
				return w
			}
		}
		return fmt.Sprint(v)
	})
}
