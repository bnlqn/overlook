# Checks, problems, and what nothing watches

Overlook runs no check and sends no alert, and that stays. But "observe everything"
means knowing what the check engines see and what they don't, and handing them what
only Overlook finds (ADR 0027). Tags and the way each
screen is written are explained in [README.md](README.md#3-how-to-read-this-plan).

```
Checks  47 · 1 down · 2 failing · 12 things unwatched
[Checks] [Unwatched 12] [Findings 4]
```

## Checks

**Address** `/checks`, `/checks?state=down` · **From** the sidebar, the overview's
headline, an area's checks, `g k` · **To** each check's close-up, each problem's, the
thing each watches

**Answers** What do my check engines test, and how has each test gone?

Today checks only show inside their areas. This screen lists them all in one place,
for the owner who wants to look over the tests themselves.

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ Checks  47           [Any state ▾] [Any area ▾] [Any engine ▾]  ⌕                    │
├───┬─────────────────┬─────────┬─────────────┬──────────────┬────────┬──────┬─────────┤
│   │ Check           │ Area    │ Watches     │ Last 30      │ 24 h   │ ms   │ Engine  │
├───┼─────────────────┼─────────┼─────────────┼──────────────┼────────┼──────┼─────────┤
│ ● │ Standby DNS     │ Network │ dns-standby │ ▮▮▮▮▮▮▮▮▮▮▮▮ │ 98.3 % │ —    │ Gatus   │
│ ◐ │ Packet loss     │ Network │ —           │ ▮▮▮▮▮▮▮▮▮▮▮▯ │ 99.0 % │ —    │ Grafana │
│ ◐ │ Films           │ Apps    │ Films       │ ▮▮▮▮▮▮▮▮▯▯▮▯ │ 96.5 % │ 812  │ Kuma    │
│ ● │ Hypervisor      │ Servers │ pve         │ ▮▮▮▮▮▮▮▮▮▮▮▮ │ 100 %  │ 5    │ Gatus   │
└───┴─────────────────┴─────────┴─────────────┴──────────────┴────────┴──────┴─────────┘
```

### Holds

1. **A table of every check**: state `now`; name `now`; area `now`; the thing it
   watches `v0.8`; the last 30 results `now`; the share passed over 24 hours and 7
   days, from the results its engine keeps `now`; the last response time `now`; its
   threshold `now`; its engine `now`.
2. **Grouping**: by area (the default), by engine, or none.
3. **Problems and failing first**, then the rest by name.
4. **Engines**: each check engine as a line at the foot, with whether it answered and
   how many checks it gave `now`.

**On a phone** each check is two lines: state, name and area; then its last results
as a strip.

### Check close-up

**Address** `#check/Gatus/network_dns-secondary` · **From** Checks, an area, a thing's
"watched by"

**Holds**

1. **Now**: state, why, since when, its threshold and how far into it a failing check
   is `now`; the thing it watches and that thing's state `v0.8`.
2. **Results**: every result its engine keeps, as a strip and as response times on a
   chart, at 24 hours and 7 days `now`, 30 days `memory`.
3. **Stretches**: each stretch it failed, how long, and whether its engine alerted
   (a problem) `now`. Each opens the problem's close-up.
4. **Share passed**: over 24 hours, 7 days and 30 days `now` `memory`.
5. **From its engine**: interval, conditions, group, as the engine gives them `more`.

**Controls** Silence its alert for a while, where the engine takes it (Alertmanager)
`control`. It never stops a problem being a problem on the page.

## Problem close-up

**Address** `#problem/Gatus/network_dns-secondary/2026-12-08T13:31` · **From** the
overview, Checks, the Timeline, an alert's link (see [flows.md](flows.md#f1-something-is-down))

**Answers** What is down, since when, what does it watch, what else happened then,
and what can I do?

This is step 5 of the road to v0.8, filled in.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ● Standby DNS is down                             since 13:31 · 25 min       │
│   Problem · Network · Gatus · read udp: i/o timeout                          │
│   [ Start dns-standby ]  [ ⋯ ]                         [ Open in Gatus ↗ ]   │
├──────────────────────────────────────────────────────────────────────────────┤
│ THE STRETCH                                                                  │
│ 13:25 ▮▮▮▮▮▮ 13:31 ▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯ now  threshold 3 · alerted 13:33│
├──────────────────────────────────────────────────────────────────────────────┤
│ WHAT IT WATCHES                                                              │
│ ○ dns-standby · Container 141 on pve · Proxmox VE says: stopped since 13:30  │
│   Processor ▁▁▂▁▁▁▁│________   Memory ▃▃▃▃▃▃▃│________      ← 13:30          │
├──────────────────────────────────────────────────────────────────────────────┤
│ BEGAN WITHIN TEN MINUTES                                                     │
│ 13:30 ◆ dns-standby stopped · a Proxmox VE task by root@pam      Servers     │
│ 13:31 ▲ Kids' DNS: 1 of 2 upstreams not answering               Network      │
│ (nothing else in the homelab began between 13:21 and 13:41)                  │
├──────────────────────────────────────────────────────────────────────────────┤
│ WHAT IT HOLDS UP                                                             │
│ Kids' DNS uses it as an upstream · 3 clients use Kids' DNS                   │
├──────────────────────────────────────────────────────────────────────────────┤
│ BEFORE   This check's last stretch: 2 Dec, 6 min, not alerted                │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **The head**: the check's name and "is down", since when and for how long, its
   area, its engine, why `now`. When it has ended: "was down 25 min, until 13:56".
   When its check watches exactly one thing, the head also holds that thing's granted
   controls `control`, the pills its own close-up has: "Sign in" in their place when
   the owner is signed out, the first two in view and the rest behind ⋯, each confirmed
   as its level asks, a stopping one by typing the thing's own name, and recorded.
   With several things watched, none, or only an app, it holds none, and What it
   watches leads to each thing.
   Where that one thing's source declares controls for its kind and none is granted,
   or there is no password, one quiet line under them says what the owner could do
   here and leads to Gaps `control`: "Cluster can act on damson here once you grant
   its controls. See Gaps." It is in the head's quiet ink, never ember, says nothing of
   whether a control would end the problem, and is on no other screen.
2. **The stretch**: the results before, during and after, with the moment its engine
   alerted `now`.
3. **What it watches** `v0.8`: the thing, its state, what its source says of it and
   since when, and its charts over the stretch with its start marked.
4. **Began within ten minutes**: every other problem, notice, event and control that
   began within ten minutes of its start, anywhere in the homelab, in time order
   `v0.8` `memory`. When nothing did, it says so, since that is evidence too. It never
   says which caused which (ADR 0018 (ties)).
5. **What it holds up**: the reach of the thing it watches `tie`, such as a resolver
   that uses it as an upstream, and the clients that use that resolver.
6. **Before**: this check's earlier stretches `now`.
7. **After it ends**: how long it lasted, and the controls taken during it, from the
   record `memory` `control`.

**Controls** The controls of the one thing it watches, the most likely one first, such
as starting a stopped guest or restarting an exited container `control`. They are the
thing's own controls, offered here as they are in its close-up, never a fix Overlook
chose, and nothing says a control will end the problem.

**On a phone** the head and its control fill the top, then What it watches, then
Began within ten minutes. This is the screen most often reached from an alert on a
phone, so it must work with one thumb.

## Unwatched

**Address** `/checks/unwatched` · **From** Checks, a close-up's "No check watches
this" · **To** each thing, a check to copy

**Answers** What in my homelab could fail without any check engine noticing?

Every thing has the state of the check that watches it, and unknown with none. This
screen lists the unknowns, so that "observe everything" can be measured.

### Holds

1. **A count by area and by kind**: 3 of 4 hosts watched, 13 of 37 guests, 9 of 14
   apps, 0 of 6 devices, 4 of 12 routes `v0.8` `tie`.
2. **Each unwatched thing**, by area then kind, with what its source says of it now.
3. **A check to copy**, for each, written for the owner's own check engine. For an app
   with a link, a Gatus endpoint or an Uptime Kuma monitor for its address. For a
   host with an address, a ping or TCP check. Like the setup page, Overlook hands it
   back as text to paste, and changes nothing in the engine.
4. **Once copied, tie it**: `check:` for that thing, so that it takes the check's
   state (Settings › Ties).
5. **Things the owner doesn't want watched** can be marked so `memory`, and leave the
   list. A guest that is a template doesn't need a check.

**On a phone** a list by area, each with its count and its things.

## Findings

**Address** `/checks/findings` · **From** Checks, Unwatched, Settings › About · **To**
a check to copy for each finding, the check once the engine runs it

**Answers** What does Overlook find that no check engine sees, and is my engine
running it?

Overlook sends no alert. What it finds, it offers to the check engine as checks the
engine can run, so that the engine alerts on it as on everything else (ADR 0027).
Each finding is an address that answers a GET with 200 while all is well and 503
while it isn't, and takes its threshold in the address.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│ Findings  4 · 2 run by an engine                                                │
├───┬───────────────────────────────┬─────────────────────────┬───────────────────┤
│   │ Address                       │ Fails while             │ Run by            │
├───┼───────────────────────────────┼─────────────────────────┼───────────────────┤
│ ● │ /checks/sources               │ a source doesn't answer │ Gatus · Overlook  │
│ ● │ /checks/new-clients           │ a client is new         │ Gatus · New       │
│ ○ │ /checks/notices/servers       │ Servers has a notice    │ no engine runs it │
│ ○ │ /checks/room?days=14          │ a store fills in 14 d   │ no engine runs it │
└───┴───────────────────────────────┴─────────────────────────┴───────────────────┘
```

### Holds

1. **The four findings**, each with what it answers now `now` `memory`:
   - `/checks/sources`, or `?source=Proxmox` for one: fails while a source doesn't
     answer;
   - `/checks/new-clients`, or `?segment=IoT` for one segment: fails while a client
     is new, first seen within seven days and not marked known `memory`;
   - `/checks/notices/<area>`: fails while a source says something in that area is
     wrong, such as an exited container or a failed backup run `v0.8`;
   - `/checks/room?days=14`: fails while a store will be full within that many days,
     at the rate the memory has seen it fill `memory`.
2. **Which engine runs each**, by matching the checks the engines give against these
   addresses `now`. A finding no engine runs says so.
3. **A check to copy** for each, written for the owner's own engine: a Gatus
   endpoint or an Uptime Kuma monitor, with the threshold the owner chose. Overlook
   hands it back as text to paste, and changes nothing in the engine.
4. **What each says.** While reading is open, a finding names what it found, such as
   "ESP-3F2A on IoT". While reading needs the owner signed in, it gives counts only,
   such as "1 new client" (ADR 0023). A finding that needs the memory while the
   memory is off answers 503 and says so, so that it never passes in silence.

Once an engine runs a finding, it comes back to the page as any check does: in its
area, with its stretches and its problems. Certificates about to expire are not a
finding, since every engine already checks them, and a certificate to renew is
already a chore.

**On a phone** a list, each finding with its state and its engine.
