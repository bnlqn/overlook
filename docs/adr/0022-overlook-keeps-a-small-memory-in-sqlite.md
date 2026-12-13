---
status: accepted
---

# Overlook keeps a small memory, in SQLite

Overlook keeps a memory of its own, in one SQLite file, `overlook.db`, in the config's folder or where `memory: path:` says, written with `modernc.org/sqlite`, which is SQLite in pure Go. It holds only what no source keeps: each client seen, with when it was first and last seen, the addresses it held and when, and the hours it was online; the owner's own facts set on the page (ADR 0028); the record of every control asked for (ADR 0021); hourly readings where a source keeps none, such as a client's traffic or a store's room; and problems, notices and Overlook's own findings past what the check engine keeps (ADR 0027). How long each is kept is a setting, `memory: keep:`, by 90 days for clients, the record, problems and notices, and 30 days for readings; the owner's facts are kept until the owner removes them. To see clients come and go, Overlook reads the sources that give clients every 5 minutes, whether anyone looks or not; every other source is read as today, only when the snapshot is older than 30 seconds and the page or an agent asks. An open close-up asks its own thing's sources every 5 seconds for the facts they give live, such as a client's throughput or a container's processor, and only while it stays open. With nowhere to write, Overlook starts as today and the page says which parts need the memory. This replaces ADR 0004, and amends ADR 0003: Overlook has two dependencies.

Decided on 10 December 2026, as the first step of the second road of the plan in `docs/screens/`. It was proposed on 8 December 2026, when the owner asked to see everything that touches the network, and a client that came and went while nobody looked left no trace: no first seen, no new client, no hours online, and no record of what Overlook itself changed. It was gone through decision by decision with the maintainer (`docs/screens/decisions.md`, D2 and D14), who chose SQLite over files and a setting over fixed retention.

Amended on 10 December 2026, as Settings was built: the memory also holds the owner's settings, so far the switch for lookups (Settings › Lookups, ADR 0025), which is off until the owner turns it on, signed in, and kept until they change it. Every change goes in the record, with no more than that it was made. The file's version is 4.

## Considered options

- **Nothing, as today (ADR 0004).** The runner-up for the page: "Since you looked" can come from the browser comparing snapshots. Rejected: a new client, a person's hours at home, a store's room over a month and the record of controls need something kept, and only Overlook can keep them.
- **Files of JSON lines, one a day, deleted after their retention.** No dependency at all. Rejected by the maintainer: which client held an address at a given time, and a client's hours across days, would mean an index written by hand, and a crash halfway through a write would leave a broken line.
- **bbolt.** One small module. Rejected: a key-value store, so every question the screens ask would be a query written by hand.
- **SQLite through cgo.** Rejected: cgo ends the one static binary and makes building for a Raspberry Pi harder (ADR 0003).
- **A full store of readings, by the minute, kept as long as the disk allows.** Rejected: the sources that keep readings already keep them, and Overlook would become a time-series store beside them.
- **Fixed retention.** Rejected by the maintainer: homelabs differ in disk and in what they want to look back on. The defaults keep the file small.
- **Reading every source on a timer.** Rejected: only clients come and go unseen. Everything else is still there, or kept by its source, when the owner looks.

## Consequences

- Overlook needs a folder it can write to, beside its config or at `memory: path:`. Deleting the container still loses nothing; deleting `overlook.db` loses the history and the owner's facts set on the page, but not the sources, which stay in the config (ADR 0028). The README says how to back it up.
- An Overlook nobody looks at now reads its client sources every 5 minutes. The README says so where it said that an idle Overlook sends nothing.
- The file carries its version. A release that changes it moves the file on at start, after copying it beside itself, and a test reads every version that has shipped. Version 2 added the readings and the record of controls together; neither had shipped in a release before.
- `modernc.org/sqlite` brings modules of its own, among them `modernc.org/libc`, a larger supply chain than the YAML parser; Dependabot watches them as it does the rest. AGENTS.md and CONTRIBUTING.md say two dependencies.
- The binary and the image grow by a few megabytes.
- Where the memory has a fact a source didn't answer with, the page shows it as last read, greyed, with the time.
- The demo's three homelabs get an invented memory in `testdata/`, so that new clients, presence and 30-day charts can be looked at.
- "Can Overlook chart this over a month?" is answered yes where it reads the fact hourly, for as long as `memory: keep:` says.
- Once this is decided, ADR 0004's status says that this one replaces it, and ADR 0003's that this one amends it.
