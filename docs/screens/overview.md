# The overview, and what crosses every area

The screens here aren't in any one area: the overview, the chores, the timeline,
people and search. Tags and the way each screen is written are explained in
[README.md](README.md#3-how-to-read-this-plan).

## Overview

**Address** `/` · **From** anywhere, the logo, `g o` · **To** a problem's close-up,
a notice's thing, Chores, the five areas, the Timeline, a pinned app

**Answers**, in this order: Is anything wrong? Does anything need me? What changed
since I last looked? How is each area?

Today's overview answers the first question and then shows everything else at the
same volume. This one stops after the four answers. Every number that answers none
of them moves to its area or its thing's close-up: photos, documents and files go to
their apps, and the library to Media.

### A quiet day

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ●  All quiet                                              Read 12 s ago      │
│    2 h since the last problem · 5 areas up · 47 checks up, 1 failing         │
├──────────────────────────────────────────────────────────────────────────────┤
│ NEEDS YOU  7                                                   All chores →  │
│  ⇡ 4 updates    ✎ 2 requests    ✦ 1 new client    ⚿ 1 certificate in 9 days  │
├──────────────────────────────────────┬───────────────────────────────────────┤
│ WORTH A LOOK  3                      │ SINCE YOU LOOKED  yesterday 22:10     │
│ ▲ bazarr exited (1)          Servers │ ✦ 2 clients joined: Galaxy-S24, ESP-3F│
│ ▲ ap-garden lost its uplink  Network │ ↻ media restarted at 03:12            │
│ ▲ notes@docker in error     Security │ ✓ 6 guests backed up at 04:56         │
│                                      │ ⇡ gatus updated 5.30.0 → 5.31.1       │
│                                      │ ● Standby DNS down 25 min, back 13:56 │
├───────────────┬───────────────┬──────┴────────┬───────────────┬──────────────┤
│ NETWORK  ● up │ SERVERS  ● up │ STORAGE  ● up │ APPS  ● up    │ SECURITY ● up│
│ Internet 4 ms │ 3 of 3 hosts  │ tank 72 %     │ 13/14 answer  │ 3 ways open  │
│ 42 clients ✦1 │ 34 of 37 run  │ 6 of 6 backed │ 4 playing     │ ⚿ 9 days     │
│ 45k lookups   │ 1 unhealthy   │ newest 04:56  │ 3 downloading │ ✦ 1 new      │
│ 31 % blocked  │ pve 67 %      │ offsite 2 d   │ 2 requests    │ 1,204 blocked│
│ ▁▂▃▅▆▇▆▅▃ in  │ ▁▁▂▂▃▂▂▁▁ cpu │ ▅▅▅▅▆▆▆ room  │ ▁▂▅▇▆▃▁ plays │ ▁▂▃▇▅▂ blocks│
├───────────────┴───────────────┴───────────────┴───────────────┴──────────────┤
│ THE LAST 7 DAYS                                                  Timeline →  │
│ Network  ─────────▌─────────────────────────────────────────────────────▌    │
│ Servers  ───────────────────────────────◆───────────────────────────────     │
│ Storage  ◆────────◆───────▌──◆─────────◆─────────◆─────────◆────▌────◆─      │
│ Apps     ─────────────────────────────────────◆─────────────◆──◆───◆─        │
│ Security ───────────────────▌───────────────────────────────◆────────        │
│          Wed       Thu       Fri       Sat       Sun       Mon      Tue      │
├──────────────────────────────────────────────────────────────────────────────┤
│ PINNED  ▣ Photos  ▣ Films  ▣ Shows  ▣ Requests  ▣ Home  ▣ Proxmox  All apps →│
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **The headline.** The homelab's state, in words `now`. Under it, how
   long it has been quiet `now`, the areas' states `now` and the checks counted by
   state `now`. The band takes the state's colour, as today.
2. **Problems**, shown only when there are some `now`. Each one is a wide row:
   - the check's name, its area, since when and for how long, and why, as its engine
     words it `now`;
   - the thing it watches, with that thing's own state and what its source says of
     it, such as "dns-standby: stopped" `v0.8` `tie`;
   - "2 things began near it" when other problems, notices or events began within
     ten minutes of its start `v0.8`;
   - its controls: the one control most likely to help the thing it watches, such as
     "Start dns-standby" `control`, then "Open in Gatus ↗" `now`.
   The row opens the [problem's close-up](checks.md#problem-close-up). Problems are
   listed by when they began, oldest first. A problem whose start and check are
   known can be snoozed in this browser for 1, 4 or 24 hours or until a date and
   time the owner chooses. It stays counted and visible
   below the other rows, with the time and Undo. A pass ends the snooze. A new
   stretch starts in its usual place. A thin gap separates two that began
   more than ten minutes apart. The page never groups them under a word, and never
   says one caused another.
3. **Needs you.** The chores, counted by kind: updates, requests, devices to adopt,
   new clients `memory`, certificates, batteries, the to-do list's `now`. Each count
   opens [Chores](#chores) filtered to it. With nothing waiting, the line says
   "Nothing waits on you" and takes one line.
4. **Worth a look.** The notices: what sources say is wrong while no check alerts on
   it `v0.8` (today's red rows, typed). There are at most five, worst first, then
   "and 3 more" to the Timeline filtered to notices. Each one opens its thing. This
   is what today's overview misses entirely.
5. **Since you looked.** What changed since this browser last opened the overview.
   - Without memory, the browser keeps the last snapshot it drew and compares it
     with the new one. That covers clients that appeared, guests that restarted,
     updates that went in, and problems that came and went, as far as the sources'
     events say `now` (D10 lets the browser keep it).
   - With memory, and the owner signed in, Overlook keeps it for the owner, so that
     it follows them from one browser to another `memory` (ADR 0023). The page is
     for no one else (D9).
   - At most six lines, then "and 9 more" to the Timeline from that moment.
   - After a week away it says "since 1 December" and shows the most important
     first: problems, new clients, controls, then the rest.
6. **The five areas**, each a block in the same fixed shape. The block's state and
   four lines are chosen by a rule for each area, never by the owner:
   - **Network**: the internet link's state and latency; clients online, with how
     many are new; lookups today; the share blocked.
   - **Servers**: hosts up out of all; guests running out of all, VMs, LXC and Docker
     together; the unhealthy ones; the busiest host's memory, or the UPS when it is
     on battery.
   - **Storage**: the fullest store and its share used (with memory, the days until
     full); guests backed up within 24 hours out of all; the newest backup run; the
     age of the offsite copy.
   - **Apps**: apps that answer out of all; plays now; downloads now; requests
     waiting.
   - **Security**: the ways in open to the internet; the days until the next
     certificate expires; new clients `memory`; blocks at the gateway today `new`.
   A line whose source isn't there is left out, and the block closes up. Each block
   ends in one small chart of the area's main count over 24 hours. The block opens
   its area.
7. **The last 7 days.** Today's week, one lane for each of the five areas: problems
   as ember marks, notices as yellow ones `v0.8`, events as diamonds `now`, controls
   as ink squares `control`. Hovering shows what each mark is. A click opens the Timeline around
   that moment.
8. **Pinned.** The apps and tools the viewer pinned, as icons with their state's dot.
   A click opens the app. There are at most eight. "All apps" goes to Apps.

### When

- **There are problems.** The headline's full stop turns ember, or yellow for a check
  that is only failing, and the headline says how many. Problems
  come straight under it, before Needs you. Since you looked moves below the areas.
- **More than five problems.** The first five that aren't snoozed show, then
  "and 6 more", which opens [Checks](checks.md#checks) filtered to problems.
  A snoozed row takes none of the five places.
- **A source didn't answer.** A band above the headline says "Overlook can't read
  Proxmox VE: timeout. Servers and Storage are missing what it gives". It opens the
  source. The areas that miss it say so in their block.
- **No check engine answered.** The headline says the homelab is down because no
  check engine answered (ADR 0017), and names them.
- **No check engine at all.** The headline is unknown and says that a check engine
  decides whether anything is wrong, with a link to the README's list.
- **First visit.** Since you looked is replaced by "The first look. From now on this
  shows what changed".

### On a phone

```
┌──────────────────────────┐
│ Overlook       ⌕    ⋯    │
│ ● All quiet · 2 h        │
│ 47 checks up · 1 failing │
├──────────────────────────┤
│ Needs you              7›│
│ 4 updates · 2 requests · │
│ 1 new client · 1 cert    │
├──────────────────────────┤
│ Worth a look           3›│
│ ▲ bazarr exited (1)      │
│ ▲ ap-garden lost uplink  │
├────────────┬─────────────┤
│ Network  ● │ Servers   ● │
│ 42 clients │ 34/37 run   │
│ 4 ms       │ pve 67 %    │
├────────────┼─────────────┤
│ Storage  ● │ Apps      ● │
│ tank 72 %  │ 13/14       │
│ 6/6 backed │ 4 playing   │
├────────────┴─────────────┤
│ Security ● · 3 open · ✦ 1│
├──────────────────────────┤
│ Since you looked       5›│
├──────────────────────────┤
│ ▣ ▣ ▣ ▣ ▣ ▣  pinned      │
├──────────────────────────┤
│  ◉     ▦     ⌕    ☐7  ◷  │
└──────────────────────────┘
```

On a quiet day it fits on one phone screen, about 840 px tall. Four areas become a
2 × 2 grid with two lines each, and Security a row under it, with one. The week is
left out, and the Timeline has it. Pulling down reads again.

**Filled by** every source.

## Chores

**Address** `/chores` · **From** the overview's Needs you, the sidebar, a thing's
close-up · **To** each chore's thing, the source where it is done, a control

**Answers** What is waiting for me to do, and can I do it from here?

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Chores  18                                                                   │
│ [All 18] [Updates 7] [Requests 2] [To adopt 1] [New clients 1]               │
│ [Certificates 2] [Batteries 1] [Your list 4]                                 │
├──────────────────────────────────────────────────────────────────────────────┤
│ UPDATES  7                                     [ Update the 3 on media ▾ ]   │
│ ⇡ immich-server  v1.123 → v1.124      media · Photos      3 h  [ Update ]    │
│ ⇡ gatus          5.30.0 → 5.31.1      PR #212 · homelab  26 h  [ Merge ]     │
│ ⇡ ap-hall        6.7.31 → 6.7.35      UniFi firmware      2 d  [ Upgrade ]   │
│ ⇡ Zigbee2MQTT    2.6.1 → 2.6.2        Home Assistant      4 d  [ Install ]   │
│ ⇡ pve            14 packages          Proxmox VE          5 d  Do it in ↗    │
├──────────────────────────────────────────────────────────────────────────────┤
│ REQUESTS  2                                                                  │
│ ✎ Paddington 3   film · asked by Noor               1 d  [Approve] [Decline] │
├──────────────────────────────────────────────────────────────────────────────┤
│ NEW CLIENTS  1                                                               │
│ ✦ ESP-3F2A   Espressif · IoT · ap-garden    first seen 2 h  [Mark known] [⋯] │
├──────────────────────────────────────────────────────────────────────────────┤
│ CERTIFICATES  2                                                              │
│ ⚿ nas.example.com     Traefik · self-signed   expires in 9 days   [ Renew ]  │
├──────────────────────────────────────────────────────────────────────────────┤
│ YOUR LIST  4                                                                 │
│ ◻ Swap the offsite backup disk   Chores · due Fri 11 Dec        [ Done ]     │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **Chips to filter by kind**, each with its count. The chosen one goes into the
   address, `/chores?kind=updates`.
2. **Each kind as a group**, the oldest first in each, kinds in a fixed order: updates,
   requests, devices to adopt, new clients, certificates, batteries, the to-do list.
3. **Each chore is a row**: what it is, what it waits on (a thing, as a link `v0.8`),
   since when or until when `now`, and the way to do it:
   - a control, when the source allows it and the owner granted it `control`;
   - otherwise "Do it in <source> ↗", which goes to the exact place `now`.
4. **Updates** gather every kind of update in one group: images with a newer tag
   `more`, pull requests waiting for a merge `now`, devices' firmware `now`, an app's
   own update `now`, and a host's packages `more`. Each says from what version to
   what, and links the release notes where the source gives them `more`.
5. **Doing many at once.** "Update the 3 on media" updates the Docker guests of one
   host or one stack together, one after the other, and stops at the first that fails
   `control`. "Mark all known" works on new clients `memory`.
6. **Done lately**, folded at the bottom: chores done in the last seven days, from the
   record of controls and from the sources' events `memory`.

### When

- **Nothing waits.** "Nothing waits on you", with when the last chore was done
  `memory`.
- **A chore's source didn't answer.** Its group says so, and shows what it showed last
  `memory`, greyed.

**On a phone** the chips scroll sideways. Each row shows its control as one button at
the right. Swiping a row left shows its other controls.

**Filled by** GitHub, Gitea, Forgejo, iCalendar, UniFi, Seerr, Home Assistant, NUT,
Nginx Proxy Manager, Traefik, and Docker `more`.

## Timeline

**Address** `/timeline`, `/timeline?at=2026-12-08T13:31` · **From** the overview's
week, a problem, a notice, any event, "around this moment" · **To** the close-up of
each thing in it

**Answers** What did the homelab do, and what happened around that moment?

Today's week strip and the list of events beside it become one screen. ADR 0018 (ties) said
the week gets no page of its own. This plan reverses that, because "what happened
around 13:31?" crosses every area.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Timeline                      [24 h] [7 d] [30 d]     ◀  Tue 8 Dec  ▶   Now  │
│ [Problems] [Notices] [Events] [Controls] [Changes]   Area ▾  Kind ▾  Source ▾│
├──────────────────────────────────────────────────────────────────────────────┤
│           06:00        09:00        12:00   13:31  15:00        18:00        │
│ Network   ─────────────────────────────────▌███▐───────────────────────      │
│ Servers   ───────────◆─────────────────────■◆──────────────────────────      │
│ Storage   ◆──────────────────────────────────────────────────────────        │
│ Apps      ───────────────────────────◆────────────◆────────────────────      │
│ Security  ──────────────────────────────────────────▲──────────────────      │
│                                           ▲ around 13:31 ±10 min             │
├──────────────────────────────────────────────────────────────────────────────┤
│ AROUND 13:31                                                                 │
│ 13:30 ◆ dns-standby stopped · Proxmox VE task by root@pam            Servers │
│ 13:31 ● Standby DNS down · read udp: i/o timeout · 25 min            Network │
│ 13:31 ▲ Kids' DNS: 1 of 2 upstreams not answering                    Network │
│ 13:56 ■ Start dns-standby · by owner · done in 9 s                   Servers │
│ 13:56 ● Standby DNS up again                                         Network │
├──────────────────────────────────────────────────────────────────────────────┤
│ EARLIER TODAY                                                                │
│ 09:12 ✦ ESP-3F2A joined IoT on ap-garden                             Network │
│ 04:56 ◆ The backup run made 6 backups in 9 min                       Storage │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **The range**: 24 hours, 7 days, or 30 days `memory`. Arrows step one range back
   or forward. "Now" comes back.
2. **What to show**, as chips that can each be turned off:
   - problems: each stretch, from its start to its end `now`;
   - notices: when each appeared and cleared `v0.8`, and how long each lasted `memory`;
   - events, as the sources remember them `now`;
   - controls: who did what and how it ended `control` `memory`;
   - changes Overlook saw: a client joined or left, a Docker guest's image changed,
     a guest started or stopped, a way in opened `memory`.
3. **Narrowing**: by area, by kind of thing, by source, by one thing, which is the
   same screen a close-up's Timeline section opens in full.
4. **Lanes**: one for each area by default. They can be switched to one for each
   thing in view, for a close look at a few things over a day.
5. **The list**: everything in range, grouped by day, newest first. Each line has its
   time, icon, words, thing (a link), area and source.
6. **Around a moment.** Clicking a lane, or opening `?at=`, picks a moment. A band of
   ten minutes on each side shows on the lanes, and its events go to the top of the
   list. Below them, the charts of the things those events are about are drawn
   over the band, the same moment marked on each. That is the evidence side by side
   for any moment. A problem's close-up is the same thing, opened at its start. It
   never names a cause.

### When

- **A source keeps less than the range.** Its lane says "Proxmox VE keeps 3 days" where
  its marks stop, so a quiet stretch is never taken for a missing one.
- **Thousands of events**, such as a resolver's every block: only events go on the
  timeline, never lookups, and the list shows the first 200, and a button for the
  rest.

**On a phone** the lanes become one line, of the worst state at each hour, above the
list. The list is the screen. Around a moment opens as its own screen.

**Filled by** every source's events, the check engines' stretches, and Overlook's own
record `memory`.

## People

**Address** `/people`, `#person/Noor` · **From** the sidebar, a client's close-up, an
app's account · **To** each person's clients, their plays, their requests

**Answers** Who is home, and who is using what?

This screen is wanted only once the owner has said which clients and accounts are
whose `tie` `memory`. Until then the sidebar leaves it out.

### Holds

1. **Each person as a row**: name; home or away, from whether any of their clients is
   online on the home network now `more`; their clients, online first; what they do
   now, such as playing a film or uploading photos `now` (media servers and Immich
   already split by person).
2. **A person's close-up**:
   - **Now**: home or away since when; their clients; their plays now; their
     downloads and requests.
   - **Charts**: when they were home over the week, from their clients' presence
     `memory`; their plays by hour; their photos uploaded by day `now`.
   - **Ties**: their clients, their accounts in apps (Jellyfin, Immich, Seerr,
     Nextcloud), as the config ties them.
   - **Timeline**: their clients joining and leaving, their plays and requests.
   - Their lookups only once the owner has turned lookups on in
     [Settings](settings.md#lookups), and then for that person. Lookups are off
     until then, since a household's lookups are theirs too.

### Controls

Pausing the internet for a person's clients for an hour (UniFi's block, undone by
itself) `control`. Pausing filtering for them, or holding it on `control`.

**On a phone** it is a list of faces with home or away. A person's close-up fills
the screen.

**Filled by** UniFi and the other network sources, the media servers, Immich, Seerr,
and the owner's ties.

## Search

**Address** ⌕ or ⌘K or `/`, over any screen · **To** any screen, any thing's
close-up, its source, any control

**Answers** Where is it? Take me there, or do it.

```
┌──────────────────────────────────────────────────────────────┐
│ ⌕  192.0.2.88                                                │
├──────────────────────────────────────────────────────────────┤
│ THINGS                                                       │
│ ✦ ESP-3F2A   client · IoT · ap-garden · holds 192.0.2.88 now │
│ ◍ Kids' DNS  resolver · 940 lookups from 192.0.2.88 today    │
│ CONTROLS                                                     │
│ ⊘ Block ESP-3F2A                                     UniFi   │
│ ✓ Mark ESP-3F2A known                                        │
│ GO TO                                                        │
│ ◍ Network › Clients, filtered to 192.0.2.88                  │
├──────────────────────────────────────────────────────────────┤
│ ↑↓ move   ↵ open   ⌘↵ in its source   → its controls   esc   │
└──────────────────────────────────────────────────────────────┘
```

### Holds

1. **With nothing typed**: the problems, then the notices, then the chores, then the
   last five things opened in this browser.
2. **What can be typed**: a thing's name, a hostname, an address, a MAC address, a
   domain, a VMID, an image, a person's name, a screen's name, or a control's words
   such as "restart jellyfin" or "pause blocking".
   - An address or a MAC finds the client that holds it now, and every thing that
     names it: a route that sends to it, a resolver's lookups from it.
   - A domain finds the route that answers it, the certificate that proves it and the
     lookups of it.
3. **Narrowing with a word and a colon**: `client:`, `host:`, `guest:`, `check:`,
   `app:`, `route:`, `person:`, `is:down`, `is:new`, `is:unwatched`, and for guests
   `is:vm`, `is:lxc`, `is:docker`.
4. **Results grouped**: Things, Controls, Go to. Each thing shows its kind icon, its
   kind, and the fact that matched.
5. **Keys**: Enter opens the close-up. ⌘ or Ctrl with Enter opens it in its source, as
   ADR 0018 (ties) has it. → lists the thing's controls. Enter on a control asks to confirm
   it as its close-up would ([controls.md](controls.md#how-a-control-is-asked-for)).

### When

- **Nothing matches.** It says so, and offers a search of the Timeline for the words.
- **A control isn't granted.** It shows greyed, and says "Not granted. Settings ›
  Controls".

**On a phone** search is the middle entry of the bottom bar and fills the screen.
The keyboard opens at once.

**Filled by** the snapshot. It keeps nothing but the last five opened, in the browser.
