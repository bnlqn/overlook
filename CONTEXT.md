# Overlook

A page that tells a homelab's owner what is wrong, how each area of the
homelab is, and what it did today and this week. It reads the tools the
homelab already runs, and changes only what its owner grants it to.

## Language

**Homelab**:
The machines, network and services someone hosts for themselves, which
Overlook looks over.
_Avoid_: Lab, infrastructure, stack

**Owner**:
Whoever runs the homelab and reads Overlook. Overlook has no accounts, so
every viewer is an owner, signed in or not, and the page is for no one else. A control needs
the owner signed in.
_Avoid_: User (the people an app serves are its users), admin

**Host**:
One machine the homelab runs on, physical or virtual, that a source reports
on as a whole, such as a Proxmox host, a NAS or a VM that runs containers.
The Servers area holds the hosts. Two sources' hosts, or a host and a guest,
are the same machine only where the config says so, and each keeps its own
reading.
_Avoid_: Server (the area), node, system, box

**Guest**:
A virtual machine, an LXC container or a Docker container a host runs, as
its source says. All three are one kind, in one list. A guest can be a host
too, when a source reports on it as a whole, as Beszel does for a VM.
_Avoid_: Workload, instance, container (for all of them)

**Stack**:
Guests started together, as Compose or Portainer groups them.
_Avoid_: Project, application, app (the config's)

**Disk**:
One physical drive a host holds, with its own readings, such as its
temperature and its errors. A store sits on one or more disks.
_Avoid_: Drive, device

**Store**:
One place the homelab keeps its data, with its room and its health, such as
a ZFS pool, a Proxmox VE storage or a backup server's datastore. The Storage
area holds the stores.
_Avoid_: Pool, volume, datastore, disk (each a source's own word), storage
(the area)

**Backup**:
A copy of a guest's or a folder's data, kept to be restored from, such as a
guest's backup on a backup server.
_Avoid_: Snapshot (what Overlook reads at one moment), archive

**Backup run**:
One run that makes backups, such as a night's run of Proxmox VE's backup
job. The Storage area holds the backup runs.
_Avoid_: Job (what starts the runs), task

**Sync folder**:
A folder kept the same on several machines, such as one Syncthing shares.
_Avoid_: Share

### On the network

**Client**:
Anything that joins the network, as a source sees it, such as a phone, a
television, a host or a guest's network card. The Network area holds the
clients.
_Avoid_: Endpoint (a check's), station, device (the network's equipment)

**Device**:
A piece of the network's own equipment: a gateway, a switch or an access
point.
_Avoid_: Appliance, node

**Port**:
One socket on a switch, with what plugs into it.
_Avoid_: Interface

**Wi-Fi**:
One wireless network the access points broadcast, by its name, such as
Home.
_Avoid_: SSID, WLAN

**Segment**:
A part of the network with its own addresses, such as the IoT VLAN.
_Avoid_: VLAN, subnet, network (the area)

**Route**:
One name a reverse proxy answers to, and where it sends it. The Security
area holds the routes, with the other ways in.
_Avoid_: Proxy host, router (Traefik's word), ingress

**Peer**:
One end of a VPN, such as a laptop on Tailscale.
_Avoid_: Node, tunnel

**Person**:
Someone in the household, with their clients and their accounts in apps.
The page shows a person; it is never for them.
_Avoid_: User, member

**New**:
A client first seen within the last seven days that the owner hasn't marked
known. One there at a source's first read isn't new: it was there before
Overlook looked.
_Avoid_: Unknown, rogue

**Known**:
A client the owner has named or marked known.
_Avoid_: Trusted

### What Overlook reads

**Source**:
One running tool Overlook reads, at its address and with its key or login,
such as a Proxmox host or an AdGuard Home resolver.
_Avoid_: Service, integration, endpoint

**Adapter**:
The part of Overlook that reads the sources of one program, such as AdGuard
Home, and gives back their facts in Overlook's own shapes. Two AdGuard Home
resolvers are two sources read by one adapter. Each adapter has at most one
home area, fixed, and none when its parts go in every area or in none, as a
check engine's and GitHub's do. A check engine's checks go in every area,
stores and backup runs go in Storage, and chores go in none.
_Avoid_: Widget, plugin, integration

**Kind**:
What a source is for, whichever adapter reads it: a check engine, a to-do
list, a resolver or a media server. A source has at most one, its adapter's:
a program that is two things, such as Nextcloud and its to-do lists, is read
by two adapters.
_Avoid_: Type, category, role

**Check engine**:
A source that runs the homelab's checks and sends its alerts, such as Gatus,
Uptime Kuma, Grafana or Prometheus. A homelab may have more than one.
Overlook never runs a check or sends an alert itself.
_Avoid_: Monitor, uptime tool

**Check**:
One test a check engine repeats on a schedule, each result passing or
failing, such as a Gatus endpoint, an Uptime Kuma monitor or a Grafana alert
rule. A check is up when its last result passed, failing while it fails and
its check engine doesn't alert on it, down while it is a problem, and unknown
with no result yet.
_Avoid_: Monitor, probe, endpoint

**Stretch**:
The time a check keeps failing, from its first failure to its next pass, as
its check engine remembers it, and whether the check engine alerted on it.
A stretch it alerted on is a problem; the one still going has alerted only
if the check engine alerts on the check now.
_Avoid_: Incident (Checkmate's word), downtime

**To-do list**:
A source that keeps the chores the owner writes down, such as a list on
Radicale or Nextcloud. Overlook marks a chore done only when the owner asks,
with a control they granted.
_Avoid_: Calendar, task list

**Resolver**:
A source that answers the homelab's DNS lookups and blocks the ones its
lists name, such as AdGuard Home or Pi-hole. A homelab may have more than
one, and their lookups add up.
_Avoid_: DNS server, ad blocker

**Media server**:
A source that plays the homelab's films, shows and music, or tells what one
plays, such as Jellyfin, Emby, or Plex through Tautulli. Their plays add up.
_Avoid_: Streaming server, Plex (for all of them)

**Snapshot**:
Every source's facts as Overlook read them at one moment, and the state of
each check, app, tool, area and the homelab, decided from them. The page is
drawn from it.
_Avoid_: State (how a check, an area or the homelab is), cache

### What the page shows

**Page**:
What Overlook draws for a homelab, in the same shape for every one: what is
wrong, how each area is, and what the homelab did today and this week, with
a page of its own for each area. The config says which sources fill it,
never where anything goes.
_Avoid_: Dashboard, start page, homepage

**Setup page**:
What Overlook shows in place of the page while it has no config: it asks
which sources to read, tries each once, and hands back the config to save.
_Avoid_: Wizard, onboarding, installer

**Setup code**:
What Overlook writes in its log as it starts without a config, a new one
each start, and the setup page asks for before it tries any source, so that
only someone who can read the log can set Overlook up.
_Avoid_: Password, token, key, PIN

**Area**:
One of the five fixed parts of a homelab: Servers, Network, Storage, Apps
and Security. Security holds what reaches in from outside and what tries
to. An area with nothing in it isn't shown.
_Avoid_: Group, section, category

**Screen**:
Anything the owner can be on: an area's overview, one of its lists, a
close-up, or what opens over them.
_Avoid_: View, panel

**Thing**:
Anything the page can open on its own, such as a host, a guest, a store, a
client, a route, a check, an app, a tool or a source. It keeps the
identifier its source gives it, or its name in the config, and has a tie to
another thing only where a source or the config says so, an identifier both
sources give names one thing on each side, or the owner confirmed it, never
by a guess.
_Avoid_: Entity, item, object, resource, component

**Tie**:
A fact that joins two things, such as a guest that runs on a host or a
client that is the same machine as a guest, with where it came from.
_Avoid_: Relationship, link (an app's), edge, dependency

**Chain**:
An app's ties, in order, from the person using it to its data and that
data's backups.
_Avoid_: Path, topology, stack (the guests')

**Reach**:
What a thing holds up: the things tied to it the other way, and the people
using them now.
_Avoid_: Blast radius, impact

**Close-up**:
What the page shows of one thing, over the page it was opened from and at an
address of its own: what it is and how it is, its charts, the things it
relates to, its events and the way into its source. It sets the evidence side
by side and never names a cause.
_Avoid_: Inspector, drawer, detail (a row's)

**Notice**:
Something a source says is wrong, such as an exited container or a failed
backup run, while no check alerts on it. It is never a problem.
_Avoid_: Warning, alert

**Unwatched**:
A thing no check watches, whose state is therefore unknown.
_Avoid_: Unmonitored

**Problem**:
A check that has failed long enough for its check engine to alert on it. It
lasts exactly as long as the check keeps failing, from its first failure to
its next pass, and is never dismissed.
_Avoid_: Alert (the push that announces a problem), incident, issue

**Failing**:
A check whose results fail while its check engine doesn't alert on it, such
as one that failed once where three failures make a problem. It becomes a
problem once its check engine alerts on it, and is up again at its next
pass. It is the early warning, so the page counts it apart from the checks
that are up.
_Avoid_: Degraded (an area's or the homelab's state), warning

**Degraded**:
An area that still works while it has a problem, such as DNS with one of two
resolvers down. An area that doesn't work is down, one whose checks have no
problem is up, and one with no checks, or none with a result yet, is unknown,
since nothing says whether it works. The homelab is down when an area is down
or it has check engines and none answered, degraded with any other problem,
one in a check in no area too, unknown with no checks or none with a result
yet, and up otherwise.
_Avoid_: Warning, partial outage

**State**:
How a check, a thing, an area or the homelab is: up, down or unknown, or
in between, failing for a check and degraded for an area or the homelab. A
check's is under Check, and an area's and the homelab's under Degraded.
Every other thing has the state of the check the config says watches it:
the worst, where check engines share its name, and unknown with none. What a
source says of it, such as stopped, is never its state; when the source says
it is wrong, that is a notice.
_Avoid_: Status, health

**Quiet**:
The time since the homelab's last problem ended.
_Avoid_: Uptime, streak

**Section**:
A titled list of rows an adapter adds to its home area's page, such as the
guests on a Proxmox host.
_Avoid_: Card, panel, widget

**Chart**:
What a source counts or measures by the hour, over as many hours as it
keeps, drawn on its adapter's home area's page, such as a resolver's lookups
and the blocked ones, or a host's processor. Several sources' charts of the
same count are added up into one, and those of the same measure share one, a
line each, both over the hours they all keep.
_Avoid_: Graph, plot, time series

**Figure**:
A number an adapter reports for today, such as lookups blocked or photos
uploaded, sometimes with the hours that make it up or the shares it splits
into, such as each person's photos. Figures of one count from several
sources, such as two hosts' guests, are added up into one, split by source,
its hours over those they all keep; figures of one whole, such as films and
shows in the library, share a tile.
_Avoid_: Stat, metric, KPI

**Event**:
Something the homelab did, as a source or Overlook's memory remembers it,
such as a night's backups, films added or a client first seen.
_Avoid_: Activity, log entry

**Timeline**:
The screen of every event, problem and control, over the hours and days.
_Avoid_: Activity (an event's _avoid_), history, log

**Chore**:
Something the owner does while nothing is broken: one they keep on a to-do
list, an update waiting to be merged or to be installed from inside its tool,
a battery to change, a device waiting to be adopted into the tool that
runs it, a request waiting for approval, such as a film someone asked
for in Seerr, or a certificate to renew.
It is done in the source it waits in, or from the page where the owner
granted that control, and is never a problem.
_Avoid_: Todo, task, clear (for done)

**App**:
A service the homelab hosts for the people who use it, such as the photos or
the films. The page links to each app and shows whether it answers.
_Avoid_: Service, bookmark

**Tool**:
Something the owner uses to run or watch the homelab, such as Proxmox or the
check engine. The page links to each tool like an app.
_Avoid_: Admin app, service

### What Overlook keeps and changes

**Memory**:
What Overlook keeps itself, because no source does: the clients it has
seen, the owner's facts set on the page, the record, and readings no source
keeps, each for as long as the config says.
_Avoid_: Database, cache, history

**Control**:
A change the owner asks Overlook to make in a source, from a fixed list its
adapter declares, such as restarting a container. Every control is off
until the owner grants it.
_Avoid_: Action, command, operation

**Grant**:
The owner's leave, in the config, for Overlook to take a source's controls,
by level or one by one.
_Avoid_: Permission, role

**Gap**:
Something the config lacks for Overlook to do all it can: a source that
doesn't read, a key that can only read, a control not granted, no password,
no folder for the memory, the MCP off. The owner closes one by pasting lines
into the config, which Overlook never writes.
_Avoid_: Warning, issue, missing, checklist, wizard, onboarding

**Record**:
Every control asked for, refused, done or failed, and every sign-in, with
who asked and when.
_Avoid_: Audit log, history

**Finding**:
Something Overlook finds that no check engine sees, such as a new client,
offered at an address of its own for a check engine to run as a check.
_Avoid_: Alert, detection
