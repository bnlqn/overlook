package unifi

import (
	"context"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/adapters/adaptertest"
	"github.com/bnlqn/overlook/internal/snapshot"
)

// testdata holds answers recorded by record.sh from the author's UniFi
// Cloud Gateway Fiber, on UniFi OS 5.1.34 with Network 10.6.109, on 30
// October 2026 at 09:44:57 UTC, with every ID, device name and MAC address
// made up: one site, seven devices all online, 27 clients, nothing waiting,
// a WAN up for 31 hours and a second one with nothing plugged in. The older
// API's clients, ports, uplinks, Wi-Fi networks and segments are invented in the shapes
// record.sh gives them: ten clients on three Wi-Fi networks and segments.
var recorded = time.Date(2026, 10, 30, 9, 44, 57, 0, time.UTC)

// replay reads the recorded console, with edits made to its answers, and
// checks what it sent.
func replay(t *testing.T, edits ...string) snapshot.Parts {
	t.Helper()
	src := adaptertest.Replay(t, "testdata", edits...)
	c := Config{URL: src.URL, Key: "0123abcd", Link: "https://unifi.example.com/"}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	p, err := Read(context.Background(), c, recorded)
	if err != nil {
		t.Fatal(err)
	}
	adaptertest.Validate(t, Adapter, p)
	for _, r := range src.Sent() {
		if r.Header.Get("X-Api-Key") != "0123abcd" {
			t.Errorf("%s: read without the key", r.URL)
		}
	}
	return p
}

func TestRead(t *testing.T) {
	t.Parallel()
	p := replay(t)

	var titles []string
	for _, s := range p.Sections {
		titles = append(titles, s.Title.Key)
	}
	if strings.Join(titles, " ") != "unifi.internet unifi.devices unifi.clients unifi.ports unifi.wifi unifi.segments" {
		t.Fatalf("the internet, the devices, then the clients, ports, Wi-Fi networks and segments: %v", titles)
	}
	wans := p.Sections[0].Rows
	if len(wans) != 2 {
		t.Fatalf("two WANs and no speed test, none having run: %+v", wans)
	}
	if w := wans[0]; w.Title.Name != "WAN" || w.Tone != "" || w.Value.Args["ms"] != int64(111848000) ||
		w.Detail.Key != "unifi.wan_detail" || w.Detail.Args["availability"] != 99.8 || w.Detail.Args["latency"] != 3.0 || w.Detail.Args["period"] != int64(86400000) {
		t.Errorf("WAN, up 31 hours, 99.8%% of the last day, at 3 ms: %+v %+v %+v", w, w.Value, w.Detail)
	}
	if w := wans[1]; w.Title.Name != "WAN2" || w.Tone != "gray" || w.Detail.Key != "unifi.down_since_start" {
		t.Errorf("WAN2, with nothing plugged in, down since the gateway started, in grey: %+v %+v", w, w.Detail)
	}

	var names []string
	for _, r := range p.Sections[1].Rows {
		names = append(names, r.Title.Name)
		if r.Tone != "" || r.Value.Key != "unifi.up_for" || len(r.Meters) != 2 || r.Detail.Args["model"] == "" {
			t.Errorf("%s: online, with its uptime, processor, memory and model: %+v", r.Title.Name, r)
		}
	}
	if strings.Join(names, ", ") != "ap-attic, ap-garden, ap-kitchen, ap-study, gateway, switch-garage, switch-hall" {
		t.Errorf("the seven devices, by name: %v", names)
	}
	if r := p.Sections[1].Rows[4]; r.Value.Args["ms"] != int64(111922000) || r.Meters[0].Used != 22.6 || r.Meters[1].Used != 52.4 ||
		r.Detail.Args["model"] != "UCG Fiber" || r.Detail.Args["firmware"] != "5.1.34" {
		t.Errorf("the gateway, on UniFi OS 5.1.34: %+v %+v %+v", r.Value, r.Meters, r.Detail)
	}

	if len(p.Figures) != 1 {
		t.Fatalf("one figure: %+v", p.Figures)
	}
	f := p.Figures[0]
	if f.Value != 27 || !f.Adds || f.Tone != "" || f.Detail.Args["online"] != 7 || f.Detail.Args["n"] != 7 {
		t.Errorf("27 clients, all seven devices online, and WAN2 doesn't turn it orange: %+v %+v", f, f.Detail)
	}
	if len(f.Shares) != 2 || f.Shares[0].Label.Key != "unifi.wired" || f.Shares[0].Value != 13 || f.Shares[1].Value != 14 {
		t.Errorf("13 wired and 14 wireless, and none on the VPN: %+v", f.Shares)
	}
	if len(p.Chores) != 0 {
		t.Errorf("nothing waiting: %+v", p.Chores)
	}
}

