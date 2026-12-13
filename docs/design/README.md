# Overlook's design language

**Status: decided.** Agreed with the maintainer on 8 December 2026, in
[ADR 0029](../adr/0029-the-page-is-drawn-in-carbon-and-ember-from-docs-design.md). Work that redraws the page draws with these tokens and
pieces; a piece or a value they lack is added here in the same pull request, and a change to
a colour's meaning, a face or one of the rules in §1 is agreed with the maintainer first.

How the page looks, moves and behaves. The [screens plan](../screens/README.md) says what each
screen holds; this says how all of them are drawn, so that forty screens read as one page.

The look is **carbon and ember**, taken from mockups the owner drew for an earlier project:
a carbon canvas that keeps the homelab in focus, paper-white type for reading, quiet ash for
detail, and a single ember saved for the one thing that matters next. On Overlook that one
thing is what needs the owner.

| File | Holds |
| --- | --- |
| This file | the idea, what comes from the mockups, the foundations (colour, type, space, icons, motion), the mechanics, charts, access, and where each choice comes from |
| [pieces.md](pieces.md) | every piece the screens are built from: what it is for, how it looks, how it behaves, how it reads aloud, and how it changes on a phone |
| [tokens.css](tokens.css) | every colour, size, font and timing, as CSS properties, in both looks |
| [specimen.html](specimen.html) | the tokens and the pieces drawn, in both looks, at desktop and phone width |
| [sprite.svg](sprite.svg) | the icons, as one SVG sprite |
| [conformance.md](conformance.md) | where the page differs from the specimen, and what closes each difference or why it stays |
| [fonts/](fonts/) | Geist and Geist Mono, under the OFL, for the specimen |

The page draws all of this for the screens that exist (§13); the screens the
[screens plan](../screens/README.md) proposes are still to build.

## Contents

