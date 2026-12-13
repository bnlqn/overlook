# Servers

The machines, what runs on them, and the power they stand on. Tags and the way each
screen is written are explained in [README.md](README.md#3-how-to-read-this-plan).

CONTEXT.md calls a VM, an LXC container and a Docker container all guests. They
share one list, with a filter for each, and one shape of close-up, which adds what
only a Docker container has, such as its image and its log (ADR 0024, D4).

```
Servers  ● up · 5 checks up
[Overview] [Hosts 4] [Guests 37] [Stacks 6] [Power 1]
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
│ │ 8 guests · 1 stopped │ │ 12 Docker guests     │ │ Disk 72 %            │   │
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
   - the guests it runs, and how many aren't running;
   - temperature `more`, and the UPS it draws power from `tie`.
   A host two sources read shows each source's reading, side by side, never merged
   (ADR 0018 (ties)). A block opens the host's close-up.
2. **Worth a look**: the area's notices `v0.8`. That covers a Docker container that
   exited with an error or is unhealthy, a guest a source calls stopped with an
   error, an environment Portainer can't reach, and a UPS on battery.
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
disk and load now `now`; temperature `more`; guests, by VM, LXC and Docker `now`; updates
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
4. **It holds up**: its guests, the guests those run, the apps made of them, its stores
   `now` `tie`. This is its reach ([README.md](README.md#5-how-things-are-tied)).
5. **Timeline**: reboots, its backup runs, stretches of the checks that watch it,
   controls taken `now` `memory`.
6. **From each source**: everything each source gives.

**Controls** Reboot, shut down `control` (Proxmox VE), both stopping controls that
show the reach first. Waking it with Wake-on-LAN waits for a decision of its own
(ADR 0026).

**On a phone** Now and its two bars come first. "It holds up" is a list.

## Guests

**Address** `/servers/guests` · **From** Servers, a host, a stack, a store, an app's
chain · **To** each guest's close-up

**Answers** Everything the hosts run, VMs, LXC containers and Docker containers
alike: what runs, what doesn't, what is unhealthy, and what has no backup or an
update waiting?

```
┌───────────────────────────────────────────────────────────────────────────────────────┐
│ Guests  37 · 34 running · 1 exited · 1 stopped · 1 unhealthy                          │
│ ⌕ name, image, VMID, address   [All] [VM 3] [LXC 5] [Docker 29]   [Any host ▾]        │
│ Not running 2 · Unhealthy 1 · No backup in 24 h 1 · Update waiting 4 · Restarting 0   │
├───┬──────────────┬────────┬───────────┬──────────────────────┬──────────┬──────┬──────┤
│   │ Name         │ What   │ On        │ Its source says      │ CPU  RAM │ Up   │ Back │
├───┼──────────────┼────────┼───────────┼──────────────────────┼──────────┼──────┼──────┤
│ ▲ │ bazarr       │ Docker │ media     │ exited (1)           │  —    —  │ —    │      │
│ ○ │ dns-standby  │ LXC    │ pve       │ stopped              │  —    —  │ —    │ 1 d  │
│ ● │ media        │ VM 110 │ pve       │ running              │ 9 %  57 %│ 3 d  │ 4 h  │
│ ● │ jellyfin ⇡   │ Docker │ media     │ running · healthy    │ 4 %  12 %│ 3 d  │      │
│ ● │ photos       │ LXC 105│ pve       │ running              │ 2 %  31 %│ 12 d │ 4 h  │
└───┴──────────────┴────────┴───────────┴──────────────────────┴──────────┴──────┴──────┘
```

### Holds

1. **The count**: guests, running, and those its source says are wrong `now`.
2. **A filter for each kind**: VM, LXC and Docker, with their counts `now`. The
   address keeps it, as `?what=docker`.
3. **Saved views**, the same for every homelab: Not running · Unhealthy · No backup
   in 24 h `tie` · Update waiting `more` · Restarting `more` · Templates.
4. **Columns**:
   - state (the watching check's, else unknown), or the notice icon for a notice;
   - name, with ⇡ when a newer image waits `more`;
   - what it is: VM or LXC with its VMID `now`, or Docker `now`;
   - the host it runs on `now` `v0.8`, and its stack (off by default) `more`;
   - what its source says of it: running, stopped, healthy, unhealthy, exited with
     its code, restarting `now`;
   - processor and memory now `now` `more`; disk (off by default) `now`;
   - up for `now`;
   - newest backup and its age `now` `tie`, for a VM or an LXC container;
   - image and tag, ports it publishes, restarts (off by default) `now` `more`, for a
     Docker container;
   - address and tags (off by default) `more`; whether it starts at boot (off by
     default) `more`.
5. **Sorting** by any column. The default is those with a notice first, then not
   running, then by name.

**Controls**, on one or many: start, shut down, reboot `control` (Proxmox VE);
restart, stop, start, update to the newer image `control` (Docker, Portainer). A
selection that mixes kinds offers only what every one of them allows.

**When** a host gives no guests of a kind, its filter is left out. Past 200 rows,
the first 200 sorted, and a button for the rest.

**On a phone** each row is two lines: name and state, then what it is, the host,
and what its source says. The filters fold into one button.

**Filled by** Proxmox VE, Docker, Portainer; later Unraid, Kubernetes.

### Guest close-up

**Address** `#guest/Proxmox/105`, `#guest/Docker/jellyfin` · **From** Guests, its
host, a stack, a store, an app's chain, a problem

The same order for every guest. What only a Docker container has comes where it
belongs, so that a Docker container's close-up reads like this:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ▣ bazarr                                         ○ unwatched                 │
│   Guest · Docker · lscr.io/linuxserver/bazarr:1.5.3 · on media · stack media │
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

1. **Now**: what its source says of it, and since when `now`; processor, memory, disk
   `now`; address and MAC `more`; the client it is on the network `tie` (D5); its
   notices. For a Docker container also: the health check's last answers `now`
   `more`; the image, when it was made, and the newer one `more`; ports, networks
   and mounts `more`; the route that sends to it `tie`.
2. **The last lines of its log**, for a Docker container, and a way to the whole log,
   read live while open `more`. Docker's log is a GET, so this needs no control.
3. **Charts**: processor, memory, network, disk; restarts for a Docker container
   `more`.
4. **Ties**: its host; the guests it runs, when a Docker source is the same machine
   `tie`; its stack `more`; its disks, or its mounts, and the stores they sit on
   `more` `tie`; the route that sends to it and the apps it serves `tie`; the checks
   that watch it `v0.8`.
5. **Backups**, for a VM or an LXC container: its backups, newest first, each with
   where it is, its size and whether it was verified `now` `tie`; the backup runs it
   was part of `now`; Proxmox snapshots `more`.
6. **Timeline**: started, stopped, migrated, backed up, died with its code, out of
   memory, health changed, image changed, controls `more` `memory`.
7. **From each source**: everything each source gives; for a Docker container, its
   labels, when it was created and its command, never its environment, which can
   hold keys.

**Controls** For a VM or an LXC container: start, shut down, reboot, stop (forced);
take a Proxmox snapshot, back up now `control`; open its console in Proxmox VE ↗
`now`. For a Docker container: restart, stop, start, update to the newer image (pull
and recreate) `control`. See [controls.md](controls.md).

### Log

**Address** `#log/Docker/bazarr` · a screen of its own over the close-up: the log as it
grows, with a search box, a filter by level, a pause, and lines marked when they
match an event. It reads only while open.

## Stacks

**Address** `/servers/stacks` · **From** Servers, a guest · **To** each stack's
close-up

**Answers** Which groups of guests are whole, and which have one down?

### Holds

Each stack: name; host; guests running out of all `now` (Portainer) `more`
(Compose's labels); updates waiting `more`; the app it is `tie`.

**Controls** Restart the stack, update the stack `control`.

### Stack close-up

**Address** `#stack/Docker/media` · its guests as rows, their states, ports,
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
