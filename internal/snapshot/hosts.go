package snapshot

import (
	"maps"
	"math"
	"slices"
	"time"
)

// The titles every adapter that reads hosts gives its parts: the section of
// its hosts, which the page names by its source where another source gives
// one too, and the charts of what they measure, which the hosts share, a
// line each, whichever source reads them (CONTEXT.md, Chart).
var (
	HostsSection   = Text{Key: "section.hosts"}
	ProcessorChart = Text{Key: "chart.processor"}
	MemoryChart    = Text{Key: "chart.memory"}
)

// Host is one machine as an adapter reads it. HostRows makes Servers' rows
// of them, so that a host is the same thing on the page whichever adapter
// read it (ADR 0019 (hosts and guests)).
type Host struct {
	// ID is the identifier its source gives it that survives a restart,
	// such as Proxmox VE's node name or Beszel's system ID.
	ID, Name string
	// Says is how its source says it is, in the source's words, and Tone
	// the source's reading of it, never its state, which only a check gives
	// (ADR 0018 (ties)).
	Says, Detail *Text
	Tone         string
	Uptime       time.Duration
	Meters       []Meter
}

// HostRows are the hosts as Servers' rows, in their order.
func HostRows(hosts []Host) []Row {
	rows := make([]Row, len(hosts))
	for i, h := range hosts {
		rows[i] = Row{
			Title: Text{Name: h.Name}, Value: h.Says, Detail: h.Detail, Tone: h.Tone, Meters: h.Meters,
			Thing: &Thing{Kind: "host", ID: h.ID, Uptime: h.Uptime.Milliseconds()},
		}
	}
	return rows
}

// Guest is a VM, an LXC container or a Docker container as an adapter reads
// it.
type Guest struct {
	// ID is the identifier its source gives it that survives a restart,
	// such as a VMID, or a container's name, which stays when its ID
	// changes with each update.
	ID    string
	Title Text
	// Is is vm, lxc or docker.
	Is string
	// Host is the ID of the host it runs on and Stack the stack it was
	// started with, each only as its source says.
	Host, Stack  string
	Says, Detail *Text
	Tone         string
	Uptime       time.Duration
}

// GuestRows are the guests as Servers' rows, in their order. A guest says
// the host and the stack its source says, which its close-up links.
func GuestRows(guests []Guest) []Row {
	rows := make([]Row, len(guests))
	for i, g := range guests {
		rows[i] = Row{
			Title: g.Title, Value: g.Says, Detail: g.Detail, Tone: g.Tone,
			Thing: &Thing{Kind: "guest", ID: g.ID, Is: g.Is, Host: g.Host, Stack: g.Stack, Uptime: g.Uptime.Milliseconds()},
		}
	}
	return rows
}

// Reading is how busy a host's processor and how full its memory were at a
// moment, in percent.
type Reading struct {
	At       time.Time
	CPU, Mem float64
}

// HostCharts are hosts' processor and memory by the hour in area, as at
// now, a line each named by names, from readings, each host's in names'
// order. They run over Overlook's hours (ADR 0012) from when every host has
// a reading to this one: each hour the mean of its readings, and an hour
// with none takes the last one's. With no host, a host without a reading,
// or under two hours, there are none: a chart with no line is one the page
// can't draw.
//
// ponytail: an hour with no reading draws the last, which a line can't tell
// from a level that held. If gaps inside a week turn up, draw them as gaps.
func HostCharts(area string, now time.Time, names []string, readings [][]Reading) []Chart {
	if len(names) == 0 {
		return nil
	}
	type level struct{ cpu, mem []float64 }
	// Each host's levels by how many hours before this one, and from how
	// many hours ago every host has one.
	by := make([]map[int]level, len(names))
	from := math.MaxInt
	for i := range names {
		by[i] = map[int]level{}
		for _, r := range readings[i] {
			ago := hoursAgo(r.At, now)
			if ago < 0 {
				continue
			}
			l := by[i][ago]
			l.cpu, l.mem = append(l.cpu, r.CPU), append(l.mem, r.Mem)
			by[i][ago] = l
		}
		if len(by[i]) == 0 {
			return nil
		}
		from = min(from, slices.Max(slices.Collect(maps.Keys(by[i]))))
	}
	if from < 1 {
		return nil
	}
	mean := func(v []float64) float64 {
		var sum float64
		for _, x := range v {
			sum += x
		}
		return math.Round(10*sum/float64(len(v))) / 10
	}
	cpu := Chart{Area: area, Title: ProcessorChart, Measures: true}
	mem := Chart{Area: area, Title: MemoryChart, Measures: true}
	for i, name := range names {
		// From the host's own first reading, so that it has one by from.
		var c, m []float64
		var lastCPU, lastMem float64
		for ago := slices.Max(slices.Collect(maps.Keys(by[i]))); ago >= 0; ago-- {
			if l, ok := by[i][ago]; ok {
				lastCPU, lastMem = mean(l.cpu), mean(l.mem)
			}
			if ago <= from {
				c, m = append(c, lastCPU), append(m, lastMem)
			}
		}
		label := Text{Name: name}
		cpu.Series = append(cpu.Series, Series{Label: label, Hours: c})
		mem.Series = append(mem.Series, Series{Label: label, Hours: m})
	}
	return []Chart{cpu, mem}
}
