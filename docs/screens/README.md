# Overlook's screens: a plan

**Status: a plan, with its fourteen decisions made.** Written on 8 December 2026, and
gone through decision by decision with the maintainer the same day. It goes over
every screen Overlook could have. For each one it says what the screen answers, what
it holds, what can be done there and where it leads. The decisions are in
[decisions.md](decisions.md); the eight that reverse or amend an earlier one are
ADRs 0021 to 0028, proposed, each decided when it is built, as
[AGENTS.md](../../AGENTS.md) asks.

This plan reaches beyond the road in the README. The road to v0.8, the close-ups,
is its first step. Everything after that is a proposal for later roads.

## Contents

1. [Why the page feels clunky](#1-why-the-page-feels-clunky)
2. [What Overlook becomes](#2-what-overlook-becomes)
3. [How to read this plan](#3-how-to-read-this-plan)
4. [The things](#4-the-things)
5. [How things are tied](#5-how-things-are-tied)
6. [The map of screens](#6-the-map-of-screens)
7. [What every screen shares](#7-what-every-screen-shares)
8. [New words](#8-new-words)
9. [A road to get there](#9-a-road-to-get-there)
10. [Questions settled](#10-questions-settled)

The screens themselves, one file for each part:

| File | Holds |
| --- | --- |
| [overview.md](overview.md) | the overview, the chores, the timeline, people, search (⌘K) |
| [network.md](network.md) | the Network area: map, clients, devices, ports, Wi-Fi, segments, DNS, VPN, internet |
| [servers.md](servers.md) | the Servers area: hosts, guests (VMs, LXC and Docker in one list), stacks, power |
| [storage.md](storage.md) | the Storage area: stores, disks, backups, sync |
| [apps.md](apps.md) | the Apps area: apps and their chains, media, downloads, requests, tools |
| [security.md](security.md) | the Security area: ways in, certificates, what is blocked, sign-ins |
| [checks.md](checks.md) | the checks, problems, things no check watches, Overlook's findings |
| [settings.md](settings.md) | sources, ties, people, lookups, controls, access, preferences, first start |
| [flows.md](flows.md) | eighteen journeys, screen by screen |
| [controls.md](controls.md) | every control, its risk, and how it is asked for |
| [decisions.md](decisions.md) | the fourteen decisions, and what was chosen |

## 1. Why the page feels clunky

These come from looking at the demo's three homelabs at desktop and phone width.

1. **It says everything at once, all at the same volume.** The overview is 2,600 px
   tall on a desktop and 5,500 px on a phone. It holds 15 figures, 4 areas, 2 charts,
   8 events, the week, 10 apps and 18 chores. It answers what's wrong in the first
   300 px, then keeps talking.
2. **It says the same thing twice.** Today shows as figures and again by the hour. The
   week shows as a timeline and again as a list. The apps are in the sidebar and in a
   grid. The tools are in the sidebar and again as buttons under the headline.
3. **Sections follow adapters, not questions.** The Network page lists Internet,
   Devices, Resolver, Top clients and so on, in the order the adapters are wired in.
   Certificates show twice, once for each proxy. Each resolver repeats its four
   sections. To learn "is any certificate about to expire?" the owner reads two lists.
4. **Every row is a dead end.** A stopped guest, an exited container or a router in
   error is a line of text. The only way on is out, into the source.
5. **Red rows hide.** An exited container, an access point that lost its connection,
   a router in error or a failed backup run is red on its area's page and nowhere
   else. The overview can say "All quiet" while they wait.
6. **The network is mostly counts.** "42 clients" is a number. Nothing lists what is
   on the network, where each client connects, what it talks to or when it first
   came. That is the thing the owner wants most.
7. **One thing is scattered.** Photos is a check in Apps, a container in Servers, a
   route in Network, a pool in Storage and a backup in Storage. Nothing ties them
   together, so a fault in one doesn't show on the others.
8. **There is nothing to do but leave.** Every fix happens in another tool, through
   a link, and the page never sees it happen.
9. **The phone gets the desktop page, stacked.**
10. **The sidebar does three jobs at once.** It says where to go, what to open and
    how each thing is, in 27 entries.

## 2. What Overlook becomes

**The one place the owner goes to know their homelab.** It says what is wrong, what
needs them and what changed. It shows every thing on the network, down to the
smallest detail, each one a click or two from the overview. Each thing is tied to
what it runs on and what it serves. Where the owner allows it, each thing has the
controls to act on it.

What stays, because it is what makes Overlook worth having:

- **One fixed shape.** There are no widgets to arrange, and every homelab gets the
  same screens. Sources fill them, and no source places anything.
- **Problems come from check engines.** The page and the alerts never disagree.
- **Facts are never guessed.** A tie is a fact a source or the owner gave.
- **Evidence goes side by side, and the page never names a cause.**
- **Two sources' readings go side by side, never merged.**
- **Every word goes through the table**, and the page speaks eleven languages.
- **No key reaches the browser.** It is one small container.

What this plan changes, each one a decision in [decisions.md](decisions.md), recorded
as an ADR:

| Today | Decided | Decision | ADR |
| --- | --- | --- | --- |
| It only reads (ADR 0001) | A fixed list of controls for each adapter, off until granted; agents never take one | D1, D12 | [0021](../adr/0021-overlook-changes-only-what-the-owner-grants-from-a-fixed-list.md) |
| It remembers nothing (ADR 0004) | A small memory in SQLite: clients seen, the owner's facts, the record, readings, kept as long as the config says | D2, D14 | [0022](../adr/0022-overlook-keeps-a-small-memory-in-sqlite.md) |
| No login | Reading open unless the owner chooses; controls only for the owner signed in, through their proxy or a password | D3 | [0023](../adr/0023-a-control-needs-the-owner-signed-in.md) |
| Sections an adapter adds, in four areas | Screens for each kind of thing; five areas, with Security; one list of guests | D4, D10 | [0024](../adr/0024-each-area-is-laid-out-by-kinds-of-thing-in-five-areas.md) |
| Ties only from a source or `things:` (ADR 0018 (ties)) | Also from an identifier two sources share, when it names one thing on each side; suggestions the owner confirms | D5 | [0025](../adr/0025-an-identifier-two-sources-share-ties-their-things.md) |
| Only tools the owner runs | Unchanged: new adapters for the sources that see the network; Wake-on-LAN later | D6 | [0026](../adr/0026-overlook-sees-the-network-only-through-the-tools-that-see-it.md) |
| It never alerts | Four findings offered to the check engine as checks | D7 | [0027](../adr/0027-overlooks-own-findings-are-checks-the-check-engine-runs.md) |
| Config only in a file (ADR 0014) | Sources stay in the file; names, people and ties live in the memory; the config wins | D8 | [0028](../adr/0028-sources-stay-in-the-config-and-the-owners-facts-in-the-memory.md) |

The rest change no ADR: the page is for the owner only, always (D9); the phone gets
a layout of its own (D11); one Overlook looks over one homelab (D13). How every screen
is drawn is decided apart, in the [design language](../design/README.md)
([ADR 0029](../adr/0029-the-page-is-drawn-in-carbon-and-ember-from-docs-design.md)).

## 3. How to read this plan

### Tags

Each fact or feature on a screen carries a tag. The tag says what it needs before it
can be built.

| Tag | Means |
| --- | --- |
| `now` | Overlook reads it today |
| `v0.8` | the open road builds it: close-ups, things, ⌘K reaching every thing |
| `more` | an adapter Overlook has would have to read more of its source |
| `new: X` | needs an adapter for X, which Overlook doesn't have yet |
| `tie` | needs a tie from a source, the config, a shared identifier or the owner (D5, ADR 0025) |
| `memory` | needs Overlook to keep something (D2, ADR 0022) |
| `control` | needs Overlook to change something in a source (D1, ADR 0021) |

Each screen is planned so that it still works with only its `now` and `v0.8` parts.
Everything else fills in as its decision lands.

### How each screen is written

> **Address** where it lives · **From** the screens that lead to it · **To** the screens it leads to
>
> **Answers** the one question the screen is for.
>
> **Holds**, in the order it shows them.
>
> **Controls** that can be used on it.
>
> **When** it is empty, loading, missing a source, or has too much to show.
>
> **On a phone**, how it changes.
>
> **Filled by** the sources that give its facts.

### Sketches

The screens are sketched in plain text, so a sketch writes each state with a character:
● up, ◐ failing or degraded, ■ or ● down, ○ unknown, ▲ or △ a notice, ◆ a chore or an
event, ✦ new, ↑ and ↓ a direction. They are shorthand only. The page draws every one as
an icon, in the [design language](../design/README.md)'s line (the table under
[States, notices and tones](#states-notices-and-tones)), and types none of them.

### Words

This plan uses the words of [CONTEXT.md](../../CONTEXT.md). New words it needs are
under [New words](#8-new-words). "Screen" is used for anything the owner can be on:
a page, a close-up or something that opens over them.

## 4. The things

A thing is anything the page can open on its own (CONTEXT.md, ADR 0018 (ties)). Today the
road names seven kinds. This plan names thirty. Each has an address, a close-up and a
home in one list. Kinds marked _new_ are words these decisions added to CONTEXT.md
(see [New words](#8-new-words)).

| Kind | What it is | Lives in | Given by today | Given by later | Address |
| --- | --- | --- | --- | --- | --- |
| Homelab | the whole | Overview | `now` | | `/` |
| Check | one test a check engine repeats | Checks | Gatus, Uptime Kuma, Grafana, Prometheus, Checkmate `now` | NodePing | `#check/Gatus/network_dns-secondary` |
| Problem | a check's stretch its engine alerted on | Checks | `now` | | `#problem/Gatus/network_dns-secondary/2026-12-08T13:31` |
| Source | one tool Overlook reads | Sources | every adapter `now` | | `#source/Proxmox` |
| App, Tool | the config's links | Apps | the config `now` | | `#app/Photos`, `#tool/Proxmox` |
| Host | one machine | Servers | Proxmox VE, Beszel `now`; Docker `v0.8` | Unraid, Kubernetes | `#host/Proxmox/pve` |
| Guest | a VM, an LXC container or a Docker container, in one list | Servers | Proxmox VE `now`; Docker `now` (rows) | Portainer `more`, Unraid, Kubernetes | `#guest/Proxmox/105`, `#guest/Docker/jellyfin` |
| Stack _new_ | guests started together, as Compose or Portainer groups them | Servers | Portainer (counts) `now`; Docker labels `more` | | `#stack/Docker/media` |
| UPS | the power the hosts stand on | Servers | NUT `now` (rows) | | `#ups/NUT/eco900` |
| Store | where data is kept | Storage | Proxmox VE, PBS `now` | Unraid, Scrutiny | `#store/Proxmox/pve/tank` |
| Disk _new_ | one physical drive | Storage | Proxmox VE `more` | Scrutiny, Unraid | `#disk/Proxmox/pve/WD-WX12A3456789` |
| Backup run | one run that makes backups | Storage | Proxmox VE, PBS `now` | | `#backuprun/Proxmox/UPID:…` |
| Backup | one copy of a guest or a folder | Storage | PBS `now` (newest of each guest) | | `#backup/PBS/main/vm/110` |
| Sync folder _new_ | a folder kept the same on several machines | Storage | Syncthing `now` (rows) | | `#folder/Syncthing/photos` |
| Client _new_ | anything that joins the network | Network | UniFi `now` (counts); AdGuard Home and Pi-hole (by address) `now` | UniFi `more`; pfSense, OPNsense, OpenWrt, MikroTik, Omada, Tailscale | `#client/UniFi/00:00:5e:00:53:91` |
| Device | a gateway, switch or access point | Network | UniFi `now` (rows) | pfSense, OPNsense, Omada, MikroTik | `#device/UniFi/ap-hall` |
| Port _new_ | one socket on a switch | Network | UniFi `more` | | `#port/UniFi/switch-rack/7` |
| Wi-Fi _new_ | one wireless network by its name | Network | UniFi `more` | Omada | `#wifi/UniFi/Home` |
| Segment _new_ | a part of the network with its own addresses | Network | UniFi `more` | pfSense, OPNsense | `#segment/UniFi/IoT` |
| Resolver | answers DNS lookups | Network | AdGuard Home, Pi-hole `now` | Technitium | `#resolver/AdGuard/Primary DNS` |
| Domain | a name looked up | Network | resolvers' top lists `now`; query log `more` | | `#domain/videos.example.com` |
| Route _new_ | one name a reverse proxy answers to, and where it sends it | Security | Nginx Proxy Manager, Traefik `now` (rows) | Cloudflare Tunnel | `#route/Traefik/photos@docker` |
| Certificate | proves a name | Security | Nginx Proxy Manager, Traefik `now` | | `#certificate/Traefik/nas.example.com` |
| Port forward | a way in through the gateway | Security | | UniFi `more`; pfSense, OPNsense | `#forward/UniFi/2222` |
| Tunnel | a way in through a connection the homelab opens outwards, with no port open | Security | | Cloudflare Tunnel | `#tunnel/Cloudflare/home` |
| Peer _new_ | one end of a VPN | Network | UniFi (counts) `now` | Tailscale, WireGuard, Headscale | `#peer/Tailscale/laptop` |
| Internet link | one way out to the internet | Network | UniFi `now` | pfSense, OPNsense | `#wan/UniFi/WAN` |
| Play | what a media server plays now | Apps | Jellyfin, Emby, Tautulli `now` | | `#play/Jellyfin/3fa2…` |
| Download | one torrent or download | Apps | qBittorrent, Qui `now` (counts) | SABnzbd | `#download/qBittorrent/<hash>` |
| Request | a film or a show someone asked for | Chores | Seerr `now` | | `#request/Seerr/412` |
| Person _new_ | someone in the household | People | | the config `tie` or Overlook `memory` | `#person/Kim` |
| Chore | something to do while nothing is broken | Chores | `now` | | `#chore/<source>/<id>` |

A thing the config names, such as an app, a person or a domain looked up across
resolvers, has no source in its address.

Two rules carry over from ADR 0018 (ties) unchanged:

- A thing keeps the identifier its source gives it, so its address survives a
  restart and a rename in the source.
- A host, a guest, a store or a client has **the state of the check that watches
  it**. What its source says of it, such as stopped, is shown, never its state. What
  the source says goes in a [notice](#8-new-words) when the source says it is
  wrong.

## 5. How things are tied

Ties turn the lists into one picture. Each tie is a fact, and the table says who
gives it.

| Tie | From → to | Said by |
| --- | --- | --- |
| runs on | guest → host; a Docker guest → the host or guest Docker runs on | Proxmox VE (the node) `now`; a Docker source is its host `v0.8` |
| is the same machine as | host ↔ host; host ↔ guest; client ↔ host or guest | `same:` in the config `v0.8`; a MAC address both sources give `tie` (ADR 0025) |
| watches | check → thing | `check:` in the config `v0.8` |
| connects through | client → port, access point or Wi-Fi | UniFi `more` |
| uplinks to | device → device | UniFi `more` |
| is on | client → segment | UniFi, DHCP `more` |
| looks up through | client → resolver | the resolver gives an address, and the memory says which client held it at the time `tie` `memory` (ADR 0025) |
| sends to | route → guest | Traefik's Docker provider, a router `<name>@docker` and the one container whose labels declare it `more`; Nginx Proxy Manager's forward host, when the config ties it `tie` |
| belongs to | guest → stack | Compose's project label `more` |
| is made of | app → routes, guests, stores | the config `tie`; Compose's labels `more` |
| keeps its disks on | guest → store | Proxmox VE `more` |
| is backed up as | guest → backup | PBS's `vm/<id>`, in a datastore and namespace whose writer is known: Proxmox VE's storage entry for it, with the fingerprint matching, or the config `tie` (ADR 0025) |
| draws power from | host or device → UPS | the config `tie` |
| belongs to | client → person; an app's account → person | the config or Overlook `tie` `memory` |
| syncs with | folder → peer | Syncthing `more` |

**One rule for identifiers.** An identifier ties two things only while it names
exactly one thing on each side. When it names more than one, nothing is tied, and the
page says so. Anything else that looks alike, a name or an address, is a suggestion
on [Settings › Ties](settings.md#ties), drawn as a tie only once the owner confirms
it (ADR 0025).

**The chain.** The ties of an app, followed in order, make its chain. It runs from a
person to their data: the client, the route, the guests, the host they run on,
the stores they write to, and the backups of those. The app's close-up draws it in
one line. When something on the chain is wrong, it lights up there
([apps.md](apps.md#app-close-up)).

**The reach.** The ties followed the other way say what a thing holds up. A host
holds up its guests, the guests those run, the apps made of them, and the people using
those apps now. This is what a control's confirmation shows before it restarts
anything ([controls.md](controls.md#what-it-will-touch)).

## 6. The map of screens

```mermaid
flowchart TB
  OV["Overview /"]
  OV --> PRB(["Problem close-up"])
  OV --> CHO["Chores /chores"]
  OV --> TL["Timeline /timeline"]
  OV --> NET["Network /network"]
  OV --> SRV["Servers /servers"]
  OV --> STO["Storage /storage"]
  OV --> APP["Apps /apps"]
  OV --> SEC["Security /security"]
  OV --> CHK["Checks /checks"]
  NET --> NETS["Map · Clients · Devices · Wi-Fi · Segments · DNS · VPN · Internet"]
  SRV --> SRVS["Hosts · Guests · Stacks · Power"]
  STO --> STOS["Stores · Disks · Backups · Sync"]
  APP --> APPS["Apps · Media · Downloads · Requests · Tools"]
  SEC --> SECS["Ways in · Certificates · Blocked · Sign-ins"]
  CHK --> CHKS["Checks · Unwatched · Findings"]
  NETS --> CU(["Close-up of any thing"])
  SRVS --> CU
  STOS --> CU
  APPS --> CU
  SECS --> CU
  CHKS --> CU
  CHO --> CU
  TL --> CU
  PRB --> CU
  CU --> CU
  CU --> SRC["Its source ↗"]
  CU --> CTL(["Control: confirm → result"])
  K["⌘K, from every screen"] --> CU
  K --> CTL
  SET["Sources · Settings"] --- OV
```

Every screen and its address:

| Screen | Address | File |
| --- | --- | --- |
| Overview | `/` | [overview.md](overview.md#overview) |
| Chores | `/chores` | [overview.md](overview.md#chores) |
| Timeline | `/timeline` | [overview.md](overview.md#timeline) |
| People | `/people` | [overview.md](overview.md#people) |
| Search | ⌘K, over any screen | [overview.md](overview.md#search) |
| Network | `/network` | [network.md](network.md#network) |
| Map | `/network/map` | [network.md](network.md#map) |
| Clients | `/network/clients` | [network.md](network.md#clients) |
| Devices | `/network/devices` | [network.md](network.md#devices) |
| Wi-Fi | `/network/wifi` | [network.md](network.md#wi-fi) |
| Segments | `/network/segments` | [network.md](network.md#segments) |
| DNS | `/network/dns` | [network.md](network.md#dns) |
| VPN | `/network/vpn` | [network.md](network.md#vpn) |
| Internet | `/network/internet` | [network.md](network.md#internet) |
| Servers | `/servers` | [servers.md](servers.md#servers) |
| Hosts | `/servers/hosts` | [servers.md](servers.md#hosts) |
| Guests | `/servers/guests` | [servers.md](servers.md#guests) |
| Stacks | `/servers/stacks` | [servers.md](servers.md#stacks) |
| Power | `/servers/power` | [servers.md](servers.md#power) |
| Storage | `/storage` | [storage.md](storage.md#storage) |
| Stores | `/storage/stores` | [storage.md](storage.md#stores) |
| Disks | `/storage/disks` | [storage.md](storage.md#disks) |
| Backups | `/storage/backups` | [storage.md](storage.md#backups) |
| Sync | `/storage/sync` | [storage.md](storage.md#sync) |
| Apps | `/apps` | [apps.md](apps.md#apps) |
| Media | `/apps/media` | [apps.md](apps.md#media) |
| Downloads | `/apps/downloads` | [apps.md](apps.md#downloads) |
| Requests | `/apps/requests` | [apps.md](apps.md#requests) |
| Tools | `/apps/tools` | [apps.md](apps.md#tools) |
| Security | `/security` | [security.md](security.md#security) |
| Ways in | `/security/ways-in` | [security.md](security.md#ways-in) |
| Certificates | `/security/certificates` | [security.md](security.md#certificates) |
| Blocked | `/security/blocked` | [security.md](security.md#blocked) |
| Sign-ins | `/security/sign-ins` | [security.md](security.md#sign-ins) |
| Checks | `/checks` | [checks.md](checks.md#checks) |
| Unwatched | `/checks/unwatched` | [checks.md](checks.md#unwatched) |
| Findings | `/checks/findings`, and the four findings under `/checks/` | [checks.md](checks.md#findings) |
| Sources | `/sources` | [settings.md](settings.md#sources) |
| Settings | `/settings` | [settings.md](settings.md#settings) |
| Setup | `/` with no config | [settings.md](settings.md#setup) |
| Sign in | `/signin` | [settings.md](settings.md#sign-in) |
| A close-up | `#<kind>/<source>/<id>`, over the screen it was opened from | below, and each file |

A close-up opened from a shared address opens over its thing's home list, such as a
client over Clients.

## 7. What every screen shares

### The shell

```
┌──────────────┬──────────────────────────────────────────────────────────────┐
│ Overlook     │ Network › Clients              ● Read 12 s ago   ⌕ Search ⌘K │
│              ├──────────────────────────────────────────────────────────────┤
│ ◉ Overview 1 │                                                              │
│ ☐ Chores   7 │                                                              │
│ ◷ Timeline   │                                                              │
│              │                                                              │
│ AREAS        │                    the screen                                │
│ ◍ Network  ● │                                                              │
│ ▤ Servers  ● │                                                              │
│ ▥ Storage  ● │                                                              │
│ ▦ Apps     ● │                                                              │
│ ⚿ Security ● │                                                              │
│              │                                                              │
│ WATCHING     │                                                              │
│ ✓ Checks   1 │                                                              │
│ ☺ People     │                                                              │
│              │                                                              │
│ PINNED       │                                                              │
│ ▣ Photos   ● │                                                              │
│ ▣ Films    ● │                                                              │
│ ▣ Proxmox  ● │                                                              │
│              │                                                              │
│ ⚙ Sources 22 │                                                              │
│ ⚙ Settings   │                                                              │
└──────────────┴──────────────────────────────────────────────────────────────┘
```

- **The sidebar only says where to go.** Overview, Chores and Timeline first, since
  they answer "what now?". Then the five areas, each with its state's dot. Then
  Checks and People, then the apps the viewer pinned (D10), then Sources and
  Settings. The full launcher of apps and tools moves to the Apps area and to ⌘K.
  A count beside an entry is something waiting: problems, chores, failing checks.
- **The bar along the top** holds where the owner is (Network › Clients), how fresh
  the snapshot is, and search. When a source didn't answer, "Read 12 s ago" turns
  yellow and says how many sources are missing. It opens Sources.
- **A band under the bar** shows only while something is wrong with Overlook's own
  view. A source that didn't answer says which areas are missing what it gives. A
  control that is running says so until it ends.

**On a phone** the sidebar becomes a bar along the bottom with five entries:
Overview · Areas · Search · Chores · Timeline. Areas opens the five areas as large
rows with their states. Checks, People, Sources and Settings are in a menu at the
top right of the overview.

```
┌──────────────────────────┐
│ ‹ Clients    ● 12 s   ⋯  │
├──────────────────────────┤
│                          │
│        the screen        │
│                          │
├──────────────────────────┤
│  ◉     ▦     ⌕    ☐7  ◷  │
│ Over Area Find Chor Time │
└──────────────────────────┘
```

### A close-up

Every kind of thing opens the same way, in the same order, so the owner learns it
once. ADR 0018 (ties) already sets this out. This fills it in.

```
┌─ over the list ──────────────────────────────────────────────────────────────┐
│ Network › Clients ›                                          ⤢   ⧉   ✕       │
│ ◌ kids-tablet                                   ● up (watched by Kids' DNS)  │
│   Client · Noor · Wi-Fi · 192.0.2.61 · online 3 h                            │
│   [ Block ]  [ Reconnect ]  [ ⋯ ]                 [ Open in UniFi ↗ ]        │
├──────────────────────────────────────────────────────────────────────────────┤
│ Now · Charts · Ties · Timeline · From each source            ← jump to       │
├──────────────────────────────────────────────────────────────────────────────┤
│ NOW         the facts that matter now, and any notice or chore about it      │
│ CHARTS      its charts, 24 h · 7 d · 30 d, one moment across all of them     │
│ TIES        what it runs on, connects through, serves and belongs to         │
│ TIMELINE    its events, problems and controls, newest first                  │
│ FROM EACH SOURCE   every fact, by source, side by side where `same:` ties two│
│ ─ read from UniFi and Kids' DNS at 14:02:31 · #client/UniFi/00:00:5e:00:53:91│
└──────────────────────────────────────────────────────────────────────────────┘
```

- **The head** says what it is: its logo or kind icon, its name, its kind, its state
  with the check that gives it, and three to five facts that tell it apart. Its
  controls sit there, the most used first and the rest under ⋯. "Open in <source>"
  always sits at the right.
- **The sections are stacked, never hidden behind tabs.** Evidence has to sit side
  by side. The row of section names only jumps down the page.
- **Now** comes first. It holds the facts that answer "how is it?", the notices and
  chores about it, and the checks that watch it. When no check watches it, it says
  so, with a way to [Unwatched](checks.md#unwatched).
- **Ties** draws the thing in the middle with what it ties to, one step out. Each
  tie can be opened one step further. Each one is a link to that thing's close-up.
- **From each source** lists every fact each source gives about it, including the
  ones only that source has. These are what used to be an adapter's own rows.
- **Where it shows.** On a desktop it opens over the right 60 % of the screen, and
  the list it came from stays in view on the left. The arrow keys, or j and k, move
  along the list and the close-up follows. That is how the owner goes through forty
  clients in a minute. An icon button makes it fill the screen, another copies its
  address, and Esc or the close icon closes it. On a phone it fills the screen, and swiping back closes it.
- **Close-up over close-up.** A link inside a close-up replaces it, and the browser's
  back button returns. The trail of the last five shows in the head.

### Rows and lists

- **Every name is a link** to its thing's close-up, wherever it shows: in a list, in
  an event, in a problem, in a tie.
- **Hovering a name**, or a long press on a phone, shows a peek: its state, its kind
  and three facts, without leaving. Hovering long enough is never needed to learn
  anything.
- **A list is a table.** Its columns can be sorted. Chips across the top filter it.
  There is a box to search it, and the count shows what is shown of how many. A
  filter that is set goes into the address, such as `?state=down&segment=IoT`, so it
  can be bookmarked.
- **Saved views** sit above a list as chips that are always there: "New this week",
  "Unknown", "Poor signal". They are fixed, the same for every homelab, never made
  by the owner.
- **The columns shown** and how dense the rows are can be chosen for each list. The
  browser keeps the choice (D10).
- **Selecting rows** gives the controls that can be used on many at once, such as
  "Mark known" on clients or "Update" on Docker guests (`control`).

### States, notices and tones

| Shows as | Means | From |
| --- | --- | --- |
| a ! cut out of a filled octagon, ember | down, a problem | a check |
| a ! in a circle, yellow | failing (a check), degraded (an area, the homelab) | a check |
| a ! in a triangle, yellow | a notice: a source says something is wrong, and no check alerts on it | a source |
| a check in a circle, green, kept small | up | a check |
| a ? in a circle, ash | unknown, nothing watches it | a check, or none |
| a check in a rounded square, ink | a chore waits | a source |
| a four-pointed sparkle, blue | new: first seen within seven days (`memory`) | Overlook |

Each is an icon, never a typed character. A "!" says something is wrong and its outline
says how. Down is the one filled icon and the one octagon, so that it never shares a
shape with up for someone who can't tell ember from green. The icon always comes with
its word for a screen reader, and stays different in forced colours. Nothing else on the page takes
these colours: areas have none of their own, and ember marks a problem and nothing
else, never a button, a tab or a chart's series. The
[design language](../design/README.md) draws them, with every other piece.

### Time

- **Three ranges, everywhere:** 24 hours, 7 days and, with memory, 30 days (D2). A
  chart opens at the range the screen above it was showing.
- **One moment across a close-up.** Hovering any chart puts a line at that moment on
  every chart of the close-up, and lists the events of that moment beside them.
- **Around a moment.** Any event, problem or point on a chart can open "around
  14:02". It shows everything that began within ten minutes of it, across the
  homelab, on the [timeline](overview.md#timeline). It never names a cause.
- **Times are the owner's own:** the time zone Overlook runs in, today from midnight
  there (ADR 0012).

### Freshness

- The snapshot is read again when it is 30 seconds old, as today (ADR 0004). An open
  close-up asks its own sources again every 5 seconds for the facts its source gives
  live, such as a client's throughput or a container's processor, and only while it
  stays open (D14, ADR 0022). The sources that give clients are read every 5 minutes
  whether anyone looks or not, so that a client that comes and goes is seen.
- Every fact that comes from a source that didn't answer shows as last read, greyed,
  with the time, if Overlook kept it (`memory`). Otherwise it is missing, with the
  source's name and why.

### When there is nothing, or too much

- **A screen with no source to fill it** says which kinds of source would, and links
  their section of the README. Network › Clients with no UniFi says that a gateway,
  a controller or a DHCP server fills it, and names the ones Overlook reads.
- **A list never pages.** It shows its first 200 rows sorted, says how many more
  there are, narrows with filters, and loads the rest with one button. The large
  demo homelab is the most it is made for.
- **Loading** shows the screen's shape in grey, never a spinner over a blank page.

### Keyboard

| Key | Does |
| --- | --- |
| ⌘K or `/` | search, from anywhere; on a list, `/` goes to the list's own search |
| `g` then `o`, `c`, `t`, `n`, `s`, `d`, `a`, `w`, `k` | go to the overview, chores, timeline, network, servers, storage (disks), apps, security (ways in), checks |
| the arrow keys, or `j` `k` | move along a list; the open close-up follows |
| Enter | open the close-up |
| ⌘ Enter | open in its source |
| `.` | the controls of the row or close-up in view |
| Esc | close what is open |
| `?` | every key |

### Language and access

Every word goes through `web/i18n/` (ADR 0006). Every screen is checked with a screen
reader and in forced colours, as step 4 of the road to v0.7 did for the page. A
chart says its range, its highest and its last value in words. A map has a list
beside it that says the same.

## 8. New words

The decisions put these into [CONTEXT.md](../../CONTEXT.md), each with what it means
and what to avoid, and the plan uses them in its sense:

- **On the network**: Client, Device, Port, Wi-Fi, Segment, Route, Peer, Person,
  New, Known.
- **In the homelab**: Stack, Disk, Sync folder; and Guest, which now covers VMs, LXC
  containers and Docker containers in one list.
- **On the page**: Screen, Notice, Unwatched, Tie, Chain, Reach, Timeline; and Area,
  which now names five.
- **What Overlook keeps and changes**: Memory, Control, Grant, Record, Finding.

## 9. A road to get there

Four roads, each usable on its own. Each one ends with the page better than it was,
even if the next never comes.

### Road 1: find it (reads only; ADRs 0018 (ties), 0019 (hosts and guests), 0024, 0025; D10, D11)

1. The shell: the sidebar only for going places, the bar along the bottom on a
   phone, freshness in the top bar.
2. The overview rebuilt: the headline, problems, notices, what needs you, what
   changed since the browser last looked (kept by the browser), the five areas,
   the week, pinned apps.
3. The road to v0.8's close-ups, for every kind of thing Overlook reads today, with
   the close-up's fixed order.
4. Things typed for the network: UniFi's clients, devices, ports, Wi-Fi and segments
   (`more`). The resolvers' clients tied to them by address, for today's lookups,
   once the owner turns lookups on (ADR 0025).
5. Each area laid out by kinds of thing, Security added as the fifth, guests in one
   list, with the adapters' own rows moved into their things' close-ups (ADR 0024).
6. Checks and Unwatched; Chores; the Timeline from the sources' own events.
7. ⌘K reaching every thing, every screen, and an address, a MAC or a domain typed.

### Road 2: remember it (ADRs 0022, 0027, 0028)

1. A small memory in SQLite, kept as long as the config's `memory: keep:` says, in a
   folder Overlook can write to; the client sources read every 5 minutes.
2. Clients seen: first seen, last seen, the addresses each held, new, known; presence
   over the week.
3. Names, people and ties set on the page, and handed back as YAML on request; the
   suggestions on Settings › Ties; lookups by client, off until turned on.
4. Hourly readings where a source keeps none, 30 days unless the config says
   otherwise.
5. Overlook's four findings offered to the check engine as checks.

### Road 3: act on it (ADRs 0021, 0023)

1. Who is asking: a header from the owner's proxy, or Overlook's own password.
2. The controls' frame: the fixed lists, write keys, the reach before confirming,
   the result checked afterwards, and the record.
3. The first controls: restart a container, start or shut down a guest, block or
   reconnect a client, pause blocking, approve a request, mark a chore done.
4. The rest of [controls.md](controls.md), source by source.

### Road 4: see all of it (ADR 0026, new adapters)

1. A gateway that sees every client and every connection: pfSense (issue #108),
   OPNsense, OpenWrt, MikroTik.
2. The VPN: Tailscale, Headscale, WireGuard; Cloudflare Tunnel (issue #81).
3. Disks: Scrutiny, and Proxmox VE's own SMART readings.
4. Traffic by client and by destination: ntopng.
5. Threats: CrowdSec, Suricata; failed sign-ins: Authelia, Authentik.
6. Unraid (issue #83), Technitium (issue #98), Kubernetes (issue #82).

## 10. Questions settled

1. **The first screen keeps the name Overview.** Each area's first screen takes the
   area's name.
2. **Lookups by client are off until the owner turns them on**, on
   [Settings › Lookups](settings.md#lookups), and then a person's only once turned
   on for that person. A household's lookups are theirs too.
3. **One Overlook looks over one homelab** (D13). A VPS or a parent's flat gets an
   Overlook of its own, at its own address.
4. **A VM, an LXC container and a Docker container are one kind, guest, in one list**
   with a filter for each, opening one shape of close-up (ADR 0024).
5. **There is no household screen.** The page is for the owner only, always (D9).
6. **A list shows 200 rows**, and one button loads the rest.

Still to check before building, against a scratch instance (ADR 0008):

- whether UniFi fills in what each device uplinks to, which the map needs;
- whether Proxmox VE's storage list gives a backup server's namespace and
  fingerprint, which tying a guest to its backups needs (ADR 0025).

Wake-on-LAN waits for a decision of its own (ADR 0026).
