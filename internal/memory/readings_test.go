package memory_test

import (
	"database/sql"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/memory"
)

func TestReadingsRunFromTheFirstHourToThisOne(t *testing.T) {
	t.Parallel()
	m, _ := open(t, 90*24*time.Hour)
	for _, r := range []struct {
		ago time.Duration
		v   float64
	}{{5 * time.Hour, 40}, {5*time.Hour - 10*time.Minute, 41}, {3 * time.Hour, 44}, {0, 50}} {
		if err := m.Record("Proxmox", "tank", "room", r.v, noon.Add(-r.ago)); err != nil {
			t.Fatal(err)
		}
	}
	got, first := m.Readings("Proxmox", "tank", "room", noon)
	// The hour's last reading stands; an hour with none takes the one before.
	want := []float64{41, 41, 44, 44, 44, 50}
	if len(got) != len(want) {
		t.Fatalf("got %v, want %v", got, want)
	}
	for i := range want {
		if got[i] != want[i] {
			t.Fatalf("got %v, want %v", got, want)
		}
	}
	if !first.Equal(noon.Add(-5 * time.Hour)) {
		t.Errorf("history began %v", first)
	}
	if none, _ := m.Readings("Proxmox", "other", "room", noon); len(none) != 0 {
		t.Errorf("a thing never read has none: %v", none)
	}
}

func TestReadingsPastTheirKeepAreForgotten(t *testing.T) {
	t.Parallel()
	m, err := memory.Open(t.TempDir(), memory.Keep{Clients: time.Hour, Readings: 48 * time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	defer m.Close()
	_ = m.Record("S", "a", "room", 10, noon.Add(-100*time.Hour))
	_ = m.Record("S", "a", "room", 20, noon.Add(-1*time.Hour))
	_ = m.Record("S", "a", "room", 30, noon)
	got, _ := m.Readings("S", "a", "room", noon)
	if len(got) != 2 || got[0] != 20 {
		t.Errorf("only the last 48 hours are kept: %v", got)
	}
}

// Version 1 is read as it is, and moved on after a copy beside it.
func TestOpenMovesVersionOneOnAfterCopyingIt(t *testing.T) {
	t.Parallel()
	dir := t.TempDir()
	db, err := sql.Open("sqlite", filepath.Join(dir, memory.File))
	if err != nil {
		t.Fatal(err)
	}
	for _, q := range []string{
		`CREATE TABLE clients (source TEXT NOT NULL, id TEXT NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (source, id)) WITHOUT ROWID`,
		`CREATE TABLE presence (source TEXT NOT NULL, id TEXT NOT NULL, hour INTEGER NOT NULL, PRIMARY KEY (source, id, hour)) WITHOUT ROWID`,
		`PRAGMA user_version = 1`,
	} {
		if _, err := db.ExecContext(t.Context(), q); err != nil {
			t.Fatal(err)
		}
	}
	_ = db.Close()
	m, err := memory.Open(dir, memory.Keep{Clients: time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	defer m.Close()
	if err := m.Record("S", "a", "room", 1, noon); err != nil {
		t.Errorf("version 1 was not moved on: %v", err)
	}
	if _, err := os.Stat(filepath.Join(dir, memory.File+".v1")); err != nil {
		t.Errorf("no copy of version 1 beside it: %v", err)
	}
}
