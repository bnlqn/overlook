// Package web is the page, embedded in the binary (ADR 0003): plain HTML,
// CSS and JavaScript modules, drawn from the snapshot, with no build.
package web

import (
	"embed"
	"encoding/json"
	"fmt"
	"io/fs"
	"path"
	"regexp"
	"strings"
)

//go:embed *.html icon.svg sprite.svg apple-touch-icon.png manifest.json tokens.css style.css js i18n icons fonts
var files embed.FS

// FS holds the page's files, as served.
var FS fs.FS = files

// Pages are the page's own addresses, each with the file that draws it
// (docs/screens/README.md, section 6). An area's page and its lists are one
// file, which js/area.js draws for the address it is at. The overview, at /,
// is index.html, which the file server gives.
var Pages = map[string]string{
	"chores":   "chores.html",
	"timeline": "timeline.html",

	"servers":        "area.html",
	"servers/hosts":  "area.html",
	"servers/guests": "area.html",
	"servers/stacks": "area.html",

	"network":          "area.html",
	"network/map":      "area.html",
	"network/clients":  "area.html",
	"network/devices":  "area.html",
	"network/ports":    "area.html",
	"network/wifi":     "area.html",
	"network/segments": "area.html",
	"network/dns":      "area.html",

	"storage":         "area.html",
	"storage/stores":  "area.html",
	"storage/backups": "area.html",
	"storage/runs":    "area.html",
	"storage/sync":    "area.html",

	"apps": "area.html",

	"security":              "area.html",
	"security/ways-in":      "area.html",
	"security/certificates": "area.html",

	"people": "people.html",

	// Sources, and the parts of Settings: the ones that are read are drawn by
	// setting.html, Ties, which the owner works on, by settings.html.
	"sources":           "setting.html",
	"settings":          "setting.html",
	"settings/gaps":     "setting.html",
	"settings/ties":     "settings.html",
	"settings/lookups":  "setting.html",
	"settings/controls": "setting.html",
	"settings/access":   "setting.html",
	"settings/record":   "setting.html",
	"settings/about":    "setting.html",

	"checks":           "checks.html",
	"checks/unwatched": "checks.html",
	"checks/findings":  "checks.html",
}

// anAddress is an address in a page's attributes that is relative to it: not
// a fragment, a path from the root or a scheme's.
var anAddress = regexp.MustCompile(`\b(href|src)="([^"#/:][^"]*)"`)

// Page is the file for one of Pages' addresses as that address needs it: the
// files are written for a page at the root, and a page at servers/guests is
// in a folder of its own, so each of its addresses goes up one folder for
// each step of its own. The page's addresses stay relative, and so work under
// any path a proxy gives it, as Home Assistant's ingress does (ADR 0019 (Home Assistant)).
func Page(address string) ([]byte, error) {
	// An address with a slash after it is the same page, drawn as a folder's
	// index.html, which is one folder deeper than the page without it.
	name, ok := Pages[strings.TrimSuffix(address, "/")]
	if !ok {
		return nil, fmt.Errorf("no page at %q", address)
	}
	html, err := fs.ReadFile(files, name)
	if err != nil {
		return nil, err
	}
	up := strings.Repeat("../", strings.Count(address, "/"))
	return anAddress.ReplaceAll(html, []byte(`$1="`+up+`$2"`)), nil
}

// English is the page's English words and every adapter's (ADR 0006): one
// table from the files in i18n/en/, each adapter's in its own file. A key in
// two files is an error.
func English() (map[string]any, error) {
	return english(files)
}

func english(fsys fs.FS) (map[string]any, error) {
	names, err := fs.Glob(fsys, "i18n/en/*.json")
	if err != nil {
		return nil, err
	}
	table := map[string]any{}
	from := map[string]string{}
	for _, name := range names {
		raw, err := fs.ReadFile(fsys, name)
		if err != nil {
			return nil, err
		}
		var words map[string]any
		if err := json.Unmarshal(raw, &words); err != nil {
			return nil, fmt.Errorf("%s: %w", name, err)
		}
		for key, entry := range words {
			if other, ok := from[key]; ok {
				return nil, fmt.Errorf("%s is in both %s and %s", key, path.Base(other), path.Base(name))
			}
			table[key], from[key] = entry, name
		}
	}
	return table, nil
}
