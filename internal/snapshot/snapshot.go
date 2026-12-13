// Package snapshot holds Overlook's shapes, which every adapter gives back and
// the page draws, and reads every source into a snapshot when the page asks
// (ADR 0022).
package snapshot

import (
	"context"
	"encoding/json"
	"log/slog"
	"math"
	"runtime/debug"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/internal/memory"
)

const (
	// fresh is how long a snapshot is served before the next request reads
	// every source again.
	fresh = 30 * time.Second
	// Timeout is how long each source has to answer.
	Timeout = 10 * time.Second
)

// Version is the Overlook reading, as the tag it was built at without its v,
// such as 0.2.0, which Go records; none when Go records none, as with go run.
var Version = func() string {
	info, ok := debug.ReadBuildInfo()
	if !ok || info.Main.Version == "(devel)" {
		return ""
	}
	return strings.TrimPrefix(info.Main.Version, "v")
}()

// Snapshot is every source's parts as read at one moment, the config's
// links, and the state of each check, app, tool, area and the homelab,
// decided from them (ADR 0017). A source that didn't answer is marked so and
// gives no parts.
type Snapshot struct {
	At      time.Time    `json:"at"`
	Sources []SourceRead `json:"sources"`
	Parts
	Apps  []Link `json:"apps"`
	Tools []Link `json:"tools"`
	// Areas are the five, in the page's order.
	Areas   []Area  `json:"areas"`
	Homelab Homelab `json:"homelab"`
	// Version is the Overlook that read it, which the page names at its foot.
	Version string `json:"version,omitempty"`
	// Memory says whether Overlook has a memory, and why not if it hasn't.
	Memory Memory `json:"memory"`
	// Findings are what Overlook finds that no check engine sees, each as
	// its address answers now (ADR 0027).
	Findings []Finding `json:"findings"`
	// Told, People and Suggestions are what the owner says of things, from
	// the config and the memory, and what Overlook only suggests (ADR 0028).
	Told        []Told       `json:"told,omitempty"`
	People      []Person     `json:"people,omitempty"`
	Suggestions []Suggestion `json:"suggestions,omitempty"`
	// Lookups says the owner turned on giving the resolvers' lookups to
	// clients (ADR 0025); off until they do. It is read from the memory each
	// time, like the record, so a change shows at once.
	Lookups bool `json:"lookups,omitempty"`
}

// Memory says whether Overlook keeps a memory of its own (ADR 0022). Why is
// the reason it has none, in the page's words, and is left out when the
// reason is that the owner never gave Overlook a memory to open.
type Memory struct {
	Kept bool  `json:"kept"`
	Why  *Text `json:"why,omitempty"`
}

// SourceRead is a source as the last read found it: what it is, and whether
// it answered.
type SourceRead struct {
	Name string `json:"name"`
	// Adapter is the adapter that reads it, such as adguard: with another
	// source of the same, the page names each one's parts.
	Adapter string `json:"adapter"`
	// Area is its adapter's home area, if it has one, where the page says
	// when it didn't answer. A check engine's, such as Gatus's, is every
	// area.
	Area string `json:"area,omitempty"`
	// Kind is what it's for, if it has one: checkengine, todolist, resolver
	// or mediaserver (ADR 0012). The page asks by it: it names a source that
	// answered but gave none of what others of its kind add up, and the
	// homelab is down when it has check engines and none answered.
	Kind string `json:"kind,omitempty"`
	// Storage says it gives stores or backup runs, which go in Storage
	// whatever its home area (ADR 0016): the page names it there too when
	// it didn't answer.
	Storage bool `json:"storage,omitempty"`
	// Icon is its adapter's logo, a file in icons/, which the page draws
	// beside what the source gives.
	Icon     string `json:"icon,omitempty"`
	Answered bool   `json:"answered"`
	// Error is short and never holds the source's URL (see fetch.Source).
	Error string `json:"error,omitempty"`
	// Why is the kind of failure its error is, where the fetch can tell
	// (fetch.Why), so that Settings' Gaps can say what to do about it.
	Why string `json:"why,omitempty"`
	// Took is how long the read took, in milliseconds, for Sources.
	Took int64 `json:"took"`
}

