# Flows

Eighteen journeys, each followed screen by screen. Each says where it starts, each
step, and how it goes without the decisions it leans on, so that every flow works on
road 1 and gets shorter as the others land. Tags are explained in
[README.md](README.md#3-how-to-read-this-plan).

| | Flow | Starts on | Leans on |
| --- | --- | --- | --- |
| F1 | [Something is down](#f1-something-is-down) | an alert on the phone | D1 |
| F2 | [A new client joins](#f2-a-new-client-joins) | the overview | D2, D1 |
| F3 | [The internet feels slow](#f3-the-internet-feels-slow) | the overview | |
| F4 | [What is that client doing?](#f4-what-is-that-client-doing) | Clients | D5, D6 |
| F5 | [Is my data safe?](#f5-is-my-data-safe) | Storage | D1 |
| F6 | [A store fills up](#f6-a-store-fills-up) | a notice | D2 |
| F7 | [Update day](#f7-update-day) | Chores | D1 |
| F8 | [Why is an app slow?](#f8-why-is-an-app-slow) | an app's close-up | D5 |
| F9 | [The power goes](#f9-the-power-goes) | the overview | |
| F10 | [A film stutters](#f10-a-film-stutters) | Media | D1 |
| F11 | [Someone asks for a film](#f11-someone-asks-for-a-film) | Chores | D1 |
| F12 | [Planned work](#f12-planned-work) | a host's close-up | D1 |
| F13 | [Tie two readings of one machine](#f13-tie-two-readings-of-one-machine) | Settings › Ties | D5, D8 |
| F14 | [Add a source](#f14-add-a-source) | Sources | D8 |
| F15 | [The morning glance](#f15-the-morning-glance) | the phone's home screen | |
| F16 | [An agent asks what's wrong](#f16-an-agent-asks-whats-wrong) | an agent | D12 |
| F17 | [Hunt down an address from a log line](#f17-hunt-down-an-address-from-a-log-line) | search | D5 |
| F18 | [A certificate is about to expire](#f18-a-certificate-is-about-to-expire) | Chores | D1 |

## F1. Something is down

**Starts** with an alert from the check engine on the phone. Overlook still sends
none. The README gives each engine a line to put in its alert: the problem's address
in Overlook, such as `https://overlook.example.com/#problem/Gatus/network_dns-secondary`.

1. **The alert's link opens the problem's close-up**, over the overview. "Standby DNS
   is down, since 13:31, 25 min. read udp: i/o timeout."
2. **What it watches** says: dns-standby, Container 141 on pve, Proxmox VE says
   stopped since 13:30. **Began within ten minutes** shows the Proxmox VE task that
   stopped it at 13:30, by root@pam. The evidence sits side by side, and the owner
   draws the conclusion.
3. **"Start dns-standby"** is the first control `control`. A tap asks to confirm and
   shows the reach: "Kids' DNS uses it as an upstream". Confirm.
4. **A band says "Starting dns-standby"**, then "dns-standby is running, after 9 s".
   Overlook reads Proxmox VE again to say so, never trusting the answer to the request
   alone.
5. **The check's next result passes.** The close-up says "was down 27 min, until
   13:58". The Timeline has the stretch and the control on one line each.
6. **Back on the overview**: "All quiet · 0 min".

**Without controls**, step 3 is "Start it in Proxmox ↗", which opens the guest in
Proxmox VE. Step 5 still shows, at the next read.

## F2. A new client joins

**Starts** on the overview, under Needs you: "1 new client", with the new icon `memory`.

1. **Needs you's count opens Chores › New clients.** One row: ESP-3F2A, Espressif, on
   IoT through ap-garden, first seen 2 h ago.
2. **The row opens the client's close-up.** Maker, segment, Wi-Fi, signal, and what it
   looked up most: `api.tuya.example.com`. It is the new plug in the kitchen.
3. **"Name it"**: "kitchen-plug". **Give it to a person**: nobody. **Mark known.** It
   leaves Chores. These change only Overlook `memory`.
4. **Had it been strange**, "Block" stops it from joining `control` (UniFi), after a
   confirmation that names it and says that blocking can be undone from its close-up.

**Without memory** there is no "new". The owner finds it under Clients sorted by
"online since", or in Since you looked, which this browser works out by comparing
snapshots. Naming it is done in UniFi.

## F3. The internet feels slow

**Starts** on the overview: someone says the internet is slow.

1. **The Network block** says Internet 4 ms, so the link is up. A click opens Network.
2. **Internet** shows throughput now: 860 Mbit/s coming in, nearly the link's speed. The
   latency to the outside is 4 ms, as usual. The resolvers' upstreams answer in 17 ms,
   as usual. So the link isn't slow; it is full.
3. **Clients, sorted by traffic now** `more`: media, 790 Mbit/s coming in.
4. **media's close-up** (a client, the same machine as the guest media, D5) shows the
   guest, and the guest shows its containers. qBittorrent's processor is busy.
   Downloads says 3 torrents at 98 MB/s.
5. **"Turn on the alternative speed limits"** `control` (qBittorrent). The throughput
   chart drops within a minute.

**Without ties**, step 4 goes through search: typing media finds the client and the
guest side by side.

## F4. What is that client doing?

**Starts** on Clients, with a client that looked up 112,000 domains today
(living-room-tv).

1. **Its close-up**: the television, wired on switch-rack port 14, online 4 days.
2. **Looked up most** `more`: one tracking domain, 80,000 times, blocked each time.
3. **Talks to** `new: ntopng`: mostly the streaming service, and that tracker's
   addresses.
4. **Nothing to do but know.** Or pause filtering for it `control`, if blocking breaks
   something.

## F5. Is my data safe?

**Starts** on Storage, from the overview's "6 of 8 backed up".

1. **Safe** names the two that aren't: dns-standby, never; status, 3 days ago.
2. **Backups** shows the grid. status's row has four empty days since Saturday.
3. **status's close-up** (a guest) shows why, side by side: its backup runs since
   Saturday don't include it. The job that starts the runs left it out, as Proxmox VE
   says `more`.
4. **"Back it up now"** `control` (Proxmox VE). The band follows the run. The grid's
   cell for today fills.
5. **For dns-standby**, the owner decides it needs no backup, being a copy of
   dns-primary, and marks it so `memory`. It leaves the grid.
6. **The job itself** is changed in Proxmox VE ↗. Overlook never changes a source's
   settings.

## F6. A store fills up

**Starts** with a notice on the overview: "offsite 81 %, full in 12 days" `memory`.

1. **The store's close-up**: room over 30 days, rising by 8 GB a day since 1 December.
2. **What sits on it** `more`: the backups of photos grew most.
3. **The app Photos**, through the chain: 412 GB, +53 photos this week. Nothing
   strange, the family takes photos. The owner needs room, or fewer copies kept.
4. **The pruning is done in Proxmox Backup Server ↗.** Overlook never deletes.

## F7. Update day

**Starts** on Chores › Updates: 7 waiting.

1. **The group** shows each update with its versions and its release notes `more`.
2. **"Update the 3 on media"** `control` (Docker). The confirmation lists the three
   containers, and the reach of each: Photos for immich-server, Films for radarr, and
   nothing for bazarr. Confirm.
3. **One at a time.** The band says which is updating, then whether it came back
   healthy and its check passed. The second waits for the first. It stops at the first
   that fails and says so.
4. **Pull requests** waiting, such as gatus's, have "Merge" `control` (GitHub,
   Forgejo, Gitea). Firmware has "Upgrade" (UniFi). Proxmox VE's packages have "Do it
   in Proxmox ↗".
5. **Done lately** at the bottom lists what went in. Since you looked says so on the
   next visit.

## F8. Why is an app slow?

**Starts** on Photos's close-up: its response time climbed to 1.2 s.

1. **The chain**, all links up, but hovering the response time chart puts a line at
   14:02 across every chart in the close-up: the container immich-ml's processor at
   100 %, the host media's memory at 91 %, the store tank's room steady.
2. **Now** says Immich's faces queue holds 4,000. Kim uploaded a holiday.
3. **It is busy, not broken.** The page never says so. The owner reads it.
4. **"Pause the faces job"** `control` (Immich), or wait.

## F9. The power goes

**Starts** on the overview, in yellow: "eco900 on battery" is a notice, unless a
check watches the UPS, which makes it a problem, in ember.

1. **Servers › Power**: on battery since 21:14, 34 minutes left at this load, charge
   92 %.
2. **What draws from it** `tie`: pve, nas, switch-rack, and the order they shut down
   in, as NUT's settings say `more`.
3. **Its reach**: every guest on pve, every app on them, and who is playing a film
   now.
4. **Nothing to press.** NUT's own settings shut the hosts down. Overlook shows it
   happening, and the Timeline keeps the order it happened in.

## F10. A film stutters

**Starts** on Media: Noor's film stutters.

1. **Playing now**: Noor, on living-room-tv, transcoding because the subtitles are
   burned in. The media server says the transcode runs at 0.8× speed `more`.
2. **The play's close-up**: bandwidth fine; the host media's processor at 100 %.
3. **The client living-room-tv** (a link) is wired, so it isn't the Wi-Fi.
4. **The owner stops another transcode** `control`, or tells Noor to turn off the
   subtitles.

## F11. Someone asks for a film

**Starts** on Chores › Requests, on a phone, from Needs you.

1. **One row**: Paddington 3, film, asked by Noor, 1 day ago.
2. **"Approve"** `control` (Seerr). No confirmation is needed: it is gentle, and it
   can be undone in Seerr.
3. **It moves to Requests › On its way.** Radarr picks it up, and Downloads shows it.

## F12. Planned work

**Starts** on pve's close-up: 14 packages wait, and the owner wants to reboot after
updating.

1. **"Reboot"** `control`. The confirmation is a stopping control's: it shows the reach,
   8 guests, 6 apps and 2 people playing now. It asks the owner to type "pve".
2. **Optionally, silence the alerts** for 15 minutes, where the engine takes it
   (Alertmanager) `control`. The page still shows each problem as it comes, since only
   the engine decides what is one.
3. **The band follows**: pve going down, pve back, guests starting one by one, checks
   passing again.
4. **The Timeline** shows the reboot, the stretches it caused and the control, side by
   side, under one moment.

## F13. Tie two readings of one machine

**Starts** on Settings › Ties, or on the setup page's step for ties.

1. **A suggestion**: pve (Proxmox VE) and pve (Beszel), the same name and address.
2. **"Same machine"** `memory`. Both close-ups now show both readings side by side, and
   the host block on Servers shows one machine with two readings.
3. **Without memory**, the screen gives the YAML for `same:` to paste into the config,
   and the tie shows after a restart.

## F14. Add a source

**Starts** on Sources, with "Add a source".

1. **The setup page's form** for one adapter, with its address and key `now` (ADR 0014).
2. **Try**: it says what it found, in things.
3. **With memory**, it is kept, and the key goes to `.env` handed back to save `D8`.
   Without it, the YAML to add and a restart, as today.
4. **Suggestions** to tie its things to the others' follow.

## F15. The morning glance

**Starts** on the phone's home screen, Overlook installed as an app.

1. **The overview**, one screen tall on a quiet day: All quiet, nothing waits, nothing
   worth a look, five green areas.
2. **Since you looked**: the night's backups, a client that joined, a container that
   restarted. Each is a link, and nothing needs one.
3. **Closed in five seconds.** That is the point of the screen.

## F16. An agent asks what's wrong

**Starts** with the owner asking their agent "what's wrong in the homelab?".

1. **MCP's `problems`** gives the problems, each with its address (ADR 0015, road to
   v0.8 step 6).
2. **`close_up`** with that address gives what the problem's close-up shows: what it
   watches, what began near it.
3. **The agent answers** with the evidence, and links the close-up for the owner to
   open. With D12 left as it is, the agent can't take a control; it can say which one
   the close-up offers.

## F17. Hunt down an address from a log line

**Starts** with a log line elsewhere: "refused connection from 192.0.2.88".

1. **⌘K, then the address.** Search finds ESP-3F2A, the client holding it now `more`,
   and what else names it: Kids' DNS, 940 lookups from it today `tie`.
2. **Enter** opens the client. Its addresses' history `memory` says whether it held
   that address at the time of the log line.

## F18. A certificate is about to expire

**Starts** on Chores › Certificates: nas.example.com, in 9 days.

1. **The row opens the certificate's close-up**: self-signed, by Traefik's default,
   used by the route nas@file.
2. **"Renew"** shows only when the proxy renews by itself, as Nginx Proxy Manager does
   with Let's Encrypt `control`. For Traefik, the certificate is renewed where it is
   made, and the row links there.
