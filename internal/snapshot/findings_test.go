package snapshot

import "testing"

func client(id, segment string, isNew bool) Row {
	return Row{Title: Text{Name: id}, Thing: &Thing{
		Kind: "client", ID: id,
		Ties: []Tie{{Kind: "segment", ID: segment}},
		Seen: &Seen{New: isNew},
	}}
}

func TestSourcesFindingFailsWhileASourceDoesntAnswer(t *testing.T) {
	t.Parallel()
	s := Snapshot{Sources: []SourceRead{{Name: "Proxmox", Answered: true}, {Name: "UniFi"}}}
	if f, err := Find(s, Sources, ""); err != nil || !f.Fails || f.Says.Key != "finding.sources.fails" || f.Says.Args["names"] != "UniFi" {
		t.Errorf("all: %+v, %v", f, err)
	}
	if f, _ := Find(s, Sources, "Proxmox"); f.Fails || f.Says.Key != "finding.sources.ok" {
		t.Errorf("one that answers: %+v", f)
	}
	if _, err := Find(s, Sources, "Nothing"); err == nil {
		t.Error("a source that isn't one was taken")
	}
}

func TestNewClientsFindingNeedsTheMemoryAndNamesTheNew(t *testing.T) {
	t.Parallel()
	s := Snapshot{Parts: Parts{Sections: []Section{{Area: "network", Rows: []Row{
		client("ESP-3F2A", "IoT", true), client("laptop", "Home", false), client("phone", "Home", true),
	}}}}}
	if f, _ := Find(s, NewClients, ""); !f.Unavailable || !f.Fails || f.Says.Key != "finding.nomemory" {
		t.Errorf("no memory: %+v", f)
	}
	s.Memory.Kept = true
	f, _ := Find(s, NewClients, "")
	if !f.Fails || f.Says.Args["n"] != 2 || f.Says.Args["names"] != "ESP-3F2A, phone" {
		t.Errorf("all: %+v", f)
	}
	if f, _ := Find(s, NewClients, "IoT"); f.Says.Args["n"] != 1 || f.Says.Args["names"] != "ESP-3F2A" {
		t.Errorf("one segment: %+v", f)
	}
	if f, _ := Find(s, NewClients, "Guests"); f.Fails || f.Says.Key != "finding.new_clients.ok" {
		t.Errorf("a segment with none: %+v", f)
	}
}

func TestNoticesFindingFailsWhileASourceSaysSomethingInTheAreaIsWrong(t *testing.T) {
	t.Parallel()
	s := Snapshot{Parts: Parts{Sections: []Section{
		{Area: "servers", Rows: []Row{{Title: Text{Name: "web"}, Tone: "red"}, {Title: Text{Name: "db"}, Tone: "green"}}},
		{Area: "storage", Rows: []Row{{Title: Text{Name: "tank"}, Tone: "orange"}}},
	}}}
	if f, _ := Find(s, Notices, "servers"); !f.Fails || f.Says.Args["names"] != "web" {
		t.Errorf("servers: %+v", f)
	}
	if f, _ := Find(s, Notices, "network"); f.Fails {
		t.Errorf("network: %+v", f)
	}
	if _, err := Find(s, Notices, "attic"); err == nil {
		t.Error("an area that isn't one was taken")
	}
}

func TestRoomFindingSaysWhyItCantAnswer(t *testing.T) {
	t.Parallel()
	if f, _ := Find(Snapshot{}, Room, "14"); !f.Unavailable || f.Says.Key != "finding.nomemory" {
		t.Errorf("no memory: %+v", f)
	}
	f, _ := Find(Snapshot{Memory: Memory{Kept: true}}, Room, "14")
	if !f.Unavailable || !f.Fails || f.Says.Key != "finding.room.noreadings" {
		t.Errorf("no readings: %+v", f)
	}
	if _, err := Find(Snapshot{}, Room, "soon"); err == nil {
		t.Error("days that aren't a number were taken")
	}
}
