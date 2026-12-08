---
status: proposed
---

# Overlook changes only what the owner grants, from a fixed list

An adapter may declare controls: changes it can make in its source, such as restarting a container, shutting down a guest or pausing a resolver's blocking for ten minutes. Each is written in a fixed list beside the adapter, with the method and path it sends, its level (gentle, disruptive or stopping), how Overlook checks afterwards that it happened, and how it is undone where it can be. Nothing outside the list can be sent: the client an adapter gets refuses any method and path the list doesn't hold, as it refuses every write today, and a test holds each list to what its adapter sends. Every control is off until the owner grants it, for each source, by level or one by one, in the config. Only the owner, signed in (ADR 0023), can ask for one, on the page, after a confirmation that names what it will touch; and every control asked for, refused, done or failed goes in the record (ADR 0022). Some changes are never on any list: deleting anything, changing a source's settings, running a command inside a machine, or touching a key or a password. Agents never take a control: MCP stays read-only (ADR 0015). This amends ADR 0001, ADR 0009, ADR 0011 and ADR 0013: Overlook still only reads, until its owner grants it something to change.

Proposed on 8 December 2026, for the plan in `docs/screens/`, when the owner asked for one place to see and run the homelab from, and every row on the page ended in a link out. Gone through decision by decision with the maintainer (`docs/screens/decisions.md`, D1 and D12). It is decided when it is built, as the third road of that plan.

## Considered options

- **Never, as today.** The runner-up: it keeps the README's first promise whole. Rejected: every control becomes a link to the place in the source where it is done, and the owner leaves the page for each one, which is what made it feel like a list of links.
- **Whatever each source's API allows.** Rejected: a key that can do anything would be one click from doing it, with no list a pull request has to show.
- **Controls on by default once an adapter declares them.** Rejected: an upgrade would hand an owner's Overlook powers they never chose. A config with no grants behaves exactly as today.
- **Agents asking for a control, the owner confirming on the page.** Rejected: an agent that reads is a help; one that acts needs the owner's confirmation every time, and that is the page itself.
- **Commands run inside a machine, such as a shell on a guest.** Rejected: no list can say what a command will touch.

## Consequences

- The README's first promise becomes "it changes only what you grant, from a list, and records it", and the README says first that a config with no grants changes nothing.
- An adapter's controls are a design discussion, as a read that writes is (ADR 0011): each one is reviewed with its method, its path and what it touches, and `adaptertest` checks the list.
- Where a source offers a key that can only read, reading keeps it, and a second key for writing goes beside it in `.env`. Where it doesn't (Radarr's and AdGuard Home's keys are full admin keys), the grant and the list are the only fence, and the README says so for that source.
- A control is a POST to Overlook, which needs the owner signed in, a token against forged requests and the `Origin` check MCP already makes.
- The page shows a control's result only once its check afterwards passes, and says plainly when it didn't.
- The list of controls by source is `docs/screens/controls.md`, and grows with each adapter.
- Once this is decided, the statuses of ADR 0001, ADR 0009, ADR 0011 and ADR 0013 say that this one amends them.
