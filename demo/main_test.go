package main

import (
	"bytes"
	"cmp"
	"encoding/json"
	"io/fs"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"reflect"
	"regexp"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/adapters/adaptertest"
	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/snapshot"
	"github.com/bnlqn/overlook/web"
)

// Each invented snapshot is the contract between the server and the page
// (ADR 0003): it is the server's shapes, with no field they lack, the page
// can draw every part of it, as it can every adapter's, and its states are
// those Go decides from its facts, which the page's tests read as they are
// (ADR 0017).
func TestSnapshot(t *testing.T) {
	t.Parallel()
	english, err := web.English()
	if err != nil {
		t.Fatal(err)
	}
	adapters, err := config.Adapters()
	if err != nil {
		t.Fatal(err)
	}
	for dir, invented := range homelabs {
		t.Run(cmp.Or(dir, "demo"), func(t *testing.T) {
			t.Parallel()
			dec := json.NewDecoder(bytes.NewReader(invented))
			dec.DisallowUnknownFields()
			var s snapshot.Snapshot
			if err := dec.Decode(&s); err != nil {
				t.Fatal(err)
			}
			// Its parts are every adapter's, so each in its own home area.
			for _, problem := range adaptertest.Problems(s.Parts, english) {
				t.Error(problem)
			}

			decided := snapshot.Decide(s)
			for i, c := range s.Checks {
				if c.State != decided.Checks[i].State {
					t.Errorf("%s is %q, but Go decides %q", c.Name, c.State, decided.Checks[i].State)
				}
			}
			for i, l := range slices.Concat(s.Apps, s.Tools) {
				if d := slices.Concat(decided.Apps, decided.Tools)[i]; l.State != d.State || l.Engine != d.Engine {
					t.Errorf("%s is %q in %q, but Go decides %q in %q", l.Name, l.State, l.Engine, d.State, d.Engine)
				}
			}
			// What the owner says is what Go makes of the config's facts and the
			// memory's, which each fact's origin tells apart.
			if bad := told(s); bad != "" {
				t.Error(bad)
			}
			have, _ := json.Marshal(s.Findings)
			want, _ := json.Marshal(snapshot.Findings(s))
			if !bytes.Equal(have, want) {
				t.Errorf("findings %s, but Go decides %s", have, want)
			}
			if !reflect.DeepEqual(s.Areas, decided.Areas) || s.Homelab != decided.Homelab {
				t.Errorf("areas %+v and homelab %+v, but Go decides %+v and %+v", s.Areas, s.Homelab, decided.Areas, decided.Homelab)
			}

			// Each source is what its adapter says it is, as the server
			// gives it: its home area, its kind and whether it gives stores
			// or backup runs, which the page asks by.
			for _, src := range s.Sources {
				i := slices.IndexFunc(adapters, func(a config.Adapter) bool { return a.Key == src.Adapter })
				if i < 0 {
					t.Errorf("%s: no adapter is %q", src.Name, src.Adapter)
					continue
				}
				if a := adapters[i]; src.Area != a.Area || src.Kind != a.Kind || src.Storage != a.Storage {
					t.Errorf("%s: area %q, kind %q, storage %t, but %s says %q, %q, %t", src.Name, src.Area, src.Kind, src.Storage, a.Key, a.Area, a.Kind, a.Storage)
				}
				// Its logo is its adapter's, which an area's page shows beside
				// its sections.
				if a := adapters[i]; src.Icon != a.Icon {
					t.Errorf("%s: icon %q, but %s says %q", src.Name, src.Icon, a.Key, a.Icon)
				}
			}

			// A check is there by its name, and in its engine when a link
			// names one.
			checks := map[string]bool{}
			for _, c := range s.Checks {
				checks[c.Name] = true
				checks[c.Source+"/"+c.Name] = true
			}
			for _, l := range append(s.Apps, s.Tools...) {
				check := l.Check
				if l.Engine != "" {
					check = l.Engine + "/" + l.Check
				}
				if l.Name == "" || !strings.HasPrefix(l.URL, "https://") || (l.Check != "" && !checks[check]) {
					t.Errorf("%s: needs a name, an https:// url, and a check that is there: %+v", l.Name, l)
				}
			}
			for _, c := range s.Chores {
				if _, err := time.Parse(time.DateOnly, c.From); c.Name == "" || (c.From != "" && err != nil) {
					t.Errorf("%s: needs a name, and a day if any: %+v", c.Name, c)
				}
			}
		})
	}
}

// The demo shows what every adapter adds to the page: each one's words, the
// check engine's checks and GitHub's updates, a problem in a degraded area, a
// source that didn't answer, and the apps, the tools and the chores.
func TestSnapshotShowsEverything(t *testing.T) {
	t.Parallel()
	var s snapshot.Snapshot
	if err := json.Unmarshal(invented, &s); err != nil {
		t.Fatal(err)
	}
	if len(s.Checks) == 0 || len(s.Updates) == 0 || len(s.Apps) == 0 || len(s.Tools) == 0 || len(s.Chores) == 0 {
		t.Error("no checks, updates, apps, tools or chores")
	}
	if !slices.ContainsFunc(s.Areas, func(a snapshot.Area) bool { return a.State == "degraded" }) {
		t.Error("no problem in an area that still works")
	}
	silent := false
	for _, src := range s.Sources {
		silent = silent || !src.Answered
	}
	if !silent {
		t.Error("no source that didn't answer")
	}

	names, err := fs.Glob(web.FS, "i18n/en/*.json")
	if err != nil {
		t.Fatal(err)
	}
	for _, name := range names {
		adapter := strings.TrimSuffix(path.Base(name), ".json")
		if adapter != "page" && !bytes.Contains(invented, []byte(`"key": "`+adapter+`.`)) {
			t.Errorf("nothing from %s", adapter)
		}
	}
}

