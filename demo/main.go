// Demo writes the demo: the page as static files, drawn from the invented
// snapshots beside this file instead of a server's, for GitHub Pages to serve.
// With -serve, it then serves them the way GitHub Pages does, to look at.
//
// Usage:
//
//	go run ./demo [-out _site] [-serve localhost:8000]
package main

import (
	"bytes"
	_ "embed"
	"encoding/json"
	"errors"
	"flag"
	"io"
	"io/fs"
	"log"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strings"
	"time"

	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/memory"
	"github.com/bnlqn/overlook/internal/server"
	"github.com/bnlqn/overlook/internal/snapshot"
	"github.com/bnlqn/overlook/web"
)

// invented is a snapshot as Overlook would read it from a homelab that
// doesn't exist, with every adapter's parts (ADR 0003).
//
//go:embed snapshot.json
var invented []byte

// The two other homelabs every change to the page is looked at with
// (CONTRIBUTING.md), in the shapes today's adapters give: a small one,
// Gatus and two apps, and a large one, at the most the page is made for.
var (
	//go:embed small.json
	small []byte
	//go:embed large.json
	large []byte
)

// homelabs are the demo's snapshots by the folder each is drawn in: its own
// at the root, the others at /small/ and /large/, with their areas' pages
// beside them, such as /large/servers.
var homelabs = map[string][]byte{"": invented, "small": small, "large": large}

func main() {
	out := flag.String("out", "_site", "the folder to write the demo to")
	serve := flag.String("serve", "", "an address to serve the demo on once it's written, such as localhost:8000")
	flag.Parse()
	if err := write(*out); err != nil {
		log.Fatal(err)
	}
	if *serve == "" {
		return
	}
	site := os.DirFS(*out)
	srv := &http.Server{
		Addr: *serve,
		// As on GitHub Pages (pagesFile).
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			file, redirect := pagesFile(site, r.URL.Path)
			if redirect != "" {
				// The request's own path with a slash, on a preview for the one
				// who ran it.
				http.Redirect(w, r, redirect, http.StatusMovedPermanently) //nolint:gosec // see above
				return
			}
			f, err := site.Open(file)
			if file == "" || err != nil {
				http.NotFound(w, r)
				return
			}
			defer func() { _ = f.Close() }()
			info, err := f.Stat()
			rs, ok := f.(io.ReadSeeker)
			if err != nil || !ok {
				http.NotFound(w, r)
				return
			}
			// Not http.ServeFile, which sends /index.html to its folder.
			http.ServeContent(w, r, file, info.ModTime(), rs)
		}),
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("the demo is at http://%s, the small and the large homelab at /small/ and /large/", *serve)
	log.Fatal(srv.ListenAndServe())
}

// pagesFile is the file GitHub Pages serves for a request, or the address it
// redirects to: a folder's address with a slash is its index.html, and with
// none is redirected to the one with; an address with no extension is its
// .html, unless a folder has the name, which takes it first. Both are empty
// for a 404.
func pagesFile(site fs.FS, request string) (file, redirect string) {
	name := strings.TrimPrefix(request, "/")
	exists := func(n string) bool {
		info, err := fs.Stat(site, n)
		return err == nil && !info.IsDir()
	}
	switch info, err := fs.Stat(site, name); {
	case name == "" || strings.HasSuffix(name, "/"):
		if exists(name + "index.html") {
			return name + "index.html", ""
		}
	case err == nil && info.IsDir():
		return "", request + "/"
	case exists(name):
		return name, ""
	case path.Ext(name) == "" && exists(name+".html"):
		return name + ".html", ""
	}
	return "", ""
}

// write puts each homelab in its folder of out.
func write(out string) error {
	for dir, snap := range homelabs {
		if err := draw(filepath.Join(out, dir), snap); err != nil {
			return err
		}
	}
	return nil
}

// hasLists is whether an address has pages beneath it, as a folder.
func hasLists(address string) bool {
	for other := range web.Pages {
		if strings.HasPrefix(other, address+"/") {
			return true
		}
	}
	return false
}

