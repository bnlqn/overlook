---
status: accepted
---

# An identifier two sources share ties their things, and nothing else is guessed

Beyond what a source or the config says (ADR 0018), two things are tied when two sources give the same identifier for them, by one rule: an identifier ties only while it names exactly one thing on each side. When it names more than one, nothing is tied, and the page says so. Four identifiers count. A network card's MAC address, which UniFi gives for a client and Proxmox VE for a guest's card, ties the client to the guest; one MAC on two clients ties neither, and is a notice. An address, which a resolver gives for its lookups, goes to the client that held it at that moment, from the addresses the memory keeps for each client (ADR 0022); a day's count goes to a client only if it held the address all day. A label that names something outright ties it: Compose's project label gives a container's stack, and a Traefik router `<name>@docker` ties to the one container whose labels declare `traefik.http.routers.<name>`. A guest's VMID ties it to a backup server's backups only within a datastore and namespace whose writer is known: the Proxmox VE storage entry that points at that datastore and namespace, with the backup server's certificate fingerprint matching the one Overlook sees, or else the config. Anything else that might match, a name or an address that looks alike, is only suggested, on Settings › Ties, with why, and drawn as a tie only once the owner confirms it (ADR 0028). This amends ADR 0018, under which nothing is matched by identifier either.

Proposed on 8 December 2026, for the plan in `docs/screens/`, since one thing scattered across five areas, such as the photos as a check, a container, a route, a store and a backup, was the page's sixth fault, and most of what would tie them is an identifier two sources already give. The maintainer left which identifiers to research (`docs/screens/decisions.md`, D5); what UniFi, Proxmox VE, Proxmox Backup Server and Traefik each give was read in their documentation. It is decided when it is built, in the plan's first road, and its uses of the memory in its second. Decided on 10 December 2026, as the plan's second road built Settings › Ties: the one thing built so far is the suggestion, since no source gives a MAC or an address for a host or a guest yet. Things of one name in two sources are suggested as one machine, on Settings › Ties, and tied only when the owner confirms it (ADR 0028); a pair refused is not asked again. The ties by an identifier a source gives, and the lookups by the address a client held, follow as their sources give them, and are built under this decision.

## Considered options

- **Only what a source or the config says, as ADR 0018 has it.** The runner-up: nothing can tie wrongly. Rejected: a homelab with forty clients and a dozen guests would need a line of YAML for each, and a resolver's lookups would never reach a name.
- **Matching names and addresses freely.** Rejected: names repeat and addresses change hands, and one wrong tie draws one machine's readings on another, which is a fact invented.
- **The address a client holds now, for every lookup.** Rejected: a lookup made yesterday from an address another client holds today would be pinned on the wrong client. Without the memory, only today's lookups are tied, and only while the address hasn't changed hands, which the close-up says.
- **Traefik's default rule, a router named after its container.** Rejected as a tie, kept as a suggestion: a default rule says nothing about which container is meant.
- **A VMID wherever a backup server keeps it.** Rejected: two clusters writing to one datastore repeat VMIDs, and one guest's backups would show as another's.

## Consequences

- A tie carries where it came from: a source, the config, a shared identifier, or the owner's confirmation. The close-up says which.
- Phones that use a private MAC address for each Wi-Fi show as several clients. They are joined through the person they belong to, never by guessing.
- When the gateway forwards every lookup to the resolver, every lookup comes from the gateway's address. The page says so, as "92 % of lookups come from gateway", and the README says how to give the resolver the clients' own addresses.
- Proxmox VE reads one more thing per guest, its configuration, for its cards' MAC addresses, which ADR 0011's list for Proxmox VE gains.
- Whether UniFi fills in what each device uplinks to, and whether Proxmox VE's storage list gives the namespace and fingerprint, are checked against a scratch instance before each tie is built (ADR 0008). A tie the source can't give stays a suggestion.
- Once this is decided, ADR 0018's status says that this one amends it.