// Source is one source, read by its adapter at the moment it's given.
type Source struct {
	Name    string
	Adapter string
	Area    string
	Kind    string
	Storage bool
	// Clients says it gives clients, which are read every five minutes
	// whether anyone looks or not, so that one that comes and goes is seen
	// (ADR 0022).
	Clients bool
	Icon    string
	Read    func(context.Context, time.Time) (Parts, error)
}

// Adapter is what an adapter says it is, once, in its own package, for the
// config, the setup page and its contract test to read: the key of its
// sources in overlook.yaml, its home area and kind, if it has them, whether
// it gives stores or backup runs, which go in Storage whatever its home area
// (ADR 0016), and its read of one source, configured as C.
type Adapter[C any] struct {
	Key     string
	Area    string
	Kind    string
	Storage bool
	// Clients says it gives clients (Source.Clients).
	Clients bool
	Read    func(context.Context, C, time.Time) (Parts, error)
	// Source gives the fetch.Source of a source configured as C, once
	// checked, for an adapter that declares controls (ADR 0021): its list is
	// in the source's Controls, the owner's grant in C's field of type
	// control.Grant. An adapter with no controls leaves it nil.
	Source func(C) fetch.Source
}

// ClientsEvery is how often the sources that give clients are read, whether
// anyone looks or not (ADR 0022).
const ClientsEvery = 5 * time.Minute

// Reader reads every source into a snapshot when asked and the last is
// older than fresh, and keeps what it saw of clients in the memory, if it
// has one (ADR 0022).
type Reader struct {
	sources     []Source
	apps, tools []Link
	// mem is the memory, or nil; why is the reason it is nil, if there is one.
	mem *memory.Memory
	why *Text

	mu   sync.Mutex
	last Snapshot
	// waits says, of each source, whether a reading waits on it now.
	waits []atomic.Bool
	// warned are the links already warned of, so the log says it once.
	warned map[string]bool
	// said is what the config's `things:` says (ADR 0018 (ties)).
	said []Said
}

// Say gives the reader what the config's `things:` says of things.
func (r *Reader) Say(said []Said) { r.said = said }

// Owns says whether the config says fact of thing, which the page can't then
// change, since the config wins (ADR 0028).
func (r *Reader) Owns(thing, fact string) bool {
	for _, s := range r.said {
		if s.Thing != thing {
			continue
		}
		if map[string]bool{"name": s.Name != "", "known": s.Known, "person": s.Person != "", "check": s.Check != "", "same": s.Same != ""}[fact] {
			return true
		}
	}
	return false
}

// Refresh makes the next snapshot read the sources again, so that a fact the
// owner has just set shows at once and not when the last read is old.
func (r *Reader) Refresh() {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.last.At = time.Time{}
}

// facts are the owner's facts in the memory, none without one.
func (r *Reader) facts() []memory.Fact {
	if r.mem == nil {
		return nil
	}
	return r.mem.Facts()
}

// known is the things the owner has said are known, by address, from the
// config and the memory: marked known, or named (CONTEXT.md, Known).
func (r *Reader) known() map[string]bool {
	out := map[string]bool{}
	for _, s := range r.said {
		if s.Known || s.Name != "" {
			out[s.Thing] = true
		}
	}
	for _, f := range r.facts() {
		if f.Fact == "known" || f.Fact == "name" {
			out[f.Thing] = true
		}
	}
	return out
}

// NewReader returns a Reader of sources whose snapshots carry apps and
// tools.
func NewReader(sources []Source, apps, tools []Link) *Reader {
	return &Reader{sources: sources, apps: apps, tools: tools, waits: make([]atomic.Bool, len(sources))}
}

