package pihole

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/adapters/adaptertest"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// Pausing blocking is POST /api/dns/blocking with a fixed body, sent with the
// session the login gives, and it is said to have happened only when the
// blocking status says so (ADR 0021).
func TestPauseControls(t *testing.T) {
	t.Parallel()
	c := Config{URL: "http://pihole.example.com", Password: "app-password", Control: control.Grant{"gentle"}}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	s := Adapter.Source(c)
	adaptertest.Controls(t, s)
	adaptertest.ControlWords(t, "pihole", s)
	pause, resume := s.Controls[0], s.Controls[1]
	if pause.ID != "pause" || pause.Level != fetch.Gentle || pause.Path != "/api/dns/blocking" || pause.Body != `{"blocking":false,"timer":600}` || pause.Undo != "resume" || pause.Kind != "resolver" {
		t.Fatalf("%+v", pause)
	}
	if resume.ID != "resume" || resume.Body != `{"blocking":true}` {
		t.Fatalf("%+v", resume)
	}
	for _, tc := range []struct {
		c      fetch.Control
		status string
		done   bool
		said   string
	}{
		{pause, `{"blocking":"disabled","timer":598.2}`, true, "pihole.control.pause.done"},
		{pause, `{"blocking":"enabled","timer":null}`, false, ""},
		{resume, `{"blocking":"enabled","timer":null}`, true, "pihole.control.resume.done"},
		{resume, `{"blocking":"disabled","timer":12}`, false, ""},
	} {
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte(tc.status)) }))
		cc := Config{URL: srv.URL}
		if err := cc.Check(); err != nil {
			t.Fatal(err)
		}
		got := tc.c.Check(context.Background(), cc.source, "Pi-hole")
		srv.Close()
		if got.Done != tc.done || got.Said != tc.said {
			t.Errorf("%s with %s: %+v", tc.c.ID, tc.status, got)
		}
	}
}

// testdata holds answers recorded from a scratch Pi-hole 2026.10 (ADR 0008),
// which testdata/fill.sh fills: 57 lookups from four invented clients and
// Pi-hole itself, 18 of them of two denied domains, and the living-room TV
// rate-limited for asking too many. One slot of its history is invented
// beside them, in the same shape: 120 lookups at 21:15 the evening before.
// With a password, Overlook logs in once, and sends the session it gets with
// every read, as X-FTL-SID.
func TestRead(t *testing.T) {
	t.Parallel()
	src := adaptertest.Replay(t, "testdata")
	c := Config{URL: src.URL, Password: "app-password"}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	london, err := time.LoadLocation("Europe/London")
	if err != nil {
		t.Fatal(err)
	}
	p, err := Read(snapshot.WithLookups(context.Background(), true), c, time.Date(2026, 10, 29, 11, 20, 0, 0, london))
	if err != nil {
		t.Fatal(err)
	}
	adaptertest.Validate(t, Adapter, p)
	if _, err := Read(snapshot.WithLookups(context.Background(), true), c, time.Date(2026, 10, 29, 11, 20, 30, 0, london)); err != nil {
		t.Fatal(err)
	}
	sent := src.Sent()
	if login := sent[0]; login.Method != http.MethodPost || login.URL.Path != "/api/auth" || login.Body != `{"password":"app-password"}` {
		t.Errorf("first, the login: %+v", login)
	}
	for _, r := range sent[1:] {
		if r.Header.Get("X-FTL-SID") != "0123abcd0123abcd0123ab=" {
			t.Errorf("%s: read without the session", r.URL)
		}
	}

	// Its ten minutes in the hours of Overlook's time zone.
	f := p.Figures[0]
	if f.Value != 57 || f.Detail.Args["blocked"] != 18 {
		t.Errorf("57 lookups since midnight, 18 blocked: %+v", f)
	}
	if f.Hours[23] != 57 || f.Hours[9] != 120 || f.Within.Hours[23] != 18 || f.Within.Hours[9] != 31 {
		t.Errorf("this hour's and 21:00's, by the hour: %v %v", f.Hours, f.Within.Hours)
	}
	if ch := p.Charts[0]; len(ch.Series[0].Hours) != 24 || ch.Series[0].Hours[9] != 120 {
		t.Errorf("the last day by the hour: %+v", ch)
	}

	rows := p.Sections[0].Rows
	if len(rows) != 7 {
		t.Fatalf("blocking, lookups, blocked, one upstream, blocklists, the rate limit and the image: %+v", rows)
	}
	if r := rows[0]; r.Value.Key != "resolver.on" {
		t.Errorf("blocking: %+v", r)
	}
	if r := rows[2]; r.Value.Args["n"] != 31.6 || r.Detail.Args["n"] != 18 {
		t.Errorf("31.6%% blocked: %+v %+v", r.Value, r.Detail)
	}
	if r := rows[3]; r.Title.Name != "dns.google" || r.Value.Args["n"] != 15 {
		t.Errorf("the one upstream, not the blocklist or the cache: %+v", r)
	}
	if r := rows[4]; r.Value.Args["n"] != 76148 {
		t.Errorf("the blocklists' domains: %+v", r.Value)
	}
	if r := rows[5]; r.Tone != "orange" || !strings.Contains(r.Detail.Name, "Rate-limiting 172.31.53.12") {
		t.Errorf("the rate limit, as Pi-hole words it: %+v", r)
	}
	if r := rows[6]; r.Title.Key != "pihole.image" || r.Value.Name != "2026.10.0" || r.Tone != "" {
		t.Errorf("the image, up to date, and not its parts: %+v %+v", r, rows[7:])
	}
	clients := p.Sections[1].Rows
	if r := clients[0]; r.Title.Name != "living-room-tv" || r.Detail.Name != "172.31.53.12" || r.Value.Args["n"] != 20 {
		t.Errorf("the TV first, by its name: %+v", r)
	}
	if r := clients[len(clients)-1]; r.Title.Name != "127.0.0.1" || r.Detail != nil {
		t.Errorf("Pi-hole itself, by its address: %+v", r)
	}
	if denied := p.Sections[3].Rows; len(denied) != 2 || denied[0].Title.Name != "telemetry.example.net" {
		t.Errorf("the two denied domains: %+v", denied)
	}
}

