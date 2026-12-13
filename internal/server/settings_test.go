package server

import (
	"encoding/json"
	"net/http"
	"slices"
	"strings"
	"testing"
	"time"

	"go.yaml.in/yaml/v3"

	"github.com/bnlqn/overlook/internal/access"
	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/memory"
	"github.com/bnlqn/overlook/internal/snapshot"
)

func TestLookupsAreTurnedOnByTheOwnerSignedIn(t *testing.T) {
	t.Parallel()
	o := newOwner(t, true)
	on := func() map[string]any { return map[string]any{"on": true} }
	if rec := o.to(t, "/lookups", map[string]any{"on": true, "token": "wrong"}, func(r *http.Request) { r.AddCookie(o.cookie) }); rec.Code != http.StatusForbidden {
		t.Errorf("a wrong token: %d", rec.Code)
	}
	if rec := o.to(t, "/lookups", map[string]any{"on": true, "token": o.token}, nil); rec.Code != http.StatusUnauthorized {
		t.Errorf("not signed in: %d", rec.Code)
	}
	if rec := o.to(t, "/lookups", on(), func(r *http.Request) { r.Header.Set("Origin", "https://elsewhere.example.com") }); rec.Code != http.StatusForbidden {
		t.Errorf("another site: %d", rec.Code)
	}
	if o.mem.Lookups() {
		t.Fatal("a refused request turned lookups on")
	}
	if rec := o.to(t, "/lookups", on(), nil); rec.Code != http.StatusNoContent {
		t.Fatalf("signed in: %d %s", rec.Code, rec.Body)
	}
	if !o.mem.Lookups() {
		t.Error("lookups are not on")
	}
	// The change is in the record, after the sign-in, with no more than that it was made.
	got := o.mem.Entries(time.Now().Add(-time.Hour), 10)
	if len(got) != 2 || got[0].Control != "lookups" || got[0].Name != "on" || got[0].Outcome != "done" {
		t.Errorf("record %+v", got)
	}
	var out struct {
		Lookups  bool `json:"lookups"`
		Password bool `json:"password"`
		Record   []struct{ Control string }
	}
	if err := json.Unmarshal(get(t, o.h, "/settings.json").Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	if !out.Lookups || !out.Password || len(out.Record) != 2 || out.Record[0].Control != "lookups" {
		t.Errorf("settings %+v", out)
	}
}

func TestLookupsStayOffWithNoPassword(t *testing.T) {
	t.Parallel()
	o := newOwner(t, false)
	rec := o.to(t, "/lookups", map[string]any{"on": true}, nil)
	if rec.Code != http.StatusForbidden {
		t.Errorf("%d %q", rec.Code, rec.Body)
	}
	if o.mem.Lookups() || len(o.mem.Entries(time.Now().Add(-time.Hour), 10)) != 0 {
		t.Error("something was kept")
	}
	body := get(t, o.h, "/settings.json").Body.String()
	if !strings.Contains(body, `"password":false`) || !strings.Contains(body, `"lookups":false`) {
		t.Errorf("settings %s", body)
	}
}

func TestSettingsNeverHoldASecret(t *testing.T) {
	t.Parallel()
	o := newOwner(t, true)
	if _, err := o.mem.Asked(memory.Entry{At: time.Now(), Who: "owner", Control: "signin", Outcome: "refused"}); err != nil {
		t.Fatal(err)
	}
	body := get(t, o.h, "/settings.json").Body.String()
	for _, secret := range []string{"pbkdf2", "open sesame", "overlook_session"} {
		if strings.Contains(body, secret) {
			t.Errorf("settings say %q", secret)
		}
	}
	if !strings.Contains(body, `"control":"signin"`) {
		t.Errorf("the sign-in is not in the record: %s", body)
	}
}

// gapsOf is the gaps settings.json answers, and its whole body, for an
// Overlook with config c, a password when signIn, targets, no memory, and
// what else the gaps are worked out from.
func gapsOf(t *testing.T, signIn bool, c config.Config, targets []control.Target, from gapsFrom) ([]gapJSON, string) {
	t.Helper()
	var g *access.Guard
	if signIn {
		hash, err := access.Hash("open sesame")
		if err != nil {
			t.Fatal(err)
		}
		g = access.New(hash, nil)
	}
	mux := http.NewServeMux()
	settings(mux, g, nil, control.New(t.Context(), targets, nil), c, "/etc/overlook", from)
	body := get(t, mux, "/settings.json").Body.String()
	var out struct {
		Gaps []gapJSON `json:"gaps"`
	}
	if err := json.Unmarshal([]byte(body), &out); err != nil {
		t.Fatal(err)
	}
	return out.Gaps, body
}

// gapJSON is a gap as the page reads it.
type gapJSON struct {
	Kind, Source, Lines, Error string
	Say, How                   snapshot.Text
	Controls                   []string
}

// target is a source named name that takes a restart and a stop, granted as given.
func target(name string, grant control.Grant) control.Target {
	return control.Target{Source: name, Adapter: "fixture", Grant: grant, Src: fetch.Source{
		URL: "http://fixture.example.com", Write: http.Header{"X-Key": {"PROXMOX_WRITE_SECRET-value"}},
		Controls: []fetch.Control{
			{ID: "restart", Level: fetch.Disruptive, Method: "POST", Path: "/{thing}/restart", Kind: "guest"},
			{ID: "stop", Level: fetch.Stopping, Method: "POST", Path: "/{thing}/stop", Kind: "guest"},
		},
	}}
}

// A gap for no password, one for each source with no control granted, and
// none from a config that lacks neither.
func TestSettingsAnswerTheGaps(t *testing.T) {
	t.Parallel()
	if gaps, _ := gapsOf(t, true, config.Config{MCP: true}, []control.Target{target("Granted", control.Grant{"restart"})}, gapsFrom{}); len(gaps) != 0 {
		t.Errorf("nothing lacking: %+v", gaps)
	}
	gaps, _ := gapsOf(t, false, config.Config{MCP: true}, []control.Target{target("Shop", nil), target("Granted", control.Grant{"disruptive"}), target("Hall", nil)}, gapsFrom{})
	var got []string
	for _, g := range gaps {
		got = append(got, g.Kind+":"+g.Source)
		if g.Say.Key == "" || g.How.Key == "" || g.Lines == "" {
			t.Errorf("a gap without its words or lines: %+v", g)
		}
	}
	if want := []string{"password:", "controls:Shop", "controls:Hall"}; !slices.Equal(got, want) {
		t.Errorf("gaps %v, want %v", got, want)
	}
}

// A grant's lines are YAML that grant the source's declared levels, its words
// name the place under the source, and it names the controls it grants.
func TestAGrantsLinesNameTheLevels(t *testing.T) {
	t.Parallel()
	gaps, _ := gapsOf(t, true, config.Config{MCP: true}, []control.Target{target("Shop", nil)}, gapsFrom{})
	if len(gaps) != 1 {
		t.Fatalf("gaps %+v", gaps)
	}
	var grant struct {
		Control []string `yaml:"control"`
	}
	if err := yaml.Unmarshal([]byte(gaps[0].Lines), &grant); err != nil {
		t.Fatalf("lines %q: %v", gaps[0].Lines, err)
	}
	if !slices.Equal(grant.Control, []string{"disruptive", "stopping"}) {
		t.Errorf("grant %v from %q", grant.Control, gaps[0].Lines)
	}
	if gaps[0].How.Args["in"] != "sources: fixture:" || !slices.Equal(gaps[0].Controls, []string{"restart", "stop"}) {
		t.Errorf("its place and controls: %+v", gaps[0])
	}
}

// No gap carries a key, a hash or a password: only the names of the
// variables that hold them.
func TestGapsNeverHoldASecret(t *testing.T) {
	t.Parallel()
	_, body := gapsOf(t, false, config.Config{MCP: true}, []control.Target{target("Shop", nil)}, gapsFrom{})
	var raw struct{ Gaps json.RawMessage }
	if err := json.Unmarshal([]byte(body), &raw); err != nil {
		t.Fatal(err)
	}
	out := raw.Gaps
	for _, secret := range []string{"pbkdf2", "open sesame", "-value", "X-Key", "fixture.example.com"} {
		if strings.Contains(string(out), secret) {
			t.Errorf("gaps say %q: %s", secret, out)
		}
	}
	if !strings.Contains(string(out), "OVERLOOK_PASSWORD_HASH") {
		t.Errorf("the password's gap doesn't name its variable: %s", out)
	}
}
