package control_test

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/memory"
)

// fixture is a source that takes three controls, one of each level, whose
// check says done once the source has been sent the control.
type fixture struct {
	svc   *control.Service
	mem   *memory.Memory
	sent  atomic.Int32
	works atomic.Bool
}

func newFixture(t *testing.T, grant control.Grant, writes bool) *fixture {
	t.Helper()
	f := &fixture{}
	f.works.Store(true)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPost {
			f.sent.Add(1)
		}
		w.WriteHeader(http.StatusNoContent)
	}))
	t.Cleanup(srv.Close)
	check := func(context.Context, fetch.Source, string) fetch.Outcome {
		return fetch.Outcome{Done: f.works.Load() && f.sent.Load() > 0, Said: "fixture.control.said", Args: map[string]any{"n": 1}}
	}
	list := []fetch.Control{
		{ID: "pause", Level: fetch.Gentle, Method: "POST", Path: "/pause", Kind: "guest", Check: check, Undo: "resume"},
		{ID: "resume", Level: fetch.Gentle, Method: "POST", Path: "/resume", Kind: "guest", Check: check},
		{ID: "restart", Level: fetch.Disruptive, Method: "POST", Path: "/{thing}/restart", Kind: "guest", Check: check},
		{ID: "stop", Level: fetch.Stopping, Method: "POST", Path: "/{thing}/stop", Kind: "guest", Check: check},
	}
	src := fetch.Source{URL: srv.URL, Controls: list}
	if writes {
		src.Write = http.Header{"X-Key": {"w"}}
	}
	if err := src.Check(); err != nil {
		t.Fatal(err)
	}
	m, err := memory.Open(t.TempDir(), memory.Keep{Clients: 90 * 24 * time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = m.Close() })
	f.mem = m
	f.svc = control.New(t.Context(), []control.Target{{Source: "Fixture", Adapter: "fixture", Src: src, Grant: grant}}, m)
	f.svc.Every, f.svc.Timeout = 5*time.Millisecond, 200*time.Millisecond
	// What the snapshot knows: the guest "web" is called "web", and "db" is called "Database".
	f.svc.Names = func(source, kind, thing string) (string, bool) {
		name, ok := map[string]string{"web": "web", "db": "Database"}[thing]
		return name, ok && source == "Fixture" && kind == "guest"
	}
	return f
}

func (f *fixture) lines() []memory.Entry { return f.mem.Entries(time.Now().Add(-time.Hour), 50) }

