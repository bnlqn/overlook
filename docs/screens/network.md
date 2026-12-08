# Network

Everything that joins the network, how it joins it, and what it does there. This is
the area today's page shows least of, and the one the owner wants most. Tags and the
way each screen is written are explained in
[README.md](README.md#3-how-to-read-this-plan).

Most of it needs a source that sees every client: a gateway, a controller, or a DHCP
server. UniFi is the one Overlook reads today, and it already gives far more than
the page shows (`more`). pfSense, OPNsense, OpenWrt, MikroTik and Omada would give
the same to homelabs without UniFi (`new`, D6).

The area's screens sit along a row of names under its title, each with its count:

```
Network  ◐ degraded · Standby DNS down
[Overview] [Map] [Clients 42] [Devices 6] [Wi-Fi 3] [Segments 4] [DNS] [Ways in 14] [VPN 5] [Internet] [Security]
```

A name whose screen nothing fills is left out of the row.

## Network

**Address** `/network` · **From** the overview, the sidebar, `g n` · **To** each
screen of the area, the close-ups of what it lists

**Answers** Does the network work, is the internet up, and is anything on it new or
wrong?

```
┌───────────────────────────┬───────────────────────────┬──────────────────────────┐
│ INTERNET  ● up            │ CLIENTS  42 online        │ DNS  ◐ 1 of 3 down       │
│ WAN   ● 12 d · 4 ms       │ ✦ 1 new · 118 known       │ 45,280 lookups · 31 %    │
│ WAN2  ○ down since start  │ 28 Wi-Fi, 12 wired, 2 VPN │ Primary ●  Kids' ●       │
│ now  ↓ 84  ↑ 6 Mbit/s     │ LAN 20 · IoT 14 · Guest 6 │ Standby ● down 25 min    │
│ test ↓ 942 ↑ 487 at 07:26 │ busiest: media ↓ 41 GB    │                          │
│ ▁▂▂▃▅▆▇▆▅▃▂ through, 24 h │ ▃▃▂▂▅▆▇▇▆▅ online, 24 h   │ ▂▂▁▁▂▅▇▆▅▆ lookups       │
├───────────────────────────┴───────────────────────────┴──────────────────────────┤
│ MAP                                                                    Map →     │
│ ◎ Internet ── ▣ gateway ──┬── ▣ switch-rack ──┬── ◇ ap-hall     14 clients       │
│                           │                   ├── ◇ ap-loft      9 clients       │
│                           │                   └── 7 wired clients                │
│                           └── ▲ ap-garden (lost its uplink)  5 clients           │
├────────────────────────────────────────┬─────────────────────────────────────────┤
│ WORTH A LOOK  4                        │ CHECKS  7 · 1 down · 2 failing          │
│ ▲ ap-garden lost its uplink 14:02      │ ● Standby DNS      ▮▮▮▮▮▮▮▮▮▮▮▮ down    │
│ ▲ notes@docker: router in error        │ ◐ Packet loss      ▮▮▮▮▮▮▮▮▮▮▮▯         │
│ ▲ printer@file: router in error        │ ◐ Certificate expiry ▯▯▯▯▯▯▯▯▯▯▯▯       │
│ ⚿ nas.example.com expires in 9 days    │ ● Internet  ● Router  ● Primary DNS ●VPN│
├────────────────────┬───────────────────┴──────┬──────────────────────────────────┤
│ WI-FI  3           │ WAYS IN  14              │ VPN  5 peers · 2 online          │
│ Home   ● 21 · 5 GHz│ 12 routes · 2 forwards   │ laptop    ● 2 min ago            │
│ IoT    ● 14 · 2.4  │ 2 certificates soon      │ phone-kim ● now                  │
│ Guest  ● 6         │ 1 open to the internet   │ parents   ○ 3 d ago              │
└────────────────────┴──────────────────────────┴──────────────────────────────────┘
```

### Holds

1. **Internet**: each internet link's state, how long it has been up, its latency `now`
   (UniFi); the throughput now `more`; the last speed test `now`; the throughput over
   24 hours `more`. Opens [Internet](#internet).
2. **Clients**: online now, new, known `memory`; split by how they join and by segment
   `more`; the busiest today `more`; online over 24 hours `more`. Opens
   [Clients](#clients).
3. **DNS**: every resolver's state, lookups and share blocked, added up as today `now`;
   lookups over 24 hours `now`. Opens [DNS](#dns).
4. **A small map**: the devices from the gateway out, with clients counted on each
   `more`. Opens [Map](#map).
5. **Worth a look**: the area's notices `v0.8`, and its chores that are close to due.
6. **Checks**: the area's checks, problems and failing ones first, the rest as names
   with dots `now`.
7. **Wi-Fi, Ways in, VPN**: three short blocks that open their screens `more`.

**When** no source gives clients, the Clients block says what would and the Map is
left out. With only resolvers and proxies, Network is DNS, Ways in and checks, as
today.

**On a phone** the blocks stack in the same order. The map becomes a few lines:
devices, each with its count of clients.

**Filled by** UniFi, AdGuard Home, Pi-hole, Nginx Proxy Manager, Traefik, the check
engines; later the gateways, Tailscale, WireGuard.

## Map

**Address** `/network/map` · **From** Network, a device's or client's close-up
("show on the map") · **To** the close-up of every device, port, client and host on it

**Answers** How is everything connected, and where does a fault sit?

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Map        [Wiring] [Segments] [Traffic]   ☐ clients  ☐ hosts and guests  ⌕  │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ◎ Internet ═══ WAN 1 Gbit/s ═══ ▣ gateway  UCG Ultra                        │
│                                     │ port 4 · 2.5 G                         │
│                                  ▣ switch-rack  USW Pro 24 PoE               │
│        ┌──────────────┬───────────┼──────────────┬───────────────┐           │
│     port 1 · 1 G   port 2 · PoE  port 7 · 2.5 G  port 9 · 1 G  port 12 · PoE │
│        │              │           │              │               │           │
│     ▤ pve          ◇ ap-hall    ▤ media        ▤ nas          ◇ ap-loft      │
│     8 guests       ┆ 14 ✦1      (VM 110)       4 stacks       ┆ 9            │
│                    ┆                                             ┆           │
│               (Wi-Fi clients)                             (Wi-Fi clients)    │
│                                                                              │
│     ▲ ap-garden  ┄┄ mesh, lost its uplink at 14:02 ┄┄  5 clients             │
│                                                                              │
├──────────────────────────────────────────────────────────────────────────────┤
│ ● up  ◐ failing  ● down  ▲ notice  ✦ new   ═ wired  ┆ wireless  ┄ mesh       │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **The wiring** `more`: the internet, then the gateway, then each device by what it
   uplinks to, as UniFi says. Each line carries its link speed, and the port at each
   end. A wireless or mesh uplink is drawn dashed.
2. **Clients** `more`, counted on each port and access point, opened on a click into
   their own little ring. Turned off by default above 60 clients.
3. **Hosts and guests** `tie`: a host on a port, when the client on that port is the
   same machine as a host (D5: by MAC, or `same:`), with its guests counted under it.
   This is where the network and the servers meet.
4. **Three layers**, one at a time:
   - **Wiring**: devices, ports and speeds;
   - **Segments**: every line and client coloured by the segment it is on `more`;
   - **Traffic**: every line as thick as its throughput now `more`.
5. **States on top**: each device, port and client in its state's colour, and a fault
   with a mark on it. The line from the internet down to a fault is drawn bold, so
   that "who is cut off" shows at a glance. It is drawn from the wiring, never
   guessed.
6. **Search in the map**: typing a name lights it up and pans to it.

**Controls** None on the map itself. A click opens the close-up, which has them.

**When** the source gives no uplinks, the map says so and shows the devices in a row.
More than 30 devices: devices only, until one is opened.

**On a phone** the map becomes an indented list, gateway first, each device with its
ports and counts. The drawing is one tap away, to pan and pinch.

**Filled by** UniFi `more`; later MikroTik, Omada, and LLDP through the gateways.

## Clients

**Address** `/network/clients` · **From** Network, the overview's new clients, a
device's, Wi-Fi's or segment's close-up, People · **To** each client's close-up

**Answers** What is on my network, right now and lately, and is any of it new or
strange?

This is the screen that answers "everything that touches the network".

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ Clients  42 online · 118 known · ✦ 3 new                                                 │
│ ⌕ name, address, MAC, maker   [Online ▾] [Any segment ▾] [Any way ▾] [Anyone ▾]          │
│ ✦ New this week 3 · Unknown 5 · Busiest today · Poor signal 2 · Gone 30 days 11          │
├───┬──────────────────┬────────┬─────────────┬───────────────────┬─────────┬────────┬─────┤
│   │ Name             │ Person │ Address     │ Joins through     │ Today   │ Lookups│ Seen│
├───┼──────────────────┼────────┼─────────────┼───────────────────┼─────────┼────────┼─────┤
│ ● │ kids-tablet      │ Noor   │ 192.0.2.61  │ ap-hall 5 −58     │ 3.1 GB  │ 5,210  │ now │
│ ✦ │ ESP-3F2A         │        │ 192.0.2.88  │ ap-garden 2.4 −71 │ 12 MB   │ 940    │ 2 h │
│ ● │ media            │        │ 10.0.20.12  │ switch-rack 7     │ 41 GB   │ 96,215 │ 12 d│
│ ● │ living-room-tv   │        │ 192.0.2.21  │ switch-rack 14    │ 6.2 GB  │ 112k ▲ │ 4 d │
│ ● │ phone-kim        │ Kim    │ 100.64.0.7  │ VPN Tailscale     │ 210 MB  │ 1,204  │ now │
│ ○ │ old-laptop       │ Kim    │ —           │ last ap-loft      │ —       │ —      │ 31 d│
└───┴──────────────────┴────────┴─────────────┴───────────────────┴─────────┴────────┴─────┘
```

### Holds

1. **The count**: online, known, new `more` `memory`.
2. **Saved views**, the same for every homelab: New this week `memory`, Unknown (never
   named), Busiest today `more`, Poor signal (weaker than −75 dBm) `more`, Gone 30
   days `memory`, Blocked `more`.
3. **Filters**: online or not; segment; how it joins (Wi-Fi, by band; wired; VPN);
   person `tie`; maker; known or new.
4. **Columns**:
   - state (the watching check's, or unknown) and new;
   - name: the owner's name for it `memory`, else the source's alias, else its
     hostname `more`;
   - person `tie`;
   - address, or addresses `more`;
   - MAC and maker, from the MAC's first half (off by default) `more`;
   - joins through: an access point with its band and signal, a switch and port, or
     the VPN `more`;
   - segment (off by default) `more`;
   - traffic today, down and up `more`;
   - lookups today, and the share blocked, from the resolver that holds its address
     `tie`;
   - online since, or last seen `more`; first seen (off by default) `memory`.
5. **Sorting** by any column. The default is new first, then online, then by name.

**Controls**, on one or many selected rows: mark known, name, give to a person
`memory`; block, unblock, reconnect `control` (UniFi).

**When** a client has no name anywhere, it shows its maker and the end of its MAC, such
as "Espressif ·3F:2A", never an empty cell. Past 200 rows, the first 200 sorted and a
count.

**On a phone** each row is two lines: name and person, then how it joins and when it
was seen. The filters fold into one button.

**Filled by** UniFi `more`; the resolvers for lookups `tie`; later the gateways' DHCP
leases and neighbours, Tailscale, WireGuard.

### Client close-up

**Address** `#client/UniFi/02:4a:1f:00:3c:91` · **From** Clients, the map, search,
a device, port, Wi-Fi or segment, a person, the overview's new clients

**Answers** What is this, where is it, what does it do, and since when? Down to the
smallest detail the sources give.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ✦ ESP-3F2A                                      ○ unwatched                  │
│   Client · new · Espressif · IoT · 192.0.2.88 · first seen today 09:12       │
│   [ Name it ]  [ Mark known ]  [ Block ]  [ ⋯ ]        [ Open in UniFi ↗ ]   │
├──────────────────────────────────────────────────────────────────────────────┤
│ NOW                                                                          │
│ Joins through ap-garden · IoT Wi-Fi · 2.4 GHz · channel 6 · −71 dBm · 72 Mb/s│
│ Address        192.0.2.88 (from DHCP, since 09:12)   fe80::…3f2a             │
│ Online since   09:12 · roamed 0 times                                        │
│ Traffic        ↓ 12 MB  ↑ 3 MB today · now ↓ 0.1 ↑ 0.0 Mbit/s                │
│ Lookups        940 today · 18 % blocked · through Kids' DNS                  │
│ ▲ ap-garden lost its uplink at 14:02                                         │
├──────────────────────────────────────────────────────────────────────────────┤
│ CHARTS                      [24 h] [7 d] [30 d]                              │
│ Traffic  ▁▁▁▂▁▁▁▁▂▁▁▁▃▁▁        Lookups  ▁▁▁▅▂▂▂▂▃▂▂▂▃       Signal ▅▅▄▄▅▅▄  │
│ Online   ░░░░░░░░███████████████                                             │
├──────────────────────────────────────────────────────────────────────────────┤
│ TIES                                                                         │
│   IoT (segment) ─ ap-garden (device) ─ ESP-3F2A ─ Kids' DNS (resolver)       │
│   Person: none · Same machine as: none                                       │
├──────────────────────────────────────────────────────────────────────────────┤
│ LOOKED UP MOST              BLOCKED                                          │
│ api.tuya.example.com   612  analytics.example.net   144                      │
│ time.example.org        88  ads.example.com          21                      │
├──────────────────────────────────────────────────────────────────────────────┤
│ TIMELINE                                                                     │
│ 09:12 ✦ joined IoT on ap-garden · given 192.0.2.88                           │
├──────────────────────────────────────────────────────────────────────────────┤
│ FROM EACH SOURCE                                                             │
│ UniFi      hostname ESP_3F2A · OUI Espressif · first seen 09:12 · fixed IP no│
│ Kids' DNS   client 192.0.2.88 · no name · 940 lookups · filtering on         │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Holds**

1. **Head**: name, person, maker, segment, address, how long it has been known; its
   state, which is unwatched for most clients, and that is said plainly.
2. **Now**:
   - **joins through**: for Wi-Fi, the access point, Wi-Fi, band, channel, signal and
     link rate; for a cable, the switch, the port, its speed and the power it draws;
     for the VPN, the peer `more`;
   - **addresses**: IPv4 and IPv6, and whether each came from DHCP or is fixed `more`;
     the addresses it held before, each with when `memory`;
   - **online since**, how often it roamed today `more`;
   - **traffic** today and now `more`;
   - **lookups** today, the share blocked, through which resolver `tie`;
   - its notices, such as the access point it joins through losing its uplink.
3. **Charts**: traffic, lookups, signal, and when it was online (presence) `more`
   `memory`.
4. **Ties**: segment, device and port, Wi-Fi, resolver, person, and the host or guest
   it is the same machine as (D5).
5. **Looked up most, and blocked**: the domains this client looked up most today, and
   the ones blocked, from its resolver's per-client log `more`. Each domain opens its
   close-up.
6. **Talks to** `new: ntopng` or a gateway with flows: where its traffic goes, by
   destination, by country and by port.
7. **Open ports** `new` (a scanner the owner runs, such as a weekly nmap through
   another tool): what it answers on, and when that changed.
8. **Timeline**: joined, left, roamed, address changed, blocked, named `more`
   `memory`.
9. **From each source**: everything UniFi, the resolver, the gateway and the VPN say,
   side by side.

**Controls** Name it, mark known, give to a person `memory`. Block, unblock,
reconnect, pause its internet for an hour `control` (UniFi). Hold filtering on, or
pause it, for this client `control` (AdGuard Home). Wake it, when it is a host that
allows it `control` (D6). Fix its address `control` (UniFi). See
[controls.md](controls.md).

**On a phone** the head and Now fill the first screen. Charts are one tall column.

## Devices

**Address** `/network/devices` · **From** Network, the map, a client's close-up ·
**To** each device's close-up

**Answers** Is every piece of the network's equipment connected, up to date and not
overloaded?

### Holds

1. **A table of every device**: state (the watching check's, else unknown); name;
   model; what it is (gateway, switch, access point); what the source says of it,
   such as connected or lost its uplink `now`; firmware, with ⇡ when newer waits `now`;
   up for `now`; processor and memory `now`; temperature `more`; clients `more`;
   uplink `more`; power drawn over PoE out of its budget, for a switch `more`.
2. **Devices waiting to be adopted**, at the top, with their model and MAC `now`.

**Controls** Restart, locate (blink its light), upgrade firmware, adopt `control`
(UniFi). Many at once: upgrade every device with newer firmware, one at a time.

**On a phone** two lines a device: name and state, then model, firmware, clients.

**Filled by** UniFi; later the gateways, Omada, MikroTik.

### Device close-up

**Address** `#device/UniFi/switch-rack` · **From** Devices, the map, a client, a port

**Holds**, shaped by what it is:

- **For every device**: model, firmware and the newer one waiting `now`; up for `now`;
  processor, memory and temperature, with charts `now` `more`; what it uplinks to
  `more`; its clients `more`; its events: restarted, lost its uplink, firmware
  upgraded `more`.
- **A switch: its front panel** `more`. Every port drawn as it sits on the switch,
  coloured by state and speed, with what plugs into it:

  ```
  ┌──────────────────────────────────────────────────────────────────────────┐
  │ switch-rack · USW Pro 24 PoE · 6.7.31 · up 12 d · PoE 62 of 400 W        │
  │  1    3    5    7    9    11   13   15   17   19   21   23   SFP+        │
  │ [▮▮] [▮ ] [  ] [▮▮] [▮ ] [  ] [▮ ] [  ] [  ] [  ] [  ] [  ]  [▮▮] [  ]    │
  │ [▮ ] [▮⚡] [  ] [  ] [  ] [⚡▮] [▮ ] [  ] [  ] [  ] [  ] [  ]  [  ] [  ]    │
  │  2    4    6    8    10   12   14   16   18   20   22   24   25   26      │
  │ ▮▮ 2.5 G   ▮ 1 G   ⚡ PoE   ▲ errors   empty = nothing plugged in        │
  └──────────────────────────────────────────────────────────────────────────┘
  ```

  Hovering a port shows what is plugged in, its speed, its traffic and its errors.
  A click opens the port's close-up.
- **An access point: its radios** `more`. Each band with its channel, width, how busy
  the air is, transmit power, and clients on it, with signal spread from good to
  poor. The Wi-Fi it broadcasts.
- **A gateway: its links and segments** `more`. Each internet link, each segment with
  its DHCP range, the VPN servers it runs, its port forwards. Its firewall's blocks
  `new` (a gateway that gives them).

**Controls** Restart, locate, upgrade, and for a switch, turn PoE off and on again on a
port `control`.

### Port close-up

**Address** `#port/UniFi/switch-rack/7` · **From** a switch's front panel, a client's
"joins through", the map

**Holds** whether a link is up, its speed and duplex `more`; traffic, down and up, with
a chart `more`; errors and dropped frames `more`; power drawn over PoE `more`; the
segments it carries `more`; what plugs into it, the client or device, and what that
is the same machine as (D5); its events: link up, link down, speed changed `more`.

**Controls** Turn PoE off and on again, which restarts what it powers; turn the port
off `control`. Both show what the port holds up before they run
([controls.md](controls.md#what-it-will-touch)).

## Wi-Fi

**Address** `/network/wifi` · **From** Network, a client's or access point's close-up ·
**To** each Wi-Fi's close-up, each access point, each client

**Answers** Is the wireless good where people are, and who is on which network?

### Holds

1. **Each Wi-Fi** `more`: name, segment it puts clients on, security, bands, clients
   now, how many have a poor signal.
2. **Each access point's radios** `more`: band, channel, width, how busy the air is,
   clients. Two access points on the same channel near each other are listed
   together: that is the source's own fact, not a judgement.
3. **Signal**: how many clients are good, fair and poor, and the poor ones listed with
   the access point they hold on to `more`.
4. **Roaming today**: how many clients moved between access points `more`.

**Controls** Turn a Wi-Fi off and on, such as Guest `control`. Never its password or
its settings.

### Wi-Fi close-up

**Address** `#wifi/UniFi/Home` · its clients, access points, bands, segment, clients
over 24 hours, events.

## Segments

**Address** `/network/segments` · **From** Network, a client's close-up · **To** each
segment's close-up

**Answers** Which parts of the network exist, how full is each one's range, and what
is on each?

### Holds

1. **Each segment** `more`: name, VLAN, range of addresses, gateway, the resolver it
   hands out, DHCP range and how much of it is taken, clients now, whether it is kept
   apart from the others.

### Segment close-up

**Address** `#segment/UniFi/IoT`

**Holds** its facts; its clients; **the address map**: every address of its range as a
square, taken by a client, fixed, or free, so that a free address is found at a glance
and a clash is plain `more`; its DHCP leases with their expiry `more`; its events.

```
┌──────────────────────────────────────────────────────────────────┐
│ IoT · VLAN 30 · 192.0.2.0/24 · DHCP .50–.250 · 14 of 201 taken   │
│ .0   ▪▪▫▫▫▫▫▫▫▫ ▫▫▫▫▫▫▫▫▫▫ ▫▫▫▫▫▫▫▫▫▫ ▫▫▫▫▫▫▫▫▫▫ ▫▫▫▫▫▫▫▫▫▫      │
│ .50  ■■■■▫■■▫▫■ ■▫▫▫■▫▫▫▫▫ ▫▫▫▫▫▫▫▫▫▫ ▫▫▫▫▫▫▫▫■✦ ▫▫▫▫▫▫▫▫▫▫      │
│ ▪ fixed   ■ leased   ✦ new   ▫ free                              │
└──────────────────────────────────────────────────────────────────┘
```

**Filled by** UniFi `more`; later pfSense, OPNsense, OpenWrt, Kea, dnsmasq.

## DNS

**Address** `/network/dns` · **From** Network, a client's lookups · **To** each
resolver's close-up, each domain's close-up, each client's

**Answers** Does every lookup get an answer, what is being blocked, and who asks for
what?

Today each resolver repeats its own four sections. Here the resolvers are added up,
once, and each one is a row.

### Holds

1. **Every resolver as a row** `now`: state, blocking on or off, lookups today, share
   blocked, time to answer, upstreams and how fast each answers, lists updated when,
   version.
2. **Lookups and blocks by hour**, added up `now`, one line for each resolver at the
   flick of a switch.
3. **Busiest clients, domains looked up, domains blocked**: added up across resolvers
   `now`. Each client is the client that holds the address, by name `tie`. Each
   domain opens its close-up.
4. **The latest lookups** `more`: the resolvers' query logs, newest first, as they
   come in while the screen is open. Filters: client, domain, blocked or answered,
   resolver. This is the "smallest detail" of DNS.

**Controls** Pause blocking for 1 minute, 10 minutes or an hour, ended by itself;
block or allow a domain; refresh the lists `control` (AdGuard Home, Pi-hole).

**On a phone** resolvers become two-line rows; the latest lookups fill the screen.

### Resolver close-up

**Address** `#resolver/AdGuard/Primary DNS` · its own facts `now`, its upstreams, its
lists, its clients, its charts, its notices (blocking off, rate limiting a client),
its checks, its events.

### Domain close-up

**Address** `#domain/videos.example.com` · **From** DNS, a client's close-up, search

**Holds** lookups of it by hour, across resolvers `more`; the clients that ask for it
`tie`; whether it is blocked, and by which list or rule `more`; the route that answers
it, if the homelab serves it, and the certificate that proves it `now` `tie`.

**Controls** Block it, allow it `control`.

## Ways in

**Address** `/network/ways-in` · **From** Network, an app's chain · **To** each route,
certificate, port forward and tunnel

**Answers** By which names and ports is the homelab reached, which of them from the
internet, and is every certificate valid?

Today certificates show once for each proxy, and routes as a proxy's rows. Here
everything that lets something in sits together.

### Holds

1. **Routes**, from every reverse proxy `now`: the name it answers to; where it sends
   it; the container or app that is, when a source says so `tie` (Traefik's Docker
   provider) or the config does; whether it needs a sign-in in front `more`
   (Traefik's middlewares, Nginx Proxy Manager's access lists); its state; errors,
   such as a router in error `now`.
2. **Certificates**, from every proxy at once `now`, soonest to expire first: names,
   issuer, expiry, which routes use it.
3. **Port forwards** `more` (UniFi) `new` (pfSense, OPNsense): outside port, inside
   address and port, what that is.
4. **Tunnels** `new: Cloudflare Tunnel`: each tunnel, its routes, whether it is
   connected.
5. **Open to the internet**: which of the above can be reached from outside, by what
   the sources say (a port forward, a tunnel, a route on a public entry point). No
   probe from outside is ever run.

**Controls** Turn a route on or off; renew a certificate `control` (Nginx Proxy
Manager). Traefik's routes come from its files and labels, so they stay as they are.

### Route close-up

**Address** `#route/Traefik/photos@docker` · its name, entry point, rules, the
container and app it sends to, middlewares, certificate, the check that watches it,
its errors, its response times when a check gives them, its events.

### Certificate close-up

**Address** `#certificate/Traefik/nas.example.com` · names, issuer, from and until,
the routes that use it, when it was renewed, the chore to renew it.

## VPN

**Address** `/network/vpn` · **From** Network, a client's close-up

**Answers** Who is connected from outside, and since when?

### Holds

1. **Each VPN server** `now` (UniFi, counts) `new` (Tailscale, Headscale, WireGuard
   through wg-easy): state, peers online.
2. **Each peer**: name, person `tie`, address inside, where it connects from, last
   handshake, traffic, online since.

**Controls** Turn a peer off for an hour, ended by itself `control`. Never a key.

### Peer close-up

**Address** `#peer/Tailscale/laptop` · its facts, its traffic, when it was online, the
client it is when home (D5), its events.

## Internet

**Address** `/network/internet` · **From** Network, the overview's Network block

**Answers** Is the internet up, is it as fast as it should be, and is it me or them?

### Holds

1. **Each internet link** `now`: state, up or down for how long, availability and
   latency over the last 24 hours, the public address and when it changed `more`
   `memory`.
2. **Throughput** down and up, by hour `more`.
3. **Speed tests**: the last `now`, and every one the source keeps `more`.
4. **Latency, loss and jitter** to the outside: the checks that measure them `now`,
   drawn together.
5. **The resolvers' upstreams**: how fast each answers `now`. A slow internet and a
   slow upstream look alike, and here they sit side by side.
6. **Failover**: when traffic moved to WAN2 and back `more`.

**Controls** Run a speed test `control` (UniFi).

### Internet link close-up

**Address** `#wan/UniFi/WAN` · its facts, charts, stretches down, speed tests, events.

## Security

**Address** `/network/security` · **From** Network

**Answers** What is trying to get in, and has anything changed in what is open?

The whole screen waits for sources Overlook doesn't read yet (`new`, D6). It is in
the plan so that the shape is known.

### Holds

1. **Blocked from outside**: the gateway's firewall blocks by hour, by port and by
   country `new: pfSense, OPNsense`.
2. **Decisions**: addresses banned, and why `new: CrowdSec`.
3. **Alerts from an intrusion detector**, by severity `new: Suricata` (its word,
   shown as its word).
4. **Sign-ins that failed** at the proxy or the identity provider `new`.
5. **What changed in what is open**: a new port forward, a new route, a new open port
   on a client `memory`.
6. **New clients**, again, since they are the first thing to look at.

**Controls** Unban an address `control` (CrowdSec).
