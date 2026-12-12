package unifi

import (
	"cmp"
	"net/netip"
	"slices"
	"strconv"
	"strings"

	"github.com/bnlqn/overlook/internal/snapshot"
)

// bands are the names of a Wi-Fi network's radio bands.
var bands = map[string]string{"2g": "2.4 GHz", "5g": "5 GHz", "6g": "6 GHz"}

// fact is a line of a thing, its label the table's key unifi.fact.<id>, whose
// last part is the column's identifier in the page's address.
func fact(id string, value snapshot.Text) snapshot.Fact {
	return snapshot.Fact{Label: snapshot.Text{Key: "unifi.fact." + id}, Value: value}
}

func tie(kind, id, role string) snapshot.Tie {
	return snapshot.Tie{Kind: kind, ID: id, Role: snapshot.Text{Key: "unifi.tie." + role}}
}

// portKey is where a client says it is plugged in: a device's MAC and the
// port's number. A port's identifier is its device's name and the number
// (ADR 0018 (ties)), which is what the owner reads, where the MAC is what a client
// names.
func portKey(mac string, index int) string { return mac + "/" + strconv.Itoa(index) }

// portID is a port's identifier: its device's name, or its MAC where it has
// none, and its number.
func portID(named map[string]string, mac string, index int) string {
	return cmp.Or(named[mac], mac) + "/" + strconv.Itoa(index)
}

// names are the devices' names by their MAC.
func names(devices []device) map[string]string {
	named := map[string]string{}
	for _, d := range devices {
		if d.MAC != "" {
			named[d.MAC] = cmp.Or(d.Name, d.Model)
		}
	}
	return named
}

// joined gives the device t its ports and what it joins through, as the older
// API says: the other device, where it is one of the site's, and the port it
// is plugged into there. It is tied to that port while the port has a link,
// else to the device.
func joined(t *snapshot.Thing, all []hardware, named map[string]string) {
	i := slices.IndexFunc(all, func(h hardware) bool { return h.MAC == t.ID })
	if i < 0 {
		return
	}
	for _, p := range all[i].Ports {
		port := snapshot.Port{N: p.Index}
		if p.Up {
			port.ID, port.Speed, port.PoE = portID(named, t.ID, p.Index), p.Speed, p.Power.is
		}
		t.Ports = append(t.Ports, port)
	}
	up := all[i].Uplink.is
	if up.MAC.is == "" {
		up = all[i].Last.is
	}
	mac, at := up.MAC.is, up.Port.is
	if named[mac] == "" || mac == t.ID {
		return
	}
	t.Uplink = &snapshot.Uplink{Device: mac, Port: at}
	t.Ties = []snapshot.Tie{tie("device", mac, "device")}
	for _, h := range all {
		if h.MAC != mac {
			continue
		}
		for _, p := range h.Ports {
			if p.Up && p.Index == at {
				t.Ties = []snapshot.Tie{tie("port", portID(named, mac, at), "port")}
			}
		}
	}
}

// addresses are a segment's, nil where its subnet isn't an IPv4 one.
func addresses(g segment) *snapshot.Range {
	p, err := netip.ParsePrefix(g.Subnet)
	if err != nil || !p.Addr().Is4() {
		return nil
	}
	r := &snapshot.Range{Net: p.Masked().String()}
	// UniFi writes the subnet with the gateway's own address in it.
	if p.Addr() != p.Masked().Addr() {
		r.Own = p.Addr().String()
	}
	if g.DHCP.is {
		r.From, r.To = g.From.is, g.To.is
	}
	return r
}

// clientName is the name the owner gave a client, else the one it gives
// itself, else its maker and the end of its MAC, so that no row is nameless.
func clientName(s station) string {
	if n := cmp.Or(s.Name, s.Hostname); n != "" {
		return n
	}
	if s.Maker == "" {
		return s.MAC
	}
	return s.Maker + " " + strings.ToUpper(s.MAC[max(0, len(s.MAC)-5):])
}

