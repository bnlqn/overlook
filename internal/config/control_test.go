package config

import (
	"context"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// controlled is a source whose adapter declares controls, as the first
// adapter to do so will: a `control:` key for the owner's grant, and the
// source its controls go through.
type controlled struct {
	Name    string        `yaml:"name"`
	URL     string        `yaml:"url"`
	Control control.Grant `yaml:"control"`

	source fetch.Source
}

func (c *controlled) Check() error {
	c.source = fetch.Source{
		URL: c.URL, Write: http.Header{"X-Key": {"w"}},
		Controls: []fetch.Control{{
			ID: "restart", Level: fetch.Disruptive, Method: "POST", Path: "/restart", Kind: "guest",
			Check: func(context.Context, fetch.Source, string) fetch.Outcome { return fetch.Outcome{} },
		}},
	}
	return c.source.Check()
}

var controlledAdapter = snapshot.Adapter[controlled]{
	Key: "controlled", Area: "servers",
	Read:   func(context.Context, controlled, time.Time) (snapshot.Parts, error) { return snapshot.Parts{}, nil },
	Source: func(c controlled) fetch.Source { return c.source },
}

// A grant is kept with its source, and a grant naming no control is refused
// at start; a source with no grant has no leave to be offered anything.
func TestAdapterControlsAreGrantedPerSource(t *testing.T) {
	t.Parallel()
	var c Config
	err := add(&c, controlledAdapter, []controlled{
		{Name: "A", URL: "http://a.example.com", Control: control.Grant{"restart"}},
		{Name: "B", URL: "http://b.example.com"},
	})
	if err != nil {
		t.Fatal(err)
	}
	targets := c.Targets()
	if len(targets) != 2 || targets[0].Source != "A" || len(targets[0].Grant) != 1 || len(targets[1].Grant) != 0 || targets[0].Adapter != "controlled" {
		t.Errorf("%+v", targets)
	}
	err = add(&Config{}, controlledAdapter, []controlled{{Name: "A", URL: "http://a.example.com", Control: control.Grant{"retsart"}}})
	if err == nil || !strings.Contains(err.Error(), "sources.controlled[0]: control") {
		t.Errorf("a grant of a control that doesn't exist: %v", err)
	}
}

// A grant with nobody able to sign in could never be used, and says so at
// start (ADR 0023).
func TestAGrantNeedsASignIn(t *testing.T) {
	t.Parallel()
	var c Config
	if err := add(&c, controlledAdapter, []controlled{{Name: "A", URL: "http://a.example.com", Control: control.Grant{"restart"}}}); err != nil {
		t.Fatal(err)
	}
	if err := c.checkAccess(); err == nil || !strings.Contains(err.Error(), PasswordHashVar) {
		t.Errorf("a grant with no way to sign in: %v", err)
	}
	c.PasswordHash = "pbkdf2-sha256:1:AA:AA"
	if err := c.checkAccess(); err != nil {
		t.Error(err)
	}
	if err := (&Config{}).checkAccess(); err != nil {
		t.Errorf("no grant needs no sign-in: %v", err)
	}
}