// thing finds the row of a thing in the sections of p.
func thing(t *testing.T, p snapshot.Parts, kind, id string) snapshot.Row {
	t.Helper()
	for _, s := range p.Sections {
		for _, r := range s.Rows {
			if r.Thing != nil && r.Thing.Kind == kind && r.Thing.ID == id {
				return r
			}
		}
	}
	t.Fatalf("no %s %s", kind, id)
	return snapshot.Row{}
}

// ties says which things a thing is tied to, as kind:id and its role.
func ties(r snapshot.Row) string {
	var out []string
	for _, x := range r.Thing.Ties {
		out = append(out, x.Kind+":"+x.ID+" "+x.Role.Key)
	}
	return strings.Join(out, ", ")
}

// A client is tied to its port, its Wi-Fi network and its segment where the
// site says so, and a Wi-Fi network and a port to what they are on.
func TestReadThings(t *testing.T) {
	t.Parallel()
	p := replay(t)
	counts := map[string]int{}
	for _, s := range p.Sections {
		for _, r := range s.Rows {
			if r.Thing != nil {
				counts[r.Thing.Kind]++
			}
		}
	}
	want := map[string]int{"device": 7, "client": 10, "port": 9, "wifi": 3, "segment": 3}
	for k, n := range want {
		if counts[k] != n {
			t.Errorf("%d %ss, got %d", n, k, counts[k])
		}
	}

	wired := thing(t, p, "client", "00:00:5e:00:53:41")
	if wired.Title.Name != "desk-pc" || wired.Detail.Name != "00:00:5e:00:53:41" ||
		ties(wired) != "port:switch-hall/2 unifi.tie.port, segment:Default unifi.tie.segment" {
		t.Errorf("a wired client, on port 2 of switch-hall in the default segment: %+v, %s", wired, ties(wired))
	}
	if f := wired.Thing.Facts[1]; f.Label.Key != "unifi.fact.joins" || f.Value.Args["device"] != "switch-hall" || f.Value.Args["port"] != 2 {
		t.Errorf("it joins through switch-hall's port 2: %+v", f)
	}
	radio := thing(t, p, "client", "00:00:5e:00:53:44")
	if radio.Title.Name != "Espressif 53:44" ||
		ties(radio) != "device:00:00:5e:00:53:23 unifi.tie.access_point, wifi:IoT unifi.tie.wifi, segment:IoT unifi.tie.segment" {
		t.Errorf("a nameless wireless client, named by its maker, on ap-garden's IoT Wi-Fi: %+v, %s", radio, ties(radio))
	}
	if r := thing(t, p, "port", "switch-hall/3"); r.Title.Key != "unifi.port_title" || r.Title.Args["device"] != "switch-hall" || r.Title.Args["port"] != "Port 3" ||
		r.Thing.Facts[0].Value.Args["n"] != 100 || ties(r) != "device:00:00:5e:00:53:20 unifi.tie.device" {
		t.Errorf("switch-hall's port 3, at 100 Mbit/s: %+v", r)
	}
	if r := thing(t, p, "wifi", "Home"); r.Title.Name != "Home" ||
		r.Thing.Facts[0].Value.Name != "2.4 GHz, 5 GHz" || r.Thing.Facts[1].Value.Args["n"] != 3 {
		t.Errorf("Home, on two bands, with 3 clients: %+v %+v", r, r.Thing.Facts)
	}
	if r := thing(t, p, "segment", "IoT"); r.Title.Name != "IoT" || r.Thing.Facts[0].Value.Name != "20" || r.Thing.Facts[2].Value.Args["n"] != 4 {
		t.Errorf("IoT, VLAN 20, with 4 clients: %+v %+v", r, r.Thing.Facts)
	}
}

