package web

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
)

// The page's fonts are the design's: a font changed in one place and not the
// other is caught here, and Inter does not creep back.
func TestFontsAreTheDesigns(t *testing.T) {
	t.Parallel()
	design, err := filepath.Glob("../docs/design/fonts/*")
	if err != nil || len(design) == 0 {
		t.Fatalf("no design fonts found: %v", err)
	}
	want := 0
	for _, path := range design {
		name := filepath.Base(path)
		if name == "README.md" {
			continue
		}
		want++
		designs, err := os.ReadFile(path)
		if err != nil {
			t.Fatal(err)
		}
		served, err := os.ReadFile(filepath.Join("fonts", name))
		if err != nil {
			t.Errorf("the page lacks %s: %v", name, err)
		} else if !bytes.Equal(served, designs) {
			t.Errorf("fonts/%s differs from docs/design/fonts/%s", name, name)
		}
	}
	if served, _ := filepath.Glob("fonts/*"); len(served) != want {
		t.Errorf("the page serves %d font files, the design has %d", len(served), want)
	}
}

func TestEnglish(t *testing.T) {
	t.Parallel()
	table, err := English()
	if err != nil {
		t.Fatal(err)
	}
	if table["title"] != "Overlook" {
		t.Errorf("the page's own words are in the table: %v", table["title"])
	}

	both := fstest.MapFS{
		"i18n/en/page.json":  {Data: []byte(`{"title": "Homelab"}`)},
		"i18n/en/gatus.json": {Data: []byte(`{"gatus.checks": "Checks", "title": "Overlook"}`)},
	}
	if _, err := english(both); err == nil || !strings.Contains(err.Error(), "title is in both") {
		t.Errorf("a key two files give is refused: %v", err)
	}
}
