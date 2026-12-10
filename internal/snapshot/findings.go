package snapshot

import (
	"fmt"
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
				// ponytail: every new client counts, since the owner can't
				// mark one known yet (the plan's names and people step); a
				// known client is left out here when they can.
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
		// ponytail: the memory keeps no reading of how full a store is yet
		// (the plan's hourly readings step), so there is no rate to look
		// ahead by; the finding says so and fails until it can answer.
		return unavailable(f, "finding.room.noreadings"), nil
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
