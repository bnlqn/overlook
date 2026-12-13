---
status: proposed
---

# Overlook sees the network only through the tools that see it

Overlook learns what is on the network only from the tools the owner runs and names: gateways, controllers, DHCP servers, VPNs, resolvers, traffic counters and intrusion detectors, each through an adapter, as every fact today. It never listens on the network itself: no ARP or mDNS, no address sweeps, no SNMP, no flows or syslog sent to it, and no probe from outside. To see everything that touches the network, the owner runs a tool that sees it, such as a gateway, and Overlook reads it. Sending a Wake-on-LAN packet, the one control that would reach the network directly rather than through a source, is left for later and decided on its own.

Proposed on 8 December 2026, for the plan in `docs/screens/`, when the owner asked for one solution that sees everything that touches the network, to the latest detail. Gone through decision by decision with the maintainer (`docs/screens/decisions.md`, D6), who kept the README's promise that Overlook calls nowhere the owner didn't name, and left Wake-on-LAN for now. It is decided when the plan's fourth road begins, with the first gateway adapter.

## Considered options

- **Overlook watching the network itself**, listening for ARP and mDNS, sweeping addresses, asking switches over SNMP. The runner-up: it would fill the Clients screen in a homelab with no gateway Overlook reads. Rejected: it needs the host's network and raised privileges in the container, it calls where the owner never named, and it rebuilds what a gateway already does better.
- **A companion container that does the watching**, read by Overlook as a source. Rejected for now: it moves the same work into a second thing to ship and keep, while owners who want to see everything already run a gateway that sees everything.
- **Receiving flows or syslog.** Rejected: Overlook would become a collector, with storage to match, beside the tools that are one already.
- **Wake-on-LAN now.** Rejected for now: a broadcast from the container needs the host's network, and it is the one control no source sends. It waits for an owner who needs it, and a decision of its own.

## Consequences

- A homelab with no gateway or controller Overlook reads has no list of clients. The Clients screen says which kinds of source would fill it, and names the ones Overlook reads.
- The adapters the network screens wait for are new ones: pfSense, OPNsense, OpenWrt, MikroTik and Omada for clients and devices; Tailscale, Headscale and WireGuard for peers; ntopng for traffic; CrowdSec and Suricata for Security; Scrutiny for disks.
- Overlook still needs no privileges, no host network and no port but its own.
- Open ports on a client are shown only from a scanner the owner runs through another tool, never from a scan of Overlook's.
