package snapshot

import (
	"cmp"
	"slices"
	"strings"
	"time"
)

// Certificate is one a source gives, such as one a reverse proxy serves
// (CONTEXT.md, Certificate). Certificates makes Security's rows of them, so
// that every certificate looks the same on the page, whichever adapter reads
// it (ADR 0024).
type Certificate struct {
	// Name is what it is for, such as its common name, which is also its
	// identifier in its source.
	Name string
	// Names are every name it holds, where the source says them.
	Names []string
	// Issuer is who issued it, as the source words it, or empty.
	Issuer Text
	// Until is when it ends.
	Until time.Time
}

// Certificates are the certificates one source reads.
type Certificates []Certificate

// Parts are the certificates' section in Security, the one that ends first
// first: its time left, orange once that is within soon, the source's own
// warning, and red once it has ended. Each is a thing with its issuer, names
// and end as facts.
func (c Certificates) Parts(now time.Time, soon time.Duration) Parts {
	if len(c) == 0 {
		return Parts{}
	}
	sorted := slices.SortedFunc(slices.Values(c), func(a, b Certificate) int {
		return cmp.Or(a.Until.Compare(b.Until), cmp.Compare(a.Name, b.Name))
	})
	rows := make([]Row, len(sorted))
	for i, cert := range sorted {
		left := cert.Until.Sub(now)
		row := Row{Title: Text{Name: cert.Name}, Value: Msg("certificate.expires", map[string]any{"ms": left.Milliseconds()})}
		if cert.Issuer.Key != "" || cert.Issuer.Name != "" {
			row.Detail = &cert.Issuer
		}
		switch {
		case left <= 0:
			row.Value, row.Tone = Msg("certificate.expired", map[string]any{"ms": -left.Milliseconds()}), "red"
		case left <= soon:
			row.Tone = "orange"
		}
		var facts []Fact
		if row.Detail != nil {
			facts = append(facts, Fact{Label: Text{Key: "certificate.fact.issuer"}, Value: cert.Issuer})
		}
		if names := strings.Join(cert.Names, ", "); names != "" && names != cert.Name {
			facts = append(facts, Fact{Label: Text{Key: "certificate.fact.names"}, Value: Text{Name: names}})
		}
		// The time left is in days, which a list sorts by; once it has ended,
		// it says how long ago, as the row does.
		leftFact := Fact{Label: Text{Key: "certificate.fact.left"}, Value: *Msg("span.days", map[string]any{"n": int(left / (24 * time.Hour))})}
		if left <= 0 {
			leftFact.Value = *row.Value
		}
		facts = append(facts, leftFact)
		facts = append(facts, Fact{Label: Text{Key: "certificate.fact.until"}, Value: *Msg("certificate.until", map[string]any{"at": cert.Until})})
		row.Thing = &Thing{Kind: "certificate", ID: cert.Name, Facts: facts}
		rows[i] = row
	}
	return Parts{Sections: []Section{{Area: "security", Title: CertificatesSection, Rows: rows}}}
}