// A device says where it joins and lists every port it has, the empty ones
// too, and a segment says its range, which the page draws as the map, the
// switch's front and the address map.
func TestReadTopology(t *testing.T) {
	t.Parallel()
	p := replay(t)
	hall := thing(t, p, "device", "00:00:5e:00:53:20").Thing
	if u := hall.Uplink; u == nil || u.Device != "00:00:5e:00:53:26" || u.Port != 1 {
		t.Errorf("switch-hall joins through the gateway's port 1: %+v", u)
	}
	if got := ties(snapshot.Row{Thing: hall}); got != "port:gateway/1 unifi.tie.port" {
		t.Errorf("and is tied to that port: %s", got)
	}
	want := []snapshot.Port{
		{N: 1, ID: "switch-hall/1", Speed: 2500},
		{N: 2, ID: "switch-hall/2", Speed: 1000, PoE: true},
		{N: 3, ID: "switch-hall/3", Speed: 100},
		{N: 4},
		{N: 5, ID: "switch-hall/5", Speed: 1000},
		{N: 6},
		{N: 7},
		{N: 8},
	}
	if !slices.Equal(hall.Ports, want) {
		t.Errorf("its eight ports, four with nothing in them: %+v", hall.Ports)
	}
	// An access point that lost its uplink keeps the last, by radio, so no port.
	attic := thing(t, p, "device", "00:00:5e:00:53:23").Thing
	if u := attic.Uplink; u == nil || u.Device != "00:00:5e:00:53:21" || u.Port != 0 || attic.Is != "access_point" {
		t.Errorf("an access point, on another by radio: %+v %+v", attic, u)
	}
	if got := ties(snapshot.Row{Thing: attic}); got != "device:00:00:5e:00:53:21 unifi.tie.device" {
		t.Errorf("tied to that device: %s", got)
	}
	if g := thing(t, p, "device", "00:00:5e:00:53:26").Thing; g.Uplink != nil || len(g.Ties) != 0 {
		t.Errorf("the gateway joins through nothing the site has: %+v", g)
	}

	if r := thing(t, p, "segment", "IoT").Thing.Range; r == nil || *r != (snapshot.Range{Net: "198.51.100.0/24", Own: "198.51.100.1", From: "198.51.100.50", To: "198.51.100.249"}) {
		t.Errorf("IoT's range, the gateway's own address in it and what DHCP hands out: %+v", r)
	}
	if r := thing(t, p, "segment", "Guest").Thing.Range; r == nil || r.From != "" {
		t.Errorf("Guest, whose DHCP is off: %+v", r)
	}
	if c := thing(t, p, "client", "00:00:5e:00:53:42").Thing; !c.Kept {
		t.Errorf("nas, whose address is kept for it: %+v", c)
	}
	if c := thing(t, p, "client", "00:00:5e:00:53:41").Thing; c.Kept {
		t.Errorf("desk-pc, whose address isn't: %+v", c)
	}
}

// A field never seen from a real console, of another type than expected, is
// left out, and what it was on is still listed with the rest of what it says.
func TestReadUnseenFields(t *testing.T) {
	t.Parallel()
	whole := replay(t)
	for _, c := range []struct{ name, old, edit, kind, id string }{
		{"features", `"features": [`, `"features": 5, "was": [`, "device", "00:00:5e:00:53:20"},
		{"uplink", `"uplink": {`, `"uplink": "wire", "was": {`, "device", "00:00:5e:00:53:20"},
		{"last_uplink", `"last_uplink": {`, `"last_uplink": [], "was": {`, "device", "00:00:5e:00:53:23"},
		{"uplink_mac", `"uplink_mac": "`, `"uplink_mac": 5, "was": "`, "device", "00:00:5e:00:53:20"},
		{"uplink_remote_port", `"uplink_remote_port": 1`, `"uplink_remote_port": "one"`, "device", "00:00:5e:00:53:20"},
		{"poe_enable", `"poe_enable": true`, `"poe_enable": "auto"`, "port", "switch-hall/2"},
		{"use_fixedip", `"use_fixedip": true`, `"use_fixedip": "yes"`, "client", "00:00:5e:00:53:42"},
		{"dhcpd_enabled", `"dhcpd_enabled": true`, `"dhcpd_enabled": {}`, "segment", "IoT"},
		{"dhcpd_start", `"dhcpd_start": "198.51.100.50"`, `"dhcpd_start": 50`, "segment", "IoT"},
		{"dhcpd_stop", `"dhcpd_stop": "198.51.100.249"`, `"dhcpd_stop": null`, "segment", "IoT"},
	} {
		t.Run(c.name, func(t *testing.T) {
			t.Parallel()
			p := replay(t, c.old, c.edit)
			for i, s := range whole.Sections {
				if i >= len(p.Sections) || len(p.Sections[i].Rows) != len(s.Rows) {
					t.Fatalf("%s: a list lost rows", s.Title.Key)
				}
			}
			had, has := thing(t, whole, c.kind, c.id), thing(t, p, c.kind, c.id)
			if has.Thing.Address != had.Thing.Address || len(has.Thing.Facts) != len(had.Thing.Facts) || len(has.Thing.Ports) != len(had.Thing.Ports) {
				t.Errorf("only that field goes: %+v, was %+v", has.Thing, had.Thing)
			}
		})
	}
}

