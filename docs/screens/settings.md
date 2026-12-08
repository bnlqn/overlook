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
   │ same MAC 02:4a:1f:00:11:0a               [ Same machine ] [ Not it ] │
   └──────────────────────────────────────────────────────────────────────┘
   ```

2. **Every tie the owner made**, by kind: same machine, watched by, made of (an app's
   things), draws power from, belongs to (a person's clients and accounts). Each can
   be removed.
3. **Where they are kept.** With memory, in Overlook, and handed back as YAML on
   request (D8). Without it, this screen builds the `things:` YAML to paste into the
   config, as the setup page hands back its files today (ADR 0014).

### People

**Address** `/settings/people` · add a person, name them, give them clients and
accounts `tie` `memory`; choose whether the owner sees their lookups (off by default).

### Controls

**Address** `/settings/controls` `control`

1. **Each source with controls**, and the controls its adapter declares, each with its
   level: gentle, disruptive, stopping ([controls.md](controls.md#levels)).
2. **Granted or not**, for each source. A grant comes from the config, not a switch on
   the page. The page shows it and says what to write (D1).
3. **The key it needs**: whether the source's key can write, and where to make one
   that can do only the granted controls, when the source has such keys.

### Access

**Address** `/settings/access` `D3`

1. **How the owner proves who they are**: a header from their proxy, Overlook's own
   sign-in, or none, which means no controls.
2. **Signed in now**: each browser signed in, since when, with a way to end it.
3. **MCP**: on or off, from the config, and what an agent can read (ADR 0015).

### The record

**Address** `/settings/record` `memory` `control` · every control taken: who, when,
which thing, what it asked for, how it ended, and the state after. Kept for 90 days.
The same lines show on the Timeline under Controls.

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
sources, things and checks; whether MCP and controls are on; links to the README,
the releases and the ADRs. No update check: Overlook calls nowhere the owner didn't
name.

## Setup

**Address** `/`, while there is no config · **To** the overview, once the config is
saved and Overlook restarted

**Answers** Which of my tools can Overlook read, and does each one answer?

Today's setup page stays, with its code from the log (ADR 0018) and the files it
hands back (ADR 0014). What changes:

1. **Adapters grouped by area**, each with one line on what it fills, such as "UniFi:
   your clients, devices, Wi-Fi and the map" `now`.
2. **After each try, what the owner will see**, counted in things, not parts: "1
   host, 8 guests, 2 stores, 6 backup runs" `v0.8`.
3. **A step for ties** `D5`: once two or more sources answer, the suggestions from
   Settings › Ties, so that the first overview already has its machines tied.
4. **A step for checks**: the things no check watches yet, with checks to copy, from
   Unwatched.
5. **With memory** `D2`, the setup can keep its config itself, and the files become a
   download for safekeeping. Keys still go in `.env`, never in Overlook's memory.

**On a phone** one source at a time, with Next.

## Sign in

**Address** `/signin` `D3` · only when the owner chose Overlook's own sign-in. A
password or a passkey; nothing else. Reading may still need no sign-in (the owner's
choice); controls always do. After 12 hours without use, a stopping control asks again.
