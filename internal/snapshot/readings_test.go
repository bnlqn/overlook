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