func TestWrite(t *testing.T) {
	t.Parallel()
	out := t.TempDir()
	if err := write(out); err != nil {
		t.Fatal(err)
	}
	for _, page := range []string{
		"index.html", "timeline.html", "servers.html", "network.html", "storage.html", "apps.html", "security.html",
		"checks.html", "checks/unwatched.html", "checks/findings.html", "servers/guests.html", "servers/stacks.html", "network/clients.html",
		"small/index.html", "large/index.html", "large/servers.html", "large/servers/guests.html",
	} {
		html, err := os.ReadFile(filepath.Join(out, page))
		if err != nil || !bytes.Contains(html, []byte("<html data-demo ")) {
			t.Errorf("%s isn't marked as the demo's: %v", page, err)
		}
	}
	var words map[string]any
	raw, err := os.ReadFile(filepath.Join(out, "i18n/en.json"))
	if err != nil || json.Unmarshal(raw, &words) != nil || words["title"] != "Overlook" || words["pbs.backups"] != "Backups" {
		t.Errorf("the English table, the page's words and every adapter's: %v", err)
	}
	for _, file := range []string{
		"snapshot.json", "sources.json", "custom.css", "style.css", "js/shell.js", "icons/gatus.svg",
		"small/snapshot.json", "large/snapshot.json", "large/i18n/en.json", "large/icons/gatus.svg",
	} {
		if _, err := os.Stat(filepath.Join(out, file)); err != nil {
			t.Error(err)
		}
	}
}

// Every address the page links to, from every page, is a file on GitHub Pages,
// under any path prefix the site is served at: /servers, with a folder of
// lists beside it, is the folder's index.html, and a page's relative addresses
// go up by the depth of the address it was reached at.
func TestPagesLinksResolve(t *testing.T) {
	t.Parallel()
	out := t.TempDir()
	if err := write(out); err != nil {
		t.Fatal(err)
	}
	site := os.DirFS(out)
	targets := []string{""}
	for address := range web.Pages {
		targets = append(targets, address)
	}
	for dir := range homelabs {
		for _, from := range targets {
			// Where the browser ends up, after any redirect Pages gives.
			here := "/" + path.Join(dir, from)
			if from == "" {
				here = "/" + dir + "/"
				here = strings.Replace(here, "//", "/", 1)
			}
			file, redirect := pagesFile(site, here)
			if redirect != "" {
				here = redirect
				file, _ = pagesFile(site, here)
			}
			if file == "" {
				t.Errorf("%s isn't a file", here)
				continue
			}
			html, err := fs.ReadFile(site, file)
			if err != nil {
				t.Error(err)
				continue
			}
			base, err := url.Parse("http://pages.example.com" + here)
			if err != nil {
				t.Fatal(err)
			}
			// The page's static addresses, and the ones js/pages.js draws: each
			// page from the folders up to the root, which its address gives.
			var links []string
			for _, m := range regexp.MustCompile(`\b(?:href|src)="([^"#/:][^"]*)"`).FindAllSubmatch(html, -1) {
				links = append(links, string(m[1]))
			}
			up := strings.Repeat("../", strings.Count(strings.TrimPrefix(here, "/"+dir+"/"), "/"))
			if dir == "" {
				up = strings.Repeat("../", strings.Count(strings.TrimPrefix(here, "/"), "/"))
			}
			for _, to := range targets {
				links = append(links, cmp.Or(up+to, "./"))
			}
			for _, link := range links {
				ref, err := url.Parse(link)
				if err != nil {
					t.Fatal(err)
				}
				target := base.ResolveReference(ref).Path
				if f, r := pagesFile(site, target); f == "" && r == "" {
					t.Errorf("%s links to %s, which is %s, not a file", here, link, target)
				} else if r != "" {
					if f, _ := pagesFile(site, r); f == "" {
						t.Errorf("%s links to %s, which redirects to %s, not a file", here, link, r)
					}
				}
			}
		}
	}
}

// told says how what the snapshot carries of the owner's facts differs from
// what Go decides from them, or nothing. The facts are those its entries say,
// each from the config or from the memory, as From has it.
func told(s snapshot.Snapshot) string {
	config, facts := said(s)
	// A suggestion the owner ruled out is not in the snapshot, so rule none out.
	want := snapshot.Tell(snapshot.Decide(s), config, facts)
	byThing := func(a, b snapshot.Told) int { return strings.Compare(a.Thing, b.Thing) }
	slices.SortFunc(want.Told, byThing)
	got := slices.Clone(s.Told)
	slices.SortFunc(got, byThing)
	a, _ := json.Marshal([]any{got, s.People, s.Suggestions})
	b, _ := json.Marshal([]any{want.Told, want.People, want.Suggestions})
	if !bytes.Equal(a, b) {
		return "the owner's facts are " + string(a) + ", but Go decides " + string(b)
	}
	return ""
}