// Waiting is the names of the sources the reading going on now still waits
// on, which the page names while it has no snapshot yet. It never waits for
// the reading itself.
func (r *Reader) Waiting() []string {
	names := []string{}
	for i, s := range r.sources {
		if r.waits[i].Load() {
			names = append(names, s.Name)
		}
	}
	return names
}

// Remember gives the reader its memory, or the reason it has none, in the
// page's words.
func (r *Reader) Remember(m *memory.Memory, why *Text) { r.mem, r.why = m, why }

// Watch reads the sources that give clients every, and records the clients it
// sees, until ctx ends, so that a client that comes and goes while nobody
// looks is still seen. It reads once at the start.
func (r *Reader) Watch(ctx context.Context, every time.Duration) {
	if r.mem == nil {
		return
	}
	tick := time.NewTicker(every)
	defer tick.Stop()
	for {
		var wg sync.WaitGroup
		for _, src := range r.sources {
			if !src.Clients {
				continue
			}
			wg.Go(func() {
				c, cancel := context.WithTimeout(ctx, Timeout)
				defer cancel()
				now := time.Now()
				p, err := src.Read(c, now)
				if err != nil {
					slog.Warn("a source that gives clients didn't answer", "source", src.Name, "error", err)
					return
				}
				for _, s := range p.Sections {
					r.recall(src.Name, s.Rows, now)
				}
			})
		}
		wg.Wait()
		select {
		case <-ctx.Done():
			return
		case <-tick.C:
		}
	}
}

// recall records the clients among rows as seen at now, and gives each what
// the memory knows of it. A client is new until it has been known for NewFor,
// and one there at the source's first read never is, since it was there
// before Overlook looked.
func (r *Reader) recall(source string, rows []Row, now time.Time) {
	if r.mem == nil {
		return
	}
	var ids []string
	for _, row := range rows {
		if row.Thing != nil && row.Thing.Kind == "client" {
			ids = append(ids, row.Thing.ID)
		}
	}
	if len(ids) == 0 {
		return
	}
	if err := r.mem.Saw(source, ids, now); err != nil {
		slog.Warn("the memory didn't keep the clients seen", "source", source, "error", err)
		return
	}
	seen := r.mem.Seen(source, ids, now)
	known := r.known()
	for _, row := range rows {
		if row.Thing == nil || row.Thing.Kind != "client" {
			continue
		}
		if s, ok := seen[row.Thing.ID]; ok {
			isNew := s.First.After(s.Began) && now.Sub(s.First) < NewFor && !known[Key("client", source, row.Thing.ID)]
			row.Thing.Seen = &Seen{First: s.First, Last: s.Last, New: isNew, Hours: s.Hours}
		}
	}
}

// RoomChart is the title of a store's room by the hour.
var RoomChart = Text{Key: "chart.room"}

// keepRoom records how full each store of rows is, in percent, and gives it
// the chart of its room by the hour, from when the memory first read it: a
// store's source says how full it is now and keeps no history of it. Under
// two hours there is nothing to draw, and no forecast on its meter.
func (r *Reader) keepRoom(source string, rows []Row, now time.Time) {
	if r.mem == nil {
		return
	}
	for _, row := range rows {
		if row.Thing == nil || row.Thing.Kind != "store" || row.Meter == nil || row.Meter.Total <= 0 {
			continue
		}
		used := math.Round(1000*row.Meter.Used/row.Meter.Total) / 10
		if err := r.mem.Record(source, row.Thing.ID, "room", used, now); err != nil {
			slog.Warn("the memory didn't keep a store's room", "source", source, "error", err)
			continue
		}
		if hours, _ := r.mem.Readings(source, row.Thing.ID, "room", now); len(hours) >= 2 {
			row.Thing.Charts = []Chart{{Title: RoomChart, Measures: true, Source: source, Series: []Series{{Label: RoomChart, Hours: hours}}}}
			row.Meter.FullIn, _ = fullIn(hours)
		}
	}
}

