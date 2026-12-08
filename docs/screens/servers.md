# Servers

The machines, what runs on them, and the power they stand on. Tags and the way each
screen is written are explained in [README.md](README.md#3-how-to-read-this-plan).

CONTEXT.md calls a VM, an LXC container and a Docker container all guests. The plan
keeps that word. It gives guests two lists, because the owner looks for them in two
ways: Guests for the VMs and LXC containers a hypervisor runs, and Containers for
what a container engine runs. Both open the same shape of close-up.

```
Servers  ● up · 5 checks up
[Overview] [Hosts 4] [Guests 8] [Containers 29] [Stacks 6] [Power 1]
```

## Servers

**Address** `/servers` · **From** the overview, the sidebar, `g s` · **To** each
screen of the area, each host's close-up

**Answers** Is every machine up and not overloaded, and is everything that should run
running?

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ HOSTS                                                                        │
│ ┌ pve ● ───────────────┐ ┌ media ● ─────────────┐ ┌ nas ● ───────────────┐   │
│ │ Proxmox VE 9.2 · 12 d│ │ VM 110 on pve · 3 d  │ │ Beszel · 12 d        │   │
│ │ CPU  7 %  ▁▁▂▁▁▂▁▁   │ │ CPU  9 %  ▁▂▂▁▂▁▃▂   │ │ CPU  3 %  ▁▁▁▁▁▁▁▁   │   │
│ │ RAM 67 %  ▅▅▆▅▅▆▆▅   │ │ RAM 57 %  ▄▄▄▅▄▄▅▄   │ │ RAM 35 %  ▃▃▃▃▃▃▃▃   │   │
│ │ 8 guests · 1 stopped │ │ 12 containers        │ │ Disk 72 %            │   │
│ │ 52 °C · UPS eco900   │ │ 1 exited             │ │ 4 stacks             │   │
│ └──────────────────────┘ └──────────────────────┘ └──────────────────────┘   │
├──────────────────────────────────────────────────────────────────────────────┤
│ WORTH A LOOK  2                         │ POWER                              │
│ ▲ bazarr exited (1)  media · 2 h        │ eco900 ● on mains · 74 W · 14 %    │
│ ▲ garage-pi down (Portainer) · 01:21    │ battery 100 % · 38 min at this load│
├──────────────────────────────────────────────────────────────────────────────┤
│ PROCESSOR, ALL HOSTS   [24 h] [7 d]     │ MEMORY, ALL HOSTS                  │
│ (one line for each host)                │ (one line for each host)           │
├──────────────────────────────────────────────────────────────────────────────┤
│ CHECKS  ● Hypervisor  ● Backup server  ● Hypervisor memory  ● Node down  ● … │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **Hosts**, one block each, in a fixed order (state, then name) `now` `v0.8`:
   - name, what reads it, how long it has been up;
   - processor and memory now, with a small 24-hour chart;
   - guests or containers it runs, and how many aren't running;
   - temperature `more`, and the UPS it draws power from `tie`.
   A host two sources read shows each source's reading, side by side, never merged
   (ADR 0018). A block opens the host's close-up.
2. **Worth a look**: the area's notices `v0.8`. That covers a container that exited
   with an error or is unhealthy, a guest a source calls stopped with an error, an
   environment Portainer can't reach, and a UPS on battery.
3. **Power**: each UPS, in short `now`. Opens [Power](#power).
4. **Processor and memory across hosts** `now`, as today. Disk reads and writes, network
   traffic and temperatures across hosts join them `more`.
5. **Checks**: the area's, problems first `now`.

**On a phone** each host is a two-line row with two small bars. The charts stack.

**Filled by** Proxmox VE, Beszel, Docker, Portainer, NUT; later Unraid, Kubernetes.

## Hosts

**Address** `/servers/hosts` · **From** Servers, the map, a guest's close-up · **To**
each host's close-up

**Answers** Every machine side by side: which is busiest, oldest, hottest, out of date?

### Holds

A table: state; name; source or sources; what it is (hypervisor, VM read as a host,
NAS, Pi) `now`; operating system and version `now`; up for `now`; processor, memory,
disk and load now `now`; temperature `more`; guests and containers `now`; updates
waiting `more`; the UPS `tie`.

**Controls** Many at once: none. A host's controls sit in its close-up only, since
each one holds up so much.

### Host close-up

**Address** `#host/Proxmox/pve` · **From** Hosts, Servers, a guest's "runs on", the
map, search

**Answers** How is this machine, what does it hold up, and what has it been doing?

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ▤ pve                                            ● up (watched by Hypervisor)│
│   Host · Proxmox VE 9.2.18 · N305, 8 threads, 32 GB · up 12 d · 10.0.20.2    │
│   [ Reboot ]  [ Shut down ]  [ ⋯ ]                    [ Open in Proxmox ↗ ]  │
├──────────────────────────────────────────────────────────────────────────────┤
│ NOW                                                                          │
│ Processor 7 %  ▕█░░░░░░░░▏  load 0.58      Memory 67 %  ▕██████▊░░░▏ 21.4 GB │
│ Temperature 52 °C (CPU)                    Root disk 31 %                    │
│ Guests 8 · 7 running · dns-standby stopped                                   │
│ Power eco900 · on mains                    Network switch-rack · port 1 · 1 G│
│ Backups: 6 of 8 guests within 24 h          Updates 14 packages waiting      │
├──────────────────────────────────────────────────────────────────────────────┤
│ CHARTS                     [24 h] [7 d] [30 d]                               │
│ Processor ▁▂▁▁▃▁▁▂▁▁▅▁  Memory ▅▅▆▅▅▆▆▅  Load ▁▂▁▁▂▁  Network ▁▂▃▂▁ Disk I/O │
├──────────────────────────────────────────────────────────────────────────────┤
│ READINGS SIDE BY SIDE        Proxmox VE        Beszel (same: pve)            │
│ Processor                    7 %               8 %                           │
│ Memory                       67 %              64 %                          │
│ State its source gives       online            up                            │
├──────────────────────────────────────────────────────────────────────────────┤
│ IT HOLDS UP                                                                  │
│ Guests  home ● · media ● · photos ● · files ● · dns-primary ● · dns-standby ○│
│          status ● · backup ●                                                 │
│ Apps     Photos · Films · Shows · Home · Files · Documents  (through guests) │
│ Stores   tank (ZFS) · local-lvm                                              │
├──────────────────────────────────────────────────────────────────────────────┤
│ TIMELINE   ◆ 04:56 backup run, 6 backups · ◆ Mon reboot · ● Sun stretch 3 min│
├──────────────────────────────────────────────────────────────────────────────┤
│ FROM EACH SOURCE   Proxmox VE: kernel, version, CPU model, … · Beszel: …     │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Holds**

1. **Now**: processor, load, memory, temperature `now` `more`; root disk `more`; guests
   and how many aren't running `now`; the UPS `tie`; the switch port it plugs into
   `tie` (D5); backups of its guests in the last 24 hours `now` `tie`; updates waiting
   `more`; its notices.
2. **Charts**: processor, memory, load, network traffic, disk reads and writes, temperature,
   at 24 hours, 7 days, 30 days `now` `more` `memory`.
3. **Readings side by side**, when `same:` ties two sources' hosts `v0.8`.
4. **It holds up**: its guests, their containers, the apps made of them, its stores
   `now` `tie`. This is its reach ([README.md](README.md#5-how-things-are-tied)).
5. **Timeline**: reboots, its backup runs, stretches of the checks that watch it,
   controls taken `now` `memory`.
6. **From each source**: everything each source gives.

**Controls** Reboot, shut down `control` (Proxmox VE), both stopping controls that
show the reach first. Wake it `control` (D6: Wake-on-LAN, when it's off).

**On a phone** Now and its two bars come first. "It holds up" is a list.

## Guests

**Address** `/servers/guests` · **From** Servers, a host, a store · **To** each guest's
close-up

**Answers** Every VM and LXC container: what runs, what doesn't, what has no backup?

### Holds

A table: state; name; VMID; VM or LXC `now`; host `now`; what Proxmox VE says of it,
such as running or stopped `now`; processor, memory, disk `now`; up for `now`; address
`more`; tags `more`; newest backup and its age `now` `tie`; whether it starts at boot
`more`.

Saved views: Not running · No backup in 24 h · Templates.

**Controls**, on one or many: start, shut down, reboot `control` (Proxmox VE).

### Guest close-up

**Address** `#guest/Proxmox/105` · **From** Guests, its host, a store, an app's chain,
a problem

**Holds**

1. **Now**: what its source says of it, and since when `now`; processor, memory, disk
   `now`; address and MAC `more`; the client it is on the network `tie` (D5); its
   notices.
2. **Charts**: processor, memory, network, disk `more`.
3. **Ties**: its host; its disks and the stores they sit on `more`; its containers,
   when a Docker source is the same machine `tie`; the apps it serves `tie`; the checks
   that watch it `v0.8`.
4. **Backups**: its backups, newest first, each with where it is, its size and whether
   it was verified `now` `tie`; the backup runs it was part of `now`; Proxmox
   snapshots `more`.
5. **Timeline**: started, stopped, migrated, backed up, controls `more` `memory`.
6. **From each source**.

**Controls** Start, shut down, reboot, stop (forced) `control`. Take a Proxmox
snapshot, back up now `control`. Open its console in Proxmox VE ↗ `now`.

## Containers

**Address** `/servers/containers` · **From** Servers, a host, a stack, an app's chain
· **To** each container's close-up

**Answers** Is every container running and healthy, and which have an update waiting?

### Holds

A table: state; name; image and tag `now`; ⇡ when a newer tag waits `more`; what the
engine says of it: running, healthy, unhealthy, exited with its code, restarting
`now`; host `v0.8`; stack `more`; ports it publishes `more`; processor and memory
`more`; restarts `more`; up for `now`.

Saved views: Not running · Unhealthy · Update waiting · Restarting.

**Controls**, on one or many: restart, stop, start, update to the newer image
`control` (Docker, Portainer).

### Container close-up

**Address** `#container/Docker/jellyfin`

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ▣ bazarr                                         ○ unwatched                 │
│   Container · lscr.io/linuxserver/bazarr:1.5.3 · on media · stack media      │
│   [ Restart ]  [ Logs ]  [ ⋯ ]                       [ Open in Portainer ↗ ] │
├──────────────────────────────────────────────────────────────────────────────┤
│ NOW                                                                          │
│ ▲ Exited (1) at 11:58, after 3 restarts in 10 minutes                        │
│ Image    1.5.3, created 21 d ago · 1.5.4 waits                               │
│ Ports    6767 → 6767/tcp   Networks media_default                            │
│ Mounts   /config ← /srv/media/bazarr (tank)   /tv ← /mnt/tank/tv             │
├──────────────────────────────────────────────────────────────────────────────┤
│ LAST LINES OF ITS LOG                                    [ All of it → ]     │
│ 11:58:02 ERROR  sqlite3.OperationalError: database is locked                 │
│ 11:58:02 INFO   Shutting down                                                │
├──────────────────────────────────────────────────────────────────────────────┤
│ CHARTS  Processor · Memory · Restarts                                        │
│ TIES    media (host) · stack media · route none · app none · store tank      │
│ TIMELINE 11:48 started · 11:52 died (1) · 11:53 started · 11:58 died (1) …   │
└──────────────────────────────────────────────────────────────────────────────┘
```

**Holds**

1. **Now**: what the engine says, and the health check's last answers `now` `more`;
   the image, when it was made, and the newer one `more`; ports, networks and mounts
   `more`; the route that sends to it `tie`; its notices.
2. **The last lines of its log**, and a way to the whole log, read live while open
   `more` (Docker's log is a GET, so this needs no control).
3. **Charts**: processor, memory, network, restarts `more`.
4. **Ties**: its host, stack, the app it is part of, the route that sends to it, the
   stores its mounts are on `tie`.
5. **Timeline**: started, died with code, out of memory, health changes, image
   changed `more` `memory`.
6. **From each source**: its labels, created, command (never its environment, which
   can hold keys).

**Controls** Restart, stop, start, update to the newer image (pull and recreate)
`control`. See [controls.md](controls.md).

### Log

**Address** `#log/Docker/bazarr` · a screen of its own over the close-up: the log as it
grows, with a search box, a filter by level, a pause, and lines marked when they
match an event. It reads only while open.

## Stacks

**Address** `/servers/stacks` · **From** Servers, a container · **To** each stack's
close-up

**Answers** Which groups of containers are whole, and which have one down?

### Holds

Each stack: name; host; containers running out of all `now` (Portainer) `more`
(Compose's labels); updates waiting `more`; the app it is `tie`.

**Controls** Restart the stack, update the stack `control`.

### Stack close-up

**Address** `#stack/Docker/media` · its containers as rows, their states, ports,
updates; the app or apps made of it; its timeline.

## Power

**Address** `/servers/power` · **From** Servers, a host's UPS

**Answers** Is the power on, how long would the battery last, and what goes off first?

### Holds

1. **Each UPS** `now`: on mains or battery, charge, minutes it would last at this
   load, load and watts drawn, voltage in, when the battery was last tested and
   replaced.
2. **What draws from it** `tie`: the hosts and devices the config ties to it, and the
   order they would shut down in, when the source says so `more`.
3. **Its events**: on battery, back on mains, self test `more`.
4. **Power by host** `new` (smart plugs read through Home Assistant): what each host
   draws, by hour.

### UPS close-up

**Address** `#ups/NUT/eco900` · its facts, charge and load over time, events, what it
holds up.
