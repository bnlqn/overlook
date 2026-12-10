// Package snapshot holds Overlook's shapes, which every adapter gives back and
// the page draws, and reads every source into a snapshot when the page asks
// (ADR 0004).
package snapshot

import (
	"context"
	"log/slog"
	"runtime/debug"
	"slices"
	"strings"
	"sync"
	"time"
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
	// Areas are the four, in the page's order.
	Areas   []Area  `json:"areas"`
	Homelab Homelab `json:"homelab"`
	// Version is the Overlook that read it, which the page names at its foot.
	Version string `json:"version,omitempty"`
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
}

// Source is one source, read by its adapter at the moment it's given.
type Source struct {
	Name    string
	Adapter string
	Area    string
	Kind    string
	Storage bool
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
	Read    func(context.Context, C, time.Time) (Parts, error)
}

// Reader reads every source into a snapshot when asked and the last is
// older than fresh, and remembers nothing else (ADR 0004).
type Reader struct {
	sources     []Source
	apps, tools []Link

	mu   sync.Mutex
	last Snapshot
	// warned are the links already warned of, so the log says it once.
	warned map[string]bool
}

// NewReader returns a Reader of sources whose snapshots carry apps and
// tools.
func NewReader(sources []Source, apps, tools []Link) *Reader {
	return &Reader{sources: sources, apps: apps, tools: tools}
}

// Snapshot returns the last snapshot, or a new one if it's older than fresh.
// Every source is read in parallel, each for at most timeout, and given the
// same moment, the snapshot's, so all agree on what today is. A request that
// comes while a read is going waits for it rather than read again.
func (r *Reader) Snapshot() Snapshot {
	r.mu.Lock()
	defer r.mu.Unlock()
	now := time.Now()
	if now.Sub(r.last.At) < fresh {
		return r.last
	}
	parts := make([]Parts, len(r.sources))
	errs := make([]error, len(r.sources))
	var wg sync.WaitGroup
	for i, src := range r.sources {
		wg.Go(func() {
			// Not the request's context: a closed tab mustn't spoil the
			// snapshot every other tab is waiting for.
			ctx, cancel := context.WithTimeout(context.Background(), Timeout)
			defer cancel()
			parts[i], errs[i] = src.Read(ctx, now)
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
		read := SourceRead{Name: src.Name, Adapter: src.Adapter, Area: src.Area, Kind: src.Kind, Storage: src.Storage, Icon: src.Icon, Answered: errs[i] == nil}
		if errs[i] != nil {
			read.Error = errs[i].Error()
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