// NameOf is what a source's thing of a kind is called on the page: the title
// of its row in the last snapshot. A control that stops asks to have it typed,
// so it comes from here and not from the request (ADR 0021).
func (r *Reader) NameOf(source, kind, id string) (string, bool) {
	for _, s := range r.Snapshot().Sections {
		if s.Source != source {
			continue
		}
		for _, row := range s.Rows {
			if row.Thing != nil && row.Thing.Kind == kind && row.Thing.ID == id && row.Title.Name != "" {
				return row.Title.Name, true
			}
		}
	}
	return "", false
}

// Snapshot returns the last snapshot, or a new one if it's older than fresh.
// Every source is read in parallel, each for at most timeout, and given the
// same moment, the snapshot's, so all agree on what today is. A request that
// comes while a read is going waits for it rather than read again.
func (r *Reader) Snapshot() Snapshot {
	r.mu.Lock()
	defer r.mu.Unlock()
	return r.withRecord(r.read())
}

// withRecord is snap with the record's last week among its events, as the
// record is now, so that a control that has just ended shows without waiting
// for the next reading.
func (r *Reader) withRecord(snap Snapshot) Snapshot {
	if r.mem == nil {
		return snap
	}
	if snap.Lookups = r.mem.Lookups(); snap.Lookups {
		snap.Sections = tieLookups(snap.Sections)
	}
	area := map[string]string{}
	for _, s := range r.sources {
		area[s.Name] = s.Area
	}
	events := slices.Clone(snap.Events)
	for _, e := range r.mem.Entries(snap.At.Add(-recorded), 200) {
		// A sign-in is in the record, and not among what the homelab did.
		if e.Source == "" {
			continue
		}
		text := Text{Key: "control.asked", Args: map[string]any{"name": e.Name}}
		if e.Outcome != "asked" {
			var said Text
			if json.Unmarshal([]byte(e.Said), &said) == nil && said.Key != "" {
				text = said
			} else {
				text = Text{Key: "control.event." + e.Outcome, Args: map[string]any{"name": e.Name}}
			}
		}
		events = append(events, Event{At: e.At, Area: area[e.Source], Icon: "bolt", Text: text, Source: e.Source, Control: true, Who: e.Who})
	}
	snap.Events = events
	return snap
}

// recorded is how far back the timeline reads the record.
const recorded = 7 * 24 * time.Hour

