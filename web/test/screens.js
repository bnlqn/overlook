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
      ["a badge or count for gaps", '.side .nav[href$="settings"] [id$="count"], .side [href$="settings/gaps"]'],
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

  // The overview of a browser that looked before and pinned some apps (#229).
  overviewKept: {
    visits: /^demo-kept-(desktop|phone)-/,
    shows: [
      ["Today", "#today", 1],
      ["Notices", "#notices", 1],
      ["Chores", "#waiting", 1],
      ["Since you looked", "#since", 1],
      ["since when", "#since-n"],
      ["what changed", "#since-list li:not(.more)", 6],
      ["the way to the rest", "#since-list .more a", 1],
      ["Pinned", "#pinned", 1],
      ["its way to all the apps", "#pinned .action"],
      ["a pinned app", "#pinned-list .pinned-app", 3],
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
      ["Needs you", "#needs", 1],
      ["its title", "#needs h2"],
      ["its count line", "#needs-n"],
      ["a problem row", "#needs .need.two"],
      ["a failing row", "#needs .need:not(.two)"],
      // The area tiles (#228).
      ["an area's tile", "#areas .area-tile", 5],
      ["its icon in a box", "#areas .area-tile .ibox svg"],
      ["its name", "#areas .area-tile .nm b"],
      ["what it holds", "#areas .area-tile .nm span"],
      ["the state of one that isn't up", "#areas .area-tile .pill"],
      ["its one figure", "#areas .area-tile .tv", 5],
      ["what the figure is of", "#areas .area-tile .tl", 5],
      ["the ticks of its last hours", "#areas .area-tile .tk"],
      ["the line at its foot", "#areas .area-tile .ts", 5],
      // Today, Notices and Chores, Since you looked (#229).
      ["Today", "#today", 1],
      ["its title", "#today h2"],
      ["its way to the Timeline", "#today .action"],
      ["its four figures", "#today .fig .fv", 4],
      ["its one chart", "#today-chart .plot", 1],
      ["Notices", "#notices", 1],
      ["their count line", "#notices-n"],
      ["a notice row", "#notices-list > .need", 5],
      ["the rest of them, folded", "#notices-list > .more > summary", 1],
      ["Chores", "#waiting", 1],
      ["their way to all of them", "#waiting .action"],
      ["a chore row", "#waiting-list > .chore"],
      ["Since you looked", "#since", 1],
      ["its first row", "#since-list li"],
    ],
    without: [
      ["the headline's buttons", ".status a, .status button"],
      // What Needs you takes in (#227).
      ["a Problems section", "#problems, .inbox"],
      ["a row's way out to its check engine", "#needs a[target]"],
      // The tiles by source and the Areas table (#228).
      ["a figure of one source", ".figure-tile"],
      ["the Areas table", ".table, .trow"],
      // What the Timeline and the Apps screen hold (#229).
      ["the week's events and lanes", "#events, #week, .lanes"],
      ["a chart's title or its legend", ".chart-head, .legend"],
      ["a tile an app", "#apps, .app, [data-pin]"],
      ["a chore of later", "#waiting-list details"],
    ],
  },

  // The overview where a chore that waits has a control: one to its row, and
  // none on a phone, whose row leads to where the chore is done (#230).
  overviewControls: {
    visits: /^controls-overview-desktop-/,
    shows: [["a chore's one control", "#waiting .chore [data-control]", 2]],
    without: [["an icon in it", "#waiting .chore .action svg"]],
  },
  overviewControlsPhone: {
    visits: /^controls-overview(-signedout)?-phone-/,
    shows: [["the chore's way to where it is done", "#waiting .chore .title a", 2]],
    without: [["its control", "#waiting .chore .action"]],
  },

  // The overview of a homelab where all is quiet: a sentence on the canvas (#226).
  quiet: {
    visits: /^small-(desktop|phone)-/,
    shows: [
      ["the headline's eyebrow", ".status .eyebrow"],
      ["the sentence", ".status h1"],
      ["Needs you's line, that nothing does", "#needs .quiet", 1],
      ["the tile of the one area it has", "#areas .area-tile", 1],
      ["Chores' line, that nothing waits", "#waiting .quiet", 1],
      ["Since you looked", "#since", 1],
    ],
    without: [
      ["a tile round it", ".status.down, .status.failing"],
      ["what it is about", ".status .about"],
      ["the facts line", ".status-facts"],
      ["the last 24 hours", ".last-day"],
      ["a row in Needs you", ".need"],
      ["Today, with no figure to show", "#today, .fig"],
      ["Notices, with none", "#notices"],
      ["the Areas table", ".table, .trow"],
    ],
  },

  // An area's own page, which holds its sources' figures for today and how its
  // checks are together, once on the overview (#228).
  areaFigures: {
    visits: /^(demo|large)-(network|servers|storage|apps)-(desktop|phone)-/,
    shows: [
      ["the screen's title", "main h1"],
      ["today's figures", "#figures h2"],
      ["a figure", "#figures .fig .fv"],
      ["the checks", "#checks h2"],
      ["how many are in each state", "#checks-hint .state"],
      ["the worst of their last results", "#checks-all .strip", 1],
    ],
    without: [],
  },

  // The close-up a row of Needs you opens, of a problem (#227).
  problem: {
    visits: /^(demo|large)-problem-/,
    shows: [
      ["the trail", "#closeup .trail"],
      ["the check's name", "#closeup h2"],
      ["the state pill", "#closeup .cu-status .pill", 1],
      ["since when, and its area", "#closeup .cu-facts"],
      ["the way out to its check engine", "#closeup .cu-out"],
      ["the jump row", "#closeup .cu-jump"],
      ["why", "#closeup .facts"],
      ["its last results", "#closeup .strip"],
      ["what began near it", "#cu-timeline"],
      ["the foot", "#closeup .cu-foot"],
    ],
    without: [],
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
      ["a head repeating the title", "#hosts .lst-head"],
      ["a State column", "#hosts .c-state"],
      ["a second line in a row", "#hosts td .detail"],
    ],
  },
  // Every kind of list, which are all one table.
  everyList: {
    visits:
      /^demo-(servers-(hosts|guests|stacks)|network-(clients|devices|ports|wifi|segments|dns)|storage-(stores|backups|runs|sync)|security-(certificates|ways-in)|checks|checks-unwatched)-(desktop|phone)-/,
    shows: [
      ["the screen's title", "main h1"],
      ["the list tabs", "#tabs .tabs"],
      ["the tab in view", "#tabs [aria-current=page]", 1],
      ["the count line", ".list .list-count"],
      ["the table's head", ".list thead th"],
      ["a row's state", ".list td .nm > .si"],
      ["its name", ".list td .nm > .name"],
    ],
    without: [["a head repeating the title", ".list .lst-head"]],
  },
  // Overlook's own findings, the few checks there are to copy.
  findings: {
    visits: /^demo-checks-findings-/,
    shows: [
      ["the screen's title", "main h1"],
      ["the tab in view", "#tabs [aria-current=page]", 1],
      ["the table's head", ".list thead th"],
      ["the button that copies a check's address", ".list [data-copy]"],
    ],
    without: [],
  },
  checks: {
    visits: /^(demo|large)-checks-desktop-/,
    shows: [
      ["a check's last results", "#list .c-recent .strip"],
      ["its response times, from the least to the most", "#list .responses"],
    ],
    without: [],
  },
  chores: {
    visits: /^(demo|large)-chores-/,
    shows: [
      ["the screen's title", "main h1"],
      ["the chip that keeps to a kind", "#kinds .chip"],
      ["a kind's head", "#chores .lst-head h2"],
      ["its count", "#chores .lst-head .n"],
      ["a chore", "#chores .chore .title"],
      ["where it is done", "#chores .chore .meta"],
    ],
    without: [],
  },
  charts: {
    visits: /^(demo|large)-servers-(desktop|phone)-/,
    shows: [
      ["the range switch", "#range .pills"],
      ["a chart's title", "#charts .tile-title"],
      ["its legend", "#charts .legend"],
      ["its lines", "#charts .stroke"],
      ["what it says in words", "#charts .says"],
      ["its values, folded", "#charts .values > summary"],
    ],
    without: [["a table nobody asked for", "#charts .values table"]],
  },
  people: {
    visits: /^demo-people-/,
    shows: [
      ["the screen's title", "main h1"],
      ["a person", "#people .name"],
    ],
    without: [],
  },
  sources: {
    visits: /^demo-sources-/,
    shows: [
      ["the screen's title", "main h1"],
      ["a source's logo", ".src .app-icon"],
      ["its name", ".src .name"],
      ["its state", ".src .pill"],
    ],
    without: [],
  },
  settings: {
    visits: /^demo-settings-/,
    shows: [
      ["the screen's title", "main h1"],
      ["the parts of Settings", ".parts a", 7],
      ["a section of the part", ".set-body .lst-head"],
    ],
    without: [],
  },
  // With no gaps, Settings opens on its parts, as before Gaps, and Gaps says there are none.
  noGaps: {
    visits: /^nogaps-settings-(desktop|phone)-/,
    shows: [
      ["the parts of Settings", ".parts a", 7],
      ["each part, a row", ".set-body .row.part", 8],
    ],
    without: [["a part marked as in view", '.parts a[aria-current="page"]']],
  },
  noGapsListed: {
    visits: /^nogaps-settings-gaps-(desktop|phone)-/,
    shows: [["Gaps, marked as the part in view", '.parts a[aria-current="page"][href$="settings/gaps"]']],
    without: [["a gap", ".set-body .copy-block"]],
  },
  // Gaps, which Settings opens on while there is any: every demo homelab has
  // them, since none has a password (#250).
  gaps: {
    visits: /^(demo|small|large)-settings(-gaps)?-(desktop|phone)-/,
    shows: [
      ["the screen's title", "main h1"],
      ["Gaps, marked as the part in view", '.parts a[aria-current="page"][href$="settings/gaps"]'],
      ["a gap's title", ".set-body .lst-head h2"],
      ["how to close it", ".set-body .lst-head p"],
      ["the Copy of its lines, named by the gap", ".set-body .copy-block [data-copy][aria-describedby]"],
      ["its lines", ".set-body .copy-block pre"],
      ["the restart", ".set-body > .detail"],
    ],
    without: [],
  },

  // About's note on a memory with no folder leads to Gaps, which holds its gap (#252).
  memoryGap: {
    visits: /^nomemory-settings-about-/,
    shows: [["the memory's note, leading to Gaps", '.set-body .detail a[href$="settings/gaps"]']],
    without: [],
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
  // Every kind of close-up, which are all one frame, and a person's, who has no state.
  everyCloseup: {
    visits:
      /^demo-(client|wired|new-client|named|guest|watched|host|stack|wifi|segment|switch|lookups-resolver|route|certificate|store|store-week|backup|run|folder|app|person)-(desktop|phone)-/,
    shows: [
      ["the trail", "#closeup .trail"],
      ["its name", "#closeup h2"],
      ["the jump row", "#closeup .cu-jump"],
      ["Now", "#cu-now"],
      ["the foot", "#closeup .cu-foot"],
      ["its address", "#closeup .cu-foot code"],
    ],
    without: [],
  },
  store: {
    visits: /^demo-store(-week)?-(desktop|phone)-/,
    shows: [
      ["how full it is, large", "#closeup .gauge", 1],
      ["its chart", "#closeup .chart.bare"],
      ["the chart's values, folded", "#closeup .values > summary"],
    ],
    without: [],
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
      ["the lanes' switch, areas or checks", "#lanes-by button", 2],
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
    visits: /^demo-network-(desktop|phone)-/,
    shows: [
      ["the area's lists", "#tabs .tabs a[href$='network/map']", 1],
      ["the map's eyebrow, which opens it", "#map .eyebrow a[href$='network/map']", 1],
      ["the map", "#map .tree", 1],
      ["a device", "#map .tree a.tn", 7],
      ["the client that is down, dashed", "#map .tree a.tn.dn", 1],
    ],
    // The whole map is a screen of its own.
    without: [["the fronts", ".front"]],
  },
  // A homelab where no source gives devices has no map, nor a tab for one.
  networkless: {
    visits: /^(small|large)-network-(desktop|phone)-/,
    shows: [["the screen's title", "main h1"]],
    without: [
      ["an empty map", "#map, .tree"],
      ["a tab for it", ".tabs a[href$='network/map']"],
    ],
  },
  mapless: {
    visits: /^(small|large)-network-map-/,
    shows: [["the tile that says there is nothing to draw", ".nothing.squares", 1]],
    without: [["a map", ".tree"]],
  },
  map: {
    visits: /^demo-network-map-/,
    shows: [
      ["the tab in view", "#tabs .tabs a[aria-current=page][href$='network/map']", 1],
      ["the map", ".tree", 1],
      ["a device or a client a check watches", ".tree a.tn", 8],
      ["the one that is down, dashed", ".tree a.tn.dn", 1],
    ],
    without: [["a list", "main .list"]],
  },
  ports: {
    visits: /^demo-network-ports-/,
    shows: [
      ["a front for each device with ports", "#drawn .front", 3],
      ["a port of switch-rack", "#drawn .plate:nth-child(2) .port", 26],
      ["the port where nothing answers, dashed", "#drawn .port .dn", 1],
      ["what its greys mean", "#drawn .plate:last-child .marks"],
      ["the list of ports", "#hosts .tbl"],
    ],
    without: [],
  },
  front: {
    visits: /^demo-switch-/,
    shows: [
      ["the switch's front", "#closeup .front", 1],
      ["what its greys mean", "#closeup .front + .marks", 1],
      ["Ties", "#cu-ties"],
    ],
    without: [],
  },
  addresses: {
    visits: /^demo-segment-/,
    shows: [
      ["the address map", "#closeup .amap", 1],
      ["an address", "#closeup .amap > *", 256],
      ["a new client's", "#closeup .amap a.new", 1],
      ["what its squares mean", "#closeup .amap + .marks", 1],
      ["Ties", "#cu-ties"],
    ],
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
    shows: [
      ["the mark", ".hello .mark", 1],
      ["the name", ".hello h1", 1],
      ["the tile", ".tile", 1],
      ["the password's field", ".tile input", 1],
      ["the one button", ".tile .action.strong", 1],
    ],
    without: [],
  },
  // A value that was refused: a password, and an address where nothing listens (#236).
  refused: {
    visits: /^(signin-refused|setup-tried)-/,
    shows: [
      ["the field refused", '[aria-invalid="true"]', 1],
      ["why, beneath it", ".ask + .refused", 1],
      ["its mark", ".refused .si"],
    ],
    without: [],
  },
  setup: {
    visits: /^setup-(desktop|phone)-/,
    shows: [
      ["the mark", ".hello .mark", 1],
      ["the title", ".hello h1", 1],
      ["the step's tile", ".step.squares", 1],
      ["the step's number", ".step > .eyebrow", 1],
      ["the step's title", ".step > h2", 1],
      ["its primary button", ".step .action.strong", 1],
    ],
    without: [],
  },
  // Setup once two sources have been tried, one of which answered.
  tried: {
    visits: /^setup-tried-/,
    shows: [
      ["the second step", "#read.squares", 1],
      ["the source that answered", ".pill.is-up", 1],
      ["the source that didn't", ".pill.is-down", 1],
      ["the third step", "#files.squares", 1],
      ["the two files", ".file", 2],
    ],
    without: [["the code's step", "#code"]],
  },

  // What a screen shows until the first snapshot comes, and where nothing fills it (#237).
  waiting: {
    visits: /^waiting-/,
    shows: [
      ["the head's shape", ".wait-head", 1],
      ["the section's shape", ".wait-rows", 1],
      ["the source waited on", ".wait-on", 1],
    ],
    without: [["the screen's own head", ".screen-head"]],
  },
  // A read that couldn't be drawn, after one that was: the bar says so, and the page stays.
  undrawn: {
    visits: /^undrawn-/,
    shows: [
      ["the freshness, saying the read wasn't drawn", ".bar #fresh.missing", 1],
      ["Today, as it was drawn before", "#today", 1],
    ],
    without: [["the waiting screen", ".wait"]],
  },
  nothing: {
    visits: /^small-(network|storage|servers)-/,
    shows: [
      ["the tile", ".nothing.squares", 1],
      ["the area's icon", ".nothing .ibox", 1],
      ["the sentence", ".nothing h2", 1],
      ["a source that would fill it", ".nothing .fact-chip"],
      ["the way to add one", ".nothing [data-copy-yaml]", 1],
    ],
    without: [["a list", ".tbl"]],
  },
  nobody: {
    visits: /^small-people-/,
    shows: [["the tile", ".nothing.squares", 1]],
    without: [["a way to add a source", ".nothing .action"]],
  },
};
