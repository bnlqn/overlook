---
status: accepted
---

# Sources stay in the config, and the owner's facts in the memory

The config keeps what Overlook reads and what it may change: every source with its address, the keys in `.env`, the grants of controls (ADR 0021), `access:` (ADR 0023) and `memory:` (ADR 0022). Overlook still never writes it. The owner's own facts about things, set on the page, live in the memory: a client's name, known or not, which person it belongs to, the people themselves, the ties the owner confirmed (ADR 0025), and the things not to watch or not to back up. The config's `things:` (ADR 0018 (ties)) still says the same facts, and where the two disagree, the config wins: a fact the config gives shows on the page with a word saying so, and can't be changed there. On request the page hands back the memory's facts as YAML for `things:`, so that an owner can keep them in git with the rest. This amends ADR 0014: the config is still written by hand or by the setup page, but no longer holds everything the owner says.

Proposed on 8 December 2026, for the plan in `docs/screens/`, since naming forty clients one restart at a time is not something an owner does, while sources, keys and grants are what an owner wants in a file they can read and keep. Gone through decision by decision with the maintainer (`docs/screens/decisions.md`, D8). It is decided when it is built, in the plan's second road. Decided on 10 December 2026, as the plan's second road built its names, people and ties. The memory keeps a fact as a thing's address and the fact: a name, that a client is known, the person it belongs to, the check that watches it, the thing it is the same machine as, and a pair the owner said is not the same. A named client is known (CONTEXT.md). The config's `things:` says the same facts in the same words, and a fact it gives shows with its origin and is refused by the page with a 409. `/things.yaml` hands the memory's facts back as that YAML, and the config takes it as it is. Setting a fact is a POST that only Overlook's own page may make, and only with the owner signed in and the page's token, as a control is. With no password set, Overlook accepts no fact at all: the POST answers 403, in the request's language, and the page gives the YAML to copy into the config's `things:` in place of the buttons, with a line saying why. Reading and `/things.yaml` stay. The reason is DNS rebinding: after a website's name is pointed at Overlook's address, its requests carry an `Origin` equal to the `Host`, so the Origin check alone stops nothing, and no password means no sign-in to lean on. Decided on 10 December 2026, as the maintainer's rule is to be conservative on security. Not built yet: the things not to watch or not to back up, an app's accounts as a person's, and, without a memory, a screen that builds the YAML to paste. The suggestions are in ADR 0025.

## Considered options

- **Everything in the config, as today.** Rejected: every name, person and tie would be a line of YAML, pasted from the page, then a restart.
- **Overlook writing the config.** Rejected again, for ADR 0014's reason: a page that can change a source's address can send that source's key anywhere.
- **Everything in the memory, sources too.** Rejected: keys would sit in a database rather than `.env`, and a homelab's sources could no longer be read, shared or kept in git.
- **The memory winning over the config.** Rejected: a fact in a file the owner keeps in git would be quietly overruled by a click.

## Consequences

- Two places say ties. The page says which a tie comes from, and Settings › Ties lists both.
- An owner with no password sets no name, person or tie on the page, and writes `things:` by hand, from the YAML the page gives; a password is what turns the buttons on.
- Deleting `overlook.db` loses the names and ties set on the page, but not those in `things:`. The hand-back is the way to keep them.
- A source renamed in the config breaks the memory's facts under it, as it breaks addresses (ADR 0018 (ties)). The page lists the facts whose things no source gives any more, to remove or move.
- Once this is decided, ADR 0014's status says that this one amends it.