// draw puts in out what the server would serve, with snap as a file and every
// page marked as the demo's.
func draw(out string, snap []byte) error {
	put := func(name string, data []byte) error {
		file := filepath.Join(out, filepath.FromSlash(name))
		// A site anyone may read.
		if err := os.MkdirAll(filepath.Dir(file), 0o755); err != nil { //nolint:gosec // see above
			return err
		}
		return os.WriteFile(file, data, 0o644) //nolint:gosec // see above
	}
	err := fs.WalkDir(web.FS, ".", func(name string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		data, err := fs.ReadFile(web.FS, name)
		if err != nil {
			return err
		}
		if path.Ext(name) == ".html" {
			if data, err = demo(data); err != nil {
				return err
			}
		}
		return put(name, data)
	})
	if err != nil {
		return err
	}

	// Each page at its address, which GitHub Pages serves without its .html,
	// as the server does: servers/guests.html is /servers/guests. Its
	// addresses go up as far as its depth, so that it works under whatever
	// path the site is served at (ADR 0019 (Home Assistant)).
	for address := range web.Pages {
		html, err := web.Page(address)
		if err != nil {
			return err
		}
		if html, err = demo(html); err != nil {
			return err
		}
		if err := put(address+".html", html); err != nil {
			return err
		}
		// GitHub Pages sends /servers to /servers/ when a folder servers/
		// holds the area's lists, and serves that folder's index.html, so the
		// area is drawn there too, one folder deeper, as its address with the
		// slash needs.
		if !hasLists(address) {
			continue
		}
		if html, err = web.Page(address + "/"); err != nil {
			return err
		}
		if html, err = demo(html); err != nil {
			return err
		}
		if err := put(address+"/index.html", html); err != nil {
			return err
		}
	}

	english, err := web.English()
	if err != nil {
		return err
	}
	words, err := json.Marshal(english)
	if err != nil {
		return err
	}
	if err := put("i18n/en.json", words); err != nil {
		return err
	}
	if err := put("snapshot.json", snap); err != nil {
		return err
	}
	// What the server hands back at /things.yaml: the facts the memory holds.
	var s snapshot.Snapshot
	if err := json.Unmarshal(snap, &s); err != nil {
		return err
	}
	_, facts := said(s)
	handed, err := snapshot.HandYAML(facts)
	if err != nil {
		return err
	}
	if err := put("things.yaml", handed); err != nil {
		return err
	}
	// What the server says at /settings.json, invented as the snapshot is.
	settings, err := json.Marshal(settingsOf(s))
	if err != nil {
		return err
	}
	if err := put("settings.json", settings); err != nil {
		return err
	}
	// What the server says at /sources.json: no reading waits, and what each
	// adapter asks.
	adapters, err := config.Adapters()
	if err != nil {
		return err
	}
	sources, err := json.Marshal(map[string]any{"waiting": []string{}, "adapters": adapters})
	if err != nil {
		return err
	}
	if err := put("sources.json", sources); err != nil {
		return err
	}
	// The page links an owner's custom.css, and the demo has none.
	return put("custom.css", nil)
}

// demo marks a page as the demo's, which the page reads to draw snapshot.json
// as if it had just been read (web/js/shell.js).
func demo(page []byte) ([]byte, error) {
	marked := bytes.Replace(page, []byte("<html "), []byte("<html data-demo "), 1)
	if bytes.Equal(marked, page) {
		return nil, errors.New("a page without <html")
	}
	return marked, nil
}

