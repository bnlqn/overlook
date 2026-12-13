// Package control is how Overlook changes a source, when its owner has
// granted it and asked for it (ADR 0021): which controls are offered, the
// confirmation each level needs, the run, the check afterwards that the source
// shows the change, and the record of it. It never sends anything itself: the
// request goes through a fetch.Source, which sends only what its adapter's
// fixed list holds.
package control

import (
	"cmp"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"sync"
	"time"

	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/memory"
)

// Grant is the owner's leave, in a source's config under `control:`, to take
// its controls: each entry is a control's ID, or a level (gentle, disruptive
// or stopping) for every control of that level. An empty grant is no leave.
type Grant []string

// has says whether the grant covers c.
func (g Grant) has(c fetch.Control) bool {
	return slices.Contains(g, c.ID) || slices.Contains(g, string(c.Level))
}

// CheckGrant refuses a grant that names something no control of the source is
// called, so that a typo never grants less than the owner meant.
func CheckGrant(g Grant, list []fetch.Control) error {
	for _, name := range g {
		if name == string(fetch.Gentle) || name == string(fetch.Disruptive) || name == string(fetch.Stopping) {
			continue
		}
		if !slices.ContainsFunc(list, func(c fetch.Control) bool { return c.ID == name }) {
			return fmt.Errorf("%q is neither a level nor a control of this source", name)
		}
	}
	return nil
}

// Target is one source that declares controls, with what the owner granted.
type Target struct {
	// Source is its name in the config; Adapter its adapter's key, which
	// names its words.
	Source, Adapter string
	Src             fetch.Source
	Grant           Grant
}

// Offer is a control the owner may ask for, as the page needs to draw it.
type Offer struct {
	Source  string `json:"source"`
	Adapter string `json:"adapter"`
	ID      string `json:"id"`
	Level   string `json:"level"`
	Kind    string `json:"kind"`
	Undo    string `json:"undo,omitempty"`
}

// Request is the owner's asking for one control.
type Request struct {
	Source, Control string
	// Thing is the identifier the control acts on, Name what the page called
	// it. Overlook doesn't trust Name: a stopping control asks for the thing's
	// own name, from the snapshot, to be typed.
	Thing, Name string
	// Confirmed says the owner saw the confirmation; Typed is what they
	// typed in it.
	Confirmed bool
	Typed     string
	Who       string
}

// Run is one control that is running.
type Run struct {
	ID      int64     `json:"id"`
	Source  string    `json:"source"`
	Control string    `json:"control"`
	Adapter string    `json:"adapter"`
	Thing   string    `json:"thing"`
	Name    string    `json:"name"`
	Since   time.Time `json:"since"`
	// Timeout is how long Overlook waits for the source to show the change,
	// for the band's bar.
	Timeout time.Duration `json:"timeout"`
}

// Result is how a run ended.
type Result struct {
	Run
	Done bool `json:"done"`
	// Said and Args are the page's words for what the source says now.
	Said string         `json:"said"`
	Args map[string]any `json:"args,omitempty"`
	Took time.Duration  `json:"took"`
}

// The ways a request is refused, each recorded.
var (
	ErrNotOffered  = errors.New("that control isn't offered")
	ErrUnconfirmed = errors.New("that control needs its confirmation")
	ErrBusy        = errors.New("a control is running on that thing already")
	ErrNoRecord    = errors.New("there is no memory to record it in")
)

// Service offers and runs the controls of every source that declares some.
type Service struct {
	// Every is how often the source is read again to see the change, and
	// Timeout how long that is tried before the control is said to have
	// failed.
	Every, Timeout time.Duration
	// Names says what a source's thing of a kind is called, as the snapshot
	// has it, or that it has none. A stopping control asks for this name to
	// be typed, so the name is the server's to know and never the request's.
	Names func(source, kind, thing string) (string, bool)

	root    context.Context
	targets []Target
	mem     *memory.Memory
	now     func() time.Time

	mu       sync.Mutex
	running  map[int64]Run
	finished []Result
}

// recent is how many finished runs the page can still read, for its toast.
const recent = 20

// New makes a service of targets, which keeps its record in mem and runs
// controls until ctx ends. With no memory nothing is offered: a control that
// can't be recorded isn't taken.
func New(ctx context.Context, targets []Target, mem *memory.Memory) *Service {
	return &Service{
		Every: 2 * time.Second, Timeout: 30 * time.Second,
		root: ctx, targets: targets, mem: mem, now: time.Now, running: map[int64]Run{},
	}
}

func (s *Service) target(source string) (Target, bool) {
	i := slices.IndexFunc(s.targets, func(t Target) bool { return t.Source == source })
	if i < 0 {
		return Target{}, false
	}
	return s.targets[i], true
}

func offered(t Target, c fetch.Control) bool { return t.Src.CanWrite() && t.Grant.has(c) }

// Offered is every control the owner may ask for: granted, with a key that
// can write, and somewhere to record it. Like Running and Finished it is an
// empty list, never nil, so that the page is sent a list to read.
func (s *Service) Offered() []Offer {
	out := []Offer{}
	if s == nil || s.mem == nil {
		return out
	}
	for _, t := range s.targets {
		for _, c := range t.Src.Controls {
			if offered(t, c) {
				out = append(out, Offer{Source: t.Source, Adapter: t.Adapter, ID: c.ID, Level: string(c.Level), Kind: c.Kind, Undo: c.Undo})
			}
		}
	}
	return out
}

// Running is what is running now, oldest first.
func (s *Service) Running() []Run {
	s.mu.Lock()
	defer s.mu.Unlock()
	out := make([]Run, 0, len(s.running))
	for _, r := range s.running {
		out = append(out, r)
	}
	slices.SortFunc(out, func(a, b Run) int { return int(a.ID - b.ID) })
	return out
}

