# The pieces

Every piece the [screens](../screens/README.md) are built from, and only those. Each is
drawn in [specimen.html](specimen.html) and takes its values from [tokens.css](tokens.css);
[README.md](README.md) says why they look as they do, and §2 there names the piece of the
owner's mockups each one is drawn from.

Each piece says:

- **For**: the one job it does;
- **Looks**: its parts, in order, and the tokens they take;
- **Behaves**: what it does under the pointer, the keys and time;
- **Reads aloud**: what a screen reader says;
- **Phone**: how it changes under 720 px;
- **On**: the screens that use it.

Tokens are named without their `--o-` prefix: `ink-2` is `--o-ink-2`. A state's colour is
named by the state: `down`, `down-text`, `down-tint`, `down-line`.

## Contents

| Group | Pieces |
| --- | --- |
| [The frame](#the-frame) | sidebar · top bar · band · bottom bar · screen head · list tabs |
| [Marks](#marks) | mark · state · state pill · count · eyebrow · icon box · chip · change · kind icon and logo · key hint · time · freshness |
| [What needs the owner](#what-needs-the-owner) | headline · problem row · failing row · notice row · chore row · finding row |
| [What the homelab is and did](#what-the-homelab-is-and-did) | area tile · figure · figure strip · source tile · event row · person row |
| [Lists](#lists) | section · table · row · list bar · saved views · selection bar · more rows · bar list |
| [A close-up](#a-close-up) | close-up · close-up head · jump row · facts · side by side · ties · chain · reach |
| [Charts](#charts) | sparkline · line chart · count chart · lanes · result strip · backup grid · presence grid · room meter · gauge · range bars · hour strip · share ring · range switch · moment · hover box · legend |
| [The network](#the-network) | map · switch front · address map · signal |
| [Over the page](#over-the-page) | peek · palette · menu · control dialog · toast · keys sheet |
| [Controls and fields](#controls-and-fields) | button · icon button · segmented switch · toggle · field · select · checkbox · copy block · log lines |
| [Screens in waiting](#screens-in-waiting) | all quiet · nothing to show · loading · missing source · signed out |
| [Setting up](#setting-up) | setup step · sign-in · gap |

---

## The frame

### Sidebar

**For** saying where to go, and what waits there.

- **Looks:** 248 px on `canvas`, a line-1 edge at its right, 16 px inside.
  - **Its head**, as the mockups' workspace head: the mark (below) in a 40 px box on
    `section` with a line-1 edge, `radius-3`; beside it "Overlook" in `name` `ink-1` and the
    homelab's name in `small` `ink-3` 2 px beneath, the two lines exactly the box's height; at the right an icon button folds the sidebar to
    the rail.
  - **Groups**, each under an eyebrow in `ink-3`: the first has no eyebrow (Overview, Chores,
    Timeline); then Areas (the five, each with its state icon at the right while it isn't
    up); Watching (Checks, People); Pinned (the apps the owner pinned, with their logo and
    state). Sources and Settings sit at the foot, above the sign-in.
  - **An entry** is 36 px, `radius-3`: a 16 px icon in `ink-3`, its name in `name` `ink-2`, and
    at the right its count.
  - **The screen the owner is on** has `press` behind it, its icon and name in `ink-1`, and a
    2 px `ink-1` marker at the sidebar's edge, level with it, as the mockups mark theirs in
    ember. Being here is not something wrong, so it is ink.
- **Behaves:** hover lays `hover` behind an entry. Counts change in place without moving. An
  area with nothing in it isn't listed.
- **Reads aloud:** a navigation landmark, "Overlook"; each entry its name, its state and its
  count: "Network, degraded, 1 failing"; the current one "current page".
- **Phone:** becomes the bottom bar. From 720 to 1100 px it folds to a 64 px rail: the mark,
  then each entry's icon with its state alone at its corner, and no count, the names in a
  tooltip.
- **On:** every screen.

### Top bar

**For** where the owner is, how fresh it is, and search.

- **Looks:** 56 px on `canvas`, line-1 beneath, 32 px from the screen's edges.
  - **The trail** at the left: each step a link in `name` `ink-3`, the last in `ink-1`,
    separated by a 12 px chevron in `ink-ash`.
  - **At the right:** the freshness; then the search, a 36 px field on `sunk` with a line-1
    edge, `radius-3`, 280 px wide, 200 on the rail, holding a search icon, "Search" in `small` `ink-3` and the
    key hint ⌘K at its end, as in the mockups; then, signed in, the owner's initials in a 28 px
    circle that opens sign-out.
- **Behaves:** stays at the top while the screen scrolls; gains `shadow-1` only once something
  is under it.
- **Reads aloud:** a banner landmark; the trail as a breadcrumb navigation.
- **Phone:** a back chevron to the parent, where there is one, then the screen's own name; the
  freshness as "12 s", and the search as a 40 px icon button. On the overview, ⋯ after it opens
  Checks, People, Sources and Settings.
- **On:** every screen.

### Band

**For** something wrong with Overlook's own view, or a control running. Only then.

- **Looks:** under the top bar, full width, 40 px, its words in `small`.
  - **A source that didn't answer:** `yellow-tint` with a `yellow-line` edge beneath: the notice
    icon, its name in `name` `ink-1`, what it costs in `ink-2` ("AdGuard Home didn't
    answer at 14:02; DNS shows its last reading"), and "Sources" as a link at the right.
  - **A control running:** `sunk` with a line-1 edge: a still 2 px bar along its foot filling
    in `ink-1`, and "Restarting immich-server…" in `ink-1`.
  - **Never ember.** A problem belongs to the homelab, not to Overlook's view, and is in the
    headline.
- **Behaves:** appears and leaves with `time-2`; pushes the screen down, never covers it.
  Several reasons stack, two at most, then "and 2 more".
- **Reads aloud:** a polite `status` region.
- **Phone:** one line, ending in ⋯.
- **On:** every screen, when needed.

### Bottom bar

**For** getting around on a phone.

- **Looks:** 60 px plus the safe area, on `canvas` with line-1 above. Five entries: Overview,
  Areas, Search, Chores, Timeline, each a 20 px icon over a `micro` label. A count sits on the
  icon's corner as a small count. The one the owner is on is `ink-1` with a 2 px `ink-1`
  marker above it; the rest `ink-3`.
- **Behaves:** stays while the page scrolls; Areas opens the five areas as large rows with
  their states.
- **Reads aloud:** a navigation landmark.
- **On:** every screen under 720 px.

### Screen head

**For** naming a screen and holding what works on all of it.

- **Looks:** the screen's name in `heading` `ink-1`, with nothing over it, since the trail
  names the area; a line in `small` `ink-3` beneath that says what it holds ("112 clients · 4
  segments · 3 new this week"). At the right, level with the name: the range switch where the
  screen has charts, then the screen's own buttons, outlined pills, with at most one primary.
- **Phone:** the switch and buttons wrap under the line.
- **On:** every area's overview and list.

### List tabs

**For** moving between an area's overview and its lists: Network's Map, Clients, Devices,
Wi-Fi, Segments, DNS, VPN, Internet.

- **Looks:** a row of words in `name` `ink-3`, 44 px tall, 24 px apart, under the screen head,
  line-1 beneath. The one in view is `ink-1` with a 2 px `ink-1` underline sitting on the line,
  as the mockups' tabs; in the mockups it is ember, here ink. A count in `meta` `ink-3`
  follows a tab's name where something waits there.
- **Behaves:** each tab is a link to its address; ← → move along them when one is focused.
- **Reads aloud:** a navigation list; the current one says "current page".
- **Phone:** scrolls sideways, the current one scrolled into view; never wraps.
- **On:** every area.

---

## Marks

### Mark

**For** Overlook's sign, and the homelab's state at a glance where there is no room for words.

- **Looks:** nine squares, three by three, 3 px each with 2 px between, so 13 px across;
  drawn at 13, 20 and 40 px. They fade from `ink-1` at one corner to `line-2` at the other, as
  the mockups' pixel fields fade. While a problem is open the square in the far corner is lit
  in `down`; while the homelab is degraded, in `between`; all quiet, it is `line-2` like its
  neighbours. Large and faint, a field of the same squares lies behind the sign-in and setup
  pages.
- **Behaves:** never animates; changes with the homelab's state.
- **Reads aloud:** "Overlook", then the homelab's state where it shows one.
- **On:** the sidebar's head, the rail, the tab's icon, sign-in, setup.

### State

**For** how a thing is: up, failing, degraded, down, unknown; and the marks for a notice, a
chore and new (README §4).

- **Looks:** an icon in the icon set's line, drawn as a symbol of the sprite on a 16 px grid with a 1.5 stroke:
  up a check in a circle, in `up`; failing or degraded a "!" in a circle, in `between`; down a
  "!" cut out of a filled octagon, in `down`; unknown a "?" in a circle, in `unknown`; a notice
  a "!" in a triangle, in `notice`; a chore a check in a rounded square, as Chores in the
  sidebar, in `chore`; new a four-pointed sparkle, in `new`. A "!" says something is wrong and
  its outline says how; down is the one filled icon. Two sizes: 16 px where it leads a row on
  its own, 12 beside a word, a kind icon, in a pill or in the sidebar. With its word, it is a state label: the icon, 6 px,
  the word in `small` in its state's text colour, except up, whose word stays `ink-2` so that
  green stays small.
- **Behaves:** the icon never animates. A changed state brings the arrival wash to its row
  (README §8).
- **Reads aloud:** always its word, even where only the icon shows: "down".
- **On:** everywhere.

### State pill

**For** a state where the state is the subject: a source in Sources, a close-up's head, a
setup step's answer. Drawn from the mockups' green "Live" pill.

- **Looks:** 22 px, `radius-round`, 8 px either side: the state's `-tint` behind, its `-line`
  as the edge, its icon at 12 px and its word in `label` in its `-text`: Up, Reading, Failing,
  Down, Unknown. Up is the one place green fills anything, and it is this small.
- **Reads aloud:** its word.
- **On:** Sources, a close-up's head, a source's tile, setup.

### Count

**For** how many wait: problems, chores, failing checks, new clients.

- **Looks:** a number in `meta`, 20 px tall, at least 20 px wide, 6 px either side, `radius-2`,
  as the mockups' counts beside a group: `sunk` with a line-1 edge, `ink-2`. A count of
  problems takes `down-tint`, `down-line` and `down-text`, and is the one count with colour.
  Never a number above 99: "99+".
- **Reads aloud:** with its noun: "3 chores".

### Eyebrow

**For** a short label over what follows: a sidebar group, a table's head, the headline's
first line, a section of a close-up, the specimen's chapters.

- **Looks:** `eyebrow` (Geist 500, 11 px), in capitals by `text-transform` with
  `track-eyebrow`, in `ink-3`. In Japanese, Korean and Chinese it is set without capitals or
  tracking, in `label`.
- **Reads aloud:** the word as written in `web/i18n/`, in sentence case.

### Icon box

**For** an icon that heads a tile, an empty screen or a setup step.

- **Looks:** a 28 px square, `radius-3`, a line-1 edge, nothing behind; the 16 px icon in
  `ink-2` in its middle. At 40 px, with a 20 px icon, it heads an empty screen, and it sits
  beside a title and its line, as tall as the two (README §6).
- **Reads aloud:** nothing; the words beside it say what it is.

### Chip

**For** a short fact that sorts a thing (a segment, a band, a kind, a tag), and, pressable, a
filter.

- **Looks:**
  - **A fact chip**, as the mockups' tags: 24 px, `radius-round`, a line-2 edge, nothing
    behind, its word in `label` `ink-2`, 10 px either side.
  - **A filter chip**, as the mockups' "Range Last 30 days ⌄": a 32 px pill with a line-2
    edge; the column's name in `label` `ink-3`, then its value in `label` `ink-1`, then a 12 px
    chevron in `ink-ash`. Unset, it shows the name and "Any". Set, it takes `chosen` behind and
    `chosen-line` as its edge, and a close icon in place of the chevron clears it.
- **Behaves:** a filter chip opens a menu of the column's values with their counts, and sets
  the filter in the address; Backspace in the list's search field clears the last one.
- **Reads aloud:** a filter chip is a button with its menu: "Segment, IoT, menu".

### Change

**For** how a figure moved, on yesterday or on last week.

- **Looks:** a 22 px pill, `radius-round`, a line-1 edge, nothing behind: an arrow up or down, 12 px,
  and the change in `meta` `ink-2` ("12 %"), and beside the pill, its word in `small` `ink-3` ("on
  yesterday"). Never green or ember: a change in a count is not a state.
- **Reads aloud:** "up 12 % on yesterday".
- **On:** a figure, an area's tile.

### Kind icon and logo

**For** telling at a glance what kind of thing a row is.

- **Looks:** the kind's 16 px icon in `ink-3`, in a 24 px square. An app's or tool's logo takes
  its place, in colour, in a close-up's head, on an app's or a source's tile and in the
  palette, on a `sunk` square with a line-1 edge, `radius-3`.
- **Reads aloud:** nothing; the kind is said in the row's text.

### Key hint

**For** the key that does what a button does.

- **Looks:** `micro` in `ink-3`, 20 px tall, 6 px either side, `radius-2`, a line-2 edge on
  `sunk`: ⌘K, `/`, Esc. On Windows and Linux, Ctrl K. ⌘ isn't in the served fonts, so it is a
  drawn icon.
- **Phone:** hidden.

### Time

**For** when something happened.

- **Looks:** `meta` `ink-3`: "14:02" today, "yesterday 23:40", "Tue 08:15" this week, "3 Dec"
  before. Lengths as "3 h 12 min". Relative times ("12 s ago") only for freshness.
- **Behaves:** the absolute date and time in a tooltip and in the markup.
- **Reads aloud:** the full date and time from a `time` element.

### Freshness

**For** how old the snapshot is.

- **Looks:** in the top bar: "Read 12 s ago" in `meta` `ink-3`. When a source didn't answer, the
  notice icon comes before it and the words become "2 sources missing" in `notice-text`.
- **Behaves:** updates every second without moving its neighbours; opens Sources.
- **Reads aloud:** only when a source goes missing, politely.

---

## What needs the owner

### Headline

**For** the overview's first words: how the homelab is, in a sentence.

- **Looks:** the mockups' headline, set as they set theirs.
  - **An eyebrow** in `ink-3`: the homelab's name and the time read ("Home lab · read
    14:02:31").
  - **The sentence** in `headline` `ink-1`, Regular with `track-headline`, its full stop
    standing apart: "1 problem needs you." Beneath it, 8 px down, what it is about, a heading
    in `heading` `ink-3` with `track-heading`: "Photos, down since 14:02." A last line in
    `meta` `ink-3` lists the rest, each count in `ink-1`: "**3** chores · **2** notices ·
    **112** clients".
  - **While a problem is open**, the headline sits in a tile: `section`, a line-1 edge,
    `radius-4`, 32 px inside; the full stop is `down`; `ember-glow` spreads from the tile's
    top-left corner, and a 3 px `down` square sits in its top-right corner, the other three
    corners' squares in `line-2`, as the mockups' tiles. To its right, the lane of the last 24
    hours (lanes, below), with the hours the problem has lasted in `down`.
  - **Degraded**, the same tile without the glow, the corner square and the full stop in
    `between`.
  - **All quiet**, no tile: "All quiet for 12 days." on the canvas, its full stop in `ink-1`,
    and nothing round it.
- **Behaves:** a change of state brings the arrival wash. Each hour of the lane answers a hover,
  a press and keyboard focus in the Lanes' words: the hour, and each check that failed in it.
  The lane is one stop for Tab, at the newest hour; ← → move along it, and Home and End go to
  its first and last hour.
- **Reads aloud:** the page's first heading; changes announced politely. Each hour of the lane
  says its words when the keys reach it.
- **Phone:** `headline` drops to 30/34 and the heading beneath it to 20/28; the lane goes
  under the sentence.
- **On:** the overview.

### Problem row

**For** a problem: a check its engine alerted on.

- **Looks:** `row-two` (60 px) on `section`. The down icon at 16 px; the check's name in `name` `ink-1`
  and, after it, "down" in `name` `down-text`; a second line in `small` `ink-3`: since when and
  for how long in `meta` ("since 14:02 · 18 min"), its check engine, and the reach ("Photos · 2
  people using it"). At the right: "Around 14:02" as an outlined pill and a chevron in
  `ink-ash`. No wash and no edge: the icon and the word are enough.
- **Behaves:** opens the problem's close-up. Never dismissed: it leaves when the check passes,
  and goes to the timeline. On the overview, “Snooze” offers 1, 4 or 24 hours or a local date and time.
  Choosing one moves the row below the others in this browser. It still says “down”, with “Snoozed until 15:30” on its second line
  and “Undo” in place of the snooze button. On a phone, the button sits below the text.
- **Reads aloud:** "Problem: Photos down since 14:02, 18 minutes, Gatus".
- **Phone:** the reach goes to a third line; the pill under ⋯.
- **On:** the overview, an area's overview, a close-up's Now.

### Failing row

**For** a check that fails while its engine hasn't alerted: the early warning.

- **Looks:** as a problem row at `row` (48 px), with the failing icon and "failing 2 of 3" in
  `between-text`, and no reach line.
- **On:** the overview, under the problems; Checks.

### Notice row

**For** something a source says is wrong, with no check alerting on it.

- **Looks:** `row`. The notice icon; what the source says in `body` `ink-1` ("backup of vm-104
  failed"); its source and what else it says in `meta` `ink-3`. The worst first on the overview.
- **Behaves:** opens the thing it is about. Leaves when the source stops saying it.
- **Reads aloud:** "Notice from Proxmox Backup Server: backup of vm-104 failed, 03:14".
- **On:** the overview, an area's overview, a close-up's Now.

### Chore row

**For** something the owner does while nothing is broken.

- **Looks:** `row`. The chore icon; what to do in `body` `ink-1` ("Update Jellyfin to 10.11.2",
  "Renew books.example.com, 9 days left"); where it waits in `meta` `ink-3`; at the right, the granted control as an outlined pill
  ("Update"), or "Open in Portainer" with a drawn arrow leaving the corner.
- **Behaves:** a done chore leaves with its row closing over `time-3`, after the toast.
- **On:** Chores, the overview's chore count, a close-up's Now.

### Finding row

**For** something Overlook finds that no check engine sees.

- **Looks:** as a notice row, with the new icon while unseen, then the icon of what it found; at
  the right, "Copy check address" as an outlined pill.
- **On:** Checks › Findings.

---

## What the homelab is and did

### Area tile

**For** one area on the overview: how it is, and the figure that says most. Drawn from the
mockups' tile of one figure.

- **Looks:** `section`, a line-1 edge, `radius-4`, 16 px inside, 20 px at its sides.
  - **Its head:** the area's icon in a 40 px icon box, 12 px from its name in `title` `ink-1`
    and what it holds in `small` `ink-3` 2 px beneath ("12 guests on 2 hosts"), the two lines
    exactly the box's height; at the right, its state pill while it
    isn't up.
  - **Its figure** in `figure` `ink-1`, its unit smaller in `ink-3` ("**41** %"), its label in
    `small` `ink-3` beneath, and at the right, level with it, a sparkline of ticks: 12 bars, 4 px
    wide, 2 px apart, 32 px at most, in `series-whole`, the newest in `ink-1`.
  - **Its foot**, under a line-1 rule: one line in `small` `ink-3`, the worst there is to say:
    its problem, its failing check, a source that didn't answer, its notice, or what is new
    ("3 new clients this week"), each with its icon, or else how its checks are.
- **Behaves:** the whole tile opens the area, its name the link stretched over it, but for its
  ticks: each answers a hover, a press and keyboard focus with its hour in the Figure's words
  ("14:00 – 15:00 · lookups blocked 212"). The ticks are one stop for Tab, at the newest hour;
  ← → move along them, and Home and End go to the first and last. With no reading of its hours
  it has no ticks, and an area with nothing in it has no tile.
- **Reads aloud:** "Network, degraded: 41 % of lookups blocked, 3 new clients this week"; each
  tick says its hour when the keys reach it.
- **Phone:** the tiles stack, full width, their ticks kept.
- **On:** the overview.

### Figure

**For** a number an adapter reports for today.

- **Looks:** its label in `small` `ink-3` above; the number in `figure` `ink-1` with
  `figures` (tabular digits), its unit in `figure-small` `ink-3`; beneath, the change. Where an
  adapter reports its hours, a count chart of them sits under it, 48 px tall; where it splits
  into shares, a bar of ticks shows them with their names.
- **Behaves:** hovering the hours shows each hour.
- **Reads aloud:** "Lookups blocked today: 4,812, up 12 % on yesterday".
- **On:** areas, the overview, close-ups.

### Figure strip

**For** several figures side by side, as the strip across the top of the mockups' usage
screen.

- **Looks:** one `section`, a line-1 edge, `radius-4`; the figures in a row inside it, 20 px
  inside each, separated by line-1 rules; at least 160 px each, wrapping when there is less.
- **Rail:** the overview's four go two to a row, with no line between the rows.
- **Phone:** two to a row; the change goes under the number.
- **On:** areas, close-ups, Today.

### Source tile

**For** one source, or one app, as a tile of its own: Sources, and the Apps launcher. Drawn
from the mockups' model tiles.

- **Looks:** `section`, a line-1 edge, `radius-4`, 20 px inside.
  - **Its head:** the tool's logo on its square, 40 px; its name in `title` `ink-1` with its
    kind in `small` `ink-3` 2 px beneath ("Proxmox VE · hosts and guests"), the two lines
    exactly the logo's height; at the right, the state
    pill, its icon before its word ("Reading", "1 missing", "Off").
  - **A line** in `small` `ink-2` on what it gives ("14 guests, 2 hosts, 3 stores").
  - **Fact chips:** the areas it fills.
  - **Its foot**, under a line-1 rule: three figures in `meta`, each a label in `ink-3` over a
    value in `ink-1` ("Read in 210 ms", "Every 15 s", "Since 3 Dec").
- **Behaves:** opens the source's close-up; on the Apps launcher, opens the app in its tab.
- **Phone:** one to a row.
- **On:** Sources, Apps.

### Event row

**For** something the homelab did.

- **Looks:** 40 px. Its time in `meta` `ink-3` in a fixed column, 48 px for a 24-hour clock and 80 px for a 12-hour one ("Tue 10:30 PM"); the kind's icon in
  `ink-3`; the event in `small` `ink-1` with its things as links (underlined on hover); its
  source in `meta` `ink-3` at the right. A problem or a control takes its state's icon in place of
  the kind's.
- **Behaves:** grouped under day headings in eyebrows; "Around this moment" from its menu.
- **On:** the timeline, a close-up's Timeline, the overview's Today.

### Person row

**For** someone in the household, with what they are doing.

- **Looks:** a 40 px circle, as tall as the two lines beside it, with their initials in
  `label` `ink-2` on `press`; their name in `name`; what they use now in `small` `ink-3`
  ("watching on the living-room TV"); their clients as fact chips.
- **On:** People, a close-up's reach.

---

## Lists

### Section

**For** a titled list of rows, or a chart, on an area's page.

- **Looks:** `section`, a line-1 edge, `radius-4`. A head 20 px inside: its title in `title`
  `ink-1` with a line in `small` `ink-3` beneath, and no box or logo beside it; at the right a
  count, or one link ("Show all" with a drawn arrow). Rows inside run edge to edge, separated by line-1 rules that
  start at the rows' text.
- **Reads aloud:** a region named by its title.
- **On:** every area.

### Table

**For** a list: every thing of one kind, sortable and filterable.

- **Looks:** a sticky head of eyebrows in `ink-3` on `section`, 36 px, line-1 beneath. Rows at
  `row`, line-1 between. Numbers right-aligned in `meta`; identifiers in `code`; the name
  column first, always. A sorted column's head is `ink-1` with an arrow up or down.
- **Behaves:** clicking a head sorts; again reverses. The row under the pointer gets `hover`;
  the row walked to by j and k gets a 2 px `focus` ring inside its edge, and its close-up
  follows. Columns can be shown or hidden, and the density chosen, from ⋯ in the head; the
  browser keeps both.
- **Reads aloud:** a table with its caption ("Clients, 38 of 112, sorted by last seen");
  `aria-sort` on the sorted head.
- **Phone:** the name column and one or two that matter, one line a row; the rest are in the
  close-up.
- **On:** every list.

### Row

**For** one thing in a table.

- **Looks:** one line, 48 px: the state icon; the kind icon; the name in `name` `ink-1` with a
  dotted line beneath; then its columns in `cell`. The state has no column of its own. A new thing has the new icon after
  its name; a greyed fact from a source that didn't answer is `ink-3`, its time in a tooltip.
- **Behaves:** the whole row opens the close-up; the name peeks after `delay-peek`; the
  checkbox, when shown, selects.
- **Reads aloud:** the name as a link, then the cells.

### List bar

**For** narrowing a list.

- **Looks:** a row above the table: the search field (its icon, and the key hint `/`), filter
  chips for the list's columns ("State Any", "Segment IoT", "Wi-Fi Any"), and at the right the
  count, "38 of 112", in `meta` `ink-3`, and "Clear" as a link when anything is set.
  A chip that is set has `press` behind it and a close icon, which lets it go.
- **Behaves:** typing filters at once; every filter is in the address. `/` goes to the search.
- **Phone:** the search field on its own line; the chips fold into one, Filter, and only those
  that are set stay out.

### Saved views

**For** the fixed ways of looking at a list: "New this week", "Unknown", "Poor signal".

- **Looks:** a segmented switch above the list bar, each choice with its count in `meta`; the new
  icon before "New this week". One with nothing in it is left out, and there is no All: a view
  is let go by pressing it again, or by Clear. Past four, they become one filter chip.
- **On:** every list that has them in the plan.

### Selection bar

**For** the controls that work on many rows at once.

- **Looks:** replaces the list bar while rows are selected: "3 selected" in `name`, the
  controls as outlined pills ("Mark known", "Update"), and "Clear". The box in the table's head
  selects every row shown; a selected row has `press` behind it.
- **Behaves:** a control on many asks once, listing every thing it will change.

### More rows

**For** a list longer than 200 rows.

- **Looks:** under the last row, centred: "112 more" in `small` `ink-3` and "Show all" as an
  outlined pill.

### Bar list

**For** a ranked list with a magnitude: top clients by traffic, top domains blocked.

- **Looks:** rows of 36 px: the name in `cell`, then a bar of ticks (3 px wide, 2 px apart, 14
  px tall) filled to the value in `ink-2`, the rest in `line-2`, as the mockups draw shares;
  then the value right-aligned in `meta` `ink-1` and its share in `meta` `ink-3`. Ten rows at
  most, then "All" with a drawn arrow.
- **Behaves:** hovering or pressing a bar shows its name, value and share; the name keeps its
  own tooltip.
- **Reads aloud:** a list of name, value and share.
- **On:** DNS, Clients, Media, Downloads.

---

## A close-up

### Close-up

**For** one thing: what it is and how it is, its charts, its ties, its events and every
source's facts.

- **Looks:** on `raised`, a line-2 edge, `shadow-2`, `radius-5`, 600 px over
  the right of the screen, 8 px from its top, foot and edge; the list still in view at the left,
  behind a `scrim` only on narrower screens. Its head, its jump row, then its sections stacked:
  Now, Charts, Ties, Timeline, From each source, each under an eyebrow. A foot in `meta`
  `ink-3`: "Read from UniFi and Kids' DNS at 14:02:31", and its address in `code-small`.
- **Behaves:** slides in from the right by `travel` and fades in, `time-3`. An icon button makes
  it fill the screen; another copies its address; Esc or the close icon closes it and focus returns to
  its row. The arrow keys move along the list behind it and it follows. A link inside it replaces it; the trail
  of the last five shows in its head.
- **Reads aloud:** a dialog named by the thing's name, not modal on a desktop (the list stays
  usable), modal on a phone.
- **Phone:** fills the screen with no corners; a swipe from the left edge closes it.
- **On:** every screen.

### Close-up head

**For** what the thing is, at a glance.

- **Looks:** the trail in `meta` `ink-3`; the kind icon or logo on a 56 px square,
  `radius-4` (52 on a phone), as tall as the two lines beside it: the name in `heading`
  `ink-1`, then 2 px beneath, the state pill with the check that gives it ("Down · Gatus:
  Photos", its icon first); three to five facts as name and value pairs, the name in `small` `ink-3` and the
  value in `small` `ink-1` ("Client Noor · Wi-Fi Home · 192.0.2.61"); then the controls as
  outlined pills, the rest under ⋯, and "Open in UniFi" with a drawn arrow at the right,
  always. A problem's close-up may add one line under them, in `meta` `ink-3`, its link
  in `ink-2` and underlined, that leads to Gaps where its thing's controls aren't granted.
- **Phone:** the controls wrap under the facts.

### Jump row

**For** going down a close-up to a section.

- **Looks:** list tabs, smaller: the section names in `label` `ink-3`, 40 px, line-1 beneath,
  sticky under the head; the one in view is `ink-1` with its 2 px underline.
- **Behaves:** scrolls to its section; never hides the others.

### Facts

**For** a thing's facts as name and value.

- **Looks:** two columns: names in `small` `ink-3`, values in `small` `ink-1` (identifiers in
  `code`), 32 px rows, line-1 between. A value that can be copied shows a copy icon on hover.
- **Reads aloud:** a description list.

### Side by side

**For** "From each source": every source's facts about one thing, where `same:` ties two.

- **Looks:** one column per source, its logo and name at the top in `name`; a row per fact, in
  `small`. A fact two sources give differently is shown in both, each with its source; never
  merged, never flagged as wrong.
- **Phone:** the sources stack, each its own facts.

### Ties

**For** what a thing runs on, connects through, serves and belongs to, one step out.

- **Looks:** the thing in the middle (kind icon, name, state icon) on `section` with a line-3
  edge, `radius-3`; the things tied to it around it in four groups (runs on, connects through,
  serves, belongs to), each under an eyebrow, each thing with a line-1 edge; lines in line-2, 1
  px, over the dotted grid. Each thing's state icon is the drawing's only colour.
- **Behaves:** each tied thing opens its close-up; "One step further" draws the next ring.
- **Reads aloud:** a list beside it says the same, grouped.
- **Phone:** the groups become lists.

### Chain

**For** an app's ties in order, from the person using it to its data and that data's backups.

- **Looks:** a row of things left to right, each in a 36 px pill with a line-1 edge, its kind icon,
  name and state icon, joined by 1 px line-2 lines: person › route › app › guest › host ›
  store › backup. A link that is down draws its line dashed in `down`, so the break is where it
  is.
- **Phone:** top to bottom.
- **On:** an app's close-up.

### Reach

**For** what a thing holds up: the things tied to it the other way, and the people using them
now.

- **Looks:** a line in `small` `ink-2`: "Holds up **4** guests, **2** apps · **2** people using
  them now", each a link; the full list folds out.
- **On:** a close-up's Now, a problem row, a control dialog.

---

## Charts

All charts follow README §10: grey for one series, problems washed behind, chart colours only
when series share a chart, one axis, a sentence and a table for each. A thing keeps its colour on
every chart of a screen. The table is under the sentence, folded behind "Values", the newest first,
and stays unfolded while the page reads again.

### Sparkline

**For** a figure's shape over its hours, in a row or a tile.

- **Looks:** two kinds, as the mockups have both. **Ticks:** 12 to 24 bars, 3 or 4 px wide, 2 px
  apart, in `series-whole`, the newest in `ink-1`. **A line:** 1.5 px in `ink-3`, 24 px tall, no
  axis, its last point a 4 px dot in `ink-1`. Problem stretches as `down-tint` behind either.
- **Reads aloud:** "Highest 41 % at 09:00, now 12 %".

### Line chart

**For** a measure over time: processor, memory, temperature, latency, signal.

- **Looks:** as the mockups' line over dots: a 1.5 px line in `series-line`, no fill; a 6 px dot
  in `ink-1` with a 2 px ring of the surface at its last point, and its value in `meta` `ink-1`
  beside it. Gridlines as dotted rows in `grid`, at most four; the y-axis labels at the left in
  `micro` `ink-3`; the x-axis in the owner's times. Several of the same measure share it, a line
  each in the chart colours, named at their ends. Problem stretches behind as `down-tint` (and
  failing as `between-tint`) from top to bottom, their start marked by a 1 px line in their mark
  colour.
- **Behaves:** hover draws a 1 px `line-3` crosshair and the moment; on a close-up, on every
  chart at once.
- **Phone:** 160 px tall, alternate ticks dropped.

### Count chart

**For** a count by the hour: lookups and the blocked ones, plays, uploads.

- **Looks:** as the mockups' grey bars: bars by the hour, 2 px apart, 2 px rounded tops; a whole
  in `series-whole`, its part in `series-part` in front of it from the baseline. The newest hour
  is brightest: its whole in `series-now-whole`, its part in `series-now`, and its value above it
  in `meta` `ink-1`. Two or more counts that aren't parts of one another take series 1, 2, 3 in
  order, side by side. By day over a week, it is drawn as the mockups' lollipops: a 2 px stem in
  `series-whole` and an 8 px dot at its top, today's in `ink-1`.
- **Behaves:** hover shows the hour's or the day's values.

### Lanes

**For** states over hours and days: one lane per area, or per check; and the headline's last 24
hours.

- **Looks:** a lane per row, its name at the left; each hour a cell 12 px tall with 2 px between,
  `radius-1`: `line-1` while up, `between` while failing or degraded, `down` while down, nothing
  where unknown. Events as 1 px ticks above. Hours along the top in `micro` `ink-3`, the newest
  at the right with "now".
- **Behaves:** drag across to choose a stretch; click a moment for "around it".
- **Over a week:** a cell is four hours, and its hours are named by the day, the last "Today". A
  switch at the head changes the lanes between areas and checks.
- **Phone:** the same lanes, their cells 1 px apart.
- **On:** the timeline, the headline.

### Result strip

**For** a check's last results, one cell each.

- **Looks:** a cell for each result the snapshot keeps, 30 of them, 4 px wide, 2 px apart, 20 px tall, `radius-1`: passing in `line-2` (grey,
  not green), failing in `between`, alerted in `down`. Newest at the right.
- **Behaves:** each cell shows its time and result on hover.
- **On:** Checks, a check's close-up.

### Backup grid

**For** which guests were backed up which night.

- **Looks:** a row per guest, a column per night, 14 px squares 2 px apart, `radius-1`: a done
  backup in `line-2`, a failed one in `down`, none as an empty
  `line-1` outline. Nights along the top in `micro`, newest at the right.
- **On:** Storage › Backups.

### Presence grid

**For** the hours a client was online over the last week (the memory, ADR 0022).

- **Looks:** as the backup grid: a row per day, oldest first, with its weekday at the left in
  `micro` `ink-3`; a column per hour of the day, squares up to 16 px, 2 px apart, `radius-1`; an hour online in `series-whole`, an hour offline an empty `line-1` outline, an hour before
  the first reading or after now left blank. The hours 00, 06, 12 and 18 are named
  along the foot in `micro` `ink-3`. It is grey, since being online is no state.
- **Behaves:** hovering, pressing or the keys reaching an hour shows its day, its hour and
  "Online" or "Offline", as the busiest hours do. The grid is one stop for Tab, at the newest
  hour; ← → move along the hours, and Home and End go to the first and last.
- **Reads aloud:** a group named "Online in 96 of the last 168 hours"; each hour says its words
  when the keys reach it.
- **On:** a client's close-up, under Charts.

### Room meter

**For** how full a store or a disk is, in a row.

- **Looks:** a bar of 40 ticks, 20 in a row or a tile, 3 px wide, 2 px apart, 14 px tall, filled to the share in `ink-2`,
  the rest in `line-2`. It stays grey however full it is; it takes `between` or `down` only while
  a check that watches the store is failing or down, since Overlook draws no line of its own for
  too full. Beside it: "1.8 of 4 TB" in `meta` `ink-1` with "45 %" in `ink-3`, and the days until
  full when the memory can tell. In a right-aligned column the share after it takes the width of
  "100 %", so that every meter in the column starts at the same place.
- **Behaves:** hover, a press or the keyboard reaching its row shows the hover box: "31 % used ·
  11 TB free of 16 TB", and " · full in about 40 days" after it when the memory forecasts it.
  Letting go of a press in a row still opens the row's close-up.
- **On:** Storage, a store's or a disk's close-up.

### Gauge

**For** one share on its own, large: a store's room, a host's processor. Drawn from the mockups'
dial.

- **Looks:** 48 ticks round three quarters of a circle, 2 px wide and 10 px long, filled to the
  share in `ink-1`, the rest in `line-2`; in the middle the share in `figure` and "of 4 TB" in
  `small` `ink-3`. Grey, unless a check watching it is failing or down, as the room meter.
- **Behaves:** hover or a press shows the hover box, in the room meter's words for the same store.
- **Reads aloud:** "Pool tank, 45 % full, 1.8 of 4 TB".
- **On:** a store's close-up, a host's close-up.

### Range bars

**For** a spread from least to most: a check's response time over a day, a disk's temperature.
Drawn from the mockups' fastest-to-slowest bars.

- **Looks:** a row per thing: its name, then a 6 px bar, `radius-round`, in `series-whole` from
  its least to its most on a shared scale, with its middle as a 2 px `ink-1` tick; the least and
  most in `meta` `ink-3` at its ends, or in a table's column the middle alone, right-aligned in a
  60 px slot after the bar, so that the column's numbers end in one line. The scale is a
  square root, so that one slow thing doesn't squeeze the others to a tick.
- **Behaves:** hover or a press shows the hover box: the window, "The last passing results, up
  to 30", then the fastest, middle and slowest. Releasing a press in a row still opens the row's
  close-up; in a table the keyboard stops at the row, not the bar, whose words are spoken.
- **Reads aloud:** "Photos: 42 to 310 ms, middle 88".
- **On:** Checks, a disk's close-up.

### Hour strip

**For** the busiest hours: 24 cells of one day, or 7 × 24 of a week.

- **Looks:** as the mockups' busiest hours: squares up to 16 px, 2 px apart, `radius-1`, in the six
  greys `seq-1` to `seq-6`, more being further from the surface; at its head "Less", the six steps
  and "More" in `micro` `ink-3`.
- **Behaves:** hovering, pressing or the keys reaching an hour shows its day, its hour and its
  count. The week is one stop for Tab, at the newest hour; ← → move along the hours, and Home and
  End go to the first and last.
- **Reads aloud:** a group named by its busiest hour; each hour says its words when the keys
  reach it.
- **On:** a resolver's close-up, over a week of its lookups.

### Share ring

**For** a whole split into two to four parts: a store's room by kind, lookups by type. Drawn from
the mockups' ring with its legend.

- **Looks:** a ring 120 px across, 14 px thick, its parts in the chart colours in order and the
  rest in `series-other`, 2 px of the surface between parts; the whole in the middle in
  `figure-small` with its label in `micro` `ink-3`. Beside it the legend: per part a dot, its
  name in `small` `ink-2`, its value in `meta` `ink-1` and its share in `meta` `ink-3`.
- **Reads aloud:** the legend, as a list.
- **On:** Storage, DNS.

### Range switch

**For** the range a screen's charts show: 24 h, 7 d, 30 d.

- **Looks:** a segmented switch in the screen head; 30 d only with the memory.
- **Behaves:** every chart on the screen changes together; the range goes in the address.

### Moment

**For** the values at the moment under the pointer.

- **Looks:** on `raised`, a line-2 edge, `shadow-1`, `radius-3`, 12 px inside: the time in
  `meta` `ink-3`, then each series as its dot, name in `small` `ink-2` and value in `meta`
  `ink-1`; then that moment's events in `small`.
- **Behaves:** follows the pointer, flips sides at the edge, never covers the crosshair.

### Hover box

**For** the values of a chart or a meter with no crosshair, a result's time and a word's meaning:
the one box every hover on the page shows.

- **Looks:** as the moment's box, on `raised` with a `line-2` edge, `shadow-1`, `radius-3`, 12 px
  inside: a title in `meta` `ink-3`, then any rows as the moment's, then a line in `small`.
- **Behaves:** shows over the pointer, or under a finger while it presses, and under it where
  there is no room above; the keyboard reaching what carries it shows it over that, and leaving
  hides it. It never takes a press, so a row under it still opens.
- **Reads aloud:** nothing of its own; what carries it says the same words to a screen reader.
- **On:** every screen: result strips, Timeline lanes, the overview's headline hours and area
  tiles' ticks, figure hours, the room meter and gauge, range bars, bar lists' bars, presence
  grids and hour strips, a switch front's ports, an address map's addresses.

### Legend

**For** naming the series of a chart that has two or more.

- **Looks:** at the chart's top right, or beside a share ring: a round 8 px dot, then
  the name in `small` `ink-2`, and where it helps the value in `meta` `ink-1`.
- **Behaves:** hovering a name brings its series forward and dims the rest to 30 %.

---

## The network

### Map

**For** how the network hangs together: the gateway, switches, access points and their clients.

- **Looks:** a tree drawn left to right over the dotted grid: devices as 36 px pills on `section`
  with a line-1 edge, their kind icon and name, and their state icon; clients folded into counts per
  port or access point ("14 on Wi-Fi Home"); lines in line-2, 1 px, 2 px for 10 Gb/s links. A
  line whose port is down is dashed in `down`. Layers (segments, Wi-Fi) colour lines by the chart
  colours with a legend, only when the owner turns one on.
- **Behaves:** drag to pan, wheel or pinch to zoom; a device opens its close-up; a count unfolds
  its clients.
- **Reads aloud:** a list beside it says the same, as a tree.
- **Phone:** the list first; the map behind a button.
- **On:** Network › Map.

### Switch front

**For** a switch's ports as they sit on it.

- **Looks:** the ports in their rows, each a 28 × 22 px socket, `radius-1`: empty as a line-2
  outline; linked on `press`, its speed as one of the six greys along its foot (10, 100, 1000
  Mb/s, 2.5, 5 and 10 Gb/s, from the second step); PoE as a small bolt icon; down where something
  should be, a dashed `down` outline. The port's number in `micro` beneath.
- **Behaves:** hover peeks what plugs in; click opens the port.
- **Phone:** scrolls sideways inside its section.
- **On:** a switch's close-up.

### Address map

**For** a segment's addresses: which are held, kept or free.

- **Looks:** a 16 × 16 grid for a /24, 14 px cells 2 px apart, `radius-1`: held by a client in
  `ink-3`; kept for one (a fixed lease) in `press` with an `ink-3` dot; the DHCP range outlined in
  line-3; free in `sunk`. A new client's address is `new-tint` with a `new` edge.
- **Behaves:** hover peeks the client; click opens it.
- **On:** a segment's close-up.

### Signal

**For** a Wi-Fi client's signal.

- **Looks:** four 3 px bars rising, filled to the signal (good, fair, poor) in `ink-2`, the rest
  in `line-2`, and the value "−67 dBm" in `meta` `ink-3`. A poor signal is not a state and takes
  no colour.
- **On:** Clients, a client's close-up, Wi-Fi.

---

## Over the page

### Peek

**For** a thing's state, kind and three facts, without leaving.

- **Looks:** on `raised`, a line-2 edge, `shadow-1`, `radius-4`, 280 px wide, 16 px inside: the
  kind icon and name in `name`, the state pill, its kind in `small` `ink-3`, three facts, and "Open"
  with Enter's key hint.
- **Behaves:** opens after `delay-peek` of hover on a name, on focus with Space held, or on a long
  press on a phone; closes 150 ms after the pointer leaves both. Never needed to learn anything:
  everything in it is also in the close-up.
- **Reads aloud:** a tooltip described by the name.

### Palette

**For** finding any thing, screen or control from anywhere.

- **Looks:** on `raised`, a line-2 edge, `shadow-2`, `radius-5`, 640 px wide, 20 % from the top,
  over a `scrim`. As the mockups' prompt box: a 56 px field with its search icon and the key hint
  Esc; under it, scope chips (All, Things, Screens, Controls) as a segmented switch. Then results
  in groups under eyebrows ("Recent", "Things", "Screens", "Controls"): each a 44 px row,
  `radius-3`, with the kind icon or logo, the name with the typed letters in `ink-1` and the
  rest in `ink-2`, and its kind and state at the right in `meta`. The chosen row has `press`
  behind it. A foot of key hints: the arrow keys to move, Enter to open, ⌘ Enter to open in its source, `>`
  for controls.
- **Behaves:** opens with ⌘K or `/`, `time-3`, growing from 98 %. Recent things before any
  typing. A control picked from it opens its dialog.
- **Reads aloud:** a combobox with a listbox; the count of results announced.
- **Phone:** fills the screen from the top, the field first.

### Menu

**For** the rest of a thing's controls, a row's choices, and a filter chip's values.

- **Looks:** on `raised`, a line-2 edge, `shadow-1`, `radius-4`, 4 px inside; rows of 32 px,
  `radius-3`, in `small` `ink-1`, an icon in `ink-3` at the left, a count or key hint at the
  right, groups split by line-1. The chosen value has a tick.
- **Behaves:** keys move through it; Esc closes it and returns focus.

### Control dialog

**For** asking before a control changes anything.

- **Looks:** on `raised`, a line-2 edge, `shadow-2`, `radius-5`, 440 px, 24 px inside, over a
  `scrim`. An icon box with the control's icon; the question as its title in `heading`:
  "Restart immich-server?"; what will happen in `body` `ink-2`: "It stops for about 30 s. Photos
  is down while it restarts."; the reach as rows with state icons ("2 people using Photos now"); the
  source it goes through in `meta` `ink-3`. Buttons at the foot, right: "Cancel" outlined and the
  verb with its object as the primary: "Restart immich-server".
- **Behaves:** opens with `time-3`; focus starts on Cancel; Enter doesn't confirm until the
  primary is focused. The record notes it either way.
- **Reads aloud:** an alert dialog, its title and description.
- **Phone:** a sheet from the bottom, `radius-5` at its top corners, the buttons full width, the
  primary on top.

### Toast

**For** the answer to a control.

- **Looks:** bottom right, on `raised`, a line-2 edge, `shadow-2`, `radius-4`, 360 px, 16 px
  inside: the outcome's icon (up's for done, down's for failed), what came of it in
  `name` ("immich-server restarted") and which source answered, and how fast, in `small` `ink-3`
  ("Portainer answered in 3.1 s"), and Undo where the source can take it back, as an outlined
  pill. A failed one says why, and has a close button.
- **Behaves:** stays 6 s, or until the pointer leaves it; a failure stays until closed. Slides up
  by `travel`, `time-2`.
- **Reads aloud:** a polite `status` region; an assertive `alert` for a failure.
- **Phone:** across the bottom, above the bottom bar.

### Keys sheet

**For** every key, after `?`.

- **Looks:** a dialog of two columns: what a key does in `small` `ink-2` and its key hints at the
  right, grouped under eyebrows (Go, Lists, A close-up, Anywhere).

---

## Controls and fields

### Button

**For** doing something: a granted control, a form's submit, "Open in its source".

- **Looks:** `control` tall (32 px, 44 on touch), `radius-round`, its words in `name`, 14 px
  either side, an icon of 16 px before them where it helps. Two kinds, as the mockups have:
  - **Primary**, one per screen at most: `act-fill` behind, `on-act` words, hover
    `act-fill-hover`. Paper on carbon, carbon on paper; never ember.
  - **Outlined**, the usual: nothing behind, a line-2 edge, `ink-1` words; hover `hover`.
  - **A link that acts** ("Clear", "Show all") is `ink-1` words, underlined on hover, with no
    pill. "Open in UniFi" carries a drawn arrow leaving its corner, saying it leaves Overlook.
- **Behaves:** pressed, `press` for `time-1`. Running, it keeps its width and shows
  "Restarting…", disabled. Disabled, its words are `ink-3` with a reason in its tooltip, and it
  is still focusable.
- **Reads aloud:** its words; running, "busy".

### Icon button

**For** a control with a well-known icon: close, expand, copy, more, fold.

- **Looks:** a 32 px square (44 on touch), `radius-3`, the 16 px icon in `ink-2`; hover `hover`
  and `ink-1`.
- **Reads aloud:** its name, always set: "Close".

### Segmented switch

**For** a choice of two to four: the range, the saved views, the palette's scopes, the look in
Settings.

- **Looks:** as the mockups' pills: 32 px, `radius-round`, `sunk` with a line-1 edge, 2 px
  inside; each choice in `label` `ink-3`; the chosen one on `raised`, `ink-1`, `radius-round`,
  with a line-2 edge.
- **Reads aloud:** a radio group.

### Toggle

**For** something on or off: a viewer preference.

- **Looks:** 36 × 20 px track, `radius-round`, 16 px thumb; off is `line-2` with a `section`
  thumb; on is `act-fill` with an `on-act` thumb at the right. The mockups' toggles are ember;
  here they are ink. Its label to its left, the whole row pressable.
- **Reads aloud:** a switch with its state.

### Field

**For** typing: search, a source's address, a name for a client.

- **Looks:** `field` tall (36 px, 44 on touch), `sunk` with a line-1 edge, `radius-3`, 12 px
  inside, text in `body` (16 px on touch, so the phone doesn't zoom); its label above in `label`
  `ink-2`; help beneath in `small` `ink-3`; an error beneath in `down-text` with the down icon, the edge
  `down`.
- **Behaves:** hover takes the edge to line-2; focus draws the 2 px `focus` ring outside it.

### Select

**For** one choice of many: a source's kind, a language.

- **Looks:** as a field, its value in `body` `ink-1` and a 12 px chevron in `ink-ash` at its end,
  as the mockups' "Primary ⌄". Opens a menu.
- **Reads aloud:** a combobox with its value.

### Checkbox

**For** selecting rows, and yes-or-no settings.

- **Looks:** 16 px, `radius-1`, a line-3 edge; checked fills `act-fill` with an `on-act` tick. Its
  target is the full row height.

### Copy block

**For** what the owner takes away exactly: the YAML of a source, a check's address.

- **Looks:** `code` on `sunk`, a line-1 edge, `radius-3`, 16 px inside, scrolling sideways; a
  "Copy" outlined pill at its top right that says "Copied" for 2 s.

### Log lines

**For** the last lines of a guest's log, read live.

- **Looks:** `code-small` on `sunk`, each line's time in `ink-3` and its text in `ink-1`; lines a
  source marks as errors start with the notice icon, the line itself stays ink. "Follow" as a toggle
  at the top; a search field narrows the lines.
- **Behaves:** follows the newest while Follow is on, stops when the owner scrolls up.
- **On:** a Docker guest's close-up.

---

## Screens in waiting

### All quiet

**For** a screen with nothing wrong.

- **Looks:** on the overview, the headline "All quiet for 12 days." and nothing in its place where
  problems would be. In a list of problems or chores: one line in `small` `ink-3` ("No chores
  waiting") with the up icon. Never a picture.

### Nothing to show

**For** a screen no source fills.

- **Looks:** as the mockups' highlight tiles: a tile on `section`, a line-1 edge, `radius-4`, a
  2 px `line-2` square in each corner, 32 px inside. A 40 px icon box; a sentence in `title`
  ("Nothing reads your network yet."), and what would fill it in `body` `ink-2` ("A gateway, a
  controller or a DHCP server fills this list."); the kinds of source Overlook reads for it as
  fact chips that link to the README; the YAML to add one as a copy block.

### Loading

**For** a screen whose snapshot hasn't come yet.

- **Looks:** its shape in grey: the head's words as `press` bars, `radius-1`; rows as `line-1`
  bars of varied length; still, no shimmer. After 3 s, a line names the sources it waits on.

### Missing source

**For** facts from a source that didn't answer.

- **Looks:** the facts it last gave in `ink-3`, with "read 14:02" beside; with nothing kept, "—
  AdGuard Home didn't answer" in `meta` `ink-3` where the value would be.

### Signed out

**For** a control the owner hasn't signed in for.

- **Looks:** the control's place holds "Sign in to restart" as an outlined pill. Ungranted
  controls are not shown at all.

---

## Setting up

### Setup step

**For** the setup page: one source to read, tried once.

- **Looks:** a column 560 px wide on `canvas`, over the mark's faint field. Each step a tile: an
  eyebrow with its number ("Step 2 of 3"), its title in `heading`, the fields, and "Try it" as
  the primary button. Its answer below, as a state pill and a line: "Reading" and what it read
  ("Read 14 guests from pve.example.com"), or "Didn't answer", with the down icon, and why, in words a person can
  act on.

### Sign-in

**For** signing in, where a control needs it.

- **Looks:** the mark at 40 px and "Overlook" in `display` in the middle of `canvas`, over the
  mark's faint field; under them a 360 px tile: one password field and "Sign in" as the primary
  button, full width. A wrong password says so under the field.

### Gap

**For** what the config lacks for Overlook to do all it can, on Settings' Gaps.

- **Looks:** a section: its title in `heading` says what is lacking, the line under it how to
  close it, then the rows it needs, such as a source's controls by level, and a copy block with
  the lines to paste. The restart closes the screen as a `detail` line. Neutral throughout: no
  ember and no state colour, since a gap is a choice the config hasn't made, not a fault. No
  button dismisses it.
- **Reads aloud:** the section by its title; its Copy described by the same title.