// things are the clients, the ports, the Wi-Fi networks and the segments of
// one site, as the sections of rows that open in close-ups, each only where
// the older API gave the list it is read from. devices are the site's, whose
// things the other kinds tie to; a thing is tied only to what the site says,
// never by a guess, and a tie to what the site didn't give is left out.
func things(r read, devices []device) []snapshot.Section {
	named := names(devices)
	segments := map[string]segment{}
	for _, s := range r.segments {
		if s.ID != "" {
			segments[s.ID] = s
		}
	}
	wifis := map[string]wifi{}
	for _, w := range r.wifis {
		if w.ID != "" {
			wifis[w.Name] = w
		}
	}
	// A port by where a client says it is plugged in, to its identifier.
	ports := map[string]string{}

	var sections []snapshot.Section
	section := func(key string, rows []snapshot.Row) {
		if rows != nil {
			sections = append(sections, snapshot.Section{Area: Area, Title: snapshot.Text{Key: key}, Rows: rows})
		}
	}

	// Ports come first, since a client's tie to one is only where it is up.
	var portRows []snapshot.Row
	if r.hardware != nil {
		portRows = []snapshot.Row{}
		for _, h := range r.hardware {
			if h.MAC == "" {
				continue
			}
			for _, p := range h.Ports {
				// A port nothing is plugged into is no row.
				if !p.Up {
					continue
				}
				id := portID(named, h.MAC, p.Index)
				ports[portKey(h.MAC, p.Index)] = id
				name := cmp.Or(p.Name, "#"+strconv.Itoa(p.Index))
				portRows = append(portRows, snapshot.Row{
					// A message, so that how a device and its port are joined is the table's.
					Title: snapshot.Text{Key: "unifi.port_title", Args: map[string]any{"device": cmp.Or(named[h.MAC], h.MAC), "port": name}},
					Thing: &snapshot.Thing{
						Kind:  "port",
						ID:    id,
						Facts: []snapshot.Fact{fact("speed", *snapshot.Msg("unifi.speed_mbit", map[string]any{"n": p.Speed}))},
						Ties:  tiesIf(named[h.MAC] != "", tie("device", h.MAC, "device")),
					},
				})
			}
		}
	}

	// The Wi-Fi networks and segments count their clients.
	onWifi, onSegment := map[string]int{}, map[string]int{}
	var clientRows []snapshot.Row
	if r.stations != nil {
		clientRows = []snapshot.Row{}
		seen := map[string]bool{}
		for _, s := range r.stations {
			if s.MAC == "" || seen[s.MAC] {
				continue
			}
			seen[s.MAC] = true
			t := &snapshot.Thing{Kind: "client", ID: s.MAC}
			t.Address, t.Kept = s.IP, s.Fixed.is
			if s.IP != "" {
				t.Facts = append(t.Facts, fact("address", snapshot.Text{Name: s.IP}))
			}
			if s.Wired {
				if id, ok := ports[portKey(s.Switch, s.Port)]; ok {
					t.Ties = append(t.Ties, tie("port", id, "port"))
					t.Facts = append(t.Facts, fact("joins", *snapshot.Msg("unifi.joins_port", map[string]any{"device": cmp.Or(named[s.Switch], s.Switch), "port": s.Port})))
				}
			} else {
				if _, ok := named[s.AP]; ok {
					t.Ties = append(t.Ties, tie("device", s.AP, "access_point"))
				}
				if w, ok := wifis[s.ESSID]; ok {
					t.Ties = append(t.Ties, tie("wifi", cmp.Or(w.Name, w.ID), "wifi"))
					onWifi[w.ID]++
				}
				if s.ESSID != "" {
					t.Facts = append(t.Facts, fact("joins", *snapshot.Msg("unifi.joins_wifi", map[string]any{"device": cmp.Or(named[s.AP], s.AP), "wifi": s.ESSID})))
				}
			}
			if g, ok := segments[s.Network]; ok {
				t.Ties = append(t.Ties, tie("segment", cmp.Or(g.Name, g.ID), "segment"))
				t.Facts = append(t.Facts, fact("segment", snapshot.Text{Name: g.Name}))
				onSegment[g.ID]++
			}
			row := snapshot.Row{Title: snapshot.Text{Name: clientName(s)}, Thing: t}
			if s.MAC != clientName(s) {
				row.Detail = &snapshot.Text{Name: s.MAC}
			}
			if s.Uptime > 0 {
				row.Value = snapshot.Msg("unifi.up_for", map[string]any{"ms": s.Uptime * 1000})
			}
			clientRows = append(clientRows, row)
		}
		slices.SortStableFunc(clientRows, func(a, b snapshot.Row) int { return cmp.Compare(a.Title.Name, b.Title.Name) })
	}

	var wifiRows []snapshot.Row
	if r.wifis != nil {
		wifiRows = []snapshot.Row{}
		for _, w := range r.wifis {
			if w.ID == "" {
				continue
			}
			var on []string
			for _, b := range w.Bands {
				on = append(on, cmp.Or(bands[b], b))
			}
			// A wireless network is addressed by its name, which the owner
			// reads, and is the same in every console.
			t := &snapshot.Thing{Kind: "wifi", ID: cmp.Or(w.Name, w.ID)}
			if len(on) > 0 {
				t.Facts = append(t.Facts, fact("bands", snapshot.Text{Name: strings.Join(on, ", ")}))
			}
			if r.stations != nil {
				t.Facts = append(t.Facts, fact("clients", *snapshot.Number(onWifi[w.ID])))
			}
			if g, ok := segments[w.Segment]; ok {
				t.Ties = append(t.Ties, tie("segment", cmp.Or(g.Name, g.ID), "segment"))
			}
			wifiRows = append(wifiRows, snapshot.Row{Title: snapshot.Text{Name: w.Name}, Thing: t})
		}
	}

	var segmentRows []snapshot.Row
	if r.segments != nil {
		segmentRows = []snapshot.Row{}
		for _, g := range r.segments {
			if g.ID == "" {
				continue
			}
			t := &snapshot.Thing{Kind: "segment", ID: cmp.Or(g.Name, g.ID)}
			// VLAN and subnet are UniFi's own words for a Segment, kept as the
			// source names them (CONTEXT.md lists them under Segment's Avoid).
			if g.VLAN > 0 {
				t.Facts = append(t.Facts, fact("vlan", snapshot.Text{Name: strconv.Itoa(g.VLAN)}))
			}
			t.Range = addresses(g)
			if g.Subnet != "" {
				t.Facts = append(t.Facts, fact("subnet", snapshot.Text{Name: g.Subnet}))
			}
			if r.stations != nil {
				t.Facts = append(t.Facts, fact("clients", *snapshot.Number(onSegment[g.ID])))
			}
			segmentRows = append(segmentRows, snapshot.Row{Title: snapshot.Text{Name: g.Name}, Thing: t})
		}
	}

	section("unifi.clients", clientRows)
	section("unifi.ports", portRows)
	section("unifi.wifi", wifiRows)
	section("unifi.segments", segmentRows)
	return sections
}

// tiesIf is the ties given where ok, else none.
func tiesIf(ok bool, ties ...snapshot.Tie) []snapshot.Tie {
	if !ok {
		return nil
	}
	return ties
}
