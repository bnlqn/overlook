package memory

import (
	"crypto/rand"
	"encoding/hex"
	"os"
)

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

// SessionKey is the key the owner's sessions are signed with, made the first
// time it is asked for and kept, so that a restart keeps the owner signed in
// (ADR 0023). It is nil without a memory, and then the guard keeps its own
// key for as long as it runs. It is only in the memory file, which is why the
// file is as private as the config's .env.
func (m *Memory) SessionKey() []byte {
	if m == nil {
		return nil
	}
	if key, err := hex.DecodeString(m.Setting("session-key")); err == nil && len(key) == 32 {
		return key
	}
	key := make([]byte, 32)
	if _, err := rand.Read(key); err != nil {
		panic(err) // the system has no randomness: nothing safe can be done
	}
	if err := m.Set("session-key", hex.EncodeToString(key)); err != nil {
		return nil
	}
	return key
}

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
