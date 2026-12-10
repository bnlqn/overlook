package memory_test

import (
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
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
	if _, err := m.Asked(memory.Entry{At: noon, Who: "owner", Control: "signin"}); err != nil {
		t.Errorf("version 1 was not given the record: %v", err)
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

// The record says who, what, when and how it ended, newest first, and is
// kept as long as the memory's keep says.
func TestRecordKeepsWhoWhatWhenAndHowItEnded(t *testing.T) {
	t.Parallel()
	m, dir := open(t, 90*24*time.Hour)
	id, err := m.Asked(memory.Entry{At: noon, Who: "owner", Source: "Docker", Control: "restart", Level: "disruptive", Thing: "jellyfin", Name: "jellyfin"})
	if err != nil {
		t.Fatal(err)
	}
	if got := m.Entries(noon.Add(-time.Hour), 10); len(got) != 1 || got[0].Outcome != "asked" {
		t.Fatalf("a control asked for starts as asked: %+v", got)
	}
	if err := m.Ended(id, "done", `{"key":"docker.control.restart.done"}`, 14*time.Second); err != nil {
		t.Fatal(err)
	}
	if _, err := m.Asked(memory.Entry{At: noon.Add(time.Minute), Who: "owner", Control: "signin", Outcome: "refused"}); err != nil {
		t.Fatal(err)
	}
	got := m.Entries(noon.Add(-time.Hour), 10)
	if len(got) != 2 || got[0].Control != "signin" || got[0].Outcome != "refused" {
		t.Fatalf("newest first, with an outcome given at once kept: %+v", got)
	}
	e := got[1]
	if e.Who != "owner" || e.Source != "Docker" || e.Control != "restart" || e.Thing != "jellyfin" || e.Outcome != "done" || e.Took != 14*time.Second || !e.At.Equal(noon) || e.Said == "" {
		t.Errorf("who, what, when and how it ended: %+v", e)
	}
	if n := len(m.Entries(noon.Add(time.Minute), 10)); n != 1 {
		t.Errorf("only what began since: %d", n)
	}
	// A control still asked for when Overlook stopped never ended: it is
	// said so the next time the file is opened.
	if _, err := m.Asked(memory.Entry{At: noon.Add(2 * time.Minute), Who: "owner", Source: "Docker", Control: "stop", Thing: "x"}); err != nil {
		t.Fatal(err)
	}
	_ = m.Close()
	again, err := memory.Open(dir, memory.Keep{Clients: 90 * 24 * time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	defer again.Close()
	if got := again.Entries(noon.Add(2*time.Minute), 10); len(got) != 1 || got[0].Outcome != "failed" {
		t.Errorf("an interrupted control: %+v", got)
	}
	// What is past its keep is forgotten as the next line is written.
	if _, err := again.Asked(memory.Entry{At: noon.AddDate(0, 0, 100), Who: "owner", Control: "signin", Outcome: "done"}); err != nil {
		t.Fatal(err)
	}
	if n := len(again.Entries(noon.AddDate(-1, 0, 0), 10)); n != 1 {
		t.Errorf("%d lines past their keep kept", n-1)
	}
}

func TestLookupsAreOffUntilTheOwnerTurnsThemOn(t *testing.T) {
	t.Parallel()
	m, err := memory.Open(t.TempDir(), memory.Keep{Clients: time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	defer m.Close()
	if m.Lookups() {
		t.Fatal("lookups are on before anyone turned them on")
	}
	if err := m.Set("lookups", "on"); err != nil || !m.Lookups() {
		t.Fatalf("lookups are not on after being turned on: %v", err)
	}
	if err := m.Set("lookups", "off"); err != nil || m.Lookups() {
		t.Fatalf("lookups are not off after being turned off: %v", err)
	}
	var none *memory.Memory
	if none.Lookups() {
		t.Error("no memory has lookups on")
	}
}

// handWritten makes a file as an older release left it, with the statements
// given: by hand, not by Open, so that these tests still read what shipped
// when Open has changed (ADR 0022).
func handWritten(t *testing.T, version int, statements ...string) string {
	t.Helper()
	dir := t.TempDir()
	db, err := sql.Open("sqlite", filepath.Join(dir, memory.File))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	for _, q := range append(statements, fmt.Sprintf(`PRAGMA user_version = %d`, version)) {
		if _, err := db.ExecContext(t.Context(), q); err != nil {
			t.Fatal(err)
		}
	}
	return dir
}

const (
	v1Tables = `CREATE TABLE clients (source TEXT NOT NULL, id TEXT NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (source, id)) WITHOUT ROWID;
CREATE TABLE presence (source TEXT NOT NULL, id TEXT NOT NULL, hour INTEGER NOT NULL, PRIMARY KEY (source, id, hour)) WITHOUT ROWID`
	v2Tables = `CREATE TABLE readings (source TEXT NOT NULL, thing TEXT NOT NULL, measure TEXT NOT NULL, hour INTEGER NOT NULL, value REAL NOT NULL, PRIMARY KEY (source, thing, measure, hour)) WITHOUT ROWID;
CREATE TABLE record (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, who TEXT NOT NULL, source TEXT NOT NULL, control TEXT NOT NULL, level TEXT NOT NULL, thing TEXT NOT NULL, name TEXT NOT NULL, outcome TEXT NOT NULL, said TEXT NOT NULL, took INTEGER NOT NULL);
CREATE INDEX record_at ON record (at)`
	v3Tables = `CREATE TABLE facts (thing TEXT NOT NULL, fact TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (thing, fact, value)) WITHOUT ROWID`
)

// Version 2 added the readings and the record: a later release copies the
// file aside, reads what is in it and adds what version 3 and 4 added.
func TestOpenReadsVersionTwo(t *testing.T) {
	t.Parallel()
	dir := handWritten(t, 2, v1Tables, v2Tables,
		`INSERT INTO clients VALUES ('UniFi', 'a', 1796817600, 1796817600)`,
		fmt.Sprintf(`INSERT INTO readings VALUES ('Proxmox VE', 'pve1', 'room', %d, 41.5)`, noon.Unix()/3600),
		fmt.Sprintf(`INSERT INTO record VALUES (1, %d, 'owner', 'Proxmox VE', 'restart', 'disruptive', '101', 'web', 'done', '{}', 1200)`, noon.Unix()),
	)
	m, err := memory.Open(dir, memory.Keep{Clients: 90 * 24 * time.Hour, Readings: 30 * 24 * time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	defer m.Close()
	if _, err := os.Stat(filepath.Join(dir, memory.File+".v2")); err != nil {
		t.Errorf("no copy of version 2 beside it: %v", err)
	}
	if len(m.Seen("UniFi", []string{"a"}, noon)) != 1 {
		t.Error("version 2's client was not read")
	}
	if got, _ := m.Readings("Proxmox VE", "pve1", "room", noon); len(got) == 0 {
		t.Error("version 2's reading was not read")
	}
	if e := m.Entries(noon.Add(-time.Hour), 5); len(e) != 1 || e[0].Control != "restart" || e[0].Outcome != "done" {
		t.Errorf("version 2's record: %+v", e)
	}
	if err := m.Say("client/UniFi/a", "name", "Hall camera"); err != nil {
		t.Errorf("version 2 was not given the facts: %v", err)
	}
	if err := m.Set("lookups", "on"); err != nil || !m.Lookups() {
		t.Errorf("version 2 was not given the settings: %v", err)
	}
}

// Version 3 added the facts. A control still asked for when the release that
// wrote it stopped never ended, and is said to have failed; version 4's
// settings are added.
func TestOpenReadsVersionThree(t *testing.T) {
	t.Parallel()
	dir := handWritten(t, 3, v1Tables, v2Tables, v3Tables,
		`INSERT INTO facts VALUES ('client/UniFi/a', 'name', 'Hall camera')`,
		fmt.Sprintf(`INSERT INTO record VALUES (1, %d, 'owner', 'Proxmox VE', 'restart', 'disruptive', '101', 'web', 'asked', '', 0)`, noon.Unix()),
		fmt.Sprintf(`INSERT INTO record VALUES (2, %d, 'owner', 'Proxmox VE', 'restart', 'disruptive', '102', 'db', 'done', '{}', 900)`, noon.Unix()+1),
	)
	m, err := memory.Open(dir, memory.Keep{Clients: 90 * 24 * time.Hour, Readings: 30 * 24 * time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	defer m.Close()
	if f := m.Facts(); len(f) != 1 || f[0].Value != "Hall camera" {
		t.Errorf("version 3's facts: %+v", f)
	}
	got := map[int64]memory.Entry{}
	for _, e := range m.Entries(noon.Add(-time.Hour), 5) {
		got[e.ID] = e
	}
	if e := got[1]; e.Outcome != "failed" || !strings.Contains(e.Said, "control.interrupted") {
		t.Errorf("a control asked and never ended is said to have failed: %+v", e)
	}
	if e := got[2]; e.Outcome != "done" || e.Said != "{}" {
		t.Errorf("one that ended is left as it was: %+v", e)
	}
	if err := m.Set("lookups", "on"); err != nil || !m.Lookups() {
		t.Errorf("version 3 was not given the settings: %v", err)
	}
}
