package floo

import (
	"context"
	"strings"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/adapters/adaptertest"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// testdata holds an invented answer in the shape of /v1/apps, as Floo's
// OpenAPI describes it: recipes live, photos failed, and notes still
// building. It is not recorded from a real organisation, so it wants
// recording again from one before this adapter is relied on.
func TestRead(t *testing.T) {
	t.Parallel()
	src := adaptertest.Replay(t, "testdata")
	c := Config{URL: src.URL, Key: "floo_example"}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	p, err := Read(context.Background(), c, time.Time{})
	if err != nil {
		t.Fatal(err)
	}
	adaptertest.Validate(t, Adapter, p)
	for _, r := range src.Sent() {
		if r.Header.Get("Authorization") != "Bearer floo_example" {
			t.Errorf("%s: read without the key", r.URL)
		}
	}

	if len(p.Sections) != 1 || p.Sections[0].Title.Key != "floo.apps" || p.Sections[0].Area != Area {
		t.Fatalf("one section, the apps: %+v", p.Sections)
	}
	rows := p.Sections[0].Rows
	if len(rows) != 3 {
		t.Fatalf("three apps: %+v", rows)
	}
	notes, photos, recipes := rows[0], rows[1], rows[2]
	if notes.Title.Name != "notes" || notes.Value.Key != "floo.deploying" || notes.Tone != "orange" {
		t.Errorf("notes is still deploying, in orange: %+v", notes)
	}
	if photos.Title.Name != "photos" || photos.Value.Key != "floo.failed" || photos.Tone != "red" {
		t.Errorf("photos failed, in red: %+v", photos)
	}
	if recipes.Title.Name != "recipes" || recipes.Value.Key != "floo.live" || recipes.Tone != "" ||
		recipes.Detail == nil || recipes.Detail.Name != "https://recipes.example.com" {
		t.Errorf("recipes is live, with where it answers: %+v", recipes)
	}
}

func TestCheck(t *testing.T) {
	t.Parallel()
	c := Config{Key: "floo_example"}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	if c.Name != "Floo" || c.URL != "https://api.getfloo.com" {
		t.Errorf("defaults: %+v", c)
	}
	for _, bad := range []struct {
		c    Config
		want string
	}{
		{Config{}, "key is missing"},
		{Config{Key: "floo_example", URL: "api.getfloo.com"}, "url needs"},
	} {
		if err := bad.c.Check(); err == nil || !strings.Contains(err.Error(), bad.want) {
			t.Errorf("%+v: want an error with %q, got %v", bad.c, bad.want, err)
		}
	}
}

// An odd item in the answer costs a row, never the source.
func TestBend(t *testing.T) {
	t.Parallel()
	adaptertest.Bend(t, "testdata", func(url string) (snapshot.Parts, error) {
		c := Config{URL: url, Key: "floo_example"}
		if err := c.Check(); err != nil {
			return snapshot.Parts{}, err
		}
		return Read(context.Background(), c, time.Time{})
	})
}
