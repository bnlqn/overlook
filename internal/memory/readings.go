package memory

import "time"

// Record keeps value as the reading of measure of a thing of source, in the
// hour at is in; a later reading of the same hour replaces it. It forgets
// the readings past their keep.
func (m *Memory) Record(source, thing, measure string, value float64, at time.Time) error {
	if _, err := m.db.ExecContext(ctx, `INSERT OR REPLACE INTO readings (source, thing, measure, hour, value) VALUES (?, ?, ?, ?, ?)`,
		source, thing, measure, at.Unix()/3600, value); err != nil {
		return err
	}
	_, err := m.db.ExecContext(ctx, `DELETE FROM readings WHERE hour <= ?`, at.Add(-m.keep.Readings).Unix()/3600)
	return err
}

// Readings are the hourly readings of measure of a thing of source, from
// the first it has to the hour of now, oldest first, and the start of that
// first hour: when its history began. An hour with none takes the one before,
// since a line can't be drawn through nothing. None where there are no
// readings.
//
// ponytail: an hour nobody looked in, so with no reading, draws the last
// level as if it held. Overlook reads only when asked, so such a gap is a
// quiet hour for it; if gaps need showing, return them as gaps.
func (m *Memory) Readings(source, thing, measure string, now time.Time) ([]float64, time.Time) {
	this := now.Unix() / 3600
	rows, err := m.db.QueryContext(ctx, `SELECT hour, value FROM readings WHERE source = ? AND thing = ? AND measure = ? AND hour > ? AND hour <= ? ORDER BY hour`,
		source, thing, measure, this-int64(m.keep.Readings/time.Hour), this)
	if err != nil {
		return nil, time.Time{}
	}
	defer rows.Close()
	var out []float64
	var first int64
	for rows.Next() {
		var hour int64
		var v float64
		if rows.Scan(&hour, &v) != nil {
			continue
		}
		if out == nil {
			first = hour
		}
		for int64(len(out)) < hour-first {
			out = append(out, out[len(out)-1])
		}
		out = append(out, v)
	}
	if out == nil {
		return nil, time.Time{}
	}
	for int64(len(out)) <= this-first {
		out = append(out, out[len(out)-1])
	}
	return out, time.Unix(first*3600, 0)
}
