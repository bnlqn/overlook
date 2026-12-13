# Security

What reaches in from outside, and what tries to. ADR 0024 made it a fifth area, since
a way in crosses every other area: a route to an app, a port forward to a host, a
ban at the gateway. The ways in and the certificates come here from Network; the
rest waits for sources Overlook doesn't read yet (`new`, ADR 0026). Tags and the way
each screen is written are explained in [README.md](README.md#3-how-to-read-this-plan).

A check goes in Security as it goes in any area: when its group in the check engine
is named Security, or the config's `areas:` sends that group there.

```
Security  ◐ failing · Certificate expiry
[Overview] [Ways in 14] [Certificates 9] [Blocked] [Sign-ins]
```

A name whose screen nothing fills is left out of the row. A homelab with nothing for
Security sees four areas, as an area with nothing in it isn't shown.

## Security

**Address** `/security` · **From** the overview, the sidebar, `g w` · **To** each
screen of the area, the close-ups of what it lists, Network › Clients for new clients

**Answers** What is open to the internet, is every certificate valid, and is anything
new or trying to get in?

```
┌───────────────────────────┬───────────────────────────┬──────────────────────────┐
│ OPEN TO THE INTERNET  3   │ CERTIFICATES  9           │ NEW CLIENTS  ✦ 3         │
│ 2 routes on websecure     │ ⚿ nas.example.com    9 d  │ ESP-3F2A   IoT · 09:12   │
│ 1 forward: 2222 → git     │ ⚿ vault.example.com 21 d  │ Pixel-7    Guest · Mon   │
│ 0 tunnels                 │ 7 more, all past 30 d     │ unnamed    LAN · Sun     │
│ + forward 2222, Tue       │ 0 failed to renew         │ 118 known                │
├───────────────────────────┴───────────────────────────┴──────────────────────────┤
│ WAYS IN  14                                                         Ways in →    │
│ photos.example.com   → photos (Docker on media)    websecure  ⚿ 21 d  ● Photos   │
│ films.example.com    → jellyfin (Docker on media)  websecure  ⚿ 21 d  ● Films    │
│ git.example.com:2222 → 10.0.20.30:22 (forward)     from anywhere     ○ unwatched │
│ notes@docker         ▲ router in error                                           │
├────────────────────────────────────────┬─────────────────────────────────────────┤
│ TRYING TO GET IN  today                │ SIGN-INS  today                         │
│ 1,204 blocked at the gateway           │ 14 failed at the proxy · 3 addresses    │
│ ▁▂▂▁▁▃▇▅▂▁▁▂ blocked by hour           │ 1 to Overlook · Kim · 08:02             │
│ most tried: 22 · 23 · 3389             │ 0 failed to Overlook                    │
│ 6 addresses banned (CrowdSec)          │                                         │
├────────────────────────────────────────┴─────────────────────────────────────────┤
│ CHECKS  ◐ Certificate expiry  ● Public address  ● New clients (Overlook)         │
└──────────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **Open to the internet**: what can be reached from outside, by what the sources
   say: a route on a public entry point, a port forward, a tunnel `now` `more`; and
   what changed in that this week `memory`. Opens [Ways in](#ways-in).
2. **Certificates**: the soonest to expire first, from every proxy at once `now`; any
   that failed to renew `more`. Opens [Certificates](#certificates).
3. **New clients**: first seen within seven days and not marked known `memory`, the
   newest first, each with its segment. They live in Network; this block opens
   [Clients](network.md#clients) at its New this week view, and each one its
   close-up.
4. **Ways in**: the routes and forwards, each with where it sends, the certificate it
   uses and the state of what it reaches `now` `tie`; errors, such as a router in
   error `now`.
5. **Trying to get in**: blocks at the gateway by hour, the ports most tried, and the
   addresses banned `new: pfSense, OPNsense, CrowdSec`. Opens [Blocked](#blocked).
6. **Sign-ins**: failed sign-ins at the proxy or the identity provider `new`, and the
   owner's own sign-ins to Overlook `memory` (ADR 0023). Opens [Sign-ins](#sign-ins).
7. **Checks**: the area's checks, problems and failing ones first, among them
   Overlook's own finding for new clients when the owner has added it to the engine
   (ADR 0027) `now`.

**When** only the proxies are read, Security is the ways in, the certificates and its
checks: what Network showed of them today. With no proxy either, the area isn't
shown.

**On a phone** the blocks stack in the same order: open to the internet, then
certificates, then new clients. The ways in become two-line rows.

**Filled by** Nginx Proxy Manager, Traefik, UniFi `more`, the check engines; later
the gateways, Cloudflare Tunnel, CrowdSec, Suricata, Authelia, Authentik.

## Ways in

**Address** `/security/ways-in` · **From** Security, an app's chain, a guest's or a
host's close-up · **To** each route, port forward and tunnel, and what each sends to

**Answers** By which names and ports is the homelab reached, which of them from the
internet, and where does each one lead?

Today routes are a proxy's rows, in Network. Here everything that lets something in
sits together.

### Holds

1. **Routes**, from every reverse proxy `now`: the name it answers to; where it sends
   it; the guest or app that is, when a source says so `tie` (Traefik's Docker
   provider, ADR 0025) or the config does; whether it needs a sign-in in front
   `more` (Traefik's middlewares, Nginx Proxy Manager's access lists); the
   certificate it uses; its state; errors, such as a router in error `now`.
2. **Port forwards** `more` (UniFi) `new` (pfSense, OPNsense): outside port, inside
   address and port, what that is `tie`, and from where it is allowed.
3. **Tunnels** `new: Cloudflare Tunnel`: each tunnel, its routes, whether it is
   connected.
4. **The VPN's way in**: each VPN server the gateway runs, with its port `now`
   (UniFi). Its peers are in [VPN](network.md#vpn).
5. **Open to the internet**: a filter over all of the above, for what can be reached
   from outside, by what the sources say. No probe from outside is ever run
   (ADR 0026).
6. **What changed**: a way in added or removed this week, each with when `memory`.

**Controls** Turn a route on or off `control` (Nginx Proxy Manager). Traefik's routes
come from its files and labels, so they stay as they are. Never a port forward:
that is the gateway's settings.

**On a phone** each way in is two lines: the name, then where it sends and its state.

### Route close-up

**Address** `#route/Traefik/photos@docker` · its name, entry point, rules, the guest
and app it sends to, middlewares, certificate, the check that watches it, its errors,
its response times when a check gives them, its events.

### Port forward close-up

**Address** `#forward/UniFi/2222` · outside port, inside address and port, the client
or guest that holds that address `tie`, from where it is allowed, when it was added
`memory`.

### Tunnel close-up

**Address** `#tunnel/Cloudflare/home` · whether it is connected, the routes it carries
and where each sends, its connections, its events `new: Cloudflare Tunnel`.

## Certificates

**Address** `/security/certificates` · **From** Security, a route, a domain · **To**
each certificate's close-up

**Answers** Is every certificate valid, and which expires next?

Today certificates show once for each proxy. Here they are one list.

### Holds

A table, soonest to expire first `now`: names; issuer; from and until; days left;
which proxy holds it; which routes use it; whether its last renewal failed `more`.

Saved views: Within 30 days · Failed to renew · Unused.

**Controls** Renew a certificate `control` (Nginx Proxy Manager).

### Certificate close-up

**Address** `#certificate/Traefik/nas.example.com` · names, issuer, from and until,
the routes that use it, when it was renewed, the chore to renew it.

## Blocked

**Address** `/security/blocked` · **From** Security, a gateway's close-up

**Answers** What is trying to get in, from where, and what was stopped?

The whole screen waits for sources Overlook doesn't read yet (`new`, ADR 0026). It is
in the plan so that the shape is known.

### Holds

1. **Blocked at the gateway**: the firewall's blocks by hour, by port and by country
   `new: pfSense, OPNsense`.
2. **Bans**: addresses banned, why and until when `new: CrowdSec`.
3. **Alerts from an intrusion detector**, by severity `new: Suricata` (its word,
   shown as its word).

**Controls** Unban an address `control` (CrowdSec).

## Sign-ins

**Address** `/security/sign-ins` · **From** Security

**Answers** Who signed in where, and what failed?

### Holds

1. **Failed sign-ins** at the proxy or the identity provider, by hour and by address
   `new: Authelia, Authentik`.
2. **Sign-ins to Overlook**: the owner's sign-ins and sign-outs, and failed ones, from
   the record `memory` (ADR 0023).

**Controls** None.
