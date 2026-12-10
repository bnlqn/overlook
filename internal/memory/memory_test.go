package memory_test

import (
	"database/sql"
	"errors"
	"os"
	"path/filepath"
	"testing"
	"time"

	_ "modernc.org/sqlite"

	"github.com/bnlqn/overlook/internal/memory"
)

var noon = time.Date(2026, 12, 9, 12, 0, 0, 0, time.UTC)

func open(t *testing.T, keep time.Duration) (*memory.Memory, string) {
	t.Helper()
	dir := t.TempDir()
	m, err := memory.Open(dir, memory.Keep{Clients: keep, Readings: 30 * 24 * time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = m.Close() })
	return m, dir
}

func TestSeenKeepsFirstAndLastAndTheHoursOnline(t *testing.T) {
	t.Parallel()
	m, _ := open(t, 90*24*time.Hour)
	for _, at := range []time.Time{noon.Add(-50 * time.Hour), noon.Add(-2 * time.Hour), noon.Add(-2*time.Hour + 5*time.Minute), noon} {
		if err := m.Saw("UniFi", []string{"00:00:5e:00:53:01"}, at); err != nil {
			t.Fatal(err)
		}
	}
	got := m.Seen("UniFi", []string{"00:00:5e:00:53:01", "00:00:5e:00:53:02"}, noon)
	if len(got) != 1 {
		t.Fatalf("one client was seen, got %d", len(got))
	}
	s := got["00:00:5e:00:53:01"]
	if !s.First.Equal(noon.Add(-50*time.Hour)) || !s.Last.Equal(noon) {
		t.Errorf("first %v last %v", s.First, s.Last)
	}
	if len(s.Hours) != 7*24 {
		t.Fatalf("a week is %d hours, got %d", 7*24, len(s.Hours))
	}
	// Oldest first, ending with this hour: now, two hours ago and 50 hours ago.
	online := map[int]bool{167: true, 165: true, 167 - 50: true}
	for i, h := range s.Hours {
		if h != online[i] {
			t.Errorf("hour %d is %t", i, h)
		}
	}
}

func TestSawForgetsWhatIsPastItsKeep(t *testing.T) {
	t.Parallel()
	m, _ := open(t, 10*24*time.Hour)
	if err := m.Saw("UniFi", []string{"a"}, noon.Add(-20*24*time.Hour)); err != nil {
		t.Fatal(err)
	}
	if err := m.Saw("UniFi", []string{"b"}, noon); err != nil {
		t.Fatal(err)
	}
	got := m.Seen("UniFi", []string{"a", "b"}, noon)
	if _, ok := got["a"]; ok || len(got) != 1 {
		t.Errorf("a client last seen past the keep should be forgotten: %v", got)
	}
}

func TestOpenKeepsWhatWasWritten(t *testing.T) {
	t.Parallel()
	m, dir := open(t, 24*time.Hour)
	if err := m.Saw("UniFi", []string{"a"}, noon); err != nil {
		t.Fatal(err)
	}
	if err := m.Close(); err != nil {
		t.Fatal(err)
	}
	again, err := memory.Open(dir, memory.Keep{Clients: 24 * time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	defer again.Close()
	if len(again.Seen("UniFi", []string{"a"}, noon)) != 1 {
		t.Error("the file lost the client")
	}
}

func TestOpenSaysWhyThereIsNoMemory(t *testing.T) {
	t.Parallel()
	if os.Getuid() == 0 {
		t.Skip("root can write anywhere")
	}
	dir := t.TempDir()
	if err := os.Chmod(dir, 0o500); err != nil { //nolint:gosec // a folder to be read-only
		t.Fatal(err)
	}
	if _, err := memory.Open(dir, memory.Keep{Clients: time.Hour, Readings: time.Hour}); !errors.Is(err, memory.ErrFolder) {
		t.Errorf("a folder it can't write to: %v", err)
	}
	if _, err := memory.Open(filepath.Join(dir, "none", "here"), memory.Keep{Clients: time.Hour}); !errors.Is(err, memory.ErrFolder) {
		t.Errorf("a folder it can't make: %v", err)
	}
}

// Version 1 is the first file that ships: a later release reads it as it
// is. The file is written here by hand, not by Open, so that this test
// still reads what shipped when Open has changed.
func TestOpenReadsVersionOne(t *testing.T) {
	t.Parallel()
	dir := t.TempDir()
	db, err := sql.Open("sqlite", filepath.Join(dir, memory.File))
	if err != nil {
		t.Fatal(err)
	}
	for _, q := range []string{
		`CREATE TABLE clients (source TEXT NOT NULL, id TEXT NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (source, id)) WITHOUT ROWID`,
		`CREATE TABLE presence (source TEXT NOT NULL, id TEXT NOT NULL, hour INTEGER NOT NULL, PRIMARY KEY (source, id, hour)) WITHOUT ROWID`,
		`INSERT INTO clients VALUES ('UniFi', 'a', 1796817600, 1796817600)`,
		`PRAGMA user_version = 1`,
	} {
		if _, err := db.ExecContext(t.Context(), q); err != nil {
			t.Fatal(err)
		}
	}
	_ = db.Close()
	m, err := memory.Open(dir, memory.Keep{Clients: 90 * 24 * time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	defer m.Close()
	if len(m.Seen("UniFi", []string{"a"}, noon)) != 1 {
		t.Error("version 1's client was not read")
	}
}

func TestOpenLeavesAFileOfANewerOverlookAlone(t *testing.T) {
	t.Parallel()
	dir := t.TempDir()
	db, err := sql.Open("sqlite", filepath.Join(dir, memory.File))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.ExecContext(t.Context(), `PRAGMA user_version = 99`); err != nil {
		t.Fatal(err)
	}
	_ = db.Close()
	if _, err := memory.Open(dir, memory.Keep{Clients: time.Hour, Readings: time.Hour}); !errors.Is(err, memory.ErrNewer) {
		t.Errorf("a newer file: %v", err)
	}
}
