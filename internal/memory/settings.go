package memory

import "os"

// Setting is what the owner set under key, or "" where they never did. An
// error is read as never set, so that a setting that can't be read is off.
func (m *Memory) Setting(key string) string {
	var v string
	if err := m.db.QueryRowContext(ctx, `SELECT value FROM settings WHERE key = ?`, key).Scan(&v); err != nil {
		return ""
	}
	return v
}

// Set keeps value under key, in place of what was there.
func (m *Memory) Set(key, value string) error {
	_, err := m.db.ExecContext(ctx, `INSERT INTO settings (key, value) VALUES (?, ?)
		ON CONFLICT (key) DO UPDATE SET value = excluded.value`, key, value)
	return err
}

// Lookups says whether the owner has turned on giving the resolvers' lookups
// to clients (ADR 0025). Off until they do, since a household's lookups are
// theirs too.
func (m *Memory) Lookups() bool { return m != nil && m.Setting("lookups") == "on" }

// Path is where the file is, for About.
func (m *Memory) Path() string { return m.path }

// Size is the file's size in bytes, or 0 where it can't be read.
func (m *Memory) Size() int64 {
	info, err := os.Stat(m.path)
	if err != nil {
		return 0
	}
	return info.Size()
}