// A segment the site gives in a shape that can't be read costs its row and
// the ties to it, never the rest.
func TestReadThingsSegmentUnreadable(t *testing.T) {
	t.Parallel()
	p := replay(t, "\"ip_subnet\": \"192.0.2.1/24\"", "\"ip_subnet\": 5")
	if r := thing(t, p, "client", "00:00:5e:00:53:41"); ties(r) != "port:switch-hall/2 unifi.tie.port" {
		t.Errorf("a client left with its port only: %s", ties(r))
	}
	if r := thing(t, p, "wifi", "Home"); len(r.Thing.Ties) != 0 {
		t.Errorf("Home, tied to no segment: %+v", r.Thing.Ties)
	}
}

func TestReadChores(t *testing.T) {
	t.Parallel()
	p := replay(t,
		"\"6.7.57\",\n      \"firmwareUpdatable\": false", "\"6.7.57\",\n      \"firmwareUpdatable\": true",
		"\"totalCount\": 0,\n  \"data\": []", "\"totalCount\": 1,\n  \"data\": [{\"model\": \"U7 Pro\", \"macAddress\": \"00:00:5e:00:53:10\"}]",
		"\"update_available\": false", "\"update_available\": true",
	)
	want := []snapshot.Chore{
		{Kind: "update", Name: "Network", Note: "10.6.109 →", URL: "https://unifi.example.com/network/default/settings/updates"},
		{Kind: "adopt", Name: "U7 Pro", Note: "00:00:5e:00:53:10", URL: "https://unifi.example.com/network/default/devices"},
		{Kind: "update", Name: "ap-study", Note: "6.7.57 →", URL: "https://unifi.example.com/network/default/devices"},
	}
	if len(p.Chores) != len(want) {
		t.Fatalf("the application's update, a device to adopt and one to update: %+v", p.Chores)
	}
	for i, ch := range p.Chores {
		if ch != want[i] {
			t.Errorf("chore %d: got %+v, want %+v", i, ch, want[i])
		}
	}
}

func TestReadWANDown(t *testing.T) {
	t.Parallel()
	p := replay(t,
		"\"downtime\": 111865", "\"downtime\": 600",
		"\"speedtest_lastrun\": 0", "\"speedtest_lastrun\": 1793340000",
		"\"speedtest_ping\": 0,", "\"speedtest_ping\": 4,",
		"\"xput_down\": 0.0", "\"xput_down\": 912.4",
		"\"xput_up\": 0.0", "\"xput_up\": 488.6",
	)
	wans := p.Sections[0].Rows
	if len(wans) != 3 {
		t.Fatalf("two WANs and the speed test: %+v", wans)
	}
	if w := wans[1]; w.Tone != "red" || w.Detail.Key != "unifi.down_since" || w.Detail.Args["at"] != recorded.Add(-10*time.Minute) {
		t.Errorf("WAN2, down ten minutes ago after the gateway started, in red: %+v %+v", w, w.Detail)
	}
	if s := wans[2]; s.Title.Key != "unifi.speed_test" || s.Value.Args["down"] != 912.0 || s.Value.Args["up"] != 489.0 ||
		s.Detail.Args["at"] != time.Unix(1793340000, 0) || s.Detail.Args["ping"] != 4.0 {
		t.Errorf("the last speed test, after the WANs: %+v %+v %+v", s, s.Value, s.Detail)
	}
	if f := p.Figures[0]; f.Tone != "orange" {
		t.Errorf("a WAN down turns the figure orange: %+v", f)
	}
}

