---
status: accepted
---

# Overlook's own findings are checks the check engine runs

What Overlook finds that no check engine sees is offered to the check engine as checks it can run, so that it alerts on them as on everything else, and Overlook still sends no alert of its own. Four addresses answer a GET, each with 200 while all is well and 503 while it isn't, and each takes its threshold in the address. `/checks/sources` fails while a source doesn't answer, or one named with `?source=Proxmox`. `/checks/new-clients` fails while a client is new, first seen within seven days, after its source's first read, and not marked known, on any segment or the one named with `?segment=IoT`. `/checks/notices/<area>` fails while a source says something in that area is wrong, such as an exited container or a failed backup run. `/checks/room?days=14` fails while a store will be full within that many days, at the rate the memory has seen it fill (ADR 0022). Each names what it found while reading is open, and gives only counts while reading needs the owner signed in (ADR 0023). The owner adds them to Gatus, Uptime Kuma or any engine like any check, and they come back to the page as checks, with problems and stretches like any other. This amends ADR 0001: Overlook now answers checks, though it still never runs one.

Decided on 10 December 2026, as the last step of the plan's second road. It was proposed on 8 December 2026, for the plan in `docs/screens/`, since with a memory Overlook finds things no engine sees: a new client, a notice, a store filling up. The maintainer left which findings to research (`docs/screens/decisions.md`, D7). Built so far: the four addresses, each answering as above; a new client is any one first seen within seven days, since the owner can't yet mark one known; and `/checks/room` says it can't answer and fails, since the memory keeps no reading of how full a store is yet. The counts-only answer waits for `access: reading:` (ADR 0023). Amended on 13 December 2026, when 0.10.0-rc.1 was tried on a real homelab: a fresh memory called every client new for its first week, so the finding would have failed for seven days; a client there at its source's first read is no longer new.

## Considered options

- **Findings on the page only.** Rejected: a new client on the IoT segment at night is worth an alert, and the owner would only learn of it on looking.
- **Overlook sending pushes itself**, through ntfy, Gotify or a web push. Rejected: a second way to alert, which could disagree with the engine, and settings for each.
- **A finding for certificates about to expire.** Rejected: every check engine checks a certificate's expiry already, and a certificate to renew is already a chore.
- **One address for every finding.** Rejected: an owner alerted on a new client wants different hours, and a different threshold, from one alerted on a full store.
- **Findings with their thresholds in the config.** Rejected: the engine's check is where the owner sets how often and how many failures alert, so the threshold sits beside it, in the address.

## Consequences

- Overlook answers four more addresses. They stay open, with counts only, when reading needs the owner signed in, so that an engine can run them without a key.
- An engine that runs these checks reads Overlook every time it runs them, so an Overlook nobody looks at is read on the engine's schedule too.
- `/checks/sources` and `/checks/notices/` need no memory. `/checks/new-clients` and `/checks/room` do, and while it is off they answer 503 and say why, so that a missing memory never passes in silence.
- A finding's words come from the page's table, in the language of the `Accept-Language` the engine sends, else English.
- The README lists the four addresses where it explains the check engines, with a Gatus endpoint and an Uptime Kuma monitor for each.
- Once this is decided, ADR 0001's status says that this one amends it.
