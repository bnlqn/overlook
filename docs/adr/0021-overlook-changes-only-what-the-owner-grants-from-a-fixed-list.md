---
status: accepted
---

# Overlook changes only what the owner grants, from a fixed list

An adapter may declare controls: changes it can make in its source, such as restarting a container, shutting down a guest or pausing a resolver's blocking for ten minutes. Each is written in a fixed list beside the adapter, with the method and path it sends, its level (gentle, disruptive or stopping), how Overlook checks afterwards that it happened, and how it is undone where it can be. Nothing outside the list can be sent: the client an adapter gets refuses any method and path the list doesn't hold, as it refuses every write today, and a test holds each list to what its adapter sends. Every control is off until the owner grants it, for each source, by level or one by one, in the config. Only the owner, signed in (ADR 0023), can ask for one, on the page, after a confirmation that names what it will touch; and every control asked for, refused, done or failed goes in the record (ADR 0022). Some changes are never on any list: deleting anything, changing a source's settings, running a command inside a machine, or touching a key or a password. Agents never take a control: MCP stays read-only (ADR 0015). This amends ADR 0001, ADR 0009, ADR 0011 and ADR 0013: Overlook still only reads, until its owner grants it something to change.

Decided on 10 December 2026, as the frame of the plan's third road was built. It was proposed on 8 December 2026, for the plan in `docs/screens/`, when the owner asked for one place to see and run the homelab from, and every row on the page ended in a link out. Gone through decision by decision with the maintainer (`docs/screens/decisions.md`, D1 and D12).

Amended on 10 December 2026, as Proxmox VE's controls were built: a path may hold `{thing}` once, and a control may also say how to find what it stands for, `Where`, which reads the source (a read, as any) for the parts of the path a thing's identifier alone can't give, such as a Proxmox VE guest's node and kind, each part escaped as the identifier is. Nothing else about the request changes: the method and the path template are the list's, a part that can't be found sends nothing, and a control may also name the time it is given to show its change (`Within`), where thirty seconds is too short for a guest to shut down.

Amended on 10 December 2026, as the first controls of UniFi, AdGuard Home and Pi-hole were built: none of their changes is a method and a path alone. UniFi's command for a client, AdGuard Home's pause and Pi-hole's both take a JSON body, and Pi-hole takes nothing without the session its login gives. So a control may carry a fixed `Body`, written in the list as the path is, which holds `{thing}` once at most, in a JSON string, escaped; a list is held to what its adapter sends, body included. And `Source.Do` sends a source's session, as a read does, and logs in again once if the source refuses it, which changes nothing since a refused request did nothing. A body is never built from anything the source or the page says but the thing's identifier, and a login is still the one POST ADR 0009 allows. The options below stand.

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
- The statuses of ADR 0001, ADR 0009, ADR 0011 and ADR 0013 say that this one amends them. ADR 0001's promise is now "Overlook only reads, until its owner grants it something to change": the guard in `internal/fetch` still refuses every request that is not a read, a login or a control, and a control only reaches it through `Source.Do`, which sends the one method and path the source's own list holds, with the key that can write, under the source's address (ADR 0013).

## How the frame is built

- **The list** is `fetch.Control` in the source's `Controls`: an ID, a level, a method (POST, PUT or PATCH, never a DELETE), a path under the source's address that may hold `{thing}` once, escaped, the kind of thing it acts on, the control that undoes it, and `Check`, which reads the source again. A list with no `Check` is refused when the source is checked. `adaptertest.Controls` holds each list to what its adapter sends, and a control needs its words in the adapter's `web/i18n/en/<adapter>.json`: `<adapter>.control.<id>.` with `pill`, `signin`, `title`, `about`, `verb` and `running`, and the sentence its `Check` says.
- **A grant** is `control:` in a source's config, a list of control IDs and levels (`gentle`, `disruptive`, `stopping`), whatever is named; an ID or level the source has no control for stops Overlook at start. An adapter that declares controls has a field of type `control.Grant` tagged `control` in its config and gives `snapshot.Adapter.Source`.
- **A key that can write** is `Source.Write`, sent with a control in place of the key that reads. An adapter whose one key does both sets it to its read key, which says in code that the list and the grant are the only fence; where the config has a second key and the owner gives none, nothing is offered. The config's name for that second key is the adapter's own, written with its first control.
- **Offered** is granted, with a key that can write, and with somewhere to record it: with no memory (ADR 0022), no control is offered, since one that can't be recorded isn't taken.
- **Asked for** is `POST /control`, from the owner signed in, with the `Origin` of Overlook's own page and the token of that session, which `GET /controls` gives only to a signed-in owner. The server insists on the confirmation whatever the page did: a disruptive control must be confirmed and a stopping one must have the thing's name typed, or it is refused and recorded. One control runs on a thing at a time.
- **Checked** is the source read again every two seconds for thirty, until its `Check` says the change happened; the answer to the request is never taken as proof, and a control that doesn't show fails, in words.
- **The record** is a table of the memory: who, which source, which control and level, which thing, when, how it ended (asked, refused, done or failed), what the source said afterwards and how long it took, kept as long as the memory keeps clients. Sign-ins and wrong passwords go in it too (ADR 0023). A control still asked for when Overlook stopped is failed at the next start. The Timeline shows the last week of it as Controls.
- **A grant needs a way to sign in**: until `access:` is built (ADR 0023), a config that grants anything without `OVERLOOK_PASSWORD_HASH` is refused at start.

## Threat model

- **A website the owner visits** can't ask for a control: the request needs the `Origin` of Overlook's own page, which a browser sets and a page can't forge, and the token of the owner's session, which it can't read (a cross-origin read of `/controls` is refused by the browser, and the cookie is `SameSite=Strict`). A website that points its own name at Overlook's address (DNS rebinding) has no cookie for that name, so it is never signed in and never gets a token.
- **Someone on the network** who isn't the owner can read what Overlook shows, as before, but can't ask for anything: no cookie, no token. The password is compared in constant time, and the token and the session's signature are too.
- **A source's answer** can't widen what is sent: a thing's identifier goes into the path escaped, so it can't leave it, and the request is exactly the list's method and path. A source that redirects a control is not followed.
- **A page or an extension that runs as the owner** can ask for anything granted, which is what a grant is; the confirmation shows the reach and a stopping control asks for the name, so that a slip is not a stop.
- **What the record keeps** holds names the owner's sources gave, never a key, a header, an address of a source or a password; an error a source causes is shortened as every other (ADR 0001).
- **Not defended**: an owner whose session is stolen from their browser (the cookie is `HttpOnly`, lasts 12 hours and is lost at a restart, since the key lives as long as the process), and a key that can do more than the list, which is why the README says so for each source whose key is a full admin key.
