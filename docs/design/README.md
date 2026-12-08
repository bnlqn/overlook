# Overlook's design language

How the page looks, moves and behaves, from scratch. The [screens plan](../screens/README.md)
says what each screen holds; this says how all of them are drawn, so that forty screens read
as one page.

| File | Holds |
| --- | --- |
| This file | the idea, the foundations (colour, type, space, icons, motion), the mechanics, charts, access, and where each choice comes from |
| [pieces.md](pieces.md) | every piece the screens are built from: what it is for, how it looks, how it behaves, how it reads aloud, and how it changes on a phone |
| [tokens.css](tokens.css) | every colour, size, font and timing, as CSS properties, in both looks |
| [specimen.html](specimen.html) | the tokens and the pieces drawn, in both looks, at desktop and phone width |
| [fonts/](fonts/) | IBM Plex Sans and Mono, under the OFL, for the specimen |

None of this is on the page yet. Taking it up is a follow-up on the road (§12).

## Contents

1. [The idea](#1-the-idea)
2. [What the old look got wrong](#2-what-the-old-look-got-wrong)
3. [Colour](#3-colour)
4. [Type](#4-type)
5. [Space, shape and layout](#5-space-shape-and-layout)
6. [Glyphs, icons and logos](#6-glyphs-icons-and-logos)
7. [Motion](#7-motion)
8. [Mechanics](#8-mechanics)
9. [Charts](#9-charts)
10. [Words on the page](#10-words-on-the-page)
11. [Access](#11-access)
12. [Taking it up](#12-taking-it-up)
13. [Where it comes from](#13-where-it-comes-from)

## 1. The idea

**Overlook is quiet while the homelab is well.** It borrows two ideas from rooms where people
watch machines for a living.

- **The dark cockpit.** On an airliner's overhead panel, a switch in its normal position shows
  no light at all. Only what is abnormal lights up, so a single light is noticed at once. Its
  alerts come in a fixed code: red for what needs action now, amber for what needs
  awareness, green for normal, blue for what the crew should do, white for what
  they have done.
- **The high-performance control room.** The process-control standard ISA-101 and the work
  behind it (Hollifield and others) draw the plant in greys, keep bright colour for alarms
  alone, and show values in context rather than as bare numbers, so that an operator sees a
  problem before reading a word.

Overlook's own words already say this: "All quiet", a problem that is never dismissed, a
notice that is never a problem. The design follows them.

### Eight rules

1. **Grey while well.** Surfaces, lines, charts and names are grey. A screen with nothing
   wrong has almost no colour on it, and that is the reward for a well-run homelab.
2. **Colour means state, and only state.** Red is down, amber is failing, degraded or a
   notice, green is up, blue is something the owner can do, violet is new. Nothing else is
   coloured: not areas, not sections, not decoration. Chart colours are the one exception,
   and they live only inside charts (§9).
3. **Never colour alone.** Every state is a glyph, a colour and a word together. Down is a
   square and up is a circle, so they differ for someone who can't tell red from green, in
   forced colours, and in print.
4. **Words first.** The overview opens with one sentence. Every figure has its label and its
   unit, every chart says its range and its last value in words, and every empty screen says
   what would fill it.
5. **Evidence side by side, never a cause.** A close-up stacks what its sources say; it
   doesn't guess why. The design gives facts the same shape so they can be compared.
6. **Rows, not tiles.** Lists are tables with hairlines. A frame is kept for what is truly a
   group. Dense, aligned and calm, like a well-set timetable.
7. **One way to do each thing.** Every thing opens the same close-up, every list filters the
   same way, every control asks the same way. The owner learns each once.
8. **Honest about time.** Every screen says when it was read, and a fact from a source that
   didn't answer is greyed with its time, never shown as if it were fresh.

## 2. What the old look got wrong

The page today, in its own screenshots, reads as a generic dark product page:

- **Colour everywhere.** Each area has its own colour, each tile a decorative bar, the
  charts a purple gradient, and the logos all their colours. With so much colour, a red mark
  doesn't stand out.
- **Colours that mean two things.** A yellow series ("blocked") sits beside the amber of
  failing. Red and green bars carry a check's results with nothing else to tell them apart.
- **Flat hierarchy.** Almost every word is 13 px; a headline, a figure and a footnote differ
  by weight alone.
- **A hero banner** with a gradient, on a page whose first job is to say "all quiet" or name
  a problem.
- **Tiles for everything,** so the eye scans a grid of frames instead of reading down a
  list.

The new look keeps what worked: the light and dark looks, forced colours and reduced motion
done properly, the hairlines, and served fonts.

## 3. Colour

All values are in [tokens.css](tokens.css). Each is written once as
`light-dark(light, dark)`, and the page's `data-theme` picks the half.

### The code

| State | Glyph | Colour | Word | Comes from |
| --- | --- | --- | --- | --- |
| Up | ● small filled circle | green, kept quiet | Up | a check |
| Failing, degraded | ◐ half-filled circle | amber | Failing (a check), Degraded (an area, the homelab) | a check |
| Down | ■ filled square | red | Down | a check: a problem |
| Unknown, unwatched | ○ hollow circle | grey | Unknown, or Unwatched where nothing watches it | a check, or none |
| Notice | △ hollow triangle | amber | Notice, then what the source says | a source |
| Chore | ◆ filled diamond | blue | what is to be done: Update, Renew, Approve | a source |
| New | ✦ four-pointed star | violet | New | Overlook's memory |

- The circles say how well something works: full, half, empty. Down leaves the circle
  family altogether.
- **Green is quiet.** It appears as a glyph beside a name, never as a background, never as
  a big number. A hundred green dots read as calm grey from across the room; one red square
  doesn't.
- **Red is rare.** Only a problem is red. No button, link or chart series is red, so red is
  never spent on anything else.
- **Amber is the early warning**, and failing, degraded and a notice share it, told apart by
  the glyph and the word. Amber had to be two hues: a pure amber can't reach 3:1 on white,
  so the light look's amber leans orange (hue 60), the dark look's sits at 68.
- **Blue is the only colour of doing.** A link, a button, a granted control, a chore, the
  focus ring and a chosen row are blue, and nothing else is. If it's blue, the owner can
  press it or act on it.
- **Violet is new**: a client first seen this week, a finding not yet seen. It fades to grey
  once the owner marks the client known.

Each colour has four steps:

| Step | Used for | Holds |
| --- | --- | --- |
| mark | the glyph, a chart's lane, a row's edge | 3:1 on every surface |
| text | the state's word | 4.5:1 on every surface and on its own tint |
| tint | the background of the one row or headline that carries the state | under ink-1 at 12:1 or more |
| line | the edge of a tinted area | a visible step from the tint |

### Surfaces and inks

A cool graphite, hue 255 at almost no chroma, so that it reads as grey beside every state.

| Token | Light | Dark | For |
| --- | --- | --- | --- |
| canvas | `#f1f3f5` | `#121418` | the page behind everything |
| sunk | `#e9ebee` | `#0e1013` | the sidebar, wells, code |
| section | `#ffffff` | `#181b1f` | a section, a list, a chart |
| raised | `#ffffff` | `#202328` | a close-up, a peek, a dialog, the palette |
| line-1, 2, 3 | `#dde0e4` `#c7cbd0` `#888d92` | `#2a2e33` `#3c4046` `#646970` | between rows; round sections; round what can be typed in or pressed |
| ink-1, 2, 3 | `#181b1f` `#464b51` `#60656c` | `#eef0f3` `#b9bec4` `#9a9fa6` | names and figures; the words around them; times and sources |

- **The dark look is lifted off black** (canvas at OKLCH lightness .19), so a red square
  doesn't glare and a long evening's reading doesn't tire. Nearer surfaces are lighter, the
  way light falls on a desk.
- **The light look is white sections on a pale grey canvas**, the control room's grey
  background, so a section needs no shadow to stand off it.
- **Both looks are chosen, not flipped.** Each colour was set for its surface, in OKLCH, so
  that steps of the same name are equally light in every hue, then written as sRGB hex.
- **Every ink clears 4.5:1 on every surface**, hover and press included: ink-3, the faintest,
  is 5.0:1 on the light look's hover and 4.9:1 on the dark look's press.

### What never gets colour

- **Areas.** Servers, Network, Storage, Apps and Security are told apart by name, by glyph
  and by place, never by hue. A coloured area would compete with the states.
- **Sections, headings, figures and tiles.** No coloured bars, no tinted headers.
- **App logos in lists.** A logo is shown in colour where it names one thing at a time: in a
  close-up's head, in the Apps area's launcher and in ⌘K. In rows the kind's glyph stands in.
- **Gradients.** None, anywhere.

### More contrast and forced colours

`prefers-contrast: more` steps ink-3 up to ink-2 and each line up one. Forced colours replace
every token with the system's colours: states become CanvasText and lean on their glyphs and
words, which is why those never go missing; blue's meaning goes to the system's link and
highlight colours.

## 4. Type

### Two faces

**IBM Plex Sans** for words and figures; **IBM Plex Mono** for anything copied exactly:
addresses, MACs, identifiers, keys, paths and YAML. Both under the SIL Open Font License,
served from Overlook itself.

Why Plex, in place of Inter:

- **It has a voice of its own.** Inter is the face of a thousand product pages, and the old
  look's sameness started there. Plex was drawn as IBM's house face, with something of the
  company's machines in it: plain, a little mechanical, and clear at small sizes.
- **It narrows.** Plex Sans is variable in width as well as weight (75 to 100 %), so a figure
  can be set semi-condensed and a dense column narrowed without a second family.
- **It has a matching mono.** Plex Mono shares Plex Sans's proportions and tells 0 from O
  and 1 from l and I, which matters in an address.
- **It is smaller.** Latin, Latin Extended and Cyrillic come to 158 KB for the variable Sans
  and 51 KB for two weights of Mono, against 352 KB for Inter today.
- **It speaks the page's languages.** Latin and Cyrillic cover English, German, Spanish,
  French, Italian, Polish, Portuguese and Russian. Japanese, Korean and Chinese take the
  system's own sans after Plex, so Latin words in them stay in Plex, with lines 2 px
  taller.

Atkinson Hyperlegible Next was weighed for its legibility; its Cyrillic coverage wasn't
clear, and it has no width axis. JetBrains Mono beside Inter was weighed too: it would keep
the old look's face.

### The scale

From a 14 px body, stepping by about 1.2, with line heights on the 4 px grid.

| Token | Set | For |
| --- | --- | --- |
| micro | 400 11/14 | axis labels, key hints; never a sentence |
| meta | 400 12/16 | times, sources, counts beside a name |
| label | 500 12/16 | column heads, chips, a field's label |
| small | 400 13/18 | a row's second line |
| body | 400 14/20 | reading |
| name | 500 14/20 | a thing's name in a row |
| title | 600 15/20 | a section's title |
| heading | 600 20/28 | a screen's or a close-up's title (18/24 on a phone) |
| headline | 500 28/36 | the overview's one sentence (24/30 on a phone) |
| figure | 500 28/32, semi-condensed | a figure on its own |
| figure-small | 500 18/24, semi-condensed | a figure in a row or an area's block |
| code | Mono 400 13/20 | addresses, YAML, logs |

- **Weights: 400 to read, 500 to name, 600 to head.** Nothing bolder: 700 shouts.
- **Figures are tabular** (`font-variant-numeric: tabular-nums`) wherever they line up or
  change in place, so a number that ticks from 9 to 10 doesn't shift its neighbours.
- **A unit is smaller than its number,** in ink-3: **412** GB. A change is in the meta size
  beside it, with an arrow and a word, never colour alone.
- **Sentence case everywhere.** No capitals for labels or headings: they don't exist in
  Japanese, Korean or Chinese, and German nouns would lose their meaning.
- **No italics.** Plex's italic isn't served. Emphasis is weight or placement.
- **Mono is for what is copied,** not for what is read. A host's name is its name, in Sans; its
  address is in Mono.

## 5. Space, shape and layout

- **A 4 px grid.** Space steps 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- **Rows are 40 px,** 32 in the compact density the owner may choose, and 48 wherever the
  pointer is a finger. Every target is at least 24 px (WCAG 2.5.8), 44 on touch.
- **Small corners:** 3 px for a glyph's square and a key hint, 6 for a button, a field and a
  chip, 10 for a section and a close-up, 14 for a dialog and the palette.
- **Lines over frames.** Rows are separated by line-1. A section is a surface with a line-2
  edge; inside it, no more frames.
- **Shadows only on what opens over the page:** a peek, a menu, a close-up, a dialog, the
  palette, a toast. The dark look also lightens them; the light look needs the shadow,
  since both are white.

### The frame

| Width | Frame |
| --- | --- |
| 1100 px and wider | sidebar 232 px; the screen up to 1200 px; a close-up 600 px over its right side, the list still in view on the left |
| 720 to 1100 px | the sidebar narrows to a 56 px rail of glyphs with their counts; a close-up takes the full width of the screen |
| under 720 px | a bar of five along the bottom; a close-up fills the screen; tables keep their name column and the one or two that matter, the rest go to the row's second line |

The top bar is 52 px; the bottom bar 56 px plus the phone's safe area.

## 6. Glyphs, icons and logos

- **State glyphs** are drawn, not typed: inline SVG on a 12 px square (16 in a head, 10 in the
  sidebar), filled with `currentColor` so forced colours keep them. Their words are always in
  the markup for a screen reader.
- **Icons** are a single stroke set: 16 px, 1.5 px strokes, round joins, drawn on a 24 px grid
  and scaled. Lucide (ISC licence) is the base, embedded as one SVG sprite, so nothing loads
  from elsewhere. About forty are needed: one per area and per kind of thing, and those for
  search, open in source, copy, close, expand, more, filter, sort, the chevrons, the
  controls and the keys.
- **Kind glyphs** tell a host from a guest, a client, a store or a route at a glance: each
  kind has one icon, used in rows, the palette, peeks and ties.
- **App logos** come from the icons Overlook already ships (dashboard-icons). In colour
  only where they name one thing (§3).
- **No emoji** as icons.

## 7. Motion

Motion explains a change; it never decorates. Nothing loops, nothing pulses, nothing flashes.

| Token | Time | For |
| --- | --- | --- |
| time-1 | 90 ms | hover and press colours |
| time-2 | 150 ms | a toggle, a chip, a peek appearing |
| time-3 | 220 ms | a close-up, the palette, a dialog |
| time-4 | 320 ms | a change across the whole screen |
| arrival | 1600 ms | how long a row that just changed state keeps its tint, fading |
| peek delay | 400 ms | hover intent before a peek opens |

- **Things arrive decelerating** (`ease-out`) and **leave accelerating** (`ease-in`), and
  leaving is a third quicker than arriving.
- **A close-up slides in from the right** by 8 px as it fades in, so the eye sees where it
  came from; the list behind doesn't move.
- **A row that changes state** takes its state's tint and lets it fade over 1.6 s, once. It
  is how the owner sees what just changed without the page shouting.
- **No live pulse.** A pulsing dot is a loop. Freshness is written: "Read 12 s ago".
- **Loading is still.** The screen's shape in grey, without a shimmer.
- **Reduced motion:** nothing slides or grows; colours may still change, briefly.

## 8. Mechanics

How the page behaves, everywhere. [pieces.md](pieces.md) has each piece's own behaviour.

### Getting the owner's attention

- **The headline.** The overview's first line is a sentence: "All quiet for 12 days", "1
  problem needs you", "2 failing, nothing down". It takes its state's tint only while
  something is down or degraded.
- **The tab.** The page's title and its icon carry the homelab's state, so a background
  tab says it: "■ 1 problem · Overlook". The icon is the state's glyph in its colour.
- **The arrival.** A row that changes state takes its tint for 1.6 s (§7).
- **Never more.** Overlook doesn't alert, so it sends no notifications, plays no sound and
  never moves the page under the owner's hand. A new problem is added to the top of the
  list without scrolling what the owner is reading.

### Finding

- **The sidebar says where to go,** with each area's state glyph and a count of what waits.
- **The trail** at the top says where the owner is, each step a link.
- **⌘K or /** opens the palette from anywhere: recent things first, then matches grouped by
  kind (things, screens, controls), each with its glyph, its state and its kind. Typing an
  address, a MAC or a name finds the thing; `>` narrows to controls.
- **`g` then a letter** goes to a screen; `?` lists every key.

### Lists

- **A list is a table** with a sticky head; columns sort, chips filter, a field searches, and
  a count says "38 of 112". Filters go in the address so a list can be bookmarked.
- **Saved views** are fixed chips above the list, the same for every homelab.
- **Peek before opening.** Hovering a name for 400 ms, or a long press on a phone, shows a
  peek; it closes when the pointer leaves it and its name for 150 ms.
- **Walk the list.** ↑ ↓ or j k move along it, Enter opens the close-up, and the open
  close-up follows the row.
- **Select many** with a checkbox at the row's start or Shift-click; a bar appears with the
  controls that work on many.

### A close-up

- Opens over the right of the list on a desktop, fills the screen on a phone. Its sections
  are stacked, never behind tabs; a row of section names jumps down it.
- **One moment across it.** Hovering any chart draws the same moment on all of them and
  lists that moment's events.
- **Close-up over close-up** replaces it; the browser's back returns. Esc closes.

### Controls

- **A control is a blue button,** shown only where it is granted and the owner is signed in.
  Ungranted, it isn't shown at all; signed out, it says "Sign in to restart".
- **It asks first,** in a dialog that says in words what will change, on what, and what it
  holds up ("Restarting immich-server stops Photos for about 30 s; 2 people are using it").
  The button repeats the verb: "Restart immich-server", never "OK".
- **The answer comes back** as a toast: what was asked, what the source said, how long it
  took, and Undo where the source can take it back. While it runs, the band says so. Every
  control goes into the record.
- **No red buttons.** Red is down. A control that stops something is still blue; the dialog
  carries the weight in words.

### Freshness

- The top bar says "Read 12 s ago". When a source didn't answer it turns amber and says how
  many are missing, and the band says which areas miss what.
- A fact from a source that didn't answer is shown in ink-3 with its time, if the memory kept
  it, or as missing, with the source's name and why.

### Nothing, too much, and waiting

- **Nothing wrong** is a sentence and the quiet time, not an empty frame.
- **Nothing to show** names the kinds of source that would fill the screen.
- **Too much**: a list shows its first 200 rows, says how many more, and loads the rest with
  one button. Charts fold series past six into Other.
- **Waiting** shows the screen's shape in grey; a section that takes long says which source
  it waits on.

### On a phone

A bar of five along the bottom; a close-up fills the screen and a swipe back closes it; a long
press peeks; every target is 44 px; tables keep their name and one or two columns; charts
keep their axis and drop alternate ticks.

## 9. Charts

Charts follow the same rules as the rest: grey until they have something to say.

- **One series is grey.** A host's processor is an ink-2 line with a faint fill beneath. A
  page of charts reads as calm grey.
- **Problems are drawn behind.** The stretches a check engine remembers are shaded behind
  the line, red for a problem and amber for failing, so cause and effect sit side by side
  without Overlook naming either.
- **Series get colour only when two or more share a chart,** from the six chart colours in
  their fixed order: azure, olive, rose, indigo, teal, copper. Their hues sit between the
  state colours, and a series is never a state.
- **A part of a whole** (blocked lookups among all lookups) is the part in series 1 over the
  whole in grey.
- **How much** uses one hue, azure, light to dark; an order (a tier, a speed) starts at its
  third step so the lightest still shows.
- **One axis, always.** Two measures of different scale are two charts.
- **Thin marks:** 1.5 px lines, 2 px between bars, 4 px rounded ends on bars, 8 px markers.
- **Recessive frame:** gridlines in line-1, axis labels in ink-3 at the micro size, and at
  most four gridlines.
- **A legend for two or more series,** and up to four named at their ends.
- **Every chart says itself in words:** its range, its highest and its last value, for a
  screen reader and as a caption; a table is one click away.
- **Every chart answers a hover:** a crosshair and the values at that moment, and on a
  close-up, the same moment on every chart.

### The colours, checked

The six chart colours were chosen among orderings that pass the categorical checks of the
data-viz method (Machado and others' colour-blindness simulation, OKLab ΔE ×100), in both
looks, against each look's section surface:

| Check | Light (on `#ffffff`) | Dark (on `#181b1f`) |
| --- | --- | --- |
| Lightness band | all six in 0.43 to 0.78 | all six in 0.48 to 0.70 |
| Chroma floor | all six ≥ 0.10 | all six ≥ 0.10 |
| Neighbours, colour-blind | worst ΔE 11.1 (target 8) | worst ΔE 11.2 |
| Neighbours, full colour | worst ΔE 21.2 (floor 15) | worst ΔE 18.0 |
| First three, every pair | worst ΔE 9.5 colour-blind, 21.2 full colour | 10.3 and 21.0 |
| Contrast with the surface | all six ≥ 3:1 | all six ≥ 3:1 |

The azure ramp passes the ordinal checks from step 3 in both looks (light end 2.1:1 on white,
3.0:1 on the dark section).

## 10. Words on the page

The page's words follow [CONTEXT.md](../../CONTEXT.md) and go through `web/i18n/` (ADR 0006).
How they read:

- **Say what happened, then where it came from:** "Photos is down since 14:02 · Gatus",
  never "Error: check failed".
- **Numbers before words** in a figure; a sentence where a number would need explaining.
- **Name the source,** never blame the owner: "AdGuard Home didn't answer at 14:02".
- **No exclamation marks,** no "Oops", no "Successfully".
- **A button says its verb and its object:** "Restart immich-server", "Mark known".
- **Times are the owner's own:** "14:02", "yesterday 23:40", "3 days ago", the absolute time
  on hover and in the close-up.

## 11. Access

| What | How |
| --- | --- |
| Contrast | text 4.5:1 and marks and borders 3:1 on every surface, in both looks (WCAG 1.4.3, 1.4.11) |
| Never colour alone | glyph, colour and word for every state (WCAG 1.4.1) |
| Targets | 24 px everywhere, 44 on touch (WCAG 2.5.8) |
| Focus | a 2 px blue ring 2 px outside the focused piece, on every focusable piece, never removed |
| Keyboard | every piece reachable and usable by keys; the keys in §8; focus returns to the row a close-up was opened from |
| Screen reader | a state's word with its glyph; a chart's range, highest and last value in words; a map with a list beside it; live regions for a control's answer and for a new problem, polite |
| Zoom and reflow | readable at 200 % and at 320 px wide, with no sideways scroll but tables' own |
| Motion | reduced motion honoured; nothing flashes (WCAG 2.3.1) |
| Forced colours and more contrast | §3 |
| Language | `lang` on the page; Plex for Latin and Cyrillic, the system's sans for Japanese, Korean and Chinese |

## 12. Taking it up

Beyond the open step of the road, as follow-ups:

1. Replace the `--m-` properties in `web/style.css` with tokens.css, piece by piece, and
   move the Plex fonts to `web/fonts/` in place of Inter. The README's section on
   custom.css changes with them, since an owner's custom.css names the old properties.
2. Draw the state glyphs and the icon sprite.
3. Rebuild the overview, then a list and a close-up, then the rest, each looked at in a
   browser with the demo's three homelabs, at desktop and phone width, light and dark.

## 13. Where it comes from

- The dark cockpit and the flight deck's alert colours: Airbus's design of the A320 family's
  overhead panel and its alert display.
- [ISA-101.01](https://www.isa.org/standards-and-publications/isa-standards/isa-101-standards),
  the standard for human-machine interfaces in process control, and Hollifield, Oliver,
  Nimmo and Habibi, *The High Performance HMI Handbook* (2008): grey first, colour for
  alarms, values in context.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/): 1.4.1 use of colour, 1.4.3 and 1.4.11 contrast,
  2.3.1 flashes, 2.5.8 target size.
- [Carbon's status indicators](https://carbondesignsystem.com/patterns/status-indicator-pattern/):
  shape, colour and word for every state.
- [Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale):
  colour steps named by what they are for.
- [OKLab](https://bottosson.github.io/posts/oklab/), Björn Ottosson: the colour space every
  colour was built in.
- Machado, Oliveira and Fernandes, *A physiologically-based model for simulation of colour
  vision deficiency* (2009): the colour-blind simulation the chart colours were checked
  against.
- [Material 3's easing and duration](https://m3.material.io/styles/motion/easing-and-duration):
  decelerate in, accelerate out, short times for small changes.
- [IBM Plex](https://github.com/IBM/plex) and [Lucide](https://lucide.dev).
