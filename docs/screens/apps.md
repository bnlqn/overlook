# Apps

What the homelab hosts for the people who use it, and the tools the owner runs it
with. Tags and the way each screen is written are explained in
[README.md](README.md#3-how-to-read-this-plan).

Today the Apps area mixes three things: the links, each app adapter's own sections,
and what the media servers and downloaders share. Here an app's own facts go in its
close-up. The area keeps what crosses apps: what is playing, downloading and asked
for now.

```
Apps  ● up · 9 of 10 checks up
[Overview] [Media] [Downloads] [Requests 2] [Tools 8]
```

## Apps

**Address** `/apps` · **From** the overview, the sidebar, `g a`, "All apps" ·
**To** each app, its close-up, Media, Downloads, Requests, Tools

**Answers** Does every app answer, and what are people doing in them now?

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ HAPPENING NOW                                                                │
│ ▷ 4 playing · 1 transcoding   ⇣ 3 downloading · 12.8 MB/s   ⇡ Kim uploading  │
│   27 photos                   ✎ 2 requests waiting                           │
├──────────────────────────────────────────────────────────────────────────────┤
│ APPS  14                                                  [ Grid ] [ List ]  │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐          │
│ │ ▣ Photos   ● │ │ ▣ Films    ◐ │ │ ▣ Shows    ● │ │ ▣ Requests ● │          │
│ │ The family's │ │ Failing      │ │ 67 ms        │ │ 2 waiting    │          │
│ │ 44 ms ▁▂▁▁▂  │ │ ▁▁▂▇▇▂▁ ⓘ    │ │ ▁▁▁▂▁▁▁ ⓘ    │ │ ▁▁▂▁▁▁▁ ⓘ    │          │
│ └──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘          │
│ …                                                                            │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Holds

1. **Happening now**: plays and transcodes `now`; downloads and their speed `now`;
   uploads `now` (Immich's queue); requests waiting `now`; people active `now` `tie`.
   Each opens its screen.
2. **The apps**, each a tile in a fixed order, the config's `now`: logo, name, what it
   is for, state, response time over the last results.
   - **A click on the tile opens the app**, as today, because that is what the owner
     comes for most.
   - **ⓘ, or a long press on a phone, opens the app's close-up.**
   - In the list, the row opens the close-up and ↗ opens the app.
3. **An app that doesn't answer** comes first, with its state's glyph and why.

**On a phone** a grid of icons, three across, each with its dot. Happening now is one
line above it.

**Filled by** the config's links, the check engines, every app adapter.

### App close-up

**Address** `#app/Photos` · **From** Apps, the overview's pinned apps, a problem,
search, a container, a route

**Answers** Does this app work, everything it is made of and stands on, and what is
it doing?

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ ▣ Photos                                      ● up · 44 ms (watched by Photos)     │
│   App · The family's photos · Immich v1.123.0 · v1.124.0 waits                     │
│   [ Restart ]  [ ⋯ ]                       [ Open Photos ↗ ]  [ Its settings ↗ ]   │
├────────────────────────────────────────────────────────────────────────────────────┤
│ CHAIN                                                                              │
│ ☺ people ─▶ ⚿ photos.example.com ─▶ ⇄ photos@docker ─▶ ▣ immich-server ─▶ ▤ media  │
│   3 now       ● valid 62 d             ● Traefik          ● healthy        ● VM 110│
│                                                           ▣ immich-ml ●    on pve ●│
│                                                           ▣ postgres ●             │
│ ─▶ ▥ tank/photos ─▶ ◫ backup on main ─▶ ◫ offsite copy                             │
│      ● 72 %           ● 04:56              ▲ 2 d old                               │
├────────────────────────────────────────────────────────────────────────────────────┤
│ NOW                                                                                │
│ 26,225 photos · 1,140 videos · +53 this week · 412 GB                              │
│ Queues: thumbnails 0 · faces 27 · video 0 · Kim uploading                          │
│ ▲ The offsite copy is 2 days old                                                   │
├────────────────────────────────────────────────────────────────────────────────────┤
│ CHARTS    Response time · Uploads by day · Processor and memory of its containers  │
│ PEOPLE    Kim 31 this week · Noor 22                                               │
│ TIMELINE  ◆ 3 h update waits · ◆ Mon 412 photos uploaded · ● Sun 3 min stretch     │
│ FROM EACH SOURCE  Immich: version, storage, every queue …                          │
└────────────────────────────────────────────────────────────────────────────────────┘
```

**Holds**

1. **The chain** `tie`: from the people using it to its backups, each link a thing with
   its state. A link with a problem or a notice is marked, and the rest of the chain
   stays visible, so that "where does it break?" is answered by looking. The page
   never says which link is to blame. Links the owner hasn't tied yet show as "not
   tied: say which container", which leads to Settings › Ties.
   - The route and the container come from Traefik's Docker provider, or from Compose's
     labels, when the config names the stack (D5).
   - The host comes from the container's source (v0.8).
   - The store comes from the container's mounts, or the guest's disks `more`.
   - The backups come from the guest `tie`.
2. **Now**: the app adapter's own facts, as today's Apps sections show them. Immich's
   photos, queues and version; Jellyfin's library and plays; Paperless-ngx's inbox;
   Seerr's requests `now`. Its notices and chores, such as the update waiting.
3. **Charts**: its check's response time and results `now`; its adapter's charts `now`;
   its containers' processor and memory `more`.
4. **People**: who uses it and how much, when the adapter splits by person `now`.
5. **Timeline**: its check's stretches, its adapter's events, its containers'
   restarts, controls taken.
6. **From each source**.

**Controls** Restart (restarts its containers, in the order of its stack) `control`.
The app's own: run a job in Immich, scan the library in Jellyfin, approve a request
in Seerr `control`.

**When** an app has no adapter, only a link and a check, its close-up is its check and
its chain.

## Media

**Address** `/apps/media` · **From** Apps, the overview · **To** each play, each media
server

**Answers** What is playing, for whom, and is any of it struggling?

### Holds

1. **Playing now** `now`: who, what, on which device, direct or transcoded and why,
   quality, how far in, bandwidth. A transcode the server finds hard is marked
   `more`.
2. **Plays by hour**, added up across media servers `now`.
3. **Libraries**: films, shows, music, books, counts and what came this week `now`.
4. **Each media server**: state, version, its scheduled tasks that failed, in its own word `now`.

**Controls** Stop a play, with a message to the viewer `control`.

### Play close-up

**Address** `#play/Jellyfin/3fa2…` · who, what, the client it plays on `tie` (an
address the network source knows), the stream, transcode reasons, bandwidth over the
play.

## Downloads

**Address** `/apps/downloads`

**Answers** Is everything coming in that should, and is anything stuck?

### Holds

1. **Torrents** `now`: downloading, seeding, stalled; speeds; ratio; the rules Qui
   applies and what they removed `now`.
2. **Wanted and missing**: Radarr's and Sonarr's queues, missing, failed to import
   `now`.
3. **Indexers**: Prowlarr's, and which fail `now`.
4. **Transcoding**: Tdarr's queue and its errors `now`.

**Controls** Pause or resume a torrent; turn the alternative speed limits on or off
`control` (qBittorrent). Search again for a film or a show `control` (Radarr,
Sonarr).

## Requests

**Address** `/apps/requests` · the same rows as Chores › Requests, with the ones
approved and on their way below `now`. **Controls** Approve, decline `control`.

## Tools

**Address** `/apps/tools` · **To** each tool's close-up, the tool itself

**Answers** Are the tools the owner runs the homelab with all up, and up to date?

### Holds

Each tool from the config `now`: state, response time, version and the newer one
waiting `more`, the source Overlook reads it as, if it reads it `v0.8`. The tool's
close-up is an app's: chain, its own facts, its timeline.

Code forges sit here as tools: Gitea's, Forgejo's and GitHub's runners, failed runs
and pull requests waiting `now`. Their updates go to Chores.

**Controls** Run a failed workflow again; merge an update waiting `control` (Gitea,
Forgejo, GitHub).