// The older API's reads, which no document promises, leave out only their
// own rows when an upgrade moves or changes them.
func TestReadOlderAPIGone(t *testing.T) {
	t.Parallel()
	p := replay(t,
		"\"subsystem\": \"wan\"", "\"subsystem\": \"wan\"}",
		"\"update_available\": false", "\"update_available\": \"no\"",
	)
	if len(p.Sections) != 5 || p.Sections[0].Title.Key != "unifi.devices" || len(p.Sections[0].Rows) != 7 {
		t.Errorf("the devices, without the internet: %+v", p.Sections)
	}
	if len(p.Figures) != 1 || p.Figures[0].Value != 27 || len(p.Chores) != 0 {
		t.Errorf("the clients still, and no chore: %+v %+v", p.Figures, p.Chores)
	}
}

func TestPartsSitesAndStates(t *testing.T) {
	t.Parallel()
	// The only WAN, down since the gateway started a day ago.
	down := int64(86000)
	w := line{Subsystem: "wan", WANs: map[string]wan{"WAN": {Downtime: &down}}}
	w.Gateway.Uptime = "86400"
	h := &health{Data: []line{w}}

	p := parts([]read{
		{
			site: site{Name: "Home", Ref: "default"}, health: h, clients: 3, wired: 3,
			devices: []device{{ID: "1", Name: "ap-hall", Model: "U6 Lite", State: "OFFLINE"}},
		},
		{
			site: site{Name: "Cabin", Ref: "cabin"}, clients: 2, wireless: 1,
			devices: []device{{ID: "2", Name: "ap-loft", Model: "U6 Mesh", State: "CONNECTION_INTERRUPTED"}, {ID: "3", Name: "sw", State: "SOMETHING_NEW"}},
		},
	}, nil, nil, "https://unifi.example.com", recorded)
	adaptertest.Validate(t, Adapter, p)

	var titles []string
	for _, s := range p.Sections {
		titles = append(titles, s.Title.Key+" "+s.Title.Args["site"].(string))
	}
	if strings.Join(titles, ", ") != "unifi.internet_at Home, unifi.devices_at Home, unifi.devices_at Cabin" {
		t.Errorf("each site's sections, named by it: %v", titles)
	}
	if w := p.Sections[0].Rows[0]; w.Tone != "red" || w.Detail.Key != "unifi.down_since" {
		t.Errorf("the only WAN, down since the gateway started, is red: %+v", w)
	}
	rows := slices.Concat(p.Sections[1].Rows, p.Sections[2].Rows)
	for i, want := range []string{"red unifi.offline", "orange unifi.interrupted", "gray "} {
		if r := rows[i]; r.Tone+" "+r.Value.Key != want {
			t.Errorf("%s: want %s, got %+v", r.Title.Name, want, r)
		}
	}
	if f := p.Figures[0]; f.Value != 5 || f.Tone != "orange" || f.Detail.Args["online"] != 0 || f.Detail.Args["n"] != 3 || len(f.Shares) != 3 {
		t.Errorf("five clients, three wired, one wireless and one on the VPN, and no device online: %+v", f)
	}
}

func TestConfigCheck(t *testing.T) {
	t.Parallel()
	c := Config{URL: "https://192.0.2.1", Key: "0123abcd"}
	if err := c.Check(); err != nil || c.Name != "UniFi" || c.Link != c.URL {
		t.Errorf("defaults: %+v, %v", c, err)
	}
	for _, bad := range []struct {
		c    Config
		want string
	}{
		{Config{Key: "0123abcd"}, "url is missing"},
		{Config{URL: "https://192.0.2.1"}, "key is missing"},
		{Config{URL: "https://192.0.2.1", Key: "0123abcd", ServerName: "unifi.local"}, "server_name needs"},
		{Config{URL: "https://192.0.2.1", Key: "0123abcd", Link: "unifi"}, "link needs"},
	} {
		if err := bad.c.Check(); err == nil || !strings.Contains(err.Error(), bad.want) {
			t.Errorf("%+v: want an error with %q, got %v", bad.c, bad.want, err)
		}
	}
}

// An odd item in one of its answers costs a row, never the source.
func TestBend(t *testing.T) {
	t.Parallel()
	adaptertest.Bend(t, "testdata", func(url string) (snapshot.Parts, error) {
		c := Config{URL: url, Key: "0123abcd", Link: "https://unifi.example.com/"}
		if err := c.Check(); err != nil {
			return snapshot.Parts{}, err
		}
		return Read(context.Background(), c, recorded)
	})
}
