# Storage

Where the data is, whether there is room, and whether it is safe. Tags and the way
each screen is written are explained in [README.md](README.md#3-how-to-read-this-plan).

Stores and backup runs already go in Storage whichever adapter reads them
(ADR 0016). This plan adds disks, backups seen guest by guest, and sync.

```
Storage  ● up · 5 checks up
[Overview] [Stores 5] [Disks 8] [Backups] [Sync 4]
```

## Storage

**Address** `/storage` · **From** the overview, the sidebar, `g d` · **To** each screen
of the area

**Answers** Is there room, is every disk well, and is every thing backed up?

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ ROOM                                                                         │
│ tank        ZFS · pve      ▕██████████████▊░░░░░▏ 72 % · 2.1 of 2.9 TB · 31 d│
│ local-lvm    LVM · pve      ▕█████████░░░░░░░░░░░▏ 44 %                      │
│ main         PBS            ▕███████████▌░░░░░░░░▏ 58 % · 74 d               │
│ offsite      PBS            ▕████████████████░░░░▏ 81 % · 12 d   ▲           │
├───────────────────────────────────────┬──────────────────────────────────────┤
│ SAFE                                  │ DISKS  8 · all well                  │
│ 6 of 8 guests backed up in 24 h       │ hottest sdb 41 °C                    │
│ ▲ dns-standby: never backed up        │ most worn nvme0 7 %                  │
│ ▲ status: last backup 3 d ago         │ oldest sdc 41,200 hours              │
│ newest run 04:56 · 6 made · 9 min     │                                      │
│ offsite copy 2 d old · verified Sun   │ SYNC  4 folders · 1 out of step      │
├───────────────────────────────────────┴──────────────────────────────────────┤
│ CHECKS  ● NAS  ● Offsite copy  ● NAS agent  ● Backup server  ● Disk space    │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **Room**: every store, fullest first, with its share used, its size, and the days
   until full at the rate of the last 7 days `now` `memory`. A store that sits on
   another shows once (ADR 0016).
2. **Safe**: the guests backed up within 24 hours, out of all `now` `tie`; the guests
   with no backup at all, or none lately, named; the newest backup run `now`; the
   offsite copy's age and its last verification `now`.
3. **Disks**: whether all are well; the hottest; the most worn; the oldest `more`
   `new: Scrutiny`.
4. **Sync**: folders, and how many are out of step `now`.
5. **Checks**: the area's `now`.

**On a phone** Room first, as bars; then Safe; then Disks and Sync, one line each.

**Filled by** Proxmox VE, Proxmox Backup Server, Syncthing; later Scrutiny, Unraid.

## Stores

**Address** `/storage/stores` · **To** each store's close-up

### Holds

A table: state; name; what it is, in its source's word (pool, storage, datastore) `now`;
host `now`; used, free, size `now`; growth a day `memory`; days until full `memory`;
health in its source's word `now`; last scrub and its errors `more`; what sits on it
`more`.

### Store close-up

**Address** `#store/Proxmox/pve/tank`

**Holds**

1. **Now**: room, health, the last scrub, its notices `now` `more`.
2. **Room over time** `memory`, and growth: what grew most this week, when its source
   splits it by what sits on it `more`.
3. **Its layout** `more`: the disks it is built on and how (mirror, RAIDZ), each a link
   to its disk.
4. **What sits on it** `more`: guests' disks, backups, shares, containers' mounts, each
   a link.
5. **Timeline**: scrubs, health changes, room running out as its source says.

**Controls** Start a scrub `control`, a gentle control that runs in the background.

## Disks

**Address** `/storage/disks` · **To** each disk's close-up

**Answers** Is any drive about to fail?

### Holds

A table: state; name and serial; model; size; host; store it belongs to; temperature;
hours powered on; the source's verdict on its SMART readings; reallocated and pending
sectors; wear for an SSD `more` (Proxmox VE's disk list) `new: Scrutiny, Unraid`.

Saved views: Not passing · Hottest · Most worn.

### Disk close-up

**Address** `#disk/Proxmox/pve/WD-WX12A3456789` · every SMART reading the source gives,
each with its trend over 30 days `memory`; temperature over time; its tests and their
results; the store it is part of; its events.

## Backups

**Address** `/storage/backups` · **From** Storage, a guest's close-up, the overview's
Storage block · **To** each guest, each backup, each backup run

**Answers** Has every thing that should be backed up been backed up, lately, in more
than one place?

Today Storage lists backup runs and each guest's newest backup as rows. Here they
become one grid, thing by thing and day by day.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Backups   6 of 8 guests in 24 h · newest run 04:56 · offsite 2 d old         │
│ [Guests] [Folders] [Runs]                                 [7 d] [14 d] [30 d]│
├────────────────────┬────┬────┬────┬────┬────┬────┬────┬────────┬──────┬──────┤
│                    │Wed │Thu │Fri │Sat │Sun │Mon │Tue │ Newest │Copies│Verif.│
├────────────────────┼────┼────┼────┼────┼────┼────┼────┼────────┼──────┼──────┤
│ home       VM 100  │ ■  │ ■  │ ■  │ ■  │ ■  │ ■  │ ■  │ 04:56  │ 2    │ Sun  │
│ media      VM 110  │ ■  │ ■  │ ✕  │ ■  │ ■  │ ■  │ ■  │ 04:56  │ 2    │ Sun  │
│ photos     VM 120  │ ■  │ ■  │ ■  │ ■  │ ■  │ ■  │ ■  │ 04:56  │ 2    │ Sun  │
│ status     CT 150  │ ■  │ ■  │ ■  │ ■  │ ·  │ ·  │ ·  │ 3 d    │ 1    │ —  ▲ │
│ dns-standby CT 141 │ ·  │ ·  │ ·  │ ·  │ ·  │ ·  │ ·  │ never  │ 0    │ —  ▲ │
├────────────────────┴────┴────┴────┴────┴────┴────┴────┴────────┴──────┴──────┤
│ ■ backed up   ✕ the run failed for it   · none                               │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **The grid**, one row for each guest, host or folder that has a backup or should
   `now` `tie`, and one column for each day. A cell says whether a backup of it was
   made that day, failed, or is missing. The rows with none lately come first.
2. **For each row**: the newest backup's age; how many copies there are and where
   (the backup server, the offsite copy) `now` `tie`; when it was last verified
   `now`.
3. **Runs**: today's list of backup runs, each with its start, length, how it went and
   what it made `now`.
4. **Folders**: the same grid for folders, when a source backs folders up `new`
   (such as Backrest, which can't be read today).

A guest is in the grid as soon as Proxmox VE lists it, so a guest with no backup
shows as an empty row. That is the point of the grid. A guest the owner never wants
backed up can be marked so `memory`, and leaves the grid.

**Controls** Back a guest up now `control` (Proxmox VE). Verify a backup now `control`
(Proxmox Backup Server).

**On a phone** the grid shows the last 3 days and the newest backup; the rest of the
row opens with a tap.

### Backup run close-up

**Address** `#backuprun/Proxmox/UPID:…` · start, end, length, how it went, each guest
in it with its size and result, the store it wrote to, the job that started it, and
its log's last lines `more`.

### Backup close-up

**Address** `#backup/PBS/main/vm/110` · the guest's copies, newest first, with size,
when, verified, protected, and where; the guest it is of `tie`.

## Sync

**Address** `/storage/sync` · **To** each folder's and peer's close-up

**Answers** Is every synced folder the same everywhere, and is every machine
connected?

### Holds

1. **Folders** `now`: name; state (in step, syncing, out of step, error); files out of
   step; last scan; which peers share it.
2. **Peers** `more`: name; connected or since when not; last seen; traffic.

**Controls** Scan a folder now; pause or resume a folder or peer `control`
(Syncthing).

### Sync folder close-up

**Address** `#folder/Syncthing/photos` · its facts, the files out of step and why
`more`, its peers, its events.
