package snapshot

import (
	"context"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/memory"
)

func resolverAt(name string, tops ...Top) Source {
	return Source{Name: name, Adapter: "adguard", Area: "network", Kind: "resolver", Read: func(_ context.Context, now time.Time) (Parts, error) {
		return Resolver{Total: 100, Over: 24 * time.Hour, Blocking: true, Clients: tops}.Parts("network", now), nil
	}}
}

func holding(addresses map[string]string) Source {
	return Source{Name: "UniFi", Adapter: "unifi", Area: "network", Clients: true, Read: func(context.Context, time.Time) (Parts, error) {
		var rows []Row
		for id, a := range addresses {
			rows = append(rows, Row{Title: Text{Name: id}, Thing: &Thing{Kind: "client", ID: id, Address: a}})
		}
		return Parts{Sections: []Section{{Area: "network", Title: Text{Key: "unifi.clients"}, Rows: rows}}}, nil
	}}
}

func lookedUp(t *testing.T, on bool, sources ...Source) map[string]*Thing {
	t.Helper()
	m := memoryIn(t)
	if on {
		if err := m.Set("lookups", "on"); err != nil {
			t.Fatal(err)
		}
	}
	r := NewReader(sources, nil, nil)
	r.Remember(m, nil)
	return things(r.Snapshot())
}

func TestLookupsAreGivenToTheClientHoldingTheAddress(t *testing.T) {
	t.Parallel()
	got := lookedUp(t, true,
		holding(map[string]string{"aa": "192.0.2.88", "bb": "192.0.2.9"}),
		resolverAt("Kids' DNS", Top{Name: "ESP", Address: "192.0.2.88", N: 940}, Top{Name: "192.0.2.77", N: 5}),
	)
	l := got["aa"].Lookups
	if len(l) != 1 || l[0].Source != "Kids' DNS" || l[0].N != 940 || l[0].Over != (24*time.Hour).Milliseconds() {
		t.Fatalf("940 lookups through Kids' DNS over a day: %+v", l)
	}
	if got["bb"].Lookups != nil {
		t.Error("a client whose address no lookup came from has none")
	}
}

func TestNothingIsTiedWhenLookupsAreOff(t *testing.T) {
	t.Parallel()
	got := lookedUp(t, false,
		holding(map[string]string{"aa": "192.0.2.88"}),
		resolverAt("Kids' DNS", Top{Name: "192.0.2.88", N: 940}),
	)
	if got["aa"].Lookups != nil {
		t.Errorf("lookups are off: %+v", got["aa"].Lookups)
	}
}

func TestAnAddressOnTwoThingsTiesNeither(t *testing.T) {
	t.Parallel()
	// Two clients holding one address.
	got := lookedUp(t, true,
		holding(map[string]string{"aa": "192.0.2.88", "bb": "192.0.2.88"}),
		resolverAt("Kids' DNS", Top{Name: "192.0.2.88", N: 940}),
	)
	if got["aa"].Lookups != nil || got["bb"].Lookups != nil {
		t.Error("one address on two clients ties neither")
	}
	// One resolver naming the address twice.
	got = lookedUp(t, true,
		holding(map[string]string{"aa": "192.0.2.88"}),
		resolverAt("Kids' DNS", Top{Name: "192.0.2.88", N: 900}, Top{Name: "kid-laptop", Address: "192.0.2.88", N: 40}),
	)
	if got["aa"].Lookups != nil {
		t.Error("an address two of a resolver's rows name ties nothing")
	}
}

func TestTyingLookupsLeavesTheLastReadingAlone(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	r := NewReader([]Source{holding(map[string]string{"aa": "192.0.2.88"}), resolverAt("DNS", Top{Name: "192.0.2.88", N: 1})}, nil, nil)
	r.Remember(m, nil)
	if things(r.Snapshot())["aa"].Lookups != nil {
		t.Fatal("off")
	}
	if err := m.Set("lookups", "on"); err != nil {
		t.Fatal(err)
	}
	if things(r.Snapshot())["aa"].Lookups == nil {
		t.Error("turning them on shows at the next snapshot, without a new reading")
	}
	if err := m.Set("lookups", "off"); err != nil {
		t.Fatal(err)
	}
	if things(r.Snapshot())["aa"].Lookups != nil {
		t.Error("turning them off hides them again")
	}
}

// The adapters are told, with each reading, whether lookups are on, so that
// with them off a resolver reads nothing of which client asked for what.
func TestAdaptersAreToldWhetherLookupsAreOn(t *testing.T) {
	t.Parallel()
	for _, on := range []bool{false, true} {
		told := make(chan bool, 1)
		src := Source{Name: "DNS", Adapter: "adguard", Area: "network", Kind: "resolver", Read: func(ctx context.Context, _ time.Time) (Parts, error) {
			told <- LookupsOn(ctx)
			return Parts{}, nil
		}}
		m, err := memory.Open(t.TempDir(), memory.Keep{Clients: time.Hour, Readings: time.Hour})
		if err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() { _ = m.Close() })
		if on {
			if err := m.Set("lookups", "on"); err != nil {
				t.Fatal(err)
			}
		}
		r := NewReader([]Source{src}, nil, nil)
		r.Remember(m, nil)
		r.Snapshot()
		if got := <-told; got != on {
			t.Errorf("lookups on: %v, but the adapter was told %v", on, got)
		}
	}
	if LookupsOn(context.Background()) {
		t.Error("a context that says nothing is lookups off")
	}
}