1. [The idea](#1-the-idea)
2. [Taken from the mockups](#2-taken-from-the-mockups)
3. [What the page got wrong](#3-what-the-page-got-wrong)
4. [Colour](#4-colour)
5. [Type](#5-type)
6. [Space, shape and layout](#6-space-shape-and-layout)
7. [Icons and the mark](#7-icons-and-the-mark)
8. [Motion](#8-motion)
9. [Mechanics](#9-mechanics)
10. [Charts](#10-charts)
11. [Words on the page](#11-words-on-the-page)
12. [Access](#12-access)
13. [Taking it up](#13-taking-it-up)
14. [Where it comes from](#14-where-it-comes-from)

## 1. The idea

**Overlook is quiet while the homelab is well, and lights one ember when it isn't.**

The mockups' own line says it: a single ember saved for the one thing that matters next. That
is also how rooms where people watch machines for a living work. On an airliner's overhead
panel a switch in its normal position shows no light at all, so a single light is noticed at
once. The process-control standard ISA-101 draws the plant in greys and keeps bright colour
for alarms alone. A page drawn in carbon, paper and ash, with ember only for a problem, is
both at once.

Overlook's own words already say this: "All quiet", a problem that is never dismissed, a
notice that is never a problem. The design follows them.

### Nine rules

1. **Carbon while well.** Surfaces, lines, charts and names are carbon, paper and ash. A
   screen with nothing wrong has almost no colour on it, and that is the reward for a well-run
   homelab.
2. **Ember means needs you.** Only a problem is ember: its icon, its word, the light in the
   headline's corner, the one lit square of the mark. No button, link, chart series or place
   is ember, so ember is never spent on anything else.
3. **Colour means state, and only state.** Ember is down, yellow is failing, degraded or a
   notice, green, kept small, is up, and blue is new. Nothing else is coloured: not areas, not
   sections, not decoration. Chart colours are the one exception, and they live only inside
   charts (§10).
4. **Never colour alone.** Every state is an icon, a colour and a word together. Down is a
   filled octagon and up a check in a circle, so they differ for someone who can't tell ember
   from green, in forced colours, and in print.
5. **Doing is ink.** The one button to press is paper on carbon, or carbon on paper. Every
   other control is an outlined pill. A link is ink, underlined.
6. **Words first.** The overview opens with a sentence, set large in Regular with its second
   line in ash. Every figure has its label and its unit, every chart says its range and its
   last value in words, and every empty screen says what would fill it.
7. **Evidence side by side, never a cause.** A close-up stacks what its sources say; it doesn't
   guess why. The design gives facts the same shape so they can be compared.
8. **Tiles hold figures, rows hold things.** An area's figures and charts sit in tiles; every
   list of things is rows with hairlines. One way to do each thing: every thing opens the same
   close-up, every list filters the same way, every control asks the same way.
9. **Honest about time.** Every screen says when it was read, and a fact from a source that
   didn't answer is greyed with its time, never shown as if it were fresh.

## 2. Taken from the mockups

The mockups are a dark-and-light UI kit for a workspace of AI models: a sidebar, screens of
figures and charts, tiles for each model, a palette of colours and a type sheet. Nearly every
piece Overlook needs has a counterpart there, and the counterpart is used as drawn: same
shape, same type, same spacing, with Overlook's words in it.

| In the mockups | On Overlook |
| --- | --- |
| Carbon `#161616`, Ember `#FA681D`, Paper `#F9FBFF`, Ash `#7F7F7F` | the four brand colours, by name, in tokens.css |
| The Ember ramp (50 to 900) and the Neutral ramp (snow to 1000) | the same two ramps, rebuilt in OKLCH around the brand's values |
| Geist for everything, Geist Mono for numbers and labels; headlines in Regular with tight tracking | Geist and its headlines the same, §5; Mono only for what a machine wrote |
| The workspace head: a logo in a rounded square, its name, a line beneath, a button to fold the sidebar | the sidebar's head: the mark, "Overlook", the homelab and its sources |
| Nav groups under small labels in capitals (Spaces, Recent, Manage), counts in small rounded boxes | Areas, Watching and Pinned, with their counts |
| The screen you're on: a lighter row with a marker at its edge | the same, with the marker in ink |
| A screen's title with tabs beneath, a line under the chosen tab | screen head and list tabs, the line in ink |
| The search field at the top right with ⌘K | the top bar's search |
| Filter chips that show their label in ash and their value in paper ("Range Last 30 days ⌄") | the list bar's filters |
| A segmented pill (All, On, Off; Daily, Weekly; Dark, Light) | segmented switch, range switch, the look in Settings |
| A paper pill with an icon ("Add API key"), an outlined pill ("Edit prompt") | the primary and secondary buttons |
| A tile of one figure: an icon in a box, a title and a line beneath, the figure, a change in a small pill, tick bars | an area's tile and a figure |
| The strip of figures across the top of Usage (Spend, Tokens used, Prompts run) | the figure strip, as on Today |
| Grey bars by day, the newest picked out | the count chart, the newest hour in ink |
| A thin line over a dotted grid, a dot at its end | the line chart |
| Bars of ticks ("▮▮▮▮▮▯▯▯") for shares, filled to the value | the bar list, a share, a sparkline of ticks |
| A gauge of ticks round an arc, "92 of 100" | the gauge: a store's room, a host's processor |
| Lollipops by weekday, one picked out | the count chart by day over a week, today picked out |
| Range bars, fastest to slowest, per model | a check's response range, a disk's temperature range |
| Busiest hours: a grid of grey squares with "Less ▪▪▪▪ More" | the hour strip |
| A ring with its legend: a dot, a name, a value and a share | the share ring: a store's room by kind, lookups by type |
| A model's tile: logo, name and maker, a green "Live" pill, a line on what it is for, tags, figures along its foot | a source's tile on Sources, an app's tile in the Apps launcher |
| The green "Live" pill, a dot before its word | the state pill, its icon before its word: Reading, Up |
| Tags as outlined pills (Writing, Analysis, Long docs) | fact chips |
| The highlight tiles: an icon in a box, a dot in each corner, a title and two lines | the empty screens and the setup steps |
| An eyebrow in small capitals ("MOCKUPS", "11 / MOCKUPS") | the headline's eyebrow, group labels, table heads, in Geist |
| A headline in Regular, a line in ash beneath it, an ember full stop | the overview's headline, its second sentence a heading in ash |
| The ember glow in a tile's corner ("This week") | behind the headline while something is down |
| A field of grey squares fading, a few lit | the mark; behind the sign-in and setup pages |
| The prompt box with its modes in chips and a round button to send | the palette's field with its scopes |
| A select ("Primary ⌄"), a toggle, a paper pill on carbon | field, select, toggle |
| Round avatars | the person row |
| The screen split in two, dark and light, with the switch in the middle | the specimen's two looks |

### What it leaves

- **Ember anywhere but a problem.** The mockups put ember on the place you're in, under the
  chosen tab, in toggles and on a chart's newest bar. On Overlook each of those would read as
  something wrong, so they take ink instead, and ember keeps one meaning. This is the one
  change to how the mockups use colour, and it follows their own line: ember is saved for the
  one thing that matters next.
- **Mono for numbers and labels.** The mockups set times, counts, eyebrows and axis labels in
  Geist Mono. Spread over every screen, that much Mono reads as a terminal, and Geist's own
  tabular figures line a column up just as well, so Overlook keeps Mono for what a machine
  wrote: addresses, MACs, identifiers, config and logs.
- **The models' colours.** A logo is in colour only where it names one thing (§4).
- **The bell.** Overlook never sends an alert (§9).
- **The density.** The mockups were drawn for a dense workspace; Overlook's body is 15 px and
  its rows 48 and 60 px, so it reads calmly at a glance.

## 3. What the page got wrong

The page before it was redrawn, in its own screenshots, reads as a generic dark product page:

- **Colour everywhere.** Each area has its own colour, each tile a decorative bar, the charts a
  purple gradient, and the logos all their colours. With so much colour, a problem doesn't
  stand out.
- **Colours that mean two things.** A yellow series ("blocked") sits beside the amber of
  failing. Red and green bars carry a check's results with nothing else to tell them apart.
- **Flat hierarchy.** Almost every word is 13 px; a headline, a figure and a footnote differ by
  weight alone.
- **A hero banner** with a gradient, on a page whose first job is to say "all quiet" or name a
  problem.

The new look keeps what worked: the light and dark looks, forced colours and reduced motion
done properly, the hairlines, and served fonts.

## 4. Colour

All values are in [tokens.css](tokens.css). Each is written once as `light-dark(light, dark)`,
and the page's `data-theme` picks the half.

### The four

| Name | Value | Is |
| --- | --- | --- |
| Carbon | `#161616` | the dark look's canvas; the light look's ink |
| Ember | `#FA681D` | a problem, and nothing else |
| Paper | `#F9FBFF` | the dark look's ink; the light look's canvas |
| Ash | `#7F7F7F` | detail: icons and ticks |

### The code

| State | Icon | Colour | Word | Comes from |
| --- | --- | --- | --- | --- |
| Up | a check in a circle | green, kept small | Up | a check |
| Failing, degraded | a ! in a circle | yellow | Failing (a check), Degraded (an area, the homelab) | a check |
| Down | a ! cut out of a filled octagon | ember | Down | a check: a problem |
| Unknown, unwatched | a ? in a circle | ash | Unknown, or Unwatched where nothing watches it | a check, or none |
| Notice | a ! in a triangle | yellow | Notice, then what the source says | a source |
| Chore | a check in a rounded square, as Chores in the sidebar | ink | what is to be done: Update, Renew, Approve | a source |
| New | a four-pointed sparkle | blue | New | Overlook's memory |

- **A ! says something is wrong, and its outline says how:** a triangle for a notice, a circle
  for failing, an octagon for down. Down is the one filled icon and the one octagon, so it
  never shares a shape or a weight with up.
- **Ember is rare.** Only a problem is ember. In the dark look the brand's own `#FA681D` clears
  4.5:1 on every surface, so it is both the icon and the word; the light look steps it down
  to `#DC5408` for the icon and `#B03E00` for the word.
- **Yellow is the early warning**, and failing, degraded and a notice share it, told apart by
  the icon and the word. Its hue (88) sits 45° from ember's and it is much lighter, so the
  two differ in lightness as well as hue for someone who sees neither.
- **Green is small.** An icon beside a name, or a pill where a state is the subject: a source's
  "Reading", a close-up's "Up". Never a background, never a big number.
- **A chore is ink**, since doing is ink: the icon says what it is.
- **Blue is new**: a client first seen this week, a finding not yet seen. It goes once the
  owner marks the client known.

Each state colour has four steps:

| Step | Used for | Holds |
| --- | --- | --- |
| mark | the icon, a lane's hour, a row's edge | 3:1 on every surface |
| text | the state's word, a pill's word | 4.5:1 on every surface and on its own tint |
| tint | a pill's fill, a count's fill, and, fading, a row that just changed | under its text at 5:1 or more |
| line | a pill's edge | a visible step from the tint |

### Surfaces and inks

| Token | Light | Dark | For |
| --- | --- | --- | --- |
| canvas | `#f9fbff` paper | `#161616` carbon | the page behind everything |
| sunk | `#f1f3f6` | `#111111` | wells, fields, code |
| section | `#ffffff` | `#1c1c1c` | a section, a tile, a chart |
| raised | `#ffffff` | `#222222` | a close-up, a peek, a menu, a dialog, the palette |
| hover, press | `#f2f4f7` `#e9ecf0` | `#232323` `#2b2b2b` | under the pointer; pressed, chosen, the screen you're on |
| line-1, 2, 3 | `#e6e8ec` `#d4d7dc` `#80848b` | `#2a2a2a` `#383838` `#747474` | edges and rows; chips and what opens over the page; fields |
| ink-1, 2, 3 | `#161616` `#4b4d52` `#65686e` | `#f9fbff` `#b4b4b4` `#979797` | names and figures; the words around them; times and sources |
| ash | `#7f7f7f` | `#7f7f7f` | icons and ticks |

- **The dark look is carbon, without a tint.** A section is one step lighter and edged with a
  line; what opens over the page is a step lighter again. No surface is blue-grey or brown.
- **The light look is paper with white sections**, each edged with a line, as the mockups'
  light screens are.
- **Both looks are chosen, not flipped.** Each colour was set for its surface in OKLCH, then
  written as sRGB hex.
- **Every ink clears 4.5:1 on every surface**, hover and press included: ink-3, the faintest, is
  4.7:1 on the light look's press and 4.9:1 on the dark look's.
- **Ash is never read.** It is for icons and ticks, at 3.4:1 or more.

### What never gets colour

- **Areas.** Servers, Network, Storage, Apps and Security are told apart by name, by icon and by
  place, never by hue.
- **Sections, headings, figures and tiles.** No coloured bars, no tinted heads.
- **Buttons, links, the place you're in, toggles and the focus ring.** They are ink.
- **App logos in lists.** A logo is shown in colour where it names one thing at a time: in a
  close-up's head, on a source's or an app's tile, and in ⌘K. In rows the kind's icon stands in.
- **Gradients**, but one: the ember glow behind the headline while something is down.

### More contrast and forced colours

`prefers-contrast: more` steps ink-3 and ash up to ink-2 and each line up one. Forced colours
replace every token with the system's colours: states become CanvasText and lean on their
icons and words, which is why those never go missing; ink's meaning, that the owner can act,
goes to the system's button and highlight colours.

## 5. Type

### Two faces

**Geist** for every word and every number. **Geist Mono** only for what a machine wrote
and a person copies or compares character by character: addresses, MACs, identifiers,
image tags, paths, YAML and logs. Both are under the SIL Open Font License, served from
Overlook itself.

Why Geist, as the mockups chose it:

- **It is built for screens first.** Open shapes and steady spacing keep long names, tables and
  small chart labels easy to read, from a phone to a wall-sized display.
- **Its figures line up.** Geist's tabular figures give every digit the same width, so a
  column of times or sizes aligns without a second face.
- **It has a matching mono.** Geist Mono shares Geist's proportions, so an address sits on the
  same line as the name beside it, and it tells 0 from O and 1 from l and I, which matters in
  an address and a MAC.
- **One family does every weight**, from 100 to 900, in one variable file per script.
- **It is small.** Latin, Latin Extended and Cyrillic come to 61 KB for Geist and 51 KB for
  Geist Mono, against the 352 KB of Inter the page served before.
- **It speaks the page's languages.** Latin and Cyrillic cover English, German, Spanish,
  French, Italian, Polish, Portuguese and Russian. Japanese, Korean and Chinese take the
  system's own sans after Geist, so Latin words in them stay in Geist, with taller lines.

### The scale

From a 15 px body, with line heights on the 4 px grid.

| Token | Set | For |
| --- | --- | --- |
| display | 400 64/64, tracking −0.045em | the sign-in and setup pages' one line |
| headline | 400 40/44, −0.04em | the overview's sentence (30/34 on a phone) |
| heading | 500 24/32, −0.02em | a screen's or a close-up's title (20/28 on a phone) |
| figure | 400 32/36, −0.045em | a figure on its own (26/32 on a phone) |
| figure-small | 500 20/24, −0.02em | a figure in a strip or a row |
| title | 500 15/20, −0.01em | a section's or a tile's title |
| body | 400 15/22 | sentences: a dialog, an empty screen, help |
| name | 500 14/20 | a thing's name in a row, a nav entry, a button |
| cell | 400 14/20 | a table's cells |
| small | 400 13/18 | a row's second line, a tile's subtitle |
| label | 500 13/16 | a chip, a field's label, a small button |
| meta | 400 12/16 | times, counts, sizes beside a name |
| micro | 400 11/14 | axis labels, key hints, the phone bar's labels |
| eyebrow | 500 11/14, capitals, +0.06em | a group's label, a table's head, the headline's eyebrow |
| code | Mono 400 13/20 | addresses, MACs, identifiers, YAML, logs |

- **Headlines and figures are Regular with tight tracking;** names and titles are Medium;
  nothing is bolder than 600.
- **Numbers line up.** Every number is Geist with tabular figures (`--o-figures`), so a column
  of times or sizes aligns and a number that ticks from 9 to 10 doesn't shift its neighbours.
- **Mono is for what a machine wrote.** An address, a MAC, an image tag, a path, a line of YAML
  or of a log, and nothing else: a host's or a domain's name is a name, in Geist, and so is a
  time or a count.
- **A unit is smaller than its number,** in ink-3: **62**%. A change sits in a small pill beside
  it, with an arrow up or down and its word, and in ink, never green or ember: a change in a count
  is not a state.
- **Capitals only for eyebrows,** and only by CSS (`text-transform`). The words stay in
  sentence case in `web/i18n/`, so a translation and a screen reader see the word, not the
  capitals. Japanese, Korean and Chinese have no capitals, and their eyebrows simply stay as
  they are.
- **No italics.** Geist's italic isn't served. Emphasis is weight, ink or placement.
- **Arrows are icons, every one:** a change's up and down, a sort, the arrow keys in a hint,
  "All" and "Open in UniFi". None is typed, so none depends on what a font carries.

## 6. Space, shape and layout

- **A 4 px grid.** Space steps 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Sections and tiles sit
  16 px apart; a screen's edge is 32 px from its content, 16 on a phone.
- **Rows are 48 px,** 60 with a second line; 40 and 52 in the compact density the owner may
  choose; 52 and 64 wherever the pointer is a finger. Every target is at least 24 px (WCAG
  2.5.8), 44 on touch.
- **Round for what is pressed, 12 for what holds:** buttons, chips, pills, toggles and segmented
  switches are fully round; a section, a tile, a peek and a menu have 12 px corners; a close-up,
  a dialog and the palette 16; a field, an icon box and a nav entry 8; a count and a key hint 6;
  a cell 4.
- **A box beside two lines is as tall as they are.** An icon box, a logo or an avatar beside a
  title and its line beneath takes their height, so its top and bottom are theirs: a 20 px
  title, 2 px, an 18 px line, beside a 40 px box. A close-up's head does the same with its
  heading and its state: 32, 2 and 22 px beside a 56 px logo, 52 on a phone. The two lines
  never drift apart to fill a taller box, and the box never floats between them.
- **A chart in a stack keeps its line.** Where rows stack, as in a table, a bar list or the
  Timeline lanes, each chart in them starts at one x or ends at one, whatever the words beside
  it. Words of varying width beside a chart take a fixed width, as the share after a room
  meter does, or the chart's number moves to a fixed slot, as a range bar's middle does.
- **Lines over shadows.** A section or a tile is a surface with a line-1 edge; inside it, rows
  are separated by line-1, and nothing is framed again. The corners of a tile that says
  something about the whole homelab carry a dot each, as in the mockups.
- **Shadows only on what opens over the page:** a peek, a menu, a moment, a close-up, a dialog,
  the palette, a toast.

### The frame

| Width | Frame |
| --- | --- |
| 1100 px and wider | sidebar 248 px; the screen up to 1200 px; a close-up 600 px over its right side, the list still in view on the left |
| 720 to 1100 px | the sidebar folds to a 64 px rail of icons with their state icons and counts; a close-up takes the full width of the screen |
| under 720 px | a bar of five along the bottom; a close-up fills the screen; tables keep their name column and the one or two that matter, the rest go to the row's second line |

The top bar is 56 px; the bottom bar 60 px plus the phone's safe area.

## 7. Icons and the mark

- **State icons** are drawn in the icon set's line, never typed: symbols of the sprite (`s-`) on a 16 px grid,
  16 px where one leads a row on its own and 12 beside a word, a kind icon, in a pill or in
  the sidebar, stroked with `currentColor` so forced colours keep them. Down alone is filled,
  its "!" cut out. Their words are always in the markup for a screen reader.
- **Icons** are a single stroke set: 16 to 18 px, 1.6 px strokes, round joins, drawn on a 24 px
  grid. Lucide (ISC licence) is the base, embedded as one SVG sprite, so nothing loads from
  elsewhere. Where the mockups put an icon in a box (a tile's head, an empty screen), the box is
  `radius-3`, edged with line-1, the icon in ink-2: 40 px beside a title and its line, 28 px
  on its own.
- **The sprite** is [sprite.svg](sprite.svg), the one file the page serves its icons from, a copy
  at `web/sprite.svg` that a test keeps the same. Each icon is a `<symbol id="i-name">`, drawn
  with fill none and no colour of its own, so the page strokes it with `currentColor`, 1.6 px,
  round caps and joins, at 16 px or 12 beside a word (20 in a bottom bar or a large icon box).
  The state icons are `s-` symbols. Beyond Lucide's, the set holds the drawings the page needs
  that the mockups lacked, in the same line: eye, download, play, cloud, document, enter, pr
  (a merge), pin, sun, moon, language. An icon the page needs and the sprite lacks is drawn in
  that line and added here, to the specimen's own sprite and its list of icons, in the same change.
- **Kind icons** tell a host from a guest, a client, a store or a route at a glance: each kind
  has one icon, used in rows, the palette, peeks and ties.
- **App logos** come from the icons Overlook already ships (dashboard-icons). In colour only
  where they name one thing (§4).
- **The mark** is a field of nine squares, three by three, fading towards one corner as the
  mockups' pixel fields fade. While a problem is open the square in that corner is lit in
  ember; while the homelab is degraded it is yellow; while all is quiet it is ash like the rest.
  The tab's icon is the same mark, so a background tab says how the homelab is.
- **No emoji** as icons.

## 8. Motion

Motion explains a change; it never decorates. Nothing loops, nothing pulses, nothing flashes:
not even the ember glow.

| Token | Time | For |
| --- | --- | --- |
| time-1 | 90 ms | hover and press colours |
| time-2 | 150 ms | a toggle, a chip, a peek appearing |
| time-3 | 220 ms | a close-up, the palette, a dialog |
| time-4 | 320 ms | a change across the whole screen |
| arrival | 1600 ms | how long a row that just changed state keeps its wash, fading |
| peek delay | 400 ms | hover intent before a peek opens |

- **Things arrive decelerating** (`ease-out`) and **leave accelerating** (`ease-in`), and leaving
  is a third quicker than arriving.
- **A close-up slides in from the right** by 8 px as it fades in, so the eye sees where it came
  from; the list behind doesn't move.
- **A row that changes state** takes its state's tint and lets it fade over 1.6 s, once. It is
  how the owner sees what just changed without the page shouting.
- **No live pulse.** A pulsing dot is a loop. Freshness is written: "Read 12 s ago".
- **Loading is still.** The screen's shape in grey, without a shimmer.
- **Reduced motion:** nothing slides or grows; colours may still change, briefly.

## 9. Mechanics

How the page behaves, everywhere. [pieces.md](pieces.md) has each piece's own behaviour.

### Getting the owner's attention

- **The headline.** The overview's first words are a sentence and what it is about: "1 problem
  needs you." in ink at the headline size, then "Photos, down since 14:02." beneath it, a
  heading in ash. While something is down, the full
  stop is ember, the headline's tile has the ember glow in its corner, and the lane of the last
  24 hours beside it lights the hours it was down. All quiet, it says "All quiet for 12 days."
  on the canvas, with nothing round it.
- **The tab.** The page's title and its icon carry the homelab's state, so a background tab
  says it: "1 problem · Overlook", and the mark with its corner lit.
- **The arrival.** A row that changes state takes its wash for 1.6 s (§8).
- **Never more.** Overlook never sends an alert, so it sends no notifications, has no bell, plays no
  sound and never moves the page under the owner's hand. A new problem is added to the top of
  the list without scrolling what the owner is reading.

### Finding

- **The sidebar says where to go,** with each area's state icon and a count of what waits.
- **The trail** at the top says where the owner is, each step a link.
- **⌘K or /** opens the palette from anywhere: recent things first, then matches grouped by
  kind (things, screens, controls), each with its icon, its state and its kind. Scope chips
  under the field narrow it, as the mockups' prompt box chooses its mode. Typing an address, a
  MAC or a name finds the thing; `>` narrows to controls.
- **`g` then a letter** goes to a screen; `?` lists every key.

### Lists

- **A list is a table** with a sticky head in small capitals; columns sort, filter chips narrow,
  a field searches, and a count says "38 of 112". Filters go in the address so a list can be
  bookmarked.
- **Saved views** are fixed chips above the list, the same for every homelab.
- **Peek before opening.** Hovering a name for 400 ms, or a long press on a phone, shows a peek;
  it closes when the pointer leaves it and its name for 150 ms.
- **Walk the list.** The arrow keys, or j and k, move along it, Enter opens the close-up, and the open close-up
  follows the row.
- **Select many** with a checkbox at the row's start or Shift-click; a bar appears with the
  controls that work on many.

### A close-up

- Opens over the right of the list on a desktop, fills the screen on a phone. Its sections are
  stacked, never behind tabs; a row of section names jumps down it.
- **One moment across it.** Hovering any chart draws the same moment on all of them and lists
  that moment's events.
- **Close-up over close-up** replaces it; the browser's back returns. Esc closes.

### Controls

- **A control is a pill,** shown only where it is granted and the owner is signed in.
  Ungranted, it isn't shown at all; signed out, it says "Sign in to restart".
- **It asks first,** in a dialog that says in words what will change, on what, and what it holds
  up ("Restarting immich-server stops Photos for about 30 s; 2 people are using it"). The
  button repeats the verb: "Restart immich-server", never "OK".
- **The answer comes back** as a toast: what was asked, what the source said, how long it took,
  and Undo where the source can take it back. While it runs, the band says so. Every control
  goes into the record.
- **No ember buttons.** Ember is down. A control that stops something is still ink; the dialog
  carries the weight in words.

### Freshness

- The top bar says "Read 12 s ago". When a source didn't answer it turns yellow and says
  how many are missing, and the band says which areas miss what.
- A fact from a source that didn't answer is shown in ink-3 with its time, if the memory kept
  it, or as missing, with the source's name and why.

### Nothing, too much, and waiting

- **Nothing wrong** is a sentence and the quiet time, not an empty frame.
- **Nothing to show** names the kinds of source that would fill the screen, in a tile with an
  icon in a box and a dot in each corner.
- **Too much**: a list shows its first 200 rows, says how many more, and loads the rest with one
  button. Charts fold series past three into Other.
- **Waiting** shows the screen's shape in grey; a section that takes long says which source it
  waits on.

### On a phone

A bar of five along the bottom; a close-up fills the screen and a swipe back closes it; a long
press peeks; every target is 44 px; tables keep their name and one or two columns; charts keep
their axis and drop alternate ticks.

## 10. Charts

Charts follow the mockups: grey until they have something to say.

- **One series is grey.** A count is grey bars by the hour, the part that matters a lighter grey
  in front, and the newest hour brightest, in ink. A measure is a thin ink-2 line over a dotted
  grid, with a dot at its end. A page of charts reads as calm grey.
- **Problems are drawn behind.** The stretches a check engine remembers are washed behind the
  line in ember's tint, and failing in yellow's, with a 1 px line where each starts, so cause
  and effect sit side by side without Overlook naming either.
- **Series get colour only when two or more share a chart,** from three chart colours in their
  fixed order: azure, rose and periwinkle. Their hues keep clear of ember, yellow and green, and
  a series is never a state. A fourth and more fold into Other, in ash, or the chart becomes
  small multiples.
- **A part of a whole** (blocked lookups among all lookups) is the part in the lighter grey in
  front of the whole.
- **How much** is six greys, more being further from the surface, as in the mockups' busiest
  hours; an order (a tier, a speed) starts at the second step so the faintest still shows.
- **Ticks for shares.** A share or a ranked value is a bar of ticks, filled to the value in ink
  with the rest in line-2, as the mockups draw every share.
- **One axis, always.** Two measures of different scale are two charts.
- **Thin marks:** 1.5 px lines, 2 px between bars, 2 px rounded tops, 8 px markers.
- **Recessive frame:** gridlines dotted in line-1, axis labels at the micro size in
  ink-3, and at most four gridlines.
- **A legend for two or more series,** as the mockups set theirs: a dot, the name, the value and
  its share, one per line. Up to three are also named at their ends.
- **Every chart says itself in words:** its range, its highest and its last value, for a screen
  reader and as a caption. Its values are a table one click away, under Values.
- **Every chart and every meter answers a hover:** a crosshair and the values at that moment,
  and on a close-up, the same moment on every chart. A chart or a meter with no crosshair, such
  as the room meter or the gauge, says its values in words in the hover box, on a press too.

### The colours, checked

The three chart colours were chosen among orderings that pass the categorical checks of the
data-viz method (Machado and others' colour-blindness simulation, OKLab ΔE ×100), in both looks,
against each look's section surface, with every pair touching:

| Check | Light (on `#ffffff`) | Dark (on `#1c1c1c`) |
| --- | --- | --- |
| Colours | azure `#0a7ca4`, rose `#9c2a47`, periwinkle `#9095fd` | azure `#22a9dc`, rose `#ce677a`, periwinkle `#5c5db1` |
| Lightness band | all three in 0.43 to 0.78 | all three in 0.48 to 0.70 |
| Chroma floor | all three ≥ 0.10 | all three ≥ 0.10 |
| Every pair, colour-blind | worst ΔE 14.2 (target 8) | worst ΔE 14.1 |
| Every pair, full colour | worst ΔE 25.5 (floor 15) | worst ΔE 22.0 |
| Contrast with the surface | periwinkle 2.7:1, so each chart names its series in words beside it | periwinkle 3.0:1, the same |

The six greys step evenly in contrast with the section surface: 1.1, 1.4, 2.0, 3.3, 6.5 and
13.7:1 in the dark look, 1.2, 1.4, 2.0, 3.3, 6.4 and 13.8:1 in the light.

## 11. Words on the page

The page's words follow [CONTEXT.md](../../CONTEXT.md) and go through `web/i18n/` (ADR 0006). How
they read:

- **Say what happened, then where it came from:** "Photos is down since 14:02 · Gatus", never
  "Error: check failed".
- **Numbers before words** in a figure; a sentence where a number would need explaining.
- **Name the source,** never blame the owner: "AdGuard Home didn't answer at 14:02".
- **No exclamation marks,** no "Oops", no "Successfully".
- **A button says its verb and its object:** "Restart immich-server", "Mark known".
- **Times are the owner's own:** "14:02", "yesterday 23:40", "3 days ago", the absolute time on
  hover and in the close-up.
- **The headline ends with a full stop,** since it is a sentence; the full stop is the one place
  ember touches a word that isn't "down".

## 12. Access

| What | How |
| --- | --- |
| Contrast | text 4.5:1 and marks and borders 3:1 on every surface, in both looks (WCAG 1.4.3, 1.4.11) |
| Never colour alone | icon, colour and word for every state (WCAG 1.4.1) |
| Targets | 24 px everywhere, 44 on touch (WCAG 2.5.8) |
| Focus | a 2 px ink ring 2 px outside the focused piece, on every focusable piece, never removed |
| Keyboard | every piece reachable and usable by keys; the keys in §9; focus returns to the row a close-up was opened from |
| Screen reader | a state's word with its icon; a chart's range, highest and last value in words; a map with a list beside it; live regions for a control's answer and for a new problem, polite; eyebrows in sentence case in the markup |
| Zoom and reflow | readable at 200 % and at 320 px wide, with no sideways scroll but tables' own |
| Motion | reduced motion honoured; nothing flashes (WCAG 2.3.1) |
| Forced colours and more contrast | §4 |
| Language | `lang` on the page; Geist for Latin and Cyrillic, the system's sans for Japanese, Korean and Chinese |

## 13. Taking it up

The page takes up the design in steps, each looked at in a browser with the demo's three
homelabs, at desktop and phone width, light and dark.

1. [x] Move the Geist fonts to `web/fonts/` in place of Inter. The `--m-` properties are gone
   and the README's section on custom.css names their replacements.
2. [x] Draw the state icons, the mark and the icons.
3. [x] Rebuild the screens that exist: the overview, the area pages, the setup page and the
   frame (sidebar, bars, palette, footer).
4. [x] Draw every list, close-up, chart, map, dialog and waiting screen as the specimen does, and
   compare each with it: [conformance.md](conformance.md) has what differs, and why.
5. [ ] Build the screens the [screens plan](../screens/README.md) proposes that no source fills yet.

## 14. Where it comes from

- The owner's mockups for an earlier project, a UI kit for a workspace of AI models, in dark and
  light: the four colours and their ramps, Geist and the type sheet, and the pieces in §2. They
  aren't published.
- [Geist](https://github.com/vercel/geist-font), by the Geist Project, under the OFL.
- The dark cockpit: the overhead panel of the Airbus A320 family, where only what is abnormal
  lights up.
- [ISA-101.01](https://www.isa.org/standards-and-publications/isa-standards/isa-101-standards),
  the standard for human-machine interfaces in process control, and Hollifield, Oliver, Nimmo
  and Habibi, *The High Performance HMI Handbook* (2008): grey first, colour for alarms, values
  in context.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): 1.4.1 use of colour, 1.4.3 and 1.4.11 contrast,
  2.3.1 flashes, 2.5.8 target size.
- [Carbon's status indicators](https://carbondesignsystem.com/patterns/status-indicator-pattern/):
  shape, colour and word for every state.
- [OKLab](https://bottosson.github.io/posts/oklab/), Björn Ottosson: the colour space every
  colour was built in.
- Machado, Oliveira and Fernandes, *A physiologically-based model for simulation of colour
  vision deficiency* (2009): the colour-blind simulation the chart colours were checked against.
- [Material 3's easing and duration](https://m3.material.io/styles/motion/easing-and-duration):
  decelerate in, accelerate out, short times for small changes.
- [Lucide](https://lucide.dev), for the icons.
