package snapshot

import (
	"fmt"
	"math"
	"net/url"
	"slices"
	"strconv"
	"strings"
)

// The four findings Overlook offers a check engine as checks (ADR 0027).
// Overlook runs none of them and sends no alert: each is read from the
// snapshot when an engine, or the page, asks.
const (
	Sources    = "sources"
	NewClients = "new-clients"
	Notices    = "notices"
	Room       = "room"
)

// RoomDays is how many days ahead /checks/room looks unless the address says.
const RoomDays = 14

// Finding is what one finding answers now. Fails is the 503 and not-Fails the
// 200. Unavailable says it can't tell, so that a missing memory never passes
// in silence: it fails too, and Says why.
type Finding struct {
	Kind string `json:"kind"`
	// Address is where an engine asks, from the root and with its query.
	Address     string `json:"address"`
	Fails       bool   `json:"fails"`
	Unavailable bool   `json:"unavailable,omitempty"`
	// Says is what it found, with the names in Args["names"], or why it
	// can't say.
	Says Text `json:"says"`
}

// Findings are the four as the page shows them, each at its usual address:
// notices at the first area that has one, else Servers.
func Findings(s Snapshot) []Finding {
	out := []Finding{}
	for _, kind := range []string{Sources, NewClients, Notices, Room} {
		arg := ""
		switch kind {
		case Notices:
			arg = Areas[0]
			for _, a := range Areas {
				if f, _ := Find(s, Notices, a); f.Fails {
					arg = a
					break
				}
			}
		case Room:
			arg = strconv.Itoa(RoomDays)
		}
		f, err := Find(s, kind, arg)
		if err != nil {
			continue
		}
		out = append(out, f)
	}
	return out
}

// Find answers one finding. arg is the one thing its address may name: a
// source, a segment, an area or a number of days, empty for all or the usual.
// An error is an argument that names nothing, which an address answers with
// 404 or 400, never with a pass.
func Find(s Snapshot, kind, arg string) (Finding, error) {
	f := Finding{Kind: kind, Address: "checks/" + kind}
	switch kind {
	case Sources:
		var names []string
		known := arg == ""
		for _, src := range s.Sources {
			known = known || src.Name == arg
			if !src.Answered && (arg == "" || src.Name == arg) {
				names = append(names, src.Name)
			}
		}
		if !known {
			return f, fmt.Errorf("no source named %q", arg)
		}
		if arg != "" {
			f.Address += "?source=" + url.QueryEscape(arg)
		}
		f.Says = found("finding.sources", names, nil)
	case NewClients:
		if arg != "" {
			f.Address += "?segment=" + url.QueryEscape(arg)
		}
		if !s.Memory.Kept {
			return unavailable(f, "finding.nomemory"), nil
		}
		var names []string
		for _, sec := range s.Sections {
			for _, r := range sec.Rows {
				if r.Thing == nil || r.Thing.Kind != "client" || r.Thing.Seen == nil || !r.Thing.Seen.New {
					continue
				}
				// A client the owner marked known is never new (Reader.recall).
				if arg == "" || slices.ContainsFunc(r.Thing.Ties, func(t Tie) bool { return t.Kind == "segment" && strings.EqualFold(t.ID, arg) }) {
					names = append(names, PlainName(r.Title))
				}
			}
		}
		f.Says = found("finding.new_clients", names, nil)
	case Notices:
		if !slices.Contains(Areas, arg) {
			return f, fmt.Errorf("no area named %q", arg)
		}
		f.Address += "/" + arg
		var names []string
		for _, sec := range s.Sections {
			if sec.Area != arg {
				continue
			}
			for _, r := range sec.Rows {
				if r.Tone == "red" || r.Tone == "orange" {
					names = append(names, PlainName(r.Title))
				}
			}
		}
		f.Says = found("finding.notices", names, map[string]any{"area": arg})
	case Room:
		days, err := strconv.Atoi(arg)
		if err != nil || days < 1 {
			return f, fmt.Errorf("days is a whole number of days, not %q", arg)
		}
		f.Address += "?days=" + arg
		if !s.Memory.Kept {
			return unavailable(f, "finding.nomemory"), nil
		}
		var names []string
		read := false
		for _, sec := range s.Sections {
			for _, r := range sec.Rows {
				if r.Thing == nil || r.Thing.Kind != "store" {
					continue
				}
				for _, c := range r.Thing.Charts {
					if c.Title.Key != RoomChart.Key || len(c.Series) == 0 || len(c.Series[0].Hours) < 2 {
						continue
					}
					read = true
					if in, ok := fullIn(c.Series[0].Hours); ok && in <= days {
						names = append(names, PlainName(r.Title))
					}
				}
			}
		}
		if !read {
			return unavailable(f, "finding.room.noreadings"), nil
		}
		f.Says = found("finding.room", names, map[string]any{"days": days})
	default:
		return f, fmt.Errorf("no finding named %q", kind)
	}
	f.Fails = f.Says.Args["names"] != nil
	return f, nil
}

func unavailable(f Finding, key string) Finding {
	f.Fails, f.Unavailable, f.Says = true, true, Text{Key: key}
	return f
}

// found is what a finding says: its ok message while it found nothing, else
// its fails message with how many and which.
func found(key string, names []string, args map[string]any) Text {
	if len(names) == 0 {
		return Text{Key: key + ".ok", Args: args}
	}
	out := map[string]any{"n": len(names), "names": strings.Join(names, ", ")}
	for k, v := range args {
		out[k] = v
	}
	return Text{Key: key + ".fails", Args: out}
}

// fullIn is about how many days until a store whose room, in percent, was
// read each hour (hours, the last now) is full, going on at the rate it
// filled from the first reading to the last; at least one, so a full store
// is full within any days. ok is false while it isn't filling. The Room
// finding and a store's meter both reckon by it, so they never disagree.
//
// ponytail: a straight line from the first reading to the last, which a
// store that fills in steps, such as a nightly backup, makes jump about; a
// fit over the days, or the same hour of each day, when that proves noisy.
// Two hours of readings are enough to try, so a store only just seen can
// fail it; a longer least history, when that proves too eager.
func fullIn(hours []float64) (days int, ok bool) {
	last := hours[len(hours)-1]
	if last >= 100 {
		return 1, true
	}
	rate := (last - hours[0]) / float64(len(hours)-1)
	if rate <= 0 {
		return 0, false
	}
	return max(1, int(math.Ceil((100-last)/rate/24))), true
}