// Finished is the last runs to end, oldest first.
func (s *Service) Finished() []Result {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]Result{}, s.finished...)
}

// short keeps a field of a request that is written to the record to a length
// a record can hold.
func short(s string) string {
	if r := []rune(s); len(r) > 200 {
		return string(r[:200])
	}
	return s
}

// Run takes a request: it records it, and refuses it, without sending
// anything, unless the control is offered, confirmed as its level asks and
// not already running on its thing. Otherwise it sends the control in the
// background and reads the source again until it shows the change; the result
// is in Finished and in the record.
func (s *Service) Run(r Request) (int64, error) {
	if s.mem == nil {
		return 0, ErrNoRecord
	}
	line := memory.Entry{At: s.now(), Who: short(r.Who), Source: short(r.Source), Control: short(r.Control), Thing: short(r.Thing), Name: short(r.Name)}
	refuse := func(err error, why string) (int64, error) {
		line.Outcome, line.Said = "refused", `{"key":"control.refused.`+why+`"}`
		if _, werr := s.mem.Asked(line); werr != nil {
			return 0, werr
		}
		return 0, err
	}
	t, ok := s.target(r.Source)
	var c fetch.Control
	if ok {
		i := slices.IndexFunc(t.Src.Controls, func(c fetch.Control) bool { return c.ID == r.Control })
		if ok = i >= 0; ok {
			c = t.Src.Controls[i]
			line.Level = string(c.Level)
		}
	}
	if !ok || !offered(t, c) {
		return refuse(ErrNotOffered, "not_offered")
	}
	// The confirmation is the page's to draw and the server's to insist on:
	// a request that skips it is refused, whoever sent it. The name to type
	// is the thing's own, as the snapshot has it; the request's is only what
	// the page showed, and a request that types what it says the name is has
	// typed nothing.
	name, known := "", false
	if s.Names != nil {
		name, known = s.Names(r.Source, c.Kind, r.Thing)
	}
	if known {
		line.Name, r.Name = short(name), name
	}
	if c.Level != fetch.Gentle && !r.Confirmed || c.Level == fetch.Stopping && (!known || name == "" || r.Typed != name) {
		return refuse(ErrUnconfirmed, "unconfirmed")
	}
	// Checked and taken under one lock, so that two requests for one thing
	// can't both run.
	s.mu.Lock()
	for _, x := range s.running {
		if x.Source == r.Source && x.Thing == r.Thing {
			s.mu.Unlock()
			return refuse(ErrBusy, "busy")
		}
	}
	id, err := s.mem.Asked(line)
	if err != nil {
		s.mu.Unlock()
		return 0, err
	}
	run := Run{ID: id, Source: r.Source, Control: c.ID, Adapter: t.Adapter, Thing: r.Thing, Name: r.Name, Since: line.At, Timeout: cmp.Or(c.Within, s.Timeout)}
	s.running[id] = run
	s.mu.Unlock()
	go s.carryOut(t, c, run)
	return id, nil
}

// carryOut sends the control, then reads the source until it shows the
// change or the time is out, and records how it ended. The answer to the
// request alone is never taken as proof (ADR 0021).
func (s *Service) carryOut(t Target, c fetch.Control, run Run) {
	ctx, cancel := context.WithTimeout(s.root, cmp.Or(c.Within, s.Timeout))
	defer cancel()
	out := fetch.Outcome{Said: "control.failed.sent"}
	if err := t.Src.Do(ctx, c, run.Thing); err == nil {
		out = s.until(ctx, t, c, run.Thing)
	}
	took := s.now().Sub(run.Since)
	said, _ := json.Marshal(map[string]any{"key": out.Said, "args": out.Args})
	outcome := "failed"
	if out.Done {
		outcome = "done"
	}
	// A record that can't be written is the one failure with no one to tell:
	// the owner sees the result on the page all the same.
	_ = s.mem.Ended(run.ID, outcome, string(said), took)
	s.mu.Lock()
	delete(s.running, run.ID)
	s.finished = append(s.finished, Result{Run: run, Done: out.Done, Said: out.Said, Args: out.Args, Took: took})
	if len(s.finished) > recent {
		s.finished = s.finished[len(s.finished)-recent:]
	}
	s.mu.Unlock()
}

// until reads the source again, as often as Every says, until it shows the
// change or the time is out, and gives the last thing it said.
func (s *Service) until(ctx context.Context, t Target, c fetch.Control, thing string) fetch.Outcome {
	out := fetch.Outcome{Said: "control.failed.unseen"}
	for {
		if got := c.Check(ctx, t.Src, thing); got.Done || got.Said != "" {
			out = got
		}
		if out.Done {
			return out
		}
		select {
		case <-ctx.Done():
			return out
		case <-time.After(s.Every):
		}
	}
}

// Declared is a control a source's adapter declares, granted or not, as
// The Controls page in Settings shows it (ADR 0021): the owner sees what could be
// granted and what to write, not only what is.
type Declared struct {
	Source  string `json:"source"`
	Adapter string `json:"adapter"`
	ID      string `json:"id"`
	Level   string `json:"level"`
	Kind    string `json:"kind"`
	Granted bool   `json:"granted"`
	// Write says the source's key can write at all, which a grant needs.
	Write bool `json:"write"`
}

// Declared lists every control of every source that declares some.
func (s *Service) Declared() []Declared {
	out := []Declared{}
	if s == nil {
		return out
	}
	for _, t := range s.targets {
		for _, c := range t.Src.Controls {
			out = append(out, Declared{Source: t.Source, Adapter: t.Adapter, ID: c.ID, Level: string(c.Level), Kind: c.Kind, Granted: t.Grant.has(c), Write: t.Src.CanWrite()})
		}
	}
	return out
}
