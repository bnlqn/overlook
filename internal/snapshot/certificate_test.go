package snapshot

import (
	"testing"
	"time"
)

// Every certificate is a row in Security, soonest to end first, whichever
// adapter reads it: orange within its adapter's warning, red once ended.
func TestCertificates(t *testing.T) {
	t.Parallel()
	now := time.Date(2026, 10, 28, 10, 0, 0, 0, time.UTC)
	day := 24 * time.Hour
	p := Certificates{
		{Name: "vault.example.com", Issuer: Text{Name: "R11"}, Until: now.Add(60 * day)},
		{Name: "nas.example.com", Issuer: Text{Name: "R11"}, Names: []string{"nas.example.com", "nas2.example.com"}, Until: now.Add(9 * day)},
		{Name: "old.example.com", Until: now.Add(-2 * day)},
	}.Parts(now, 30*day)
	if len(p.Sections) != 1 || p.Sections[0].Area != "security" || p.Sections[0].Title.Key != "section.certificates" {
		t.Fatalf("one section in Security: %+v", p)
	}
	rows := p.Sections[0].Rows
	if rows[0].Title.Name != "old.example.com" || rows[1].Title.Name != "nas.example.com" || rows[2].Title.Name != "vault.example.com" {
		t.Fatalf("the one that ends first comes first: %+v", rows)
	}
	if r := rows[0]; r.Tone != "red" || r.Value.Key != "certificate.expired" || r.Thing.Kind != "certificate" || r.Thing.ID != "old.example.com" {
		t.Errorf("ended, red: %+v", r)
	}
	if r := rows[1]; r.Tone != "orange" || r.Value.Key != "certificate.expires" || r.Detail.Name != "R11" {
		t.Errorf("near its end, orange, issuer under it: %+v", r)
	}
	if r := rows[2]; r.Tone != "" {
		t.Errorf("far from its end, no tone: %+v", r)
	}
	f := rows[1].Thing.Facts
	if len(f) != 4 || f[0].Label.Key != "certificate.fact.issuer" || f[2].Label.Key != "certificate.fact.left" || f[2].Value.Args["n"] != 9 {
		t.Errorf("issuer, names, days left and until as facts: %+v", f)
	}
	if f := rows[0].Thing.Facts; len(f) != 2 || f[0].Label.Key != "certificate.fact.left" || f[0].Value.Key != "certificate.expired" {
		t.Errorf("no issuer, no names, and how long ago it ended in place of the days left: %+v", f)
	}
	if p := (Certificates{}).Parts(now, day); len(p.Sections) != 0 {
		t.Errorf("no certificates, no section: %+v", p)
	}
}
