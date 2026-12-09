---
status: accepted
---

# The page is drawn in carbon and ember, from docs/design

Overlook's page takes its look from `docs/design/`: carbon and ember, after mockups the owner drew for an earlier project. Four colours, Carbon `#161616`, Ember `#FA681D`, Paper `#F9FBFF` and Ash `#7F7F7F`, make both looks, dark on carbon and light on paper. Ember means a problem and nothing else: no button, tab, toggle, place or chart series takes it, so an orange mark always says that something needs the owner. Every state is an icon, its colour and its word together, drawn in the icon set's line and never typed: a "!" in a triangle for a notice, in a circle for failing, cut out of a filled octagon for down; a check in a circle for up, a "?" for unknown. Geist sets every word and every number, its tabular figures lining a column up, and Geist Mono only what a machine wrote: addresses, MACs, identifiers, config and logs. Both are served from Overlook, as the page's fonts are today. `tokens.css` holds every value, `pieces.md` every piece, the README the rules and their reasons, and `specimen.html` draws them all. Work that redraws the page draws with those tokens and pieces. A piece or a value they lack is added to `docs/design/` in the same pull request, and a change to the language itself, a colour's meaning, a face or one of the README's rules, is agreed with the maintainer first, as an ADR is.

Proposed on 8 December 2026, for the plan in `docs/screens/`, after a first language in IBM Plex on graphite read as dense and cold, and three looks were drawn side by side on one overview. Decided the same day by the maintainer, before it was built. On 9 December, before it was merged, the maintainer replaced its state glyphs with icons.

## Considered options

- **Today's look.** Rejected: each area has a colour of its own, each tile a decorative bar and the charts a gradient, so a problem doesn't stand out among them (the design README, §3).
- **IBM Plex on graphite**, the first language drawn for the plan. Rejected by the maintainer: too dense, and cold in its dark look.
- **Warm and calm, or today's idea polished**, drawn beside carbon and ember on the same overview. Carbon and ember was chosen.
- **Ember as the mockups use it**, on the place you're in, the chosen tab, toggles and a chart's newest bar. Rejected: each would read as something wrong, and an orange mark would stop meaning a problem.
- **Mono for numbers and labels, as the mockups set them.** Rejected: spread over every screen it reads as a terminal, and Geist's tabular figures line numbers up just as well.
- **Glyphs for the states** (■ ◐ △ ● ○ ◆ ✦), small filled shapes in the manner of characters. Rejected by the maintainer, who wanted icons everywhere.
- **Fonts from a CDN, or the system's own.** Rejected: a CDN would have the page reach a third party each time it loads, and the system's fonts draw differently on every device and lose the headline's tight tracking.

## Consequences

- None of it is on the page yet. Taking it up is a follow-up beyond the road's open step (the design README, §13): `tokens.css` replaces the `--m-` properties in `web/style.css`, Geist replaces Inter in `web/fonts/`, then the overview, a list and a close-up are rebuilt, each looked at with the demo's three homelabs.
- The fonts the page serves drop from 352 KB of Inter to 112 KB of Geist and Geist Mono. They are files under the OFL, not dependencies (ADR 0003).
- An owner's custom.css names today's `--m-` properties, so it stops applying when the page takes up the tokens. The README's section on custom.css changes in the same pull request, naming what replaces them.
- Something that wants attention but isn't a problem takes ink, never ember. A new state comes with its icon, its colour and its word together, in the state table of `docs/screens/README.md`.
