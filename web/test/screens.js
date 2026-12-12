// What each screen shows of the design: the pieces it must draw, in their
// order, and the ones the plan moved off it. The smoke test (shots.test.js)
// checks every visit against the screens whose `visits` match its name.
//
// To declare a screen, fill in its own block and leave the others alone:
//
// - `visits` matches the names of the visits it is true of, such as
//   demo-timeline-phone-dark, which shots.test.js makes from the homelab, the
//   page, the width and the look. A screen that differs by width or by homelab,
//   such as a quiet overview, is two blocks; a visit answers to every block
//   that matches it.
// - `shows` lists its pieces as the owner reads them, each a name in the words
//   of docs/design/pieces.md, a selector that finds it and, where the number
//   matters, how many. Each must be on the screen, and begin after the one
//   before it, so a tile comes before what it holds.
// - `without` lists, the same way, what must not be there.
//
// A selector says where a piece is, and may change with the markup. The name
// and the order say what the design asks, and change only with it.

export const SCREENS = {
  // The frame round every page but sign-in and setup (#225).
  frame: {
    visits: /^(demo|small|large)-.*desktop-/,
    shows: [
      ["the demo's band", ".demo-band"],
      ["the sidebar's mark", ".side .ws-mark .mark"],
      ["the homelab's name", ".side .ws-text small"],
      ["the sidebar's button that folds it", ".side [data-fold]"],
      ["the sidebar's first entries", ".side .grp:first-child .nav", 3],
      ["the areas", ".side [data-area]"],
      ["the entry of Checks", '.side .nav[href$="checks"]'],
      ["the entry of Sources", "#source-count"],
      ["the entry of Settings", '.side .grp:last-child .nav[href$="settings"]'],
      ["the trail", ".bar .crumbs"],
      ["the freshness", ".bar #fresh"],
      ["the search field", ".bar [data-palette] kbd"],
    ],
    without: [
      ["the demo's link in the top bar", ".bar .demo-band, .bar .demo-tag"],
      ["a button to read again", "[data-refresh]"],
      ["the bottom bar", ".bbar"],
    ],
  },
  framePhone: {
    visits: /^(demo|small|large)-.*phone-/,
    shows: [
      ["the demo's band", ".demo-band"],
      ["the bottom bar", ".bbar"],
      ["its five entries", ".bbar .bb", 5],
      ["the screen's name", '.bar .crumbs [aria-current="page"]'],
      ["the freshness", ".bar #fresh"],
      ["the search button", ".bar [data-palette]"],
    ],
    without: [
      ["the demo's link in the top bar", ".bar .demo-band, .bar .demo-tag"],
      ["a button to read again", "[data-refresh]"],
      ["the sidebar", ".side"],
    ],
  },
  // The rail the sidebar folds to, whose icons have one mark at most (conformance P4).
  rail: {
    visits: /^rail-/,
    shows: [
      ["the rail's mark", ".side .ws-mark .mark"],
      ["the areas", ".side [data-area]"],
      ["the trail", ".bar .crumbs"],
      ["the freshness", ".bar #fresh"],
      ["the search field", ".bar [data-palette] kbd"],
    ],
    without: [
      ["the button that folds the sidebar", "[data-fold]"],
      ["a group's eyebrow", ".side .eyebrow"],
      ["a button to read again", "[data-refresh]"],
    ],
  },
  // The pinned apps, which the demo has once the browser has pinned some.
  pinned: {
    visits: /^demo-kept-desktop-/,
    shows: [
      ["the group of pinned apps", "#side-pinned .eyebrow"],
      ["a pinned app's logo", "#side-pinned .nav .app-icon", 3],
    ],
    without: [],
  },

  // The overview, as the demo has it, with a problem open (#226 to #230).
  overview: {
    visits: /^(demo|large)-(desktop|phone)-/,
    shows: [
      // The headline tile (#226).
      ["the headline tile", ".status.down", 1],
      ["the headline's eyebrow", ".status .eyebrow"],
      ["the sentence", ".status h1"],
      ["what it is about", ".status .about"],
      ["the facts line", ".status-facts"],
      ["a fact", ".status-facts span"],
      ["the last 24 hours", ".last-day", 1],
      ["an hour of them", ".last-day .cells i", 24],
      // Needs you (#227).
      // The area tiles (#228).
      // Today, Notices and Chores, Since you looked, Pinned (#229).
    ],
    without: [
      ["the headline's buttons", ".status a, .status button"],
      // What Needs you takes in (#227).
      // The tiles by source and the Areas table (#228).
      // The second chart, the events and the week's lanes (#229).
    ],
  },

  // The overview of a homelab where all is quiet: a sentence on the canvas (#226).
  quiet: {
    visits: /^small-(desktop|phone)-/,
    shows: [
      ["the headline's eyebrow", ".status .eyebrow"],
      ["the sentence", ".status h1"],
    ],
    without: [
      ["a tile round it", ".status.down, .status.failing"],
      ["what it is about", ".status .about"],
      ["the facts line", ".status-facts"],
      ["the last 24 hours", ".last-day"],
    ],
  },

  // The lists (#231).
  lists: {
    visits: /^((demo|large)-servers-guests|demo-network-clients)-/,
    shows: [
      ["the screen's title", "main h1"],
      ["the list tabs", "#tabs .tabs"],
      ["the tab in view", "#tabs [aria-current=page]", 1],
      ["the saved views", "#hosts .views"],
      ["the list bar", "#hosts .list-bar"],
      ["the search", "#hosts .search"],
      ["the count line", "#hosts .list-count"],
      ["the table's head", "#hosts thead th"],
      ["a row's state", "#hosts td .nm > .si"],
      ["its kind", "#hosts td .nm > .ic"],
      ["its name", "#hosts td .nm > .name"],
    ],
    without: [
      ["the area's name over the title", ".screen-head .eyebrow"],
      ["a head repeating the title", "#hosts .lst-head"],
      ["a State column", "#hosts .c-state"],
      ["a second line in a row", "#hosts td .detail"],
    ],
  },

  // A close-up over its list (#232).
  closeup: {
    visits: /^(demo-client|demo-guest|demo-host|demo-certificate)-(desktop|phone)-/,
    shows: [
      ["the trail", "#closeup .trail"],
      ["the button that copies its address", "#closeup [data-copy-address]"],
      ["the close button", "#closeup button[data-close]"],
      ["its kind's icon on a square", "#closeup .cu-logo svg"],
      ["its name", "#closeup h2"],
      ["the state pill", "#closeup .cu-status .pill", 1],
      ["the facts that tell it apart", "#closeup .cu-facts"],
      ["the jump row", "#closeup .cu-jump"],
      ["Now", "#cu-now"],
      ["its facts", "#closeup .facts"],
      ["the foot", "#closeup .cu-foot"],
      ["its address", "#closeup .cu-foot code"],
    ],
    // No data gives it a chain or two sources' facts side by side yet.
    without: [["a word on passwords", "#closeup .cu-controls .detail"]],
  },
  closeupWide: {
    visits: /^(demo-client|demo-guest|demo-host|demo-certificate)-desktop-/,
    shows: [["the button that fills the screen", "#closeup [data-fill]"]],
    without: [],
  },
  closeupTies: {
    visits: /^(demo-client|demo-guest|demo-host)-(desktop|phone)-/,
    shows: [
      ["the jump row", "#closeup .cu-jump"],
      ["Ties", "#cu-ties"],
      ["the drawing of its ties", "#closeup .tie"],
      ["the thing in the middle", "#closeup .tn.me", 1],
    ],
    without: [],
  },
  closeupUntied: {
    visits: /^demo-certificate-(desktop|phone)-/,
    shows: [],
    without: [["a drawing of ties it doesn't have", "#closeup .tie"]],
  },

  // The timeline, the worked example.
  timeline: {
    visits: /^(demo|large)-timeline-/,
    shows: [
      ["the screen's title", "main h1"],
      ["the range switch", "#range"],
      ["the range's choices", "#range button", 2],
      ["the lanes", "#lanes"],
      ["the list bar", "#record .list-bar"],
      ["the count line", "#record .list-count"],
      ["a day's eyebrow", "#record h3.eyebrow"],
      ["an event row", "#record .feed li"],
    ],
    without: [["a count chart", ".hour-chart"]],
  },

  // The network's map, faceplate and address map (#234).
  network: {
    visits: /^(demo|large)-network-(desktop|phone)-/,
    shows: [],
    without: [],
  },

  // What opens over the page: the palette, and a control's dialog (#235).
  palette: {
    visits: /^palette(-servers)?-(desktop|phone)-/,
    shows: [
      ["the field", ".palette #palette-q"],
      ["the way out of it", ".palette .pal-close"],
      ["the scopes", ".palette [data-scope]", 4],
      ["a group's eyebrow", ".palette .pal-group"],
      ["a result", ".palette [role=option]"],
    ],
    without: [],
  },
  paletteFoot: {
    visits: /^palette(-servers)?-desktop-/,
    shows: [["the foot's keys", ".palette footer span > kbd:first-of-type", 4]],
    without: [],
  },
  peek: {
    visits: /^peek-(desktop|phone)-/,
    shows: [
      ["the kind's icon", ".peek .peek-name > svg"],
      ["the state pill", ".peek .pill", 1],
      ["three facts", ".peek dt", 3],
      ["the way in", ".peek .peek-open"],
    ],
    without: [],
  },
  menu: {
    visits: /^menu-(desktop|phone)-/,
    shows: [
      ["the menu", ".thing-menu", 1],
      ["a row with its icon", ".thing-menu [role=menuitem] svg", 3],
      ["the line between its groups", ".thing-menu hr", 1],
    ],
    without: [],
  },
  dialog: {
    visits: /^controls-(confirm|stopping)-(desktop|phone)-/,
    shows: [
      ["the control's icon", "dialog.ctl .ibox svg"],
      ["the question", "dialog.ctl h2"],
      ["the source it goes through", "dialog.ctl .meta"],
      ["its buttons", "dialog.ctl .ctl-foot button", 2],
    ],
    without: [["a heading over what it touches", "dialog.ctl .eyebrow"]],
  },
  toast: {
    visits: /^controls-(toast|failed)-(desktop|phone)-/,
    shows: [
      ["the outcome's icon", ".toast svg"],
      ["what came of it", ".toast b"],
    ],
    without: [],
  },
  keys: {
    visits: /^keys-(desktop|phone)-/,
    shows: [
      ["the sheet's eyebrow", "dialog.keys h2.eyebrow"],
      ["the groups", "dialog.keys h3.eyebrow", 4],
      ["a key's hint", "dialog.keys dd kbd"],
    ],
    without: [],
  },

  // Signing in and setting up (#237).
  signin: {
    visits: /^signin-/,
    shows: [],
    without: [],
  },
  // A value that was refused, in either (#236).
  refused: {
    visits: /^(signin|setup)-refused-/,
    shows: [
      ["the field refused", '[aria-invalid="true"]', 1],
      ["why, beneath it", ".ask + .refused", 1],
      ["its mark", ".refused .si"],
    ],
    without: [],
  },
  setup: {
    visits: /^setup-/,
    shows: [],
    without: [],
  },
};
