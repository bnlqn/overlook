// Package memory is what Overlook keeps itself, in one SQLite file, because
// no source keeps it: the clients it has seen, when, and the hours each was
// online, the hourly readings and the record of controls, for as long as
// the config says (ADR 0022). It is the only thing Overlook writes, and only in the folder the owner gave it room in.
package memory

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"

	// SQLite in pure Go, so that the binary stays one static file (ADR 0022).
	_ "modernc.org/sqlite"
)

// File is the memory's name in its folder.
const File = "overlook.db"

// version is the file's, which a release that changes the file raises.
// Version 1 is the first; 2 adds the hourly readings and the record
// of controls (ADR 0021, 0022); 3 adds the owner's facts (ADR 0028); 4 adds
// the owner's settings, such as the switch for lookups (ADR 0022).
const version = 4

// Week is how many hours a client's presence is read over.
const Week = 7 * 24

var (
	// ErrFolder says the folder can't be written in, or made.
	ErrFolder = errors.New("no folder to write in")
	// ErrNewer says the file was made by a newer Overlook, which this one
	// leaves as it is.
	ErrNewer = errors.New("the file is of a newer Overlook")
)

// ctx is what every query runs under: the file is local and its answers are
// quick, so nothing is waited on or cancelled.
var ctx = context.Background()

// Memory is the file, open.
type Memory struct {
	db   *sql.DB
	keep Keep
	path string
}

// Keep is how long each part of the memory is kept (ADR 0022): a client not
// seen again, and a reading.
type Keep struct{ Clients, Readings time.Duration }

// Entry is one line of the record: who asked for what, in which source, for
// which thing, when, and how it ended (ADR 0021). A sign-in is a line too,
// with the control "signin" and no source.
type Entry struct {
	ID      int64
	At      time.Time
	Who     string
	Source  string
	Control string
	Level   string
	Thing   string
	// Name is the thing as the page named it when it was asked.
	Name string
	// Outcome is asked, refused, done or failed.
	Outcome string
	// Said is what the source said once Overlook read it again, as the
	// page's words in JSON: the state after.
	Said string
	Took time.Duration
}

