package memory

// Fact is one thing the owner says of a thing, which no source does (ADR
// 0028): a name, that a client is known, the person it belongs to, the check
// that watches it, the thing it is the same machine as, or a pair they said
// is not the same ("not"). Thing is its address without the hash, as
// kind/source/id, and a person's is person/<name>.
//
// They are kept until the owner takes them away, not for the config's keep,
// since the owner wrote them and nothing else holds them (ADR 0028).
type Fact struct{ Thing, Fact, Value string }

// Facts are every fact the owner has set. An error is read as none, since the
// page is drawn without them.
func (m *Memory) Facts() []Fact {
	rows, err := m.db.QueryContext(ctx, `SELECT thing, fact, value FROM facts ORDER BY thing, fact, value`)
	if err != nil {
		return nil
	}
	defer rows.Close()
	var out []Fact
	for rows.Next() {
		var f Fact
		if rows.Scan(&f.Thing, &f.Fact, &f.Value) == nil {
			out = append(out, f)
		}
	}
	return out
}

// Say sets fact of thing to value, in place of what it was: a name, a person.
func (m *Memory) Say(thing, fact, value string) error {
	tx, err := m.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback() }()
	if _, err := tx.ExecContext(ctx, `DELETE FROM facts WHERE thing = ? AND fact = ?`, thing, fact); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, `INSERT INTO facts (thing, fact, value) VALUES (?, ?, ?)`, thing, fact, value); err != nil {
		return err
	}
	return tx.Commit()
}

// Add adds value to fact of thing, beside the values it has, as each pair
// said not to be the same.
func (m *Memory) Add(thing, fact, value string) error {
	_, err := m.db.ExecContext(ctx, `INSERT OR IGNORE INTO facts (thing, fact, value) VALUES (?, ?, ?)`, thing, fact, value)
	return err
}

// Forget takes value from fact of thing, or, with no value, the fact whole.
func (m *Memory) Forget(thing, fact, value string) error {
	if value == "" {
		_, err := m.db.ExecContext(ctx, `DELETE FROM facts WHERE thing = ? AND fact = ?`, thing, fact)
		return err
	}
	_, err := m.db.ExecContext(ctx, `DELETE FROM facts WHERE thing = ? AND fact = ? AND value = ?`, thing, fact, value)
	return err
}