// said splits what a snapshot says of the owner's facts into the config's and
// the memory's, by the origin each fact carries, as the server read them.
func said(s snapshot.Snapshot) ([]snapshot.Said, []memory.Fact) {
	var config []snapshot.Said
	var facts []memory.Fact
	for _, x := range s.Told {
		said := snapshot.Said{Thing: x.Thing}
		for fact, from := range x.From {
			value := map[string]string{"name": x.Name, "person": x.Person, "check": x.Check, "same": x.Same, "known": "1"}[fact]
			if from == "memory" {
				facts = append(facts, memory.Fact{Thing: x.Thing, Fact: fact, Value: value})
				continue
			}
			switch fact {
			case "name":
				said.Name = value
			case "person":
				said.Person = value
			case "check":
				said.Check = value
			case "same":
				said.Same = value
			case "known":
				said.Known = true
			}
		}
		config = append(config, said)
	}
	for _, p := range s.People {
		if p.From == "memory" {
			facts = append(facts, memory.Fact{Thing: "person/" + p.Name, Fact: "name", Value: p.Name})
		} else {
			config = append(config, snapshot.Said{Thing: "person/" + p.Name})
		}
	}
	return config, facts
}

// declared is what each adapter that declares controls declares, as its code
// does (ADR 0021), so the demo's Settings › Controls lists the real ones. The
// demo grants only Docker's, the way a homelab that has begun would, and its
// Proxmox VE has no write key, so Gaps shows a key that can only read.
// ponytail: copied by hand from the adapters; read them from the adapters if
// they ever export their lists.
var declared = map[string][]struct{ id, level, kind string }{
	"docker":  {{"restart", "disruptive", "guest"}},
	"proxmox": {{"start", "gentle", "guest"}, {"shutdown", "stopping", "guest"}},
	"unifi":   {{"block", "stopping", "client"}, {"unblock", "gentle", "client"}, {"reconnect", "disruptive", "client"}},
	"adguard": {{"pause", "gentle", "resolver"}, {"resume", "gentle", "resolver"}},
	"pihole":  {{"pause", "gentle", "resolver"}, {"resume", "gentle", "resolver"}},
	"seerr":   {{"approve", "gentle", "request"}},
}

// settingsOf is what the server would say at /settings.json of a homelab like
// this one: no password, no MCP, the memory it has, the controls its adapters declare,
// the gaps the server would find in them, and a record of a few invented lines.
func settingsOf(s snapshot.Snapshot) map[string]any {
	controls := []control.Declared{}
	for _, x := range s.Sources {
		for _, c := range declared[x.Adapter] {
			controls = append(controls, control.Declared{Source: x.Name, Adapter: x.Adapter, ID: c.id, Level: c.level, Kind: c.kind, Granted: x.Adapter == "docker", Write: x.Adapter != "proxmox"})
		}
	}
	record := []map[string]any{}
	if s.Memory.Kept {
		at := func(ago time.Duration) time.Time { return s.At.Add(-ago) }
		record = []map[string]any{
			{"at": at(26 * time.Minute), "who": "owner", "control": "lookups", "name": map[bool]string{true: "on", false: "off"}[s.Lookups], "outcome": "done"},
			{"at": at(3 * time.Hour), "who": "owner", "control": "signin", "outcome": "refused"},
			{"at": at(3*time.Hour + time.Minute), "who": "owner", "control": "signin", "outcome": "done"},
		}
		if i := slices.IndexFunc(controls, func(c control.Declared) bool { return c.ID == "restart" }); i >= 0 {
			record = append(record, map[string]any{"at": at(30 * time.Hour), "who": "owner", "source": controls[i].Source, "control": "restart", "level": "disruptive", "thing": "bazarr", "name": "bazarr", "outcome": "done", "said": map[string]any{"key": "control.event.done", "args": map[string]any{"name": "bazarr"}}})
		}
	}
	memory := map[string]any{"kept": s.Memory.Kept, "clients": 90, "readings": 30}
	if s.Memory.Kept {
		memory["path"], memory["size"] = "/config/overlook.db", 1_310_720
	}
	return map[string]any{
		"folder": "/config", "mcp": false, "password": false, "memory": memory, "lookups": s.Lookups,
		"controls": controls, "record": record, "gaps": append(server.Gaps(false, controls, s.Sources), server.OwnGaps(s.Memory.Why, false)...),
	}
}