// Asked writes e to the record, with the outcome it has, or asked where it has
// none, and gives back its id for Ended. What is past its keep goes with it.
func (m *Memory) Asked(e Entry) (int64, error) {
	if e.Outcome == "" {
		e.Outcome = "asked"
	}
	if e.Said == "" {
		e.Said = "{}"
	}
	res, err := m.db.ExecContext(ctx, `INSERT INTO record (at, who, source, control, level, thing, name, outcome, said, took)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		e.At.Unix(), e.Who, e.Source, e.Control, e.Level, e.Thing, e.Name, e.Outcome, e.Said, int64(e.Took/time.Millisecond))
	if err != nil {
		return 0, err
	}
	if _, err := m.db.ExecContext(ctx, `DELETE FROM record WHERE at < ?`, e.At.Add(-m.keep.Clients).Unix()); err != nil {
		return 0, err
	}
	return res.LastInsertId()
}

// Ended says how the control asked for as id ended, and what the source said.
func (m *Memory) Ended(id int64, outcome, said string, took time.Duration) error {
	_, err := m.db.ExecContext(ctx, `UPDATE record SET outcome = ?, said = ?, took = ? WHERE id = ?`, outcome, said, int64(took/time.Millisecond), id)
	return err
}

// Entries is the record: the lines that began at or after since, newest first, at most
// limit. An error is read as an empty record, since the page is drawn without
// it.
func (m *Memory) Entries(since time.Time, limit int) []Entry {
	rows, err := m.db.QueryContext(ctx, `SELECT id, at, who, source, control, level, thing, name, outcome, said, took
		FROM record WHERE at >= ? ORDER BY at DESC, id DESC LIMIT ?`, since.Unix(), limit)
	if err != nil {
		return nil
	}
	defer rows.Close()
	var out []Entry
	for rows.Next() {
		var e Entry
		var at, took int64
		if rows.Scan(&e.ID, &at, &e.Who, &e.Source, &e.Control, &e.Level, &e.Thing, &e.Name, &e.Outcome, &e.Said, &took) == nil {
			e.At, e.Took = time.Unix(at, 0), time.Duration(took)*time.Millisecond
			out = append(out, e)
		}
	}
	return out
}

// Seen is what the memory knows of a client.
type Seen struct {
	First, Last time.Time
	// Began is when the memory first saw any of the source's clients, its
	// first read of them: a client seen then was there before Overlook looked.
	Began time.Time
	// Hours are the last week by the hour, oldest first, ending with the
	// hour it was asked in: whether the client was seen online in it.
	Hours []bool
}

// Open opens the memory in folder, which it makes if it isn't there, and
// makes the file if it isn't there either. A client not seen for keep.Clients,
// and a reading past keep.Readings, is forgotten. The error is ErrFolder where nothing can be written, so that
// Overlook can say why it has no memory, and ErrNewer for a file a newer
// release moved on, which is left as it is.
func Open(folder string, keep Keep) (*Memory, error) {
	if err := os.MkdirAll(folder, 0o750); err != nil {
		return nil, fmt.Errorf("%w: %w", ErrFolder, err)
	}
	path := filepath.Join(folder, File)
	// busy_timeout, so that a file shared with another Overlook waits for it.
	db, err := sql.Open("sqlite", "file:"+filepath.ToSlash(path)+"?_pragma=busy_timeout(5000)")
	if err != nil {
		return nil, err
	}
	// ponytail: one connection, so writes never queue against each other
	// inside the file; two readers at once wait their turn, which a homelab's
	// few clients never notice. A page that outgrows it will need a pool.
	db.SetMaxOpenConns(1)
	m := &Memory{db: db, keep: keep, path: path}
	if err := m.migrate(); err != nil {
		_ = db.Close()
		return nil, err
	}
	return m, nil
}

// migrate makes the tables of a new file, and leaves one of a newer release
// alone. A release that raises version moves the file on here, after copying
// it beside itself.
func (m *Memory) migrate() error {
	var v int
	if err := m.db.QueryRowContext(ctx, `PRAGMA user_version`).Scan(&v); err != nil {
		return fmt.Errorf("%w: %w", ErrFolder, err)
	}
	if v > version {
		return fmt.Errorf("%w: version %d, where this one knows %d", ErrNewer, v, version)
	}
	if v == 1 || v == 2 {
		// A copy first, so that a release that goes wrong loses nothing.
		copied := fmt.Sprintf("%s.v%d", m.path, v)
		_ = os.Remove(copied)
		if _, err := m.db.ExecContext(ctx, `VACUUM INTO ?`, copied); err != nil {
			return fmt.Errorf("%w: %w", ErrFolder, err)
		}
	}
	// The tables are made if they aren't there, so that version 2 adds the
	// readings and the record both, and a file of version 2 that has no record
	// gets it too. Making them is
	// also the proof that the folder can be written in, which reading is not.
	_, err := m.db.ExecContext(ctx, schema)
	if err != nil {
		return fmt.Errorf("%w: %w", ErrFolder, err)
	}
	if v >= 3 {
		// A control still asked for when Overlook stopped never ended.
		_, err = m.db.ExecContext(ctx, `UPDATE record SET outcome = 'failed', said = ? WHERE outcome = 'asked'`, interrupted)
		if err != nil {
			return fmt.Errorf("%w: %w", ErrFolder, err)
		}
	}
	return nil
}

// interrupted is what the record says of a control Overlook stopped in the
// middle of, as words of the page's.
const interrupted = `{"key":"control.interrupted"}`

// schema is every table, made only where it isn't, and the file's version.
const schema = `
CREATE TABLE IF NOT EXISTS clients (
	source TEXT NOT NULL, id TEXT NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL,
	PRIMARY KEY (source, id)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS presence (
	source TEXT NOT NULL, id TEXT NOT NULL, hour INTEGER NOT NULL,
	PRIMARY KEY (source, id, hour)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS readings (
	source TEXT NOT NULL, thing TEXT NOT NULL, measure TEXT NOT NULL, hour INTEGER NOT NULL, value REAL NOT NULL,
	PRIMARY KEY (source, thing, measure, hour)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS record (
	id INTEGER PRIMARY KEY, at INTEGER NOT NULL, who TEXT NOT NULL, source TEXT NOT NULL,
	control TEXT NOT NULL, level TEXT NOT NULL, thing TEXT NOT NULL, name TEXT NOT NULL,
	outcome TEXT NOT NULL, said TEXT NOT NULL, took INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS record_at ON record (at);
CREATE TABLE IF NOT EXISTS facts (
	thing TEXT NOT NULL, fact TEXT NOT NULL, value TEXT NOT NULL,
	PRIMARY KEY (thing, fact, value)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
PRAGMA user_version = 4`

// Close closes the file.
func (m *Memory) Close() error { return m.db.Close() }

// Saw records that the clients ids of source were there at at, and forgets
// what is past its keep.
func (m *Memory) Saw(source string, ids []string, at time.Time) error {
	tx, err := m.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()
	now, hour := at.Unix(), at.Unix()/3600
	for _, id := range ids {
		if _, err := tx.ExecContext(ctx, `INSERT INTO clients (source, id, first, last) VALUES (?, ?, ?, ?)
			ON CONFLICT (source, id) DO UPDATE SET last = max(last, excluded.last), first = min(first, excluded.first)`,
			source, id, now, now); err != nil {
			return err
		}
		if _, err := tx.ExecContext(ctx, `INSERT OR IGNORE INTO presence (source, id, hour) VALUES (?, ?, ?)`, source, id, hour); err != nil {
			return err
		}
	}
	// What is past its keep, as of the moment recorded.
	gone := at.Add(-m.keep.Clients)
	if _, err := tx.ExecContext(ctx, `DELETE FROM clients WHERE last < ?`, gone.Unix()); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM presence WHERE hour < ?`, gone.Unix()/3600); err != nil {
		return err
	}
	return tx.Commit()
}

// Seen is what the memory knows of each of ids of source, as of now; a
// client it never saw is left out. An error is read as the memory knowing
// nothing, since the page is drawn without it.
func (m *Memory) Seen(source string, ids []string, now time.Time) map[string]Seen {
	out := map[string]Seen{}
	if len(ids) == 0 {
		return out
	}
	marks := strings.TrimSuffix(strings.Repeat("?,", len(ids)), ",")
	args := []any{source}
	for _, id := range ids {
		args = append(args, id)
	}
	rows, err := m.db.QueryContext(ctx, `SELECT id, first, last FROM clients WHERE source = ? AND id IN (`+marks+`)`, args...) //nolint:gosec // only question marks are joined in
	if err != nil {
		return out
	}
	for rows.Next() {
		var id string
		var first, last int64
		if rows.Scan(&id, &first, &last) == nil {
			out[id] = Seen{First: time.Unix(first, 0), Last: time.Unix(last, 0), Hours: make([]bool, Week)}
		}
	}
	_ = rows.Close()
	// ponytail: the earliest first sighting the memory still keeps, not a date
	// of its own; it moves only once every client of that first read has gone
	// unseen past keep.Clients. Record it apart if that ever matters.
	var began int64
	if m.db.QueryRowContext(ctx, `SELECT min(first) FROM clients WHERE source = ?`, source).Scan(&began) == nil {
		for id, s := range out {
			s.Began = time.Unix(began, 0)
			out[id] = s
		}
	}
	this := now.Unix() / 3600
	hours, err := m.db.QueryContext(ctx, `SELECT id, hour FROM presence WHERE source = ? AND hour > ? AND id IN (`+marks+`)`, append([]any{source, this - Week}, args[1:]...)...) //nolint:gosec // as above
	if err != nil {
		return out
	}
	defer hours.Close()
	for hours.Next() {
		var id string
		var hour int64
		if hours.Scan(&id, &hour) != nil {
			continue
		}
		if i := int(hour - (this - Week + 1)); i >= 0 && i < Week {
			if s, ok := out[id]; ok {
				s.Hours[i] = true
			}
		}
	}
	return out
}
