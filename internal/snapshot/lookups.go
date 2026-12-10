package snapshot

import (
	"context"
	"net/netip"
)

type lookupsKey struct{}

// WithLookups says, to the adapters a context goes to, whether the owner has
// turned lookups on (ADR 0025). Off, which is what a context that says
// nothing means, a resolver's adapter reads nothing of which client asked
// for what: lookups are read only once the owner has said they may be, as
// well as shown only then.
func WithLookups(ctx context.Context, on bool) context.Context {
	return context.WithValue(ctx, lookupsKey{}, on)
}

// LookupsOn says whether the owner turned lookups on, for the reading ctx is
// for.
func LookupsOn(ctx context.Context) bool {
	on, _ := ctx.Value(lookupsKey{}).(bool)
	return on
}

// tieLookups gives each resolver's lookups to the client that holds the
// address they came from (ADR 0025). An address ties only while it names
// exactly one client and exactly one of a resolver's rows; where it names
// more, nothing is tied. The sections it is given are left as they are: the
// clients that are tied are copies, so that turning lookups off needs no new
// reading.
//
// ponytail: the address is the one a client holds now, and lookups are
// counted over the resolver's whole statistics, so a client that took the
// address over today is given lookups an earlier holder made. The memory
// keeps no addresses yet (ADR 0022); once it does, give a lookup only to
// the client that held the address all through Over.
func tieLookups(sections []Section) []Section {
	holders := map[netip.Addr][]*Thing{}
	for _, s := range sections {
		for _, r := range s.Rows {
			if r.Thing == nil || r.Thing.Kind != "client" {
				continue
			}
			if a, err := netip.ParseAddr(r.Thing.Address); err == nil {
				holders[a] = append(holders[a], r.Thing)
			}
		}
	}
	type ask struct {
		source string
		*asked
	}
	asks := map[netip.Addr][]ask{}
	for _, s := range sections {
		for _, r := range s.Rows {
			if r.asked == nil {
				continue
			}
			if a, err := netip.ParseAddr(r.asked.address); err == nil {
				asks[a] = append(asks[a], ask{s.Source, r.asked})
			}
		}
	}
	// Two rows of one resolver for one address are one too many; the same
	// address in two resolvers is one for each.
	gave := map[*Thing][]Lookups{}
	for a, list := range asks {
		if len(holders[a]) != 1 {
			continue
		}
		once := map[string]int{}
		for _, k := range list {
			once[k.source]++
		}
		for _, k := range list {
			if once[k.source] == 1 {
				gave[holders[a][0]] = append(gave[holders[a][0]], Lookups{Source: k.source, N: k.n, Over: k.over.Milliseconds()})
			}
		}
	}
	if len(gave) == 0 {
		return sections
	}
	out := make([]Section, len(sections))
	for i, s := range sections {
		out[i] = s
		out[i].Rows = make([]Row, len(s.Rows))
		for j, r := range s.Rows {
			out[i].Rows[j] = r
			if l, ok := gave[r.Thing]; ok && r.Thing != nil {
				t := *r.Thing
				t.Lookups = l
				out[i].Rows[j].Thing = &t
			}
		}
	}
	return out
}
