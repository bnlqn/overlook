---
status: accepted
---

# Each area is laid out by kinds of thing, and there are five areas

Every fact an adapter gives is typed into a thing of one kind, such as a client, a device, a port, a Wi-Fi, a segment, a resolver, a route, a certificate, a peer, a host, a guest, a store, a disk, a backup run, a backup or a play. Each kind is built by one module in `internal/snapshot`, as stores and backup runs already are (ADR 0016) and hosts and guests will be (ADR 0019 (hosts and guests)). Each area's page becomes fixed screens: an overview of the area, then one screen for each kind of thing it holds, such as Network › Clients or Storage › Disks, each a list of every source's things of that kind in one shape. A screen nothing fills is left out. What only one adapter has goes in its thing's close-up, under From each source, and `snapshot.Section` shrinks to that. There are five areas, always the same: Servers, Network, Storage, Apps and Security. Security holds what reaches in from outside and what tries to: the ways in (routes, port forwards and tunnels), certificates, firewall blocks, bans and failed sign-ins; it also shows the new clients, which Network holds. A check goes there as it goes in any area, when its group is named Security or the config's `areas:` sends that group there. Virtual machines, LXC containers and Docker containers are all guests, in one list with a filter for each, opening one shape of close-up. A viewer may choose things that move nothing, and the browser keeps them: the apps pinned in the sidebar, the columns a list shows, roomy or compact rows, the range charts open at, and the snapshot last seen, for "Since you looked". This amends ADR 0001, ADR 0012 and ADR 0016.

Proposed on 8 December 2026, for the plan in `docs/screens/`, when a look at the demo's three homelabs found the page saying everything at once, in sections that follow adapters rather than questions: certificates listed once for each proxy, each resolver repeating its four sections, and every row a line of text with nowhere to go. Gone through decision by decision with the maintainer (`docs/screens/decisions.md`, D4 and D10), who added Security as a fifth area and chose one list of guests. Decided on 10 December 2026, when the lists and close-ups of each kind had been built, the last of them with Security as the fifth area: the ways in and the certificates came into it from Network, certificates became one list, and the sidebar lists the five areas, leaving out one with nothing in it.

## Considered options

- **Sections as today, each adapter adding its own.** Rejected: two sources' certificates in two lists, and a question such as "is any certificate about to expire?" answered by reading both.
- **Screens the owner arranges.** Rejected again, for ADR 0001's reasons: the shape is the opinion that makes the page worth having.
- **Four areas, with Security as a screen of Network.** The runner-up: it adds no area. Rejected by the maintainer: what reaches in from outside crosses every area, a route to an app, a port forward to a host, a ban at the gateway, and an owner looks for it on its own.
- **Ways in left in Network, and Security only for threats.** Rejected: the first question about security is what is open, and the threats only make sense beside it.
- **Two lists of guests, one for virtual machines and LXC containers and one for Docker containers.** Rejected by the maintainer: one word, one close-up and one list with a filter answers "what runs here?" in one place, and Proxmox VE already calls both a VM and an LXC container guests.
- **Columns, density and pins kept in the config.** Rejected: they are a viewer's taste, not the homelab's facts, and the config says what is read, never how it is shown.

## Consequences

- The largest change to Overlook so far, done kind by kind, each in its own pull request, with the page working throughout. Each kind's words go in a table of its own in `web/i18n/en/`, as `store.json` does.
- `snapshot.Areas` gains `security`, and so the page, `areas:`, MCP's area tool and the demo learn a fifth area. An area with nothing in it isn't shown, as today, so a homelab with nothing for Security sees four.
- Nginx Proxy Manager's and Traefik's routes and certificates move from Network to Security. A route keeps its place in an app's chain.
- Docker's containers become guests of the host Docker runs on, and Servers loses its Containers screen. A stack stays a kind of its own, of guests started together.
- `adaptertest` checks that an adapter types its facts into things, and that a row only it gives goes in From each source.
- "Can I move this?" is still answered no. "Can I hide this column?" is answered yes, in that browser only.
- Once this is decided, the statuses of ADR 0001, ADR 0012 and ADR 0016 say that this one amends them.
