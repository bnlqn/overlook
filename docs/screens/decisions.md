# Decisions

Fourteen decisions stood between this plan and building it. Each one gives the
options, what was recommended, what it reverses, what it costs, the screens that wait
on it, and what was decided. All fourteen were gone through one by one with the
maintainer on 8 December 2026. The eight that reverse or amend something decided
are ADRs 0021 to 0028, proposed, each decided when it is built; the other six are
recorded here.

| | Decision | Decided | Recorded in |
| --- | --- | --- | --- |
| D1 | [Does Overlook change things?](#d1-does-overlook-change-things) | A fixed list of controls for each adapter, granted by the owner | [ADR 0021](../adr/0021-overlook-changes-only-what-the-owner-grants-from-a-fixed-list.md) |
| D2 | [Does Overlook remember?](#d2-does-overlook-remember) | A small memory, in SQLite, kept as long as the config says | [ADR 0022](../adr/0022-overlook-keeps-a-small-memory-in-sqlite.md) |
| D3 | [Who can open it, and who can act?](#d3-who-can-open-it-and-who-can-act) | Reading open unless the owner chooses; controls through the proxy's header, else a password | [ADR 0023](../adr/0023-a-control-needs-the-owner-signed-in.md) |
| D4 | [How is the page organised?](#d4-how-is-the-page-organised) | Screens by kind of thing; Security as a fifth area; one list of guests | [ADR 0024](../adr/0024-each-area-is-laid-out-by-kinds-of-thing-in-five-areas.md) |
| D5 | [How are things tied?](#d5-how-are-things-tied) | Four shared identifiers, under one rule, and suggestions confirmed | [ADR 0025](../adr/0025-an-identifier-two-sources-share-ties-their-things.md) |
| D6 | [Where do the facts come from?](#d6-where-do-the-facts-come-from) | Only the owner's tools; Wake-on-LAN not now | [ADR 0026](../adr/0026-overlook-sees-the-network-only-through-the-tools-that-see-it.md) |
| D7 | [Who tells the owner?](#d7-who-tells-the-owner) | Four findings offered to the engine as checks | [ADR 0027](../adr/0027-overlooks-own-findings-are-checks-the-check-engine-runs.md) |
| D8 | [Where do the owner's own facts live?](#d8-where-do-the-owners-own-facts-live) | Sources in the file; names, people and ties in the memory | [ADR 0028](../adr/0028-sources-stay-in-the-config-and-the-owners-facts-in-the-memory.md) |
| D9 | [Who is the page for?](#d9-who-is-the-page-for) | The owner only, always | here |
| D10 | [What can a viewer change?](#d10-what-can-a-viewer-change) | Preferences that move nothing | [ADR 0024](../adr/0024-each-area-is-laid-out-by-kinds-of-thing-in-five-areas.md) |
| D11 | [The phone](#d11-the-phone) | A layout of its own, from the same screens | here |
| D12 | [Agents](#d12-agents) | They read; they never act | [ADR 0021](../adr/0021-overlook-changes-only-what-the-owner-grants-from-a-fixed-list.md) |
| D13 | [One homelab or several?](#d13-one-homelab-or-several) | One | here |
| D14 | [How fresh?](#d14-how-fresh) | 30 s for screens, 5 s for an open close-up | [ADR 0022](../adr/0022-overlook-keeps-a-small-memory-in-sqlite.md) |

Two smaller questions were settled with them: the first screen keeps the name
Overview, and lookups by client are off until the owner turns them on.

## D1. Does Overlook change things?

Today Overlook only reads, and that is enforced by the client, not promised
(ADR 0001). It is the first thing the README says it never does. The owner asks for
a control centre.

**Options**

- **a. Never, as today.** Every control in this plan is a link into its source, at the
  exact place it is done. The screens still work; they end at the source.
- **b. A fixed list of controls for each adapter, off until the owner grants them for
  each source, behind proof of who is asking, each one recorded.** As
  [controls.md](controls.md) sets it out: gentle, disruptive and stopping; never
  delete, never change a source's settings, never run a command inside a machine.
- **c. Whatever each source's API allows.**

**Recommended: b.** It keeps the property that made the GET-only rule worth having:
nothing changes that isn't on a list, which a pull request has to show and a test
holds. That is ADR 0011's pattern, for writes.

**Decided: b**, as recommended. [ADR 0021](../adr/0021-overlook-changes-only-what-the-owner-grants-from-a-fixed-list.md).

**It costs**

- The README's first promise becomes "it changes only what you grant, from a list,
  and records it". Some owners chose Overlook for the old promise. A config with no
  grants must behave exactly as today, and the README must say so first.
- Keys that write. Many sources have no key that can only do some things (Radarr's,
  AdGuard Home's), so a grant is the only fence. A separate key for writing, where a
  source allows one, keeps reading working with a key that can only read.
- A larger attack surface: a POST that changes things needs proof of who is asking
  (D3), a token against forged requests, and the `Origin` check.
- It needs D2, for the record, and D3.

**Waits on it** every control in every close-up; Chores' buttons; flows F1, F2, F3,
F5, F7, F10, F11, F12, F18.

## D2. Does Overlook remember?

Today Overlook has no database and no volume (ADR 0004). History is only what sources
keep. An Overlook nobody looks at sends nothing.

**Options**

- **a. Nothing, as today.** "Since you looked" comes from the browser comparing
  snapshots. There is no first seen, no new client, no presence, no 30 days, no
  record of controls.
- **b. A small memory in a volume, with fixed retention**, holding only:
  - clients seen: first seen, last seen, addresses held, presence by hour (90 days);
  - the owner's facts: names, known, people, ties, things not to watch or back up;
  - the record of controls (90 days);
  - hourly readings where a source keeps none, such as a client's traffic or a
    store's room (30 days);
  - problems and notices past what the engine keeps (90 days).
- **c. A full store of readings**, by the minute, kept as long as the disk allows.

**Recommended: b.** Clients first seen and presence are what "everything that touches
the network" means over time, and only Overlook can keep them. The rest of what
sources keep, they keep.

**It costs**

- **Overlook must read when nobody looks**, or it misses clients that come and go.
  The recommendation: the sources that give clients are read every 5 minutes
  regardless; everything else only when a screen asks, as today. ADR 0004's promise
  becomes "reads only its client sources when nobody looks".
- A volume, backups of it, and a format that each release has to read: migrations.
  "Delete the container and lose nothing" goes.
- **A dependency, or not.** Go's standard library has no embedded database. Files of
  JSON lines, one a day and deleted after their retention, need nothing and suffice
  at a homelab's size; bbolt is one small module; SQLite in pure Go is a large one.
  The recommendation was files, and that is the maintainer's call (ADR 0003).

**Decided: b, in SQLite in pure Go** (`modernc.org/sqlite`), Overlook's second
dependency, with **retention a setting in the config**: 90 days for clients, the
record, problems and notices, and 30 days for readings, unless the config says
otherwise. The client sources are read every 5 minutes whatever anyone looks at.
[ADR 0022](../adr/0022-overlook-keeps-a-small-memory-in-sqlite.md).

**Waits on it** first seen, new and known; presence; 30-day charts; days until full;
the record; Done lately; ties and names set on the page (D8); "Since you looked" for
a person rather than a browser.

## D3. Who can open it, and who can act?

Today there is no login: anyone who reaches the page sees all of it, and the README
says to keep it behind the owner's VPN or proxy.

**Options**

- **a. No login, as today, and so no controls.**
- **b. Identity from the owner's proxy**: a header, such as `Remote-User`, from forward
  authentication, trusted only from the proxy's address the config names. Reading stays
  as today.
- **c. Overlook's own sign-in**: a password, or a passkey, for one owner.
- **d. Accounts and roles.**

**Recommended: b, with c for an owner who has no proxy.** Controls only for a
signed-in owner. Reading stays open, as today, unless the owner turns on c for
reading too. One owner, no roles.

**It costs** a session cookie and its signing key, kept in memory or in D2's volume; a
passkey needs code to read its format that Go's standard library doesn't have; a
password needs a hash, which it has. Home Assistant's ingress (ADR 0019 (Home Assistant)) passes the
person signed in to it in a header, which works as b.

**Decided: b, with c for an owner who has no proxy**, as recommended. Reading stays
open unless the owner chooses otherwise in the config, and then MCP takes a token.
Overlook's own sign-in is **a password**, hashed with PBKDF2 into `.env`; a passkey
may join it later. [ADR 0023](../adr/0023-a-control-needs-the-owner-signed-in.md).

**Waits on it** every control; Settings › Access; "Since you looked" for a person.

## D4. How is the page organised?

Today four fixed areas each show the sections their adapters add, in the order the
adapters are wired in (ADR 0001). Kinds of source build their parts in one module,
so they look alike (ADR 0012, 0016, 0019 (hosts and guests)).

**Options**

- **a. As today.**
- **b. Four fixed areas, each with fixed screens by kind of thing.** Every fact an
  adapter gives is typed into a thing: a client, a device, a port, a host, a guest, a
  container, a store, a disk, a route, a certificate and so on, each built by one
  module, as hosts and stores already are. An adapter's own facts, the ones only it
  has, go in its things' close-ups under From each source. Cross-area screens join:
  Chores, Timeline, Checks, People, Sources.
- **c. Screens the owner arranges.** Rejected again, for ADR 0001's reasons.

**Recommended: b.** It is ADR 0012's and 0019's (hosts and guests) rule taken to its end: two sources'
certificates look alike and sit in one list because neither adapter can give them
any other way.

**It costs** the largest refactor in Overlook so far: a shape and a module for each
kind of thing, every adapter moved onto them, and `snapshot.Section` shrinking to
From each source. Done kind by kind, each one a pull request; the page works
throughout.

**Waits on it** every list screen; the merged lists (certificates, routes,
resolvers); the area overviews.

**Decided: b, with two changes.** **Security becomes a fifth area**, holding the ways
in, certificates, firewall blocks, bans, failed sign-ins and new clients
([security.md](security.md)). **Guests are one list**, VMs, LXC containers and Docker
containers together with a filter for each, and Servers loses its Containers screen
([servers.md](servers.md#guests)). [ADR 0024](../adr/0024-each-area-is-laid-out-by-kinds-of-thing-in-five-areas.md).

## D5. How are things tied?

ADR 0018 (ties), proposed: a thing ties to another only where a source says so, or the
config does. Nothing is matched by name, by address, or by any other guess.

**Options**

- **a. As ADR 0018 has it.**
- **b. Also by identifiers two sources both give for the same thing**, and by
  suggestions the owner confirms:
  - a **MAC address**: a network card's own identifier, given by Proxmox VE for a
    guest and by UniFi for a client;
  - the **address a client holds now, as the network source says**, for a resolver's
    lookups by address: UniFi says which client holds 192.0.2.88, and AdGuard Home
    says what 192.0.2.88 looked up;
  - **Traefik's Docker provider and Compose's labels**, which name the container a
    route sends to and the stack a container belongs to;
  - a **VMID within a namespace the config names**, for a backup server's backups of a
    guest;
  - **suggestions** by name or address, shown on Settings › Ties with why, drawn as a
    tie only once confirmed.
- **c. Match by name and address freely.** Rejected: a wrong join draws one machine's
  readings on another, and that is a fact invented.

**Recommended: b.** A MAC, a label or an address the network source hands out are
facts the sources give, not guesses. A suggestion costs the owner one click where the
config would cost a line of YAML, and is still never shown as fact unconfirmed.

**It costs** care at the edges: an address changes hands, so a resolver's lookups are
tied to the client that held the address at the time, as far as the memory knows it
(D2), and to "the client holding it now" without memory, which the close-up says.
A MAC can be randomised by a phone for each Wi-Fi, so a phone may show as several
clients; the source's own word for it is shown.

**Waits on it** the chain; a guest's network; the map's hosts; a client's lookups;
the reach.

**Decided: b.** The maintainer left which identifiers to research. All four count,
under one rule: **an identifier ties two things only while it names exactly one
thing on each side; when it names more than one, nothing is tied, and the page says
so.**

- **A MAC address.** UniFi gives each client's MAC and address; Proxmox VE gives a
  guest's cards' MACs in its configuration, one more read for each guest. A MAC on
  two clients ties neither, and is a notice. Phones with a private MAC for each
  Wi-Fi show as several clients, joined through their person.
- **The address held.** A lookup goes to the client that held the address at that
  moment, from the addresses the memory keeps. A day's count goes to a client only if
  it held the address all day. When the gateway forwards every lookup, they all come
  from the gateway, and the page says so.
- **Labels, explicit only.** Compose's project label gives a container's stack. A
  Traefik router `<name>@docker` ties to the one container whose labels declare
  `traefik.http.routers.<name>`. A router on Traefik's default rule is only
  suggested.
- **A VMID, in a namespace whose writer is known.** Proxmox VE's own storage entry
  for the backup server gives its datastore, namespace and certificate fingerprint,
  matched against the fingerprint Overlook sees, or else the config says it. Never
  in a namespace two clusters write to.

Before building, a scratch instance checks whether UniFi fills in each device's
uplink, and whether Proxmox VE's storage list gives the namespace and fingerprint.
[ADR 0025](../adr/0025-an-identifier-two-sources-share-ties-their-things.md).

## D6. Where do the facts come from?

Today, only from the tools the owner runs and named. The README says Overlook never
calls anywhere the owner didn't name. ADR 0014 rejected finding tools on the network.

**Options**

- **a. Only the owner's tools, as today**, with new adapters for the ones that see the
  network: gateways (pfSense, OPNsense, OpenWrt, MikroTik), controllers (Omada), VPNs
  (Tailscale, Headscale, WireGuard), traffic (ntopng), threats (CrowdSec, Suricata),
  disks (Scrutiny).
- **b. Overlook watches the network itself**: listening for ARP and mDNS, sweeping
  addresses, asking switches over SNMP, receiving flows or syslog.
- **c. A companion that does b**, in a container of its own, read by Overlook as a
  source.

**Recommended: a.** Owners who want to see everything already run a gateway that sees
everything. Overlook stays small, reads, and calls nowhere new. One narrow exception
is worth its own small decision later: sending a Wake-on-LAN packet, which reaches the
network directly.

**It costs** that a homelab with no gateway or controller Overlook reads has no client
list. The Clients screen says which sources would fill it.

**Decided: a**, as recommended, and **Wake-on-LAN not now**: it waits for an owner
who needs it, and a decision of its own. [ADR 0026](../adr/0026-overlook-sees-the-network-only-through-the-tools-that-see-it.md).

**Waits on it** Network › Security; Talks to; open ports; most of road 4.

## D7. Who tells the owner?

Today Overlook never alerts: the check engine does, so the page and the alerts agree
(ADR 0001). But with memory, Overlook finds things no engine sees: a new client, a
notice, a store full in 12 days.

**Options**

- **a. Nobody: they show on the page only.**
- **b. Overlook offers its findings to the engine as checks.** An address, such as
  `/checks/new-clients`, answers pass while there is none and fail while there is one,
  with its words. The owner adds it to Gatus or Uptime Kuma like any check. The engine
  alerts, as it does for everything else, and the page and the alerts still agree.
- **c. Overlook sends pushes itself**: ntfy, Gotify, a web push.

**Recommended: b.** It adds no second way to alert, and every check engine already
knows how to do it. Overlook answers a GET, which it already does.

**It costs** a few addresses that answer without a sign-in.

**Decided: b.** The maintainer left which findings to research. Four, each with its
threshold in the address, each answering 200 while all is well and 503 while it
isn't:

- `/checks/sources`, or `?source=Proxmox`: a source doesn't answer;
- `/checks/new-clients`, or `?segment=IoT`: a client is new;
- `/checks/notices/<area>`: a source says something in that area is wrong;
- `/checks/room?days=14`: a store will be full within that many days.

Each names what it found while reading is open, and gives counts only while reading
needs the owner signed in. Certificates about to expire are left out: every engine
already checks them, and they are already a chore. [ADR 0027](../adr/0027-overlooks-own-findings-are-checks-the-check-engine-runs.md).

**Waits on it** alerts on new clients, notices, stores filling up.

## D8. Where do the owner's own facts live?

Today the config is a file Overlook reads and never writes; the setup page hands it
back (ADR 0014).

**Options**

- **a. In the config, as today**: every tie, name and person as YAML, handed back by
  the page to paste, then a restart.
- **b. Sources and their keys in the config; names, people, ties, and things not to
  watch in Overlook's memory (D2)**, set on the page, handed back as YAML on request,
  and read from `things:` in the config too, the config winning.

**Recommended: b.** Naming forty clients one restart each is not something an owner
does. Sources stay in a file that can live in git; keys stay in `.env`.

**It costs** two places for ties, which is why the config wins, and the page says
when a tie comes from the config and can't be changed there.

**Decided: b**, as recommended. [ADR 0028](../adr/0028-sources-stay-in-the-config-and-the-owners-facts-in-the-memory.md).

**Waits on it** naming, known, people, and ties set from the page.

## D9. Who is the page for?

**Options** a. the owner only, as today; b. also a household screen: the apps, whether
each answers, and what plays, nothing else, for a tablet on the wall or a family
member's phone.

**Recommended: a now, b later**, as its own screen at its own address, with no
names of machines and no problems' words.

**Decided: a, always.** The page is for the owner and no one else, now or later.
There is no household screen, no accounts and no roles. A person is someone the page
shows, never someone it is for.

## D10. What can a viewer change?

Today a viewer can choose light or dark and the language, kept by the browser.
ADR 0001 says the page is fixed.

**Options** a. as today; b. also preferences that move nothing: the apps pinned in the
sidebar, the columns shown in a list, roomy or compact, the range charts open at, and
the last snapshot kept to work out "Since you looked".

**Recommended: b.** None of them changes what the page shows or where, only how much of
a list is shown and how tightly. ADR 0001's letter says "nothing can be moved", and
this moves nothing.

**Decided: b**, as recommended, kept by the browser. [ADR 0024](../adr/0024-each-area-is-laid-out-by-kinds-of-thing-in-five-areas.md).

## D11. The phone

Today the phone gets the desktop page, stacked.

**Options** a. as today; b. a layout of its own from the same screens and addresses: a
bar along the bottom, close-ups full screen, controls in reach of a thumb, the
overview one screen tall on a quiet day.

**Recommended: b.** Most first looks, and most looks after an alert, happen on a phone.

**Decided: b**, as recommended: a bar along the bottom with Overview, Areas, Search,
Chores and Timeline; close-ups full screen; the overview one screen tall on a quiet
day, with four areas in a grid and Security a row under it.

## D12. Agents

Today MCP gives agents what the page shows, and nothing more (ADR 0015). The road to
v0.8 adds `close_up`.

**Options** a. agents read, as today; b. agents may ask for a control, which the owner
confirms on the page.

**Recommended: a.** An agent that reads is a help. One that acts needs the owner's
confirmation each time, and that is the page itself.

**Decided: a**, as recommended. [ADR 0021](../adr/0021-overlook-changes-only-what-the-owner-grants-from-a-fixed-list.md) says that agents never take a control.

## D13. One homelab or several?

**Options** a. one, as today; b. sites inside one Overlook: the house, a VPS, a
parent's flat.

**Recommended: a.** One Overlook for each place, each at its own address. UniFi's sites
within one place stay one homelab.

**Decided: a**, as recommended.

## D14. How fresh?

Today the snapshot is read again when it is 30 seconds old (ADR 0004).

**Options** a. 30 s everywhere; b. 30 s for screens, and every 5 s for the facts an open
close-up shows live, such as a client's throughput or a container's processor,
asking only that close-up's sources, and only while it stays open; c. pushed as it
changes.

**Recommended: b.** A close-up is where the smallest detail is wanted, and it asks for
one thing's facts, not the whole homelab's.

**Decided: b**, as recommended. [ADR 0022](../adr/0022-overlook-keeps-a-small-memory-in-sqlite.md).
