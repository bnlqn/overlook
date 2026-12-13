package snapshot

import (
	"bytes"
	"log/slog"
	"slices"
	"strings"

	"go.yaml.in/yaml/v3"

	"github.com/bnlqn/overlook/internal/memory"
)

// Said is what the owner says of one thing: in the config's `things:`, or,
// handed back, from the memory (ADR 0018 (ties), ADR 0028). Thing is its address
// without the hash, as kind/source/id, such as client/UniFi/00:00:5e:00:53:01,
// and a person is person/<name>. Check names the check that watches it, as an
// app's does, Engine/Check where two check engines share a name; Same names
// the thing it is the same machine as.
type Said struct {
	Thing  string `yaml:"thing" json:"thing"`
	Name   string `yaml:"name,omitempty" json:"name,omitempty"`
	Known  bool   `yaml:"known,omitempty" json:"known,omitempty"`
	Person string `yaml:"person,omitempty" json:"person,omitempty"`
	Check  string `yaml:"check,omitempty" json:"check,omitempty"`
	Same   string `yaml:"same,omitempty" json:"same,omitempty"`
}

// Told is what the owner says of a thing as the page draws it: the facts of
// the config and of the memory together, where the config wins, with where
// each came from, and the state of the check that watches it.
type Told struct {
	Thing  string `json:"thing"`
	Name   string `json:"name,omitempty"`
	Known  bool   `json:"known,omitempty"`
	Person string `json:"person,omitempty"`
	Same   string `json:"same,omitempty"`
	Check  string `json:"check,omitempty"`
	// Engine is the check engine the check is in, and State the check's:
	// up, failing, down or unknown, and unknown with none (CONTEXT.md, State).
	Engine string `json:"engine,omitempty"`
	State  string `json:"state"`
	// From says, for each fact, config or memory, so that the page can say
	// which a fact can't be changed on it.
	From map[string]string `json:"from"`
}

// Person is someone in the household, from the config's or the memory's
// facts, or only from a thing that says it belongs to them.
type Person struct {
	Name string `json:"name"`
	From string `json:"from"`
}

// Suggestion is a pair of things that look like one machine, with why, which
// the page draws as a tie only once the owner confirms it (ADR 0025).
type Suggestion struct {
	A   string `json:"a"`
	B   string `json:"b"`
	Why string `json:"why"`
}

const personPrefix = "person/"

// Tell is snap with what the owner says of things: the config's facts and the
// memory's, the config winning fact by fact, each thing watched by a check in
// the state of that check, the people, and the pairs that look alike and the
// owner hasn't ruled on. snap is left as it was.
func Tell(snap Snapshot, config []Said, facts []memory.Fact) Snapshot {
	told := map[string]*Told{}
	var order []string
	people := map[string]string{}
	at := func(thing string) *Told {
		if told[thing] == nil {
			told[thing] = &Told{Thing: thing, From: map[string]string{}}
			order = append(order, thing)
		}
		return told[thing]
	}
	set := func(thing, fact, value, from string) {
		if name, ok := strings.CutPrefix(thing, personPrefix); ok {
			if _, had := people[name]; !had || from == "config" {
				people[name] = from
			}
			return
		}
		x := at(thing)
		// The config is read last, so it overwrites; the memory never
		// overwrites it.
		if x.From[fact] == "config" && from == "memory" {
			return
		}
		x.From[fact] = from
		switch fact {
		case "name":
			x.Name = value
		case "known":
			x.Known = value != ""
		case "person":
			x.Person = value
		case "check":
			x.Check = value
		case "same":
			x.Same = value
		}
	}
	not := map[[2]string]bool{}
	for _, f := range facts {
		if f.Fact == "not" {
			not[[2]string{f.Thing, f.Value}], not[[2]string{f.Value, f.Thing}] = true, true
			continue
		}
		set(f.Thing, f.Fact, f.Value, "memory")
	}
	for _, s := range config {
		// A key the config leaves out says nothing, so the memory's stands.
		for fact, value := range map[string]string{"name": s.Name, "person": s.Person, "check": s.Check, "same": s.Same} {
			if value != "" {
				set(s.Thing, fact, value, "config")
			}
		}
		if s.Known {
			set(s.Thing, "known", "1", "config")
		}
		if strings.HasPrefix(s.Thing, personPrefix) {
			people[strings.TrimPrefix(s.Thing, personPrefix)] = "config"
		}
	}
	engines := map[string]bool{}
	for _, s := range snap.Sources {
		if s.Kind == "checkengine" {
			engines[s.Name] = true
		}
	}
	snap.Told = nil
	for _, thing := range order {
		x := told[thing]
		// A person a thing belongs to is one, though nobody added them.
		if _, had := people[x.Person]; x.Person != "" && !had {
			people[x.Person] = x.From["person"]
		}
		x.State = "unknown"
		if x.Check != "" {
			l := Link{Check: x.Check}
			if engine, name, ok := strings.Cut(x.Check, "/"); ok && engines[engine] {
				l.Engine, l.Check = engine, name
			}
			l = linked([]Link{l}, snap.Checks)[0]
			x.State, x.Engine = l.State, l.Engine
		}
		snap.Told = append(snap.Told, *x)
	}
	snap.People = nil
	for name, from := range people {
		snap.People = append(snap.People, Person{Name: name, From: from})
	}
	slices.SortFunc(snap.People, func(a, b Person) int { return strings.Compare(a.Name, b.Name) })
	snap.Suggestions = suggest(snap, told, not)
	return snap
}