// Without a password, for a Pi-hole that has none, Overlook never logs in,
// and a password Pi-hole refuses is an error that says so.
func TestLogin(t *testing.T) {
	t.Parallel()
	dir := t.TempDir()
	if err := os.CopyFS(dir, os.DirFS("testdata")); err != nil {
		t.Fatal(err)
	}
	if err := os.Remove(filepath.Join(dir, "api", "auth.json")); err != nil {
		t.Fatal(err)
	}
	src := adaptertest.Replay(t, dir)
	c := Config{URL: src.URL}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	if _, err := Read(snapshot.WithLookups(context.Background(), true), c, time.Date(2026, 10, 29, 11, 20, 0, 0, time.UTC)); err != nil {
		t.Fatal(err)
	}
	for _, r := range src.Sent() {
		if r.Method != http.MethodGet || r.Header.Get("X-FTL-SID") != "" {
			t.Errorf("%s %s: without a password, a login or a session", r.Method, r.URL)
		}
	}

	refused := t.TempDir()
	if err := os.Mkdir(filepath.Join(refused, "api"), 0o750); err != nil {
		t.Fatal(err)
	}
	answer := "HTTP/1.1 401 Unauthorized\r\nContent-Type: application/json; charset=utf-8\r\n\r\n" +
		`{"session":{"valid":false,"totp":false,"sid":null,"validity":-1,"message":"password incorrect"},"took":0.00012}`
	if err := os.WriteFile(filepath.Join(refused, "api", "auth.http"), []byte(answer), 0o600); err != nil {
		t.Fatal(err)
	}
	c = Config{URL: adaptertest.Replay(t, refused).URL, Password: "wrong"}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	if _, err := Read(snapshot.WithLookups(context.Background(), true), c, time.Date(2026, 10, 29, 11, 20, 0, 0, time.UTC)); err == nil || !strings.Contains(err.Error(), "login: HTTP 401") {
		t.Errorf("a password refused: %v", err)
	}
}

func TestConfigCheck(t *testing.T) {
	t.Parallel()
	c := Config{URL: "http://pihole"}
	if err := c.Check(); err != nil || c.Name != "Pi-hole" || c.source.Login != nil {
		t.Errorf("defaults: %+v, %v", c, err)
	}
	for _, bad := range []struct {
		c    Config
		want string
	}{
		{Config{}, "url is missing"},
		{Config{URL: "pihole"}, "url needs"},
	} {
		if err := bad.c.Check(); err == nil || !strings.Contains(err.Error(), bad.want) {
			t.Errorf("%+v: want an error with %q, got %v", bad.c, bad.want, err)
		}
	}
}

// An odd item in one of its answers costs a row, never the source.
func TestBend(t *testing.T) {
	t.Parallel()
	adaptertest.Bend(t, "testdata", func(url string) (snapshot.Parts, error) {
		c := Config{URL: url, Password: "app-password"}
		if err := c.Check(); err != nil {
			return snapshot.Parts{}, err
		}
		return Read(snapshot.WithLookups(context.Background(), true), c, time.Date(2026, 10, 29, 11, 20, 0, 0, time.UTC))
	})
}

// With lookups off Pi-hole is never asked which client asked for what: its
// top clients are read only once the owner has turned lookups on (ADR 0025).
func TestTopClientsAreReadOnlyWithLookupsOn(t *testing.T) {
	t.Parallel()
	for _, on := range []bool{false, true} {
		var mu sync.Mutex
		var asked []string
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			mu.Lock()
			asked = append(asked, r.URL.Path)
			mu.Unlock()
			_, _ = w.Write([]byte(`{}`))
		}))
		c := Config{URL: srv.URL}
		if err := c.Check(); err != nil {
			t.Fatal(err)
		}
		_, err := Read(snapshot.WithLookups(context.Background(), on), c, time.Date(2026, 10, 29, 11, 20, 0, 0, time.UTC))
		srv.Close()
		if err != nil {
			t.Fatal(err)
		}
		got := slices.Contains(asked, "/api/stats/top_clients")
		if got != on {
			t.Errorf("lookups on: %v, but top clients asked for: %v (%v)", on, got, asked)
		}
		if !slices.Contains(asked, "/api/stats/top_domains") {
			t.Errorf("the domains are read whatever the switch says: %v", asked)
		}
	}
}