// read is the snapshot, read again when the last is older than fresh.
func (r *Reader) read() Snapshot {
	now := time.Now()
	if now.Sub(r.last.At) < fresh {
		return r.last
	}
	// Read once a snapshot, so that turning lookups on or off is felt by the
	// next one, as the tie already is.
	lookups := r.mem.Lookups()
	parts := make([]Parts, len(r.sources))
	errs := make([]error, len(r.sources))
	took := make([]time.Duration, len(r.sources))
	var wg sync.WaitGroup
	for i, src := range r.sources {
		r.waits[i].Store(true)
		wg.Go(func() {
			defer r.waits[i].Store(false)
			// Not the request's context: a closed tab mustn't spoil the
			// snapshot every other tab is waiting for.
			ctx, cancel := context.WithTimeout(WithLookups(context.Background(), lookups), Timeout)
			defer cancel()
			parts[i], errs[i] = src.Read(ctx, now)
			took[i] = time.Since(now)
		})
	}
	wg.Wait()

	// Empty lists, never null, so the page needn't tell them apart.
	snap := Snapshot{
		At:      now,
		Sources: make([]SourceRead, 0, len(r.sources)),
		Parts:   Parts{Checks: []Check{}, Sections: []Section{}, Charts: []Chart{}, Figures: []Figure{}, Events: []Event{}, Updates: []Update{}, Chores: []Chore{}},
		Apps:    append([]Link{}, r.apps...),
		Tools:   append([]Link{}, r.tools...),
		Version: Version,
		Memory:  Memory{Kept: r.mem != nil, Why: r.why},
	}
	// The adapters whose sources answered, so that a store that is one of
	// their sources' own shows once, as that source's (Store.On).
	// ponytail: any source of the adapter counts, so a Proxmox VE storage on
	// a second backup server Overlook doesn't read is left out too; match
	// the server's address, from Proxmox VE's /storage, if an owner has one.
	answered := map[string]bool{}
	for i, src := range r.sources {
		if errs[i] == nil {
			answered[src.Adapter] = true
		}
	}
	for i, src := range r.sources {
		read := SourceRead{Name: src.Name, Adapter: src.Adapter, Area: src.Area, Kind: src.Kind, Storage: src.Storage, Icon: src.Icon, Answered: errs[i] == nil, Took: took[i].Milliseconds()}
		if errs[i] != nil {
			read.Error, read.Why = errs[i].Error(), fetch.Why(errs[i])
			slog.Warn("a source didn't answer", "source", src.Name, "error", errs[i])
		} else {
			// Each part is named by its source, so two of one adapter can
			// be told apart.
			p := parts[i]
			for _, c := range p.Checks {
				c.Source = src.Name
				snap.Checks = append(snap.Checks, c)
			}
			for _, s := range p.Sections {
				n := len(s.Rows)
				if s.Rows = slices.DeleteFunc(s.Rows, func(row Row) bool { return answered[row.on] }); n > 0 && len(s.Rows) == 0 {
					continue
				}
				s.Source = src.Name
				if src.Clients {
					r.recall(src.Name, s.Rows, now)
				}
				r.keepRoom(src.Name, s.Rows, now)
				snap.Sections = append(snap.Sections, s)
			}
			for _, c := range p.Charts {
				c.Source = src.Name
				snap.Charts = append(snap.Charts, c)
			}
			for _, f := range p.Figures {
				f.Source = src.Name
				snap.Figures = append(snap.Figures, f)
			}
			for _, e := range p.Events {
				e.Source = src.Name
				snap.Events = append(snap.Events, e)
			}
			for _, u := range p.Updates {
				u.Source = src.Name
				snap.Updates = append(snap.Updates, u)
			}
			for _, c := range p.Chores {
				c.Source = src.Name
				snap.Chores = append(snap.Chores, c)
			}
		}
		snap.Sources = append(snap.Sources, read)
	}
	// The updates waiting, newest first, whichever source they wait in, such
	// as GitHub or Gitea.
	slices.SortStableFunc(snap.Updates, func(a, b Update) int { return b.At.Compare(a.At) })
	snap = Decide(snap)
	snap = Tell(snap, r.said, r.facts())
	r.missing(snap)
	snap.Findings = Findings(snap)
	r.warn(snap)
	r.last = snap
	return snap
}

// warn logs, once each, a link whose check's name two check engines share
// and which doesn't say which: the page shows the worst of them, the one in
// the check engine snap names for the link.
func (r *Reader) warn(snap Snapshot) {
	// The snapshot's links are the config's, in the same order, with the
	// check engine Decide chose.
	decided := append(slices.Clone(snap.Apps), snap.Tools...)
	for i, l := range append(slices.Clone(r.apps), r.tools...) {
		if l.Check == "" || l.Engine != "" || r.warned[l.Name] {
			continue
		}
		var engines []string
		for _, c := range snap.Checks {
			if c.Name == l.Check && !slices.Contains(engines, c.Source) {
				engines = append(engines, c.Source)
			}
		}
		if len(engines) > 1 {
			if r.warned == nil {
				r.warned = map[string]bool{}
			}
			r.warned[l.Name] = true
			slog.Warn("a check of this name is in more than one check engine, so the page shows the worst: name one, as engine/check",
				"link", l.Name, "check", l.Check, "engines", engines, "shows", decided[i].Engine)
		}
	}
}