// missing logs, once each, a thing the config's `things:` names that no source
// gives (ADR 0018 (ties)), once every source answered, since a source that didn't
// may be the one that gives it.
func (r *Reader) missing(snap Snapshot) {
	if slices.ContainsFunc(snap.Sources, func(s SourceRead) bool { return !s.Answered }) {
		return
	}
	have := map[string]bool{}
	for _, s := range snap.Sections {
		for _, row := range s.Rows {
			if row.Thing != nil {
				have[Key(row.Thing.Kind, s.Source, row.Thing.ID)] = true
			}
		}
	}
	for _, s := range r.said {
		if strings.HasPrefix(s.Thing, personPrefix) || have[s.Thing] || r.warned["thing "+s.Thing] {
			continue
		}
		if r.warned == nil {
			r.warned = map[string]bool{}
		}
		r.warned["thing "+s.Thing] = true
		slog.Warn("things: names a thing no source gives", "thing", s.Thing)
	}
}

// Key is a thing's address without the hash, kind/source/id, which the owner's
// facts name it by.
func Key(kind, source, id string) string { return kind + "/" + source + "/" + id }

// suggest is the pairs of hosts, guests and clients of two sources that carry
// one name, which nothing says are the same and the owner hasn't ruled on.
//
// ponytail: only the same name, since no source gives a MAC or an address for
// a host or a guest yet (ADR 0025 has Proxmox VE's cards' MACs to come). Name
// matches ignore case, and "pve" in two sources is one pair, however many
// machines a homelab really has called that.
func suggest(snap Snapshot, told map[string]*Told, not map[[2]string]bool) []Suggestion {
	type one struct{ key, source string }
	by := map[string][]one{}
	var names []string
	for _, s := range snap.Sections {
		for _, r := range s.Rows {
			if r.Thing == nil || (r.Thing.Kind != "host" && r.Thing.Kind != "guest" && r.Thing.Kind != "client") || r.Title.Name == "" {
				continue
			}
			name := strings.ToLower(strings.TrimSpace(r.Title.Name))
			if _, ok := by[name]; !ok {
				names = append(names, name)
			}
			by[name] = append(by[name], one{Key(r.Thing.Kind, s.Source, r.Thing.ID), s.Source})
		}
	}
	tied := func(a, b string) bool {
		return told[a] != nil && told[a].Same == b || told[b] != nil && told[b].Same == a
	}
	var out []Suggestion
	for _, name := range names {
		group := by[name]
		for i, a := range group {
			for _, b := range group[i+1:] {
				if a.source != b.source && !tied(a.key, b.key) && !not[[2]string{a.key, b.key}] {
					out = append(out, Suggestion{A: a.key, B: b.key, Why: "name"})
				}
			}
		}
	}
	return out
}

// HandYAML is Hand written as the config's `things:`, with the indent of the
// example config, ready to paste into it.
func HandYAML(facts []memory.Fact) ([]byte, error) {
	var out bytes.Buffer
	enc := yaml.NewEncoder(&out)
	enc.SetIndent(2)
	err := enc.Encode(struct {
		Things []Said `yaml:"things"`
	}{Things: append([]Said{}, Hand(facts)...)})
	if err != nil {
		return nil, err
	}
	return out.Bytes(), enc.Close()
}

// Hand is the memory's facts as the config's `things:` says them, so that an
// owner can keep them in git and put them back: what a thing is called, that
// it is known, its person, its check and what it is the same as, and each
// person. A pair said not to be the same is Overlook's to remember, and is
// left out.
func Hand(facts []memory.Fact) []Said {
	var out []Said
	at := map[string]int{}
	for _, f := range facts {
		if f.Fact == "not" {
			continue
		}
		i, ok := at[f.Thing]
		if !ok {
			i = len(out)
			at[f.Thing] = i
			out = append(out, Said{Thing: f.Thing})
		}
		if strings.HasPrefix(f.Thing, personPrefix) {
			continue
		}
		switch f.Fact {
		case "name":
			out[i].Name = f.Value
		case "known":
			out[i].Known = true
		case "person":
			out[i].Person = f.Value
		case "check":
			out[i].Check = f.Value
		case "same":
			out[i].Same = f.Value
		}
	}
	return out
}
