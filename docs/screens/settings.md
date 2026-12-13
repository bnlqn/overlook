# Sources, settings, and the first start

Tags and the way each screen is written are explained in
[README.md](README.md#3-how-to-read-this-plan).

## Sources

**Address** `/sources` · **From** the sidebar, the top bar's freshness, a band saying a
source didn't answer · **To** each source's close-up

**Answers** Is Overlook reading everything it should, and what does each source give?

```
┌────────────────────────────────────────────────────────────────────────────────────────────┐
│ Sources  22 · 21 read · 1 didn't answer                                                    │
├───┬─────────────┬──────────────┬─────────┬─────────┬───────────────────────────┬───────────┤
│   │ Source      │ Adapter      │ Area    │ Read in │ Gives                     │ Controls  │
├───┼─────────────┼──────────────┼─────────┼─────────┼───────────────────────────┼───────────┤
│ ✕ │ Standby DNS │ AdGuard Home │ Network │ 5.0 s   │ —                         │ —         │
│   │   timeout: nothing answered at 10.0.20.41:3000 in 5 s                                  │
│ ● │ Proxmox     │ Proxmox VE   │ Servers │ 0.4 s   │ 1 host, 8 guests, 2 stores│ 4 granted │
│ ● │ UniFi       │ UniFi        │ Network │ 0.9 s   │ 6 devices, 42 clients     │ none      │
└───┴─────────────┴──────────────┴─────────┴─────────┴───────────────────────────┴───────────┘
```

### Holds

1. **Every source**: whether it answered `now`; its name, adapter, area and kind `now`;
   how long the read took `more`; what it gives, counted by kind of thing `v0.8`; its
   version, when it says `more`; the controls granted to it `control`.
2. **A source that didn't answer**, first, with why in plain words and what to do,
   from what `fetch.Why` tells apart, as the setup page says it today `now`.

### Source close-up

**Address** `#source/Proxmox`

**Holds** its address and link (never its key) `now`; whether its key can only read or
can also write, as far as Overlook can tell `control`; the paths it read in the last
snapshot, each with its time and its answer's HTTP status `more`; what it gives; its things,
as a list; its last errors `memory`; its README section.

**Controls** Read again now, the one control every source has, which changes nothing
in it.

## Settings

**Address** `/settings` · **From** the sidebar, the overview's menu on a phone

Each part is one screen, reached from a list on the left:

### Gaps

**Address** `/settings/gaps` · **From** Settings, which opens on it while there is
any; the notes in Sources, Access, Controls and About

**Answers** What does the config lack for Overlook to do all it can?

1. **Each gap**, worked out on the server (`gaps` in `/settings.json`): what it is,
   how to close it, the lines to paste in a copy block with Copy, and where in the
   config they go. The lines are built with the YAML parser and name variables, never
   values, so no gap holds a secret.
   - **A source that doesn't answer**, first, since what is broken comes before what
     is only off: what to do in the setup page's words where its fetch can tell why
     (its key refused, nothing answering, a certificate not trusted), then its error
     as it came. No host is named, as nowhere in Settings is.
   - **No password**: `overlook password`, and that the line it prints,
     `OVERLOOK_PASSWORD_HASH=…`, goes in `.env`.
   - **A key that can only read**, one per source that declares controls: the
     controls it keeps from the owner, granted or not, and to make a key that can do
     only those they grant. It has no lines, since each adapter names its key itself.
   - **Controls none of which is granted**, one per source: its declared controls by
     level, and the `control:` lines that grant those levels, to keep or delete.
   - **A memory with no folder it can write in**: the `memory: path:` lines with the
     folder it tried, and that the folder must be writable by the user Overlook runs as.
   - **The MCP off**: the `mcp: true` line, and that leaving it off is a fair choice.
2. **The restart** that makes them count, in the words that fit where Overlook runs:
   a container, Unraid or Home Assistant.

A gap is neutral, never ember: it is the config, not the homelab. It can't be
dismissed, only closed in the config. With no gaps the screen says so, and Settings
opens on its list of parts. Nothing on the overview or the sidebar counts them.

### Ties

**Address** `/settings/ties` · **From** a chain's "not tied", a close-up's "same
machine as", Unwatched

**Answers** What does the owner know that no source says?

1. **Suggestions** `D5` `memory`: pairs that look like the same thing, each with why it
   looks so: the same MAC, the same name, the same address. Each has Confirm and
   Not the same. A suggestion is never drawn as a tie until it is confirmed.

   ```
   ┌──────────────────────────────────────────────────────────────────────┐
   │ pve (Proxmox VE host)  and  pve (Beszel host)                        │
   │ same name · same address 10.0.20.2       [ Same machine ] [ Not it ] │
   ├──────────────────────────────────────────────────────────────────────┤
   │ media (Proxmox VE guest 110)  and  media (UniFi client)              │
   │ same MAC 00:00:5e:00:53:0a               [ Same machine ] [ Not it ] │
   └──────────────────────────────────────────────────────────────────────┘
   ```

2. **Every tie the owner made**, by kind: same machine, watched by, made of (an app's
   things), draws power from, belongs to (a person's clients and accounts). Each can
   be removed.
3. **Where they are kept.** With memory, in Overlook, and handed back as YAML on
   request (ADR 0028). A tie the config's `things:` gives is listed too, says so, and
   can't be changed here: where the two disagree, the config wins. Without memory,
   this screen builds the `things:` YAML to paste into the config, as the setup page
   hands back its files today (ADR 0014).

### People

**Address** `/settings/people` · add a person, name them, give them clients and
accounts `tie` `memory`; once [lookups](#lookups) are on, choose whether the owner
sees this person's (off by default). A person is someone the page shows; the page is
never for them (D9).

### Lookups

**Address** `/settings/lookups` `memory` · whether the resolvers' lookups are given to
clients, by the address each held at the time (ADR 0025).

- **Off until the owner turns it on**, since a household's lookups are theirs too.
  Off, DNS shows lookups by address, added up, as today, and no client's close-up
  shows what it looked up.
- **On**, a client's lookups show on Clients, on its close-up, on DNS and on a
  domain's close-up; a person's only once the owner turns them on for that person.
- Only the owner, signed in, can change it (ADR 0023), and each change goes in the
  record.

### Controls

**Address** `/settings/controls` `control` (ADR 0021)

1. **Each source with controls**, and the controls its adapter declares, each with its
   level: gentle, disruptive, stopping ([controls.md](controls.md#levels)).
2. **Granted or not**, for each source. A grant comes from the config, by level or one
   by one, not a switch on the page. The page shows it and says what to write
   (ADR 0021, ADR 0028).
3. **The key it needs**: whether the source's key can write, and where to make one
   that can do only the granted controls, when the source has such keys.

### Access

**Address** `/settings/access` (ADR 0023)

1. **How the owner proves who they are**, from the config's `access:`: a header from
   their proxy, trusted only from the proxy's addresses, or Overlook's own password,
   whose hash is in `.env`; or neither, and then no control can be granted.
2. **Reading**: open, as today, or signed in everywhere (`access: reading:
   signed-in`). Signed in, MCP takes a token and the findings give counts only.
3. **Signed in now**: each browser signed in, since when, with a way to end it.
4. **MCP**: on or off, from the config, and what an agent can read. An agent reads
   and never takes a control (ADR 0015, ADR 0021).

### The record

**Address** `/settings/record` `memory` `control` · every control taken: who, when,
which thing, what it asked for, how it ended, and the state after; every sign-in and
sign-out; every change to lookups. Kept as long as the config's `memory: keep:` says,
90 days unless changed (ADR 0022). The same lines show on the Timeline under
Controls.

### Preferences

**Address** `/settings/preferences` · kept by this browser (D10)

- light, dark or the system's; the language;
- density: roomy or compact;
- pinned apps and tools, at most eight;
- the range charts open at: 24 hours or 7 days;
- the columns shown in each list (also set from the list itself);
- whether "Since you looked" counts from this browser's last visit, or from a moment
  chosen.

### About

**Address** `/settings/about` · Overlook's version; the config's path; how many
sources, things and checks; whether MCP and controls are on; the memory: where its
file is, its size, and how long each part is kept, from the config (ADR 0022);
the findings and which engine runs each; links to the README,
the releases and the ADRs. No update check: Overlook calls nowhere the owner didn't
name.

## Setup

**Address** `/`, while there is no config · **To** the overview, once the config is
saved and Overlook restarted

**Answers** Which of my tools can Overlook read, and does each one answer?

Today's setup page stays, with its code from the log (ADR 0018 (the setup code)) and the files it
hands back (ADR 0014). What changes:

1. **Adapters grouped by area**, each with one line on what it fills, such as "UniFi:
   your clients, devices, Wi-Fi and the map" `now`.
2. **After each try, what the owner will see**, counted in things, not parts: "1
   host, 8 guests, 2 stores, 6 backup runs" `v0.8`.
3. **A step for ties** `D5`: once two or more sources answer, the suggestions from
   Settings › Ties, so that the first overview already has its machines tied.
4. **A step for checks**: the things no check watches yet, with checks to copy, from
   Unwatched.
5. **The files stay files.** Sources, keys and grants still go in the files it hands
   back, which Overlook never writes (ADR 0028). With memory, the ties confirmed in
   step 3 are kept in it, and can be handed back as `things:` later.

**On a phone** one source at a time, with Next.

## Sign in

**Address** `/signin` (ADR 0023) · only when the owner chose Overlook's own sign-in.
A password, whose hash `overlook password` prints for `.env`; a passkey may join it
later. Reading may still need no sign-in (the owner's choice); controls always do.
Each wrong password makes the next try wait longer. After 12 hours without use, a
stopping control asks again.
