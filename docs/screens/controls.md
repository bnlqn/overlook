# Controls

Everything here follows D1, recorded as ADR 0021: Overlook may change things, from a
fixed list, once the owner grants each source, and only for the owner signed in
(ADR 0023). Until the controls are built, and wherever a control isn't granted, every
control in this plan is a link into the source, at the exact place where it is
done. Tags are explained in
[README.md](README.md#3-how-to-read-this-plan).

## What a control is

A control is one change the owner asks Overlook to make in a source, such as
restarting a container. Each adapter declares its controls in one list in its code,
as ADR 0011's adapters declare their reads. For each control the list gives:

- the method and path it sends, under the source's own address (ADR 0013);
- its level ([below](#levels));
- the thing it acts on, by kind;
- how Overlook checks afterwards that it happened, by reading the source again;
- whether it can be undone, and how.

`internal/fetch` refuses any request that isn't a read, a login (ADR 0009) or a
declared control. Its test checks each control's path against the list, as ADR
0011's test does for reads.

**Never, from any source, whatever it allows:** delete anything (a container, an
image, a volume, a VM, a backup, a client's history); prune; wipe; reset to factory;
change a source's settings, such as firewall rules, DNS records, a proxy's targets
or a backup job; run a command inside a machine; change a password or a key; move
data. Those are always "Do it in <source> ↗".

## Levels

| Level | What it does | Asks | Example |
| --- | --- | --- | --- |
| **Gentle** | changes nothing anyone using the homelab would notice, or undoes itself | nothing; done at once, with an Undo for 10 s where there is one | pause blocking for 10 minutes; approve a request; mark a chore done; scan a folder |
| **Disruptive** | interrupts something for a moment | one confirmation that shows its reach | restart a container; reconnect a client; restart an access point |
| **Stopping** | stops something until someone starts it again | a confirmation that shows its reach, and the thing's name typed; signing in again after 12 hours | shut down a guest; reboot a host; block a client; turn a port off |

Overlook's own changes, such as naming a client, marking it known or tying two
things, change only Overlook (`memory`). They need no grant and no confirmation.

## How a control is asked for

```
┌──────────────────────────────────────────────────────────────┐
│ Restart jellyfin?                                            │
│                                                              │
│ Docker on media restarts the container. It is usually back   │
│ in under 20 seconds.                                         │
│                                                              │
│ WHAT IT WILL TOUCH                                           │
│ ▣ Films (app) · 2 people playing now: Noor, Kim              │
│ ⇄ films@docker (route)                                       │
│                                                              │
│                         [ Cancel ]   [ Restart jellyfin ]    │
└──────────────────────────────────────────────────────────────┘
```

1. **Where**: on the close-up of the thing it changes, in its head. Many at once, from
   a list's selected rows, only for gentle and disruptive controls. From ⌘K, with its
   words typed.
2. **Asking**: by its level. The confirmation says, in plain words, what the source
   will do, and how long it usually takes.

### What it will touch

3. **The reach**: the things tied to it the other way, followed out to the people
   using them now `tie`. It is drawn from ties, never guessed, and when ties are
   missing it says "Overlook doesn't know what else depends on this".
4. **Running**: a band under the top bar, "Restarting jellyfin", which stays until it
   ends, on any screen. Controls on that thing are greyed meanwhile.
5. **The result**: Overlook reads the source again, and says what the source says
   now. "jellyfin is running again, after 14 s", or "jellyfin exited again (1) after
   3 s", with a link to its log. The answer to the request alone is never taken as
   proof.
6. **The record** `memory`: who, when, what, which thing, how it ended, and the state
   after. It shows on the Timeline under Controls, on the thing's Timeline, and in
   Settings › The record.

## Who may

- **A grant for each source** in the config, by level or one by one, such as
  `control: [restart, start, stop]` on a Docker source. With no grant, the source's
  controls show as links into it (ADR 0021).
- **A key that can write**, given separately from the one that reads, where the
  source allows it, so that reading keeps working with a key that can only read.
- **The owner, signed in**, through their proxy's header or Overlook's own password
  (ADR 0023). There is one owner and no roles (D9). Reading may stay open, as today;
  controls never are.
- **Never an agent through MCP** (D12, ADR 0021).
- **Never a website the owner visits**: every control is a POST carrying a token tied
  to the session, and refused from any other `Origin`, as `/setup` and `/mcp` refuse
  today.

## What the frame holds

Built with ADR 0021: the fixed list (`fetch.Control`, sent only through
`Source.Do`), a grant as `control:` in a source's config, the key that writes
(`Source.Write`), the confirmation by level, the band while it runs, the check
afterwards, the toast with Undo for ten seconds where the control has an undo
that is gentle, rows selected for gentle and disruptive controls, and the record
(on the Timeline under Controls). Docker declares the first, restart, which
asks for the proxy to let restarts through, and Seerr declares approve, which
stands on each request waiting as a chore on the Chores screen. Proxmox VE declares start and shut
down, with a token of its own that holds only VM.PowerMgmt (`write_token`); a
path that holds more than the thing's identifier, such as a guest's node and
kind, is found by reading the source (`Control.Where`). UniFi declares block,
unblock and reconnect for a client, and AdGuard Home and Pi-hole declare pause
(10 minutes, which ends by itself) and its undo, resume; the other lengths, 1
and 60 minutes, and the rest of the table, come with the controls ticket of
their source, after this table. A control may carry a fixed JSON body, and a
source that logs in is sent its session (ADR 0021, amended).

A chore marked done in a to-do list (the iCalendar row below) is not built:
CalDAV changes a to-do by sending the whole of its resource back, which no fixed
method and path can say, so it stays done in the list (ADR 0010).

`control:` takes a control's ID or a level, `gentle`, `disruptive` or `stopping`,
each in a list, as `control: [gentle, restart]`.

## Every control, by source

| Source | Control | Level | Undo | Sits on |
| --- | --- | --- | --- | --- |
| **Docker**, Portainer | restart | disruptive | — | guest, stack, app |
| | start | gentle | stop | Docker guest |
| | stop | stopping | start | Docker guest |
| | update to the newer image (pull, recreate) | disruptive | update back, by its tag | Docker guest, stack, Chores |
| | its log, read live | (a read, `more`) | | Docker guest |
| **Proxmox VE** | start | gentle | shut down | guest |
| | shut down | stopping | start | guest |
| | reboot | disruptive | — | guest |
| | stop, forced | stopping | start | guest (under ⋯) |
| | take a Proxmox snapshot | gentle | delete it in Proxmox VE ↗ | guest |
| | back up now | gentle | — | guest, Backups |
| | reboot, shut down a host | stopping | — | host |
| **UniFi** | block, unblock a client | stopping, gentle | the other | client, person |
| | reconnect a client | disruptive | — | client |
| | pause a client's internet for an hour | stopping, ends by itself | resume | client, person |
| | name a client, fix its address | gentle | rename, unfix | client |
| | restart a device | disruptive | — | device |
| | locate a device (blink) | gentle | stop | device |
| | upgrade a device's firmware | disruptive | — | device, Chores |
| | adopt a device | gentle | — | Chores |
| | turn PoE off and on on a port | disruptive | — | port |
| | turn a port off | stopping | turn it on | port |
| | turn a Wi-Fi off, on | stopping, gentle | the other | Wi-Fi |
| | run a speed test | gentle | — | Internet |
| **AdGuard Home** | pause blocking for 1, 10 or 60 minutes | gentle, ends by itself | resume | DNS, resolver |
| | block, allow a domain | gentle | remove the rule | domain |
| | pause or hold filtering for a client | gentle | the other | client |
| | refresh the lists | gentle | — | resolver |
| **Pi-hole** | pause blocking for a while | gentle, ends by itself | resume | DNS, resolver |
| | block, allow a domain | gentle | remove it | domain |
| **Nginx Proxy Manager** | turn a route off, on | stopping, gentle | the other | route |
| | renew a certificate | gentle | — | certificate, Chores |
| **Traefik** | none: its routes come from files and labels | | | |
| **Seerr** | approve a request (built), decline it | gentle | in Seerr ↗ | request, Chores |
| **Radarr**, Sonarr | search again for a film, a show | gentle | — | Downloads |
| **Prowlarr** | test the indexers | gentle | — | Downloads |
| **qBittorrent**, Qui | pause, resume a torrent | gentle | the other | download |
| | alternative speed limits on, off | gentle | the other | Downloads |
| **Jellyfin**, Emby | stop a play, with a message | disruptive | — | play |
| | scan the library | gentle | — | app |
| **Tautulli** | stop a play (`terminate_session`, added to ADR 0011's list) | disruptive | — | play |
| **Immich** | start, pause a job | gentle | the other | app |
| **Home Assistant** | install an update waiting | disruptive | — | Chores |
| **Syncthing** | scan a folder | gentle | — | folder |
| | pause, resume a folder or peer | stopping, gentle | the other | folder, peer |
| **Proxmox Backup Server** | verify a backup now | gentle | — | backup, Backups |
| **GitHub**, Gitea, Forgejo | merge an update waiting | disruptive (it may deploy) | revert, in the forge ↗ | Chores |
| | run a failed workflow again | gentle | — | tool |
| **iCalendar to-do list** (CalDAV) | mark a chore done | gentle | mark it not done | Chores |
| **Alertmanager** | silence a check for 15, 60 minutes | gentle, ends by itself | expire it | check, problem, host |
| **CrowdSec** `new` | unban an address | gentle | ban again, in CrowdSec ↗ | Security |
| **Overlook itself** | read a source again now | gentle | | source |
| | wake a host (Wake-on-LAN): waits for a decision of its own (ADR 0026) | | | host, client |
| **NUT**, Gatus, Uptime Kuma, Grafana, Prometheus, Checkmate, Beszel | none | | | |

Some of these need more than the source's API gives today: each one is checked
against the source's API when its adapter's controls are written, and left out if it
can't be done with one request under the source's address.
