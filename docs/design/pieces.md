# The pieces

Every piece the [screens](../screens/README.md) are built from, and only those. Each is
drawn in [specimen.html](specimen.html) and takes its values from [tokens.css](tokens.css);
[README.md](README.md) says why they look as they do.

Each piece says:

- **For**: the one job it does;
- **Looks**: its parts, in order, and the tokens they take;
- **Behaves**: what it does under the pointer, the keys and time;
- **Reads aloud**: what a screen reader says;
- **Phone**: how it changes under 720 px;
- **On**: the screens that use it.

Tokens are named without their `--o-` prefix: `ink-2` is `--o-ink-2`.

## Contents

| Group | Pieces |
| --- | --- |
| [The frame](#the-frame) | sidebar · top bar · band · bottom bar · screen head · list tabs |
| [Marks](#marks) | state · count · chip · kind glyph and logo · key hint · time · freshness |
| [What needs the owner](#what-needs-the-owner) | headline · problem row · failing row · notice row · chore row · finding row |
| [What the homelab is and did](#what-the-homelab-is-and-did) | area block · figure · figure row · event row · person row |
| [Lists](#lists) | section · table · row · list bar · saved views · selection bar · more rows · bar list |
| [A close-up](#a-close-up) | close-up · close-up head · jump row · facts · side by side · ties · chain · reach |
| [Charts](#charts) | sparkline · line chart · count chart · lanes · result strip · backup grid · room meter · hour strip · range switch · moment · legend |
| [The network](#the-network) | map · switch front · address map · signal |
| [Over the page](#over-the-page) | peek · palette · menu · control dialog · toast · keys sheet |
| [Controls and fields](#controls-and-fields) | button · icon button · segmented switch · toggle · field · checkbox · copy block · log lines |
| [Screens in waiting](#screens-in-waiting) | all quiet · nothing to show · loading · missing source · signed out |
| [Setting up](#setting-up) | setup step · sign-in |

---

## The frame

### Sidebar

**For** saying where to go, and what waits there.

- **Looks:** on `sunk`, 232 px wide. Overlook's name and the homelab's state glyph at the
  top. Then groups, each with a `label` in `ink-3`, no capitals: Overview, Chores, Timeline;
  Areas (the five, each with its state glyph at the right); Watching (Checks, People);
  Pinned (the apps the owner pinned, with their logo and state); then Sources and Settings at
  the foot. An entry is 32 px: a 16 px icon in `ink-3`, its name in `name` `ink-2`, a count
  at the right. The screen the owner is on has `press` behind it and its name in `ink-1`;
  its icon turns `ink-1`, never blue, since being here is not something to do.
- **Behaves:** hover lays `hover` behind an entry. Counts change in place without moving.
  An area with nothing in it isn't listed.
- **Reads aloud:** a navigation landmark, "Overlook"; each entry its name, its state and its
  count: "Network, degraded, 1 failing".
- **Phone:** becomes the bottom bar. From 720 to 1100 px it narrows to a 56 px rail of icons
  with their state glyphs and counts, the names in a tooltip.
- **On:** every screen.

### Top bar

**For** where the owner is, how fresh it is, and search.

- **Looks:** 52 px on `canvas`, line-1 beneath. The trail at the left in `small`: each step
  a link in `ink-2`, the last in `ink-1`, separated by › in `ink-3`. At the right: the
  freshness, then the search button (a field-shaped button, "Search", and its key hint
  ⌘K), then, when signed in, the owner's sign-out.
- **Behaves:** stays at the top while the screen scrolls, and gains a shadow only once
  something is under it.
- **Reads aloud:** a banner landmark; the trail as a breadcrumb navigation.
- **Phone:** a back chevron with the parent's name, the freshness as a glyph and "12 s", and
  ⋯ for the menu.
- **On:** every screen.

### Band

**For** something wrong with Overlook's own view, or a control running. Only then.

- **Looks:** under the top bar, full width, 36 px. `amber-tint` with an `amber-line` edge for
  a source that didn't answer: △, its name, what it costs ("AdGuard Home didn't answer at
  14:02; DNS shows its last reading"), and "Sources" as a link. `blue-tint` for a control
  running: a still progress bar and "Restarting immich-server…". Never red: a problem
  belongs to the homelab, not to Overlook's view, and is in the headline.
- **Behaves:** appears and leaves with `time-2`; never covers the screen, pushes it down.
  Several reasons stack, two at most, then "and 2 more".
- **Reads aloud:** a polite `status` region.
- **Phone:** one line, ending in ⋯.
- **On:** every screen, when needed.

### Bottom bar

**For** getting around on a phone.

- **Looks:** 56 px plus the safe area, on `section` with line-1 above. Five entries: Overview,
  Areas, Search, Chores, Timeline, each a 20 px icon over a `micro` label, counts as a dot
  with a number on the icon's corner. The one the owner is on is `ink-1`, the rest `ink-3`.
- **Behaves:** stays while the page scrolls; Areas opens the five areas as large rows with
  their states.
- **Reads aloud:** a navigation landmark.
- **On:** every screen under 720 px.

### Screen head

**For** naming a screen and holding what works on all of it.

- **Looks:** the screen's name in `heading`, a line in `small` `ink-2` that says what it
  holds ("112 clients on 4 segments, 3 new this week"), and at the right the range switch
  where the screen has charts, then the screen's own buttons.
- **On:** every area's overview and list.

### List tabs

**For** moving between an area's overview and its lists: Network's Map, Clients,
Devices, Wi-Fi, Segments, DNS, VPN, Internet.

- **Looks:** a row of words in `name` `ink-2`, 40 px tall, under the screen head, line-1
  beneath. The one in view is `ink-1` with a 2 px `ink-1` underline. A count in `meta`
  `ink-3` follows a tab's name where something waits there.
- **Behaves:** each tab is a link to its address; ← → move along them when one is focused.
- **Reads aloud:** a navigation list; the current one says "current page".
- **Phone:** scrolls sideways, the current one scrolled into view; never wraps.
- **On:** every area.

---

## Marks

### State

**For** how a thing is: up, failing, degraded, down, unknown; and the marks for a notice, a
chore and new (README §3).

- **Looks:** the glyph, drawn as SVG on a 12 px square: ● up in `up`, ◐ failing or degraded
  in `between`, ■ down in `down`, ○ unknown in `unknown`, △ notice in `notice`, ◆ chore in
  `chore`, ✦ new in `new`. Three sizes: 10 px in the sidebar, 12 in rows, 16 in heads. With
  its word, it is a state label: the glyph, 6 px, the word in `small` in its state's text
  colour, except up, whose word stays `ink-2` so that green stays quiet.
- **Behaves:** the glyph never animates. A changed state brings the arrival tint to its row
  (README §7).
- **Reads aloud:** always its word, even where only the glyph shows: "down".
- **On:** everywhere.

### Count

**For** how many wait: problems, chores, failing checks, new clients.

- **Looks:** a figure in `label` with tabular digits, on `press`, 18 px tall, 6 px either
  side, `radius-round`. Problems take `down-tint` and `down-text`; everything else stays
  grey. Never a number above 99: "99+".
- **Reads aloud:** with its noun: "3 chores".

### Chip

**For** a short fact that sorts a thing: a segment, a band, a kind, a tag. And, pressable,
a filter.

- **Looks:** a fact chip is `label` in `ink-2` on `section`, line-2 edge, 22 px tall, `radius-2`.
  A filter chip is a 28 px button of the same shape; set, it takes `chosen` with a
  `blue-line` edge and `blue-text`, and an ✕ to clear it.
- **Behaves:** a filter chip sets the filter in the address; Backspace in the list's search
  field clears the last one.
- **Reads aloud:** a filter chip is a toggle button with its state: "Segment IoT, pressed".

### Kind glyph and logo

**For** telling at a glance what kind of thing a row is.

- **Looks:** the kind's 16 px icon in `ink-3`, in a 24 px square. An app's or tool's logo
  takes its place in a close-up's head, the Apps launcher and the palette, in colour, on a
  `sunk` square with `radius-2`.
- **Reads aloud:** nothing; the kind is said in the row's text.

### Key hint

**For** showing the key that does what a button does.

- **Looks:** `micro` in `ink-3` on `sunk`, line-2 edge, 18 px tall, `radius-1`: ⌘K, `/`, Esc.
  On Windows and Linux, Ctrl K.
- **Phone:** hidden.

### Time

**For** when something happened.

- **Looks:** `meta` `ink-3`, tabular: "14:02" today, "yesterday 23:40", "Tue 08:15" this
  week, "3 Dec" before. Lengths as "3 h 12 min". Relative times ("12 s ago") only for
  freshness.
- **Behaves:** the absolute date and time in a tooltip and in the markup.
- **Reads aloud:** the full date and time from a `time` element.

### Freshness

**For** how old the snapshot is.

- **Looks:** in the top bar: "Read 12 s ago" in `meta` `ink-3` after a 6 px ● in `ink-3`.
  When a source didn't answer, the ● becomes △ in `notice` and the words "2 sources missing"
  in `amber-text`.
- **Behaves:** updates every second without moving its neighbours; opens Sources.
- **Reads aloud:** only when it turns amber, politely.

---

## What needs the owner

### Headline

**For** the overview's first words: how the homelab is, in a sentence.

- **Looks:** the homelab's state glyph at 16 px, then the sentence in `headline` `ink-1`:
  "All quiet for 12 days", "1 problem needs you", "2 checks failing, nothing down". A line in
  `small` `ink-2` beneath says what the counts are ("Photos down since 14:02 · 3 chores ·
  read 12 s ago"). Down or degraded, the headline sits on its state's tint with its line,
  `radius-3`; otherwise on the canvas, with nothing round it.
- **Behaves:** a change of state brings the arrival tint.
- **Reads aloud:** the page's first heading; changes announced politely.
- **Phone:** `headline` drops to 24/30.
- **On:** the overview.

### Problem row

**For** a problem: a check its engine alerted on.

- **Looks:** 56 px, on `section`, a 3 px `down` edge at its start. ■ at 16 px; the check's
  name in `name` `ink-1` and what it watches; a second line in `small` `ink-2`: since when
  and for how long ("since 14:02 · 18 min"), its check engine, and the reach ("Photos · 2
  people using it"). At the right: "Around 14:02" as a quiet button and the chevron.
- **Behaves:** opens the problem's close-up. Never dismissed: it leaves when the check
  passes, and goes to the timeline.
- **Reads aloud:** "Problem: Photos down since 14:02, 18 minutes, Gatus".
- **Phone:** the reach goes to a third line; the button under ⋯.
- **On:** the overview, an area's overview, a close-up's Now.

### Failing row

**For** a check that fails while its engine hasn't alerted: the early warning.

- **Looks:** as a problem row at 48 px with a 3 px `between` edge and ◐, "failing 2 of 3"
  in `amber-text`, no reach line.
- **On:** the overview, under the problems; Checks.

### Notice row

**For** something a source says is wrong, with no check alerting on it.

- **Looks:** 44 px, no edge. △ in `notice`; what the source says in `body` `ink-1`
  ("backup of vm-104 failed"); its source and time in `meta` `ink-3`. Grouped under its area
  on the overview.
- **Behaves:** opens the thing it is about. Leaves when the source stops saying it.
- **Reads aloud:** "Notice from Proxmox Backup Server: backup of vm-104 failed, 03:14".
- **On:** the overview, an area's overview, a close-up's Now.

### Chore row

**For** something the owner does while nothing is broken.

- **Looks:** 44 px. ◆ in `chore`; what to do in `body` `ink-1` ("Update Jellyfin to
  10.11.2"); where it waits in `meta` `ink-3`; at the right, the granted control as a
  secondary button ("Update"), or "Open in Portainer ↗".
- **Behaves:** a done chore leaves with its row collapsing over `time-3`, after the toast.
- **On:** Chores, the overview's chore count, a close-up's Now.

### Finding row

**For** something Overlook finds that no check engine sees.

- **Looks:** as a notice row, with ✦ in `new` while unseen, then the glyph of what it found;
  at the right, "Copy check address" as a quiet button.
- **On:** Checks › Findings.

---

## What the homelab is and did

### Area block

**For** one area on the overview: how it is, and the two or three figures that say most.

- **Looks:** a section with the area's 16 px icon and name in `title`, its state label at
  the right; then two or three figures in `figure-small` with their labels; then one
  sparkline in grey across the foot; then any notice in one line. No colour unless its state
  needs it: a degraded area's block gets a 3 px `between` edge at the top, a down one a
  `down` edge.
- **Behaves:** the whole block opens the area; a figure opens the list it counts.
- **Reads aloud:** "Network, degraded: 112 clients, 3 new, 41 % blocked".
- **Phone:** the five stack as rows: icon, name, state, one figure.
- **On:** the overview.

### Figure

**For** a number an adapter reports for today.

- **Looks:** its label in `label` `ink-2` above; the number in `figure` `ink-1`, tabular,
  with its unit in `meta` `ink-3`; beneath, in `meta`, the change on yesterday with ↑ or ↓
  and its word ("↑ 12 % on yesterday"), in `ink-3`. Optionally a sparkline of its hours, or
  the shares it splits into as one bar of grey steps with their names.
- **Behaves:** hovering the sparkline shows each hour.
- **Reads aloud:** "Lookups blocked today: 4,812, up 12 % on yesterday".
- **On:** areas, the overview, close-ups.

### Figure row

**For** several figures side by side.

- **Looks:** figures in a row, separated by line-1 rules, never framed; they wrap at
  140 px each.
- **On:** areas, close-ups.

### Event row

**For** something the homelab did.

- **Looks:** 36 px. Time in `meta` `ink-3`, tabular, in a fixed column; the kind's icon in
  `ink-3`; the event in `small` `ink-1` with its things as links in `ink-1` (underlined on
  hover); its source in `meta` `ink-3`. A problem or a control in the list takes its glyph
  in place of the icon.
- **Behaves:** grouped under day headings; "Around this moment" from its menu.
- **On:** the timeline, a close-up's Timeline, the overview's Today.

### Person row

**For** someone in the household, with what they are doing.

- **Looks:** a 24 px circle with their initials on `press`; their name in `name`; what they
  use now in `small` `ink-2` ("watching on the living-room TV"); their clients as chips.
- **On:** People, a close-up's reach.

---

## Lists

### Section

**For** a titled list of rows, or a chart, on an area's page.

- **Looks:** `section` surface, line-2 edge, `radius-3`. A 44 px head: its title in `title`,
  a count in `meta` `ink-3`, and at the right one quiet link ("All 112 →"). Rows inside run
  edge to edge, separated by line-1.
- **Reads aloud:** a region named by its title.
- **On:** every area.

### Table

**For** a list: every thing of one kind, sortable and filterable.

- **Looks:** a sticky head of `label` `ink-3` on `section`, line-2 beneath. Rows at `row`
  height, line-1 between. Numbers right-aligned with tabular digits; identifiers in `code`;
  the name column first, always. A sorted column's head is `ink-1` with ↑ or ↓.
- **Behaves:** clicking a head sorts; again reverses. The row under the pointer gets
  `hover`; the row walked to by j and k gets a 2 px `focus` ring inside its edge, and its
  close-up follows. Columns can be shown or hidden, and the density chosen, from ⋯ in
  the head; the browser keeps both.
- **Reads aloud:** a table with its caption ("Clients, 38 of 112, sorted by last seen");
  `aria-sort` on the sorted head.
- **Phone:** the name column and one or two that matter; the rest go into the row's second
  line.
- **On:** every list.

### Row

**For** one thing in a table.

- **Looks:** the state glyph; the kind glyph; the name in `name` `ink-1` with a second line
  in `small` `ink-2` where the list has one; then its columns. A new thing has ✦ after its
  name; a greyed fact from a source that didn't answer is `ink-3` with its time in a tooltip.
- **Behaves:** the whole row opens the close-up; the name peeks after 400 ms; the checkbox,
  when shown, selects.
- **Reads aloud:** the name as a link, then the cells.

### List bar

**For** narrowing a list.

- **Looks:** a row above the table: the search field (with ⌕ and the hint `/`),
  filter chips for the list's columns ("State", "Segment", "Wi-Fi"), and at the right the
  count, "38 of 112", in `meta` `ink-2`, and "Clear" when anything is set.
- **Behaves:** typing filters at once; every filter is in the address.
- **Phone:** the search field on its own line; chips scroll sideways.

### Saved views

**For** the fixed ways of looking at a list: "New this week", "Unknown", "Poor signal".

- **Looks:** filter chips above the list bar, each with its count; the set one is
  `chosen`. ✦ before "New this week".
- **On:** every list that has them in the plan.

### Selection bar

**For** the controls that work on many rows at once.

- **Looks:** replaces the list bar while rows are selected: "3 selected", the controls as
  secondary buttons ("Mark known", "Update"), and "Clear".
- **Behaves:** a control on many asks once, listing every thing it will change.

### More rows

**For** a list longer than 200 rows.

- **Looks:** under the last row: "112 more · Show all" as a quiet button, centred in
  `small`.

### Bar list

**For** a ranked list with a magnitude: top clients by traffic, top domains blocked.

- **Looks:** rows of 32 px: the name, then a grey bar (`series-whole`, or `series-1` when it
  is a part of a whole) whose length is the value, then the value right-aligned in its own
  column. Ten rows at most, then "All →".
- **Reads aloud:** a list of name and value.
- **On:** DNS, Clients, Media, Downloads.

---

## A close-up

### Close-up

**For** one thing: what it is and how it is, its charts, its ties, its events and every
source's facts.

- **Looks:** on `raised`, `shadow-2`, 600 px over the right of the screen, the list still in
  view at the left behind a `scrim` only on narrower screens. Its head, its jump row, then its
  sections stacked: Now, Charts, Ties, Timeline, From each source. A foot in `meta` `ink-3`:
  "read from UniFi and Kids' DNS at 14:02:31" and its address in `code-small`.
- **Behaves:** slides in from the right by `travel` and fades in, `time-3`. ⤢ makes it fill
  the screen; ⧉ copies its address; Esc or ✕ closes it and focus returns to its row. ↑ ↓
  move along the list behind it and it follows. A link inside it replaces it; the trail of
  the last five shows in its head.
- **Reads aloud:** a dialog named by the thing's name, not modal on a desktop (the list
  stays usable), modal on a phone.
- **Phone:** fills the screen; a swipe from the left edge closes it.
- **On:** every screen.

### Close-up head

**For** what the thing is, at a glance.

- **Looks:** the trail in `meta`; the kind glyph or logo at 32 px; the name in `heading`; the
  state label at 16 px with the check that gives it ("Down · Gatus: Photos"); three to five
  facts in `small` `ink-2` separated by gaps, not dots ("Client  Noor  Wi-Fi  192.0.2.61");
  then the controls, the most used as secondary buttons and the rest under ⋯, and "Open in
  UniFi ↗" at the right, always.
- **Phone:** the controls wrap under the facts.

### Jump row

**For** going down a close-up to a section.

- **Looks:** the section names in `label` `ink-2`, 36 px, line-1 beneath, sticky under the
  head; the one in view is `ink-1`.
- **Behaves:** scrolls to its section; never hides the others.

### Facts

**For** a thing's facts as name and value.

- **Looks:** two columns: names in `small` `ink-3`, values in `small` `ink-1` (identifiers in
  `code`), 28 px rows, no lines. A value that can be copied shows ⧉ on hover.
- **Reads aloud:** a description list.

### Side by side

**For** "From each source": every source's facts about one thing, where `same:` ties two.

- **Looks:** one column per source, its name and logo at the top; a row per fact, in
  `small`. A fact two sources give differently is shown in both, each with its source; never
  merged, never flagged as wrong.
- **Phone:** the sources stack, each its own facts list.

### Ties

**For** what a thing runs on, connects through, serves and belongs to, one step out.

- **Looks:** the thing in the middle (glyph, name, state glyph) on `raised` with a line-3
  edge; the things tied to it around it in four groups (runs on, connects through, serves,
  belongs to), each with a line-2 edge; lines in line-3, 1.5 px, labelled by the tie's word
  in `micro` `ink-3`. Each thing's state glyph is the drawing's only colour.
- **Behaves:** each tied thing opens its close-up; "One step further" draws the next ring.
- **Reads aloud:** a list beside it says the same, grouped.
- **Phone:** the groups become lists.

### Chain

**For** an app's ties in order, from the person using it to its data and that data's
backups.

- **Looks:** a row of things left to right, each with its state glyph, joined by 1.5 px lines:
  person › route › app › guest › host › store › backup. A link that is down draws its line
  as a dashed `down` line, so the break is where it is.
- **Phone:** top to bottom.
- **On:** an app's close-up.

### Reach

**For** what a thing holds up: the things tied to it the other way, and the people using
them now.

- **Looks:** a line in `small`: "Holds up 4 guests, 2 apps · 2 people using them now", each
  a link; the full list folds out.
- **On:** a close-up's Now, a problem row, a control dialog.

---

## Charts

All charts follow README §9: grey for one series, problems shaded behind, chart colours only
when series share a chart, one axis, a sentence and a table for each.

### Sparkline

**For** a figure's shape over its hours, in a row or a block.

- **Looks:** 1.5 px line in `ink-3`, no axis, 24 px tall; the last point a 4 px dot in
  `ink-2`. Problem stretches as `down-tint` bands behind.
- **Reads aloud:** "Highest 41 % at 09:00, now 12 %".

### Line chart

**For** a measure over time: processor, memory, temperature, latency, signal.

- **Looks:** 1.5 px line in `ink-2` with a fill of `ink-2` at 6 % beneath; one y-axis at the
  left, labels in `micro` `ink-3`, at most four gridlines in `grid`; the x-axis in the
  owner's times. Several of the same measure share it, a line each in the chart colours, named
  at their ends. Problem stretches behind as `down-tint` (and failing as `amber-tint`) from
  top to bottom, their start marked by a 1 px line in their mark colour.
- **Behaves:** hover draws a 1 px `ink-3` crosshair and the moment; on a close-up, on every
  chart at once.
- **Phone:** 160 px tall, alternate ticks dropped.

### Count chart

**For** a count by the hour: lookups and the blocked ones, plays, uploads.

- **Looks:** bars by the hour, 2 px apart, 4 px rounded tops; a whole in `series-whole`, its
  part in `series-1` stacked inside it. Two or more counts that aren't parts of one another
  take series 1, 2, 3 in order, side by side.
- **Behaves:** hover shows the hour's values.

### Lanes

**For** the timeline's states over hours and days: one lane per area, or per check.

- **Looks:** a 12 px lane per row, its name at the left; grey (`line-1`) while up, `between`
  while failing or degraded, `down` while down, nothing where unknown. Events as 1 px ticks
  above. Hours along the top.
- **Behaves:** drag across to choose a stretch; click a moment for "around it".
- **Phone:** one lane of the worst state at each hour, above the list.
- **On:** the timeline.

### Result strip

**For** a check's last results, one cell each.

- **Looks:** 90 cells, 4 px wide, 2 px apart, 20 px tall, `radius-1`: passing in `line-2`
  (grey, not green), failing in `between`, alerted in `down`. Newest at the right.
- **Behaves:** each cell shows its time and result on hover.
- **On:** Checks, a check's close-up.

### Backup grid

**For** which guests were backed up which night.

- **Looks:** a row per guest, a column per night, 14 px squares 2 px apart: a done backup in
  `line-2` with a small ● in `up`, a failed one as ■ in `down`, none as an empty `line-1`
  outline. Nights along the top, newest at the right.
- **On:** Storage › Backups.

### Room meter

**For** how full a store or a disk is.

- **Looks:** a 6 px bar on `line-1`, the used part in `ink-2`. It stays grey however full it
  is; it takes `between` or `down` only while a check that watches the store is failing or
  down, since Overlook draws no line of its own for too full. The
  figure beside it: "1.8 of 4 TB" with "45 %" in `ink-3`, and the days until full when the
  memory can tell.
- **On:** Storage, a store's or a disk's close-up.

### Hour strip

**For** the busiest hours: 24 cells of one day, or 7 × 24 of a week.

- **Looks:** cells in the azure ramp (`seq-1` to `seq-6`), more being further from the
  surface; the scale's ends labelled.
- **On:** DNS, Media, a client's close-up.

### Range switch

**For** the range a screen's charts show: 24 h, 7 d, 30 d.

- **Looks:** a segmented switch (below) in the screen head; 30 d only with the memory.
- **Behaves:** every chart on the screen changes together; the range goes in the address.

### Moment

**For** the values at the moment under the pointer.

- **Looks:** on `raised`, `shadow-1`, `radius-2`: the time in `label`, then each series as
  its swatch, name and value, tabular; then that moment's events in `meta`.
- **Behaves:** follows the pointer, flips sides at the edge, never covers the crosshair.

### Legend

**For** naming the series of a chart that has two or more.

- **Looks:** above the chart, left-aligned: an 8 × 2 px swatch for a line, 8 px square for a
  bar, then the name in `meta` `ink-2`.
- **Behaves:** hovering a name brings its series forward and dims the rest to 30 %.

---

## The network

### Map

**For** how the network hangs together: the gateway, switches, access points and their
clients.

- **Looks:** a tree drawn left to right: devices as 32 px rounded rectangles on `raised` with their glyph
  and name, clients folded into counts per port or access point ("14 on Wi-Fi Home"); lines
  in line-3 at 1.5 px, thicker for faster links. States on top: a device's state glyph; a
  line whose port is down dashed in `down`. Layers (segments, Wi-Fi) colour lines by the
  chart colours with a legend, only when the owner turns one on.
- **Behaves:** drag to pan, wheel or pinch to zoom, a device opens its close-up, a count
  unfolds its clients.
- **Reads aloud:** a list beside it says the same, as a tree.
- **Phone:** the list first; the map behind a button.
- **On:** Network › Map.

### Switch front

**For** a switch's ports as they sit on it.

- **Looks:** the ports in their rows, each a 28 × 22 px socket, `radius-1`: empty in an
  outline of line-2; linked in `press` with its speed as a step of the azure ramp along its
  foot (10, 100, 1000 Mb/s, 2.5 and 10 Gb/s); PoE as a small ↯; down where something should
  be, a dashed `down` outline. The port's number in `micro` beneath.
- **Behaves:** hover peeks what plugs in; click opens the port.
- **Phone:** scrolls sideways inside its section.
- **On:** a switch's close-up.

### Address map

**For** a segment's addresses: which are held, kept or free.

- **Looks:** a 16 × 16 grid for a /24, 14 px cells 2 px apart: held by a client in `ink-3`;
  kept for one (a fixed lease) in `press` with an `ink-3` dot; the DHCP range outlined in
  line-3; free empty. A new client's address carries ✦ in `new`.
- **Behaves:** hover peeks the client; click opens it.
- **On:** a segment's close-up.

### Signal

**For** a Wi-Fi client's signal.

- **Looks:** four 3 px bars rising, filled to the signal (good, fair, poor) in `ink-2`, the
  rest in line-2, and the value "−67 dBm" in `meta` `ink-3`. A poor signal is not a state and
  takes no colour.
- **On:** Clients, a client's close-up, Wi-Fi.

---

## Over the page

### Peek

**For** a thing's state, kind and three facts, without leaving.

- **Looks:** on `raised`, `shadow-1`, `radius-3`, 280 px wide: the glyph and name in `name`,
  the state label, its kind, three facts, and "Open" with Enter's key hint.
- **Behaves:** opens after `delay-peek` of hover on a name, or on focus with Space held, or a
  long press on a phone; closes 150 ms after the pointer leaves both. Never needed to learn
  anything: everything in it is also in the close-up.
- **Reads aloud:** a tooltip described by the name.

### Palette

**For** finding any thing, screen or control from anywhere.

- **Looks:** on `raised`, `shadow-2`, `radius-4`, 640 px wide, 20 % from the top, over a
  `scrim`. A 52 px field with ⌕ and the hint Esc; then results in groups with a `label` head
  ("Recent", "Things", "Screens", "Controls"): each a 40 px row with the kind glyph or logo,
  the name with the typed letters in `ink-1` 600 and the rest `ink-2`, its kind and state at
  the right. The chosen row has `press` behind it. A foot with the keys: ↑ ↓ to move, Enter
  to open, ⌘ Enter to open in its source, `>` for controls.
- **Behaves:** opens with ⌘K or `/`, `time-2`, growing from 98 %. Recent things before any
  typing. A control picked from it opens its dialog.
- **Reads aloud:** a combobox with a listbox; the count of results announced.
- **Phone:** fills the screen from the top, the field first.

### Menu

**For** the rest of a thing's controls, and a row's choices, under ⋯.

- **Looks:** on `raised`, `shadow-1`, `radius-2`, rows of 32 px in `small`, a glyph at the
  left, key hints at the right, groups split by line-1.
- **Behaves:** keys move through it; Esc closes it and returns focus.

### Control dialog

**For** asking before a control changes anything.

- **Looks:** on `raised`, `shadow-2`, `radius-4`, 440 px, over a `scrim`. The question as its
  title in `title`: "Restart immich-server?"; what will happen in `body`: "It stops for about
  30 s. Photos is down while it restarts."; the reach as a list with glyphs ("2 people using
  Photos now"); the source it goes through in `meta`. Buttons at the foot, right: "Cancel"
  (secondary) and the verb with its object as the primary: "Restart immich-server".
- **Behaves:** opens with `time-3`; focus starts on Cancel; Enter doesn't confirm until the
  primary is focused. The record notes it either way.
- **Reads aloud:** an alert dialog, its title and description.
- **Phone:** a sheet from the bottom, the buttons full width, the primary on top.

### Toast

**For** the answer to a control.

- **Looks:** bottom right, on `raised`, `shadow-2`, `radius-3`, 360 px: the glyph of the
  outcome (● done in `up`, ■ failed in `down`), what was asked and what the source said
  ("immich-server restarted · 3.1 s"), and Undo where the source can take it back, as a
  quiet button in `blue-text`.
- **Behaves:** stays 6 s, or until the pointer leaves it; a failure stays until closed.
  Slides up by `travel`, `time-2`.
- **Reads aloud:** a polite `status` region, an assertive `alert` for a failure.
- **Phone:** across the bottom, above the bottom bar.

### Keys sheet

**For** every key, after `?`.

- **Looks:** a dialog of two columns: the key hints and what they do, grouped (Go, Lists,
  A close-up, Anywhere).

---

## Controls and fields

### Button

**For** doing something: a granted control, a form's submit, "Open in its source".

- **Looks:** `control` tall (32 px, 44 on touch), `radius-2`, `name` text, 12 px either side.
  Three kinds:
  - **Primary**, one per screen at most: `blue-fill`, `ink-on-fill`, hover `blue-fill-hover`.
  - **Secondary**, the usual: `section` with a line-3 edge and `ink-1` text; hover `hover`.
  - **Quiet**, for links that act: no edge, `blue-text`; hover `blue-tint`.
  "Open in UniFi ↗" is quiet, its arrow saying it leaves Overlook.
- **Behaves:** pressed, it darkens a step for `time-1`. Running, it keeps its width and
  shows "Restarting…", disabled. Disabled, it is `ink-3` on `sunk` with a reason in its
  tooltip, and is still focusable.
- **Reads aloud:** its words; running, "busy".

### Icon button

**For** a control with a well-known glyph: close, expand, copy, more.

- **Looks:** a 32 px square (44 on touch), the 16 px icon in `ink-2`, hover `hover`.
- **Reads aloud:** its name, always set: "Close".

### Segmented switch

**For** a choice of two to four: the range, the lanes' grouping, the look in Settings.

- **Looks:** 28 px, `sunk` with a line-2 edge; each choice in `label` `ink-2`; the chosen one
  on `section` (light) or `press` (dark), `ink-1`, with a 1 px line-2 edge.
- **Reads aloud:** a radio group.

### Toggle

**For** something on or off: a viewer preference.

- **Looks:** 32 × 18 px track, 14 px thumb; off is line-3 with a `section` thumb; on is
  `blue-fill` with the thumb at the right. Its label to its left, the whole row pressable.
- **Reads aloud:** a switch with its state.

### Field

**For** typing: search, a source's address, a name for a client.

- **Looks:** `control` tall, `section` with a line-3 edge, `radius-2`, text in `body` (16 px
  on touch, so the phone doesn't zoom); its label above in `label`; help beneath in `meta`
  `ink-3`; an error beneath in `red-text` with ■, the edge `down`.
- **Behaves:** focus draws the 2 px `focus` ring outside the edge.

### Checkbox

**For** selecting rows, and yes-or-no settings.

- **Looks:** 16 px, `radius-1`, line-3 edge; checked fills `blue-fill` with a white tick.
  Its target is the full row height.

### Copy block

**For** what the owner takes away exactly: the YAML of a source, a check's address.

- **Looks:** `code` on `sunk`, `radius-2`, 12 px padding, scrolling sideways; a "Copy" quiet
  button at its top right that says "Copied" for 2 s.

### Log lines

**For** the last lines of a guest's log, read live.

- **Looks:** `code-small` on `sunk`, each line's time in `ink-3` and its text in `ink-1`;
  lines a source marks as errors with a △ in `notice` at their start, not a red line.
  "Follow" as a toggle at the top; a search field narrows the lines.
- **Behaves:** follows the newest while Follow is on, stops when the owner scrolls up.
- **On:** a Docker guest's close-up.

---

## Screens in waiting

### All quiet

**For** a screen with nothing wrong.

- **Looks:** on the overview, the headline "All quiet for 12 days" and nothing in its place
  where problems would be. In a list of problems or chores: one line in `small` `ink-2`
  ("No chores waiting") with ● in `up`. Never an illustration.

### Nothing to show

**For** a screen no source fills.

- **Looks:** in the screen's place: its icon at 24 px in `ink-3`, a sentence in `body`
  ("A gateway, a controller or a DHCP server fills this list."), the kinds of source
  Overlook reads for it as links to the README, and the YAML to add one as a copy block.

### Loading

**For** a screen whose snapshot hasn't come yet.

- **Looks:** its shape in grey: the head's words as `press` bars, rows as `line-1` bars of
  varied length, still, no shimmer. After 3 s, a line names the sources it waits on.

### Missing source

**For** facts from a source that didn't answer.

- **Looks:** the facts it last gave in `ink-3`, with "read 14:02" beside; with nothing kept,
  "— AdGuard Home didn't answer" in `meta` where the value would be.

### Signed out

**For** a control the owner hasn't signed in for.

- **Looks:** the control's place holds "Sign in to restart" as a quiet button. Ungranted
  controls are not shown at all.

---

## Setting up

### Setup step

**For** the setup page: one source to read, tried once.

- **Looks:** a column 560 px wide on `canvas`; a step's number and title in `title`, the
  fields, and "Try it" as the primary button. Its answer below: ● and what it read ("Read 14
  guests from pve.example.com") or ■ and why not, in words a person can act on.

### Sign-in

**For** signing in, where a control needs it.

- **Looks:** a 360 px section in the middle of `canvas`: Overlook's name, one password field,
  "Sign in" as the primary button; a wrong password says so under the field.
