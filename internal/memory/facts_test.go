package memory_test

import (
	"slices"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/memory"
)

func TestFactsAreKeptAndSurviveAReopen(t *testing.T) {
	t.Parallel()
	m, dir := open(t, 90*24*time.Hour)
	for _, f := range []memory.Fact{
		{Thing: "client/UniFi/a", Fact: "name", Value: "Kitchen tablet"},
		{Thing: "client/UniFi/a", Fact: "name", Value: "Noor's tablet"},
		{Thing: "client/UniFi/a", Fact: "known", Value: "1"},
		{Thing: "person/Noor", Fact: "name", Value: "Noor"},
	} {
		if err := m.Say(f.Thing, f.Fact, f.Value); err != nil {
			t.Fatal(err)
		}
	}
	if err := m.Say("client/UniFi/a", "same", "guest/Proxmox/105"); err != nil {
		t.Fatal(err)
	}
	for _, other := range []string{"host/Beszel/x", "host/Beszel/y"} {
		if err := m.Add("client/UniFi/a", "not", other); err != nil {
			t.Fatal(err)
		}
	}
	if err := m.Forget("client/UniFi/a", "known", ""); err != nil {
		t.Fatal(err)
	}
	if err := m.Forget("client/UniFi/a", "not", "host/Beszel/x"); err != nil {
		t.Fatal(err)
	}
	if err := m.Close(); err != nil {
		t.Fatal(err)
	}
	again, err := memory.Open(dir, memory.Keep{Clients: time.Hour, Readings: time.Hour})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = again.Close() })
	got := again.Facts()
	slices.SortFunc(got, func(a, b memory.Fact) int {
		return slices.Compare([]string{a.Thing, a.Fact, a.Value}, []string{b.Thing, b.Fact, b.Value})
	})
	want := []memory.Fact{
		{Thing: "client/UniFi/a", Fact: "name", Value: "Noor's tablet"},
		{Thing: "client/UniFi/a", Fact: "not", Value: "host/Beszel/y"},
		{Thing: "client/UniFi/a", Fact: "same", Value: "guest/Proxmox/105"},
		{Thing: "person/Noor", Fact: "name", Value: "Noor"},
	}
	if !slices.Equal(got, want) {
		t.Errorf("facts\n got %v\nwant %v", got, want)
	}
}
