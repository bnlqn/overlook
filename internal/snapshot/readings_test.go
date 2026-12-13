package snapshot

import (
	"context"
	"testing"
	"time"
)

func stores() Source {
	return Source{Name: "Proxmox", Adapter: "proxmox", Area: "servers", Read: func(context.Context, time.Time) (Parts, error) {
		return Stores{{Name: Text{Name: "tank"}, Used: 450, Size: 1000, Healthy: true}, {Name: Text{Name: "lost"}}}.Parts(), nil
	}}
}

func TestAStoreKeepsItsRoomByTheHourWhereItsSourceKeepsNone(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	now := time.Now()
	// Earlier readings, as if Overlook had been read three hours ago.
	if err := m.Record("Proxmox", "tank", "room", 40, now.Add(-3*time.Hour)); err != nil {
		t.Fatal(err)
	}
	r := NewReader([]Source{stores()}, nil, nil)
	r.Remember(m, nil)
	got := things(r.Snapshot())
	c := got["tank"].Charts
	if len(c) != 1 || c[0].Title.Key != "chart.room" || !c[0].Measures {
		t.Fatalf("charts: %+v", c)
	}
	hours := c[0].Series[0].Hours
	if len(hours) != 4 || hours[0] != 40 || hours[3] != 45 {
		t.Errorf("room by the hour: %v", hours)
	}
	if got["lost"].Charts != nil {
		t.Error("a store with no known room has no chart")
	}
}

func TestAStoreHasNoChartUnderTwoHoursOrWithoutAMemory(t *testing.T) {
	t.Parallel()
	r := NewReader([]Source{stores()}, nil, nil)
	r.Remember(memoryIn(t), nil)
	if c := things(r.Snapshot())["tank"].Charts; c != nil {
		t.Errorf("one reading draws nothing: %+v", c)
	}
	r = NewReader([]Source{stores()}, nil, nil)
	if c := things(r.Snapshot())["tank"].Charts; c != nil {
		t.Errorf("no memory, no chart: %+v", c)
	}
}

// meters is each store row's meter in s, by its thing's ID.
func meters(s Snapshot) map[string]*Meter {
	out := map[string]*Meter{}
	for _, sec := range s.Sections {
		for _, r := range sec.Rows {
			if r.Thing != nil && r.Meter != nil {
				out[r.Thing.ID] = r.Meter
			}
		}
	}
	return out
}

func TestAGrowingStoreSaysOnItsMeterWhenItWillBeFull(t *testing.T) {
	t.Parallel()
	m := memoryIn(t)
	now := time.Now()
	// 40% three hours ago and 45% now: 55 points left at 5/3 an hour is 33
	// hours, about 2 days.
	if err := m.Record("Proxmox", "tank", "room", 40, now.Add(-3*time.Hour)); err != nil {
		t.Fatal(err)
	}
	r := NewReader([]Source{stores()}, nil, nil)
	r.Remember(m, nil)
	s := r.Snapshot()
	if got := meters(s)["tank"].FullIn; got != 2 {
		t.Errorf("full in %d days, want 2", got)
	}
	// The Room finding reckons the same way, so it names the store within
	// the days its meter says, and not a day sooner.
	if f, _ := Find(s, Room, "2"); f.Says.Args["names"] != "tank" {
		t.Errorf("2 days: %+v", f)
	}
	if f, _ := Find(s, Room, "1"); f.Fails {
		t.Errorf("1 day: %+v", f)
	}
}

func TestAStoreSaysNoForecastWithoutAMemoryReadingsOrGrowth(t *testing.T) {
	t.Parallel()
	r := NewReader([]Source{stores()}, nil, nil)
	if got := meters(r.Snapshot())["tank"].FullIn; got != 0 {
		t.Errorf("no memory: full in %d days", got)
	}
	r = NewReader([]Source{stores()}, nil, nil)
	r.Remember(memoryIn(t), nil)
	if got := meters(r.Snapshot())["tank"].FullIn; got != 0 {
		t.Errorf("one reading: full in %d days", got)
	}
	for _, was := range []float64{45, 50} {
		m := memoryIn(t)
		if err := m.Record("Proxmox", "tank", "room", was, time.Now().Add(-3*time.Hour)); err != nil {
			t.Fatal(err)
		}
		r = NewReader([]Source{stores()}, nil, nil)
		r.Remember(m, nil)
		if got := meters(r.Snapshot())["tank"].FullIn; got != 0 {
			t.Errorf("from %v%% to 45%%: full in %d days", was, got)
		}
	}
}