func (f *fixture) wait(t *testing.T) {
	t.Helper()
	for range 200 {
		if len(f.svc.Running()) == 0 {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatal("the control never ended")
}

func ask(id, thing string) control.Request {
	return control.Request{Source: "Fixture", Control: id, Thing: thing, Name: thing, Who: "owner"}
}

// With no grant, or no write key, no control is offered, and one asked for
// anyway is refused, sent nowhere and recorded.
func TestNothingIsOfferedUntilGranted(t *testing.T) {
	t.Parallel()
	for name, f := range map[string]*fixture{
		"no grant":     newFixture(t, nil, true),
		"no write key": newFixture(t, control.Grant{"gentle", "restart"}, false),
	} {
		if got := f.svc.Offered(); len(got) != 0 {
			t.Errorf("%s: offered %v", name, got)
		}
		if _, err := f.svc.Run(ask("pause", "x")); !errors.Is(err, control.ErrNotOffered) {
			t.Errorf("%s: %v", name, err)
		}
		if f.sent.Load() != 0 {
			t.Errorf("%s: the source was sent something", name)
		}
		if l := f.lines(); len(l) != 1 || l[0].Outcome != "refused" || l[0].Who != "owner" || l[0].Control != "pause" {
			t.Errorf("%s: the refusal is in the record: %+v", name, l)
		}
	}
}

// A grant is by level or one by one, and offers only what it names.
func TestGrantByLevelOrOneByOne(t *testing.T) {
	t.Parallel()
	f := newFixture(t, control.Grant{"gentle", "restart"}, true)
	var got []string
	for _, o := range f.svc.Offered() {
		got = append(got, o.ID)
	}
	if len(got) != 3 || got[0] != "pause" || got[1] != "resume" || got[2] != "restart" {
		t.Errorf("offered %v, want pause, resume, restart", got)
	}
	if err := control.CheckGrant(control.Grant{"gentle", "restart"}, []fetch.Control{{ID: "restart", Level: fetch.Disruptive}}); err != nil {
		t.Error(err)
	}
	if err := control.CheckGrant(control.Grant{"retsart"}, []fetch.Control{{ID: "restart", Level: fetch.Disruptive}}); err == nil {
		t.Error("a grant of something no control is called was accepted")
	}
}

// A gentle control runs at once; the page's answer is its check afterwards,
// and the record says who, what, when and how it ended.
func TestAGentleControlRunsAndIsChecked(t *testing.T) {
	t.Parallel()
	f := newFixture(t, control.Grant{"gentle"}, true)
	if _, err := f.svc.Run(ask("pause", "web")); err != nil {
		t.Fatal(err)
	}
	f.wait(t)
	l := f.lines()
	if len(l) != 1 || l[0].Outcome != "done" || l[0].Source != "Fixture" || l[0].Thing != "web" || l[0].Who != "owner" || l[0].Said == "" {
		t.Fatalf("%+v", l)
	}
	if done := f.svc.Finished(); len(done) != 1 || !done[0].Done {
		t.Errorf("finished: %+v", done)
	}
}

// A control whose check never says it happened ends failed, and says so.
func TestAControlThatDidNotHappenFails(t *testing.T) {
	t.Parallel()
	f := newFixture(t, control.Grant{"gentle"}, true)
	f.works.Store(false)
	if _, err := f.svc.Run(ask("pause", "web")); err != nil {
		t.Fatal(err)
	}
	f.wait(t)
	if l := f.lines(); len(l) != 1 || l[0].Outcome != "failed" {
		t.Fatalf("a request the source answered is not proof: %+v", l)
	}
}

// A disruptive control is sent only once confirmed, a stopping one only with
// the thing's name typed, whatever the page did.
func TestConfirmation(t *testing.T) {
	t.Parallel()
	f := newFixture(t, control.Grant{"disruptive", "stopping"}, true)
	if _, err := f.svc.Run(ask("restart", "web")); !errors.Is(err, control.ErrUnconfirmed) {
		t.Errorf("unconfirmed restart: %v", err)
	}
	stop := ask("stop", "web")
	stop.Confirmed = true
	if _, err := f.svc.Run(stop); !errors.Is(err, control.ErrUnconfirmed) {
		t.Errorf("a stop with no name typed: %v", err)
	}
	stop.Typed = "wrong"
	if _, err := f.svc.Run(stop); !errors.Is(err, control.ErrUnconfirmed) {
		t.Errorf("a stop with another name typed: %v", err)
	}
	if f.sent.Load() != 0 {
		t.Fatal("something was sent without its confirmation")
	}
	if n := len(f.lines()); n != 3 {
		t.Errorf("%d refusals recorded, want 3", n)
	}
	stop.Typed = "web"
	if _, err := f.svc.Run(stop); err != nil {
		t.Fatal(err)
	}
	f.wait(t)
	if f.sent.Load() != 1 {
		t.Errorf("sent %d", f.sent.Load())
	}
	restart := ask("restart", "web")
	restart.Confirmed = true
	if _, err := f.svc.Run(restart); err != nil {
		t.Fatal(err)
	}
	f.wait(t)
}

// The name a stopping control asks to have typed is the thing's own, as the
// snapshot has it, never the one the request brings: a request that types
// what it says the name is has typed nothing.
func TestTheNameTypedIsTheThingsOwn(t *testing.T) {
	t.Parallel()
	f := newFixture(t, control.Grant{"stopping"}, true)
	for name, r := range map[string]control.Request{
		"a name the request makes up":         {Source: "Fixture", Control: "stop", Thing: "db", Name: "x", Confirmed: true, Typed: "x", Who: "owner"},
		"the thing's id, not its name":        {Source: "Fixture", Control: "stop", Thing: "db", Name: "db", Confirmed: true, Typed: "db", Who: "owner"},
		"a thing the snapshot doesn't have":   {Source: "Fixture", Control: "stop", Thing: "ghost", Name: "ghost", Confirmed: true, Typed: "ghost", Who: "owner"},
		"the name claimed, another one typed": {Source: "Fixture", Control: "stop", Thing: "db", Name: "Database", Confirmed: true, Typed: "database", Who: "owner"},
	} {
		if _, err := f.svc.Run(r); !errors.Is(err, control.ErrUnconfirmed) {
			t.Errorf("%s: %v", name, err)
		}
	}
	if f.sent.Load() != 0 {
		t.Fatal("something was sent without the thing's own name typed")
	}
	// The thing's own name, with the request's own Name field wrong or empty, is enough,
	// and the record keeps the real name.
	if _, err := f.svc.Run(control.Request{Source: "Fixture", Control: "stop", Thing: "db", Confirmed: true, Typed: "Database", Who: "owner"}); err != nil {
		t.Fatal(err)
	}
	f.wait(t)
	if l := f.lines(); l[0].Name != "Database" {
		t.Errorf("the record's name: %+v", l[0])
	}
	f.svc.Names = nil
	if _, err := f.svc.Run(control.Request{Source: "Fixture", Control: "stop", Thing: "web", Confirmed: true, Typed: "web", Name: "web", Who: "owner"}); !errors.Is(err, control.ErrUnconfirmed) {
		t.Errorf("with no way to know a name nothing stops: %v", err)
	}
}

// Only one control runs on a thing at a time.
func TestOneAtATimeOnAThing(t *testing.T) {
	t.Parallel()
	f := newFixture(t, control.Grant{"gentle"}, true)
	f.works.Store(false)
	if _, err := f.svc.Run(ask("pause", "web")); err != nil {
		t.Fatal(err)
	}
	if _, err := f.svc.Run(ask("resume", "web")); !errors.Is(err, control.ErrBusy) {
		t.Errorf("a second control on the thing: %v", err)
	}
	if got := f.svc.Running(); len(got) != 1 || got[0].Control != "pause" || got[0].Thing != "web" {
		t.Errorf("running: %+v", got)
	}
	f.wait(t)
}
