# Where the page differs from the pictures

Every screen the design draws, set beside the page as it ships, and every difference found. A change to the page's look works from this list: it takes its rows, closes them, and marks them here in the same pull request. The last comparison, #238, leaves no row open.

## How to read it

The pictures are [specimen.html](specimen.html), and [pieces.md](pieces.md) where the specimen draws no picture. The page is the demo's busy homelab unless a row says small or large. Both were drawn in a headless Chromium at 1440, 900 and 390 px, dark and light.

- **Where** names the widths a difference shows at: _desktop_ is 1440 px, _rail_ is 900, _phone_ is 390, and _all_ is the three. A difference shows in both looks unless the row names one.
- **Fixed by** names the ticket that closes the row. For a row that stays, it gives the reason instead.
- **Status** is one of three. **open**: the page still differs. **fixed**: the page now matches, and the pull request that did it has shots. **deliberate**: the page differs on purpose, for the reason given.

Layout and look follow the specimen, then this folder. What a screen holds, its links and its names follow [docs/screens](../screens/README.md). Where those two disagree, the row is under [Where the plan and the pictures disagree](#where-the-plan-and-the-pictures-disagree), and nothing settles it silently.

The specimen's invented homelab is not the demo's, so other names, other numbers and fewer rows are not differences.

## On every screen

### Rules the whole page breaks

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | overview | all | a section's title, count and links stand in a head inside its tile | the heading stands on the canvas, above its tile, but for Needs you (#227) | #229 | fixed |
| A2 | lists, area pages, Settings | all | a section's head is its title and a line beneath, with no box | a 40 px icon box beside every title | #231 | fixed |
| A3 | all | all | ember marks a problem, and nothing else | ember on counts of failing checks and missing sources (both gone with #225), failing reasons, failing results, and what a source says of its own things (F6, F7, R9, R10, L20, C6) | #231, #232, #233; each of those rows is closed | fixed |
| A4 | lists, close-ups | all | up is the green icon alone, its word in `ink-2` | the word Up is green too | #231 | fixed |
| A5 | overview | all | blue means new, and nothing else | the Backups tile's bars are blue | #228, with the tile, and #238 on the area pages (R28); what is left of blue is the mark of a new thing | fixed |
| A6 | all | all | Geist Mono for what a machine wrote: an address, a MAC, an image | list cells set addresses in Geist; a palette result sets an app's plain words in Mono | #231 set the lists'; #235 the palette's | fixed |

### The frame

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | all | desktop | the line under Overlook names the homelab: "Home lab" | the homelab's state: "Degraded", "Up" | #225 | fixed |
| F2 | all | desktop, rail | the mark's corner square is ember while a problem is open | yellow, though Standby DNS is down | #225 | fixed |
| F3 | all | desktop, rail | a Pinned group under Watching, each app with its logo and its state | the same once the browser has pinned an app; the demo pins none, so the group is absent, as #225 asks | matches; here so that it stays | fixed |
| F4 | all | all | areas run Network, Servers, Storage, Apps, Security | Servers, Network, Storage, Apps, Security, in the sidebar, the palette and the phone's sheet | #225 | fixed |
| F5 | all | desktop | an area shows one mark at its right: its state, only when it isn't up | Network shows a state icon and an ember count side by side; Security shows a question mark for having no checks | #225 | fixed |
| F6 | all | desktop, rail, phone | a count is neutral; ember only when it counts problems | Checks shows 4 in ember, and three of the four are failing, not problems | #225 | fixed |
| F7 | all | desktop, rail | Sources shows how many are read, 22, neutral | how many are missing, 1, in ember, though a missing source is a notice | #225 | fixed |
| F8 | all | desktop, rail | Sources and Settings sit at the sidebar's foot | they follow Watching after a gap, with the rest of the sidebar empty beneath | #225 | fixed |
| F9 | all | rail | one mark at an icon's top right corner, its state | a state icon at the corner and a count beneath it, the two touching on Network | #225 (see P4) | fixed |
| F10 | all | rail | the entries stand evenly, the groups parted by neither line nor gap, with Sources and Settings at the foot | a line between the groups | #225 | fixed |
| F11 | all | all | the top bar holds where you are, the freshness and the search | a "Demo, Overlook on GitHub" pill takes the middle of the bar and, at 900 px, pushes the freshness against the search | #225, which gives the demo its own band | fixed |
| F12 | all | all | the freshness alone says when the page was read | a refresh button stands beside it | #225 | fixed |
| F13 | all, signed in | rail | everything in the bar fits | the search and the account button run off the right edge at 900 px | #225 | fixed |
| F14 | all | desktop, rail | the search field's key hint is an outlined box | a filled box with no edge; the field itself matches | #225 | fixed |
| F15 | all | all | the band under the bar ends in "Sources" | no link | #225 | fixed |
| F15a | all | all | the band says what is shown instead: "Network shows its last reading" | "Network is missing what it gives" | stays: Overlook keeps no last reading of a source that didn't answer, so the picture's words would be untrue; they follow when the memory keeps one (ADR 0022) | deliberate |
| F16 | all | phone | the bar holds the screen's name, "12 s" and the search | the demo pill, a warning with 1, refresh, the search and, on the overview, ⋯ | #225 | fixed |
| F16a | overview | phone | no ⋯ in the bar | ⋯ opens Checks, People, Sources and Settings | stays: the plan puts them there, and the bottom bar has no room for them (P7) | deliberate |
| F17 | all | phone | the band keeps to one line and ends in ⋯, which opens the rest | cut after "Network is", and nothing opens the rest | #225 | fixed |
| F18 | all | phone | five entries, a count on Overview and Chores | the same five entries, with the same counts | matches; here so that it stays | fixed |
| F19 | all but the overview | all | a screen head: the title, and a line that says what the screen holds, "112 clients on 4 segments, 3 new this week" | the line says the area's state, "Degraded · Standby DNS down · Standby DNS didn't answer", on every list of the area | #231. Clients names its segments and what is new, as the picture; every other list says how many it holds and what they are read from | fixed |
| F20 | all but the overview | all | the title stands alone under the trail | the area's name is repeated as an eyebrow over the title, right under a trail that already says it | #231 | fixed |
| F21 | all | all | no footer | "Powered by Overlook", the look and the language at the foot of every screen | stays: the owner's way to a look and a language from any screen, sign-in and set-up included, and the only place the version and the repository are named | deliberate |
| F22 | all | all | times as 14:02 | 10:34 AM | stays: the browser's own language decides, and the shots were taken in American English | deliberate |

## The overview

### Headline tile

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| H1 | overview | all | an eyebrow first: the homelab's name and when it was read | none | #226 | fixed |
| H2 | overview | all | the full stop is ember while a problem is open | yellow, in the demo and in the large homelab with four problems | #226 | fixed |
| H3 | overview | all | the second line names what is wrong: "Photos, down since 14:02." | names the area, not the check: "Network degraded · Standby DNS didn't answer" | #226 | fixed |
| H4 | overview | all | a line of facts: the failing count, the notices, the chores, the clients | none | #226 | fixed |
| H5 | overview | all | a Last 24 hours strip at the tile's right, under the words on a phone: a cell an hour, ember and yellow where it went wrong | none | #226 | fixed |
| H6 | overview | all | a small square in each corner of the tile, the top right one ember while a problem is open | none | #226 | fixed |
| H7 | overview | all | no buttons | seven pills: Merge 4 updates as the primary, the tools, Everything else | #226, which keeps their links on the Chores screen and in the palette | fixed |
| H8 | overview | phone | the headline, its line, its facts and the strip | the pills wrap to five rows and fill half the first screen | #226, #230 | fixed |
| H9 | small's overview | all | a quiet homelab has no tile: "All quiet for 12 days." on the canvas, its full stop in `ink-1`, and nothing round it | no tile either, but it says "Everything is up." with a green full stop, a second line on since when, and the Everything else pill | #226 | fixed |
| H10 | overview, a check failing and none down | all | the yellow tile has no Last 24 hours strip, though pieces.md draws it as the same tile without the glow | the strip stands there too | stays: the hours it failed are what that headline is about | deliberate |

### Needs you

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| N1 | overview | all | one section, "Needs you", its head counting "1 problem, 1 failing" | "Problems 1" over a list of one problem and three failing checks | #227 | fixed |
| N2 | overview | all | a problem has one line beneath its name: since when, for how long, the check engine, what it holds up | the area and the time, then the raw reply on a third line in Mono | #227 | fixed |
| N3 | overview | all | a row says which check engine watches it | only the link at the right names it | #227 | fixed |
| N4 | overview | all | a problem's row says what it holds up | nothing | #227: "3 things rely on it", where the ties say so (the large homelab's Damson). How many people use a thing is in no source, so that is not said | fixed |
| N5 | overview | all | "Around 14:02" as a pill, to the Timeline at that moment | none | #227 | fixed |
| N6 | overview | all | a row opens its close-up, with a chevron at its right | the row opens nothing, and its right end is a link out, "Open in Gatus" | #227 | fixed |
| N7 | overview | all | a failing row says what fails and how often, "2 of the last 3" | "failed 1 of 3" and the area beneath, no reason | #227 | fixed |
| N8 | overview | phone | the pill leaves and the chevron stays | the link out takes a line of its own in every row | #227 | fixed |
| N9 | large's overview | all | problems, then failing, then notices, each group with its own mark | four problems and four failing checks run on in one list with no break | #227 | fixed |
| N10 | overview | all | nothing for a quiet homelab: the rows are gone | the section stays, with "No check is down or failing" in one line, with the up mark | stays: #227 asks for the one line | deliberate |
| N11 | overview | all | Needs you holds problems and failing checks, and Notices stand beside Chores | no Notices section, as before #227, which says notices move into Needs you; the headline counts them | #229 draws them beside Chores (see P1) | fixed |
| N12 | overview | all | rows parted by hairlines alone | the same; the plan also leaves a gap between two problems that began more than ten minutes apart | stays: the picture decides the layout, and each row says when it began | deliberate |
| N13 | overview, past five problems or five failing checks | all | not drawn | the first five of each, then "6 more", to Checks with that state | stays: the plan says so of problems, and a failing check is listed the same way | deliberate |
| N14 | a problem's and a check's close-up | all | not drawn | Now, Ties and Timeline in the frame of every close-up, opened over the overview. The plan's charts over the stretch, its controls and the share passed are not there | stays: #227 needs the rows to open something; the rest is the README's step on a problem's close-up | deliberate |

### Area tiles, per-source tiles and the Areas table

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| T1 | overview | all | five tiles, one an area: its icon in a box, its name, a line on what it holds, one figure, its ticks, and a line at the foot with its one problem, notice or new thing | none | #228 | fixed |
| T2 | overview | all | no tile for a source | fifteen under "Today": Photos, Backups, Guests, Hosts, Containers, Library, Torrents, Transcoding, Plays, Listened, Documents, Files, UPS, Clients, DNS lookups | #228. Each figure, with its hours, shares and meters, is in the Today strip on its area's page | fixed |
| T3 | overview | all | an area that isn't up has a state pill at its tile's right: "Degraded" | a tile that isn't well turns its title and icon yellow, with no word | #228 | fixed |
| T4 | overview | all | an area's checks are a line in its tile | an Areas table: Health, a Checks ring, Response, and a strip of results in two colours | #228. The count in each state, the middle response and the strip of them all head the checks on the area's page | fixed |
| T5 | overview | desktop | three tiles, then two | five across, three rows | #228 | fixed |
| T6 | overview | rail | two across, Security alone on the last row at full width | four across | #228, #230 | fixed |
| T7 | overview | phone | one under another, each the width of the screen | two across, their words wrapping to three lines | #228, #230 | fixed |
| T8 | overview | all | ticks by the hour, grey with the newest in ink | blocks, meters, sparklines and share bars, up to three in a tile | #228 | fixed |
| T9 | overview | all | five figures: lookups blocked, processor, room on tank, people using the apps, days to the next renewal | the same five, worded as what the sources say: "playing now" counts plays, not people, and "until a certificate expires" is what a certificate says, not when it is renewed | stays: the plan's words for Apps and Security | deliberate |
| T10 | overview | all | Security has twelve ticks, all alike | none | stays: nothing keeps how a certificate's days went, and no reading is invented | deliberate |
| T11 | overview | all | Security, with no new thing, says "No new ways in this week", and Servers "37 of 38 guests running" | a quiet area's foot said how its checks are, "5 checks up" | Servers says how many of its guests run, where nothing is worse. Security keeps its checks: only a client is known to be new | fixed |
| T12 | overview, fewer than five areas | all | not drawn | only the areas that hold something, filling their rows: one, or two and two, or three | stays: the sidebar leaves an empty area out too | deliberate |
| T13 | overview | all | pieces.md had a tile's figure open the list it counts | the whole tile opens its area | stays: the figures are shares, which count no list, and a link in a link is none; pieces.md now says so | deliberate |

### Today, notices, chores and the rest

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| O1 | overview | all | a figure strip: up to five figures in one tile, parted by lines, each with its change on yesterday | none | #229 | fixed |
| O2 | overview | all | one chart, the lookups by the hour | two, Plays and DNS lookups, side by side with the events | #229 | fixed |
| O3 | overview | all | the chart's title and line at the left, its legend at the right, its axis at the left | the axis at the right, a large total over the bars, and a band behind the newest hour | #229, #233 | fixed |
| O4 | overview | all | no list of events | This week's events, nine rows | #229; the Timeline holds them | fixed |
| O5 | overview | all | no lanes | This week, a lane an area with diamonds on it | #229; the Timeline holds them | fixed |
| O6 | overview | all | a Notices section, each with its mark, where it came from and when | none | #229 (see P1) | fixed |
| O7 | overview | all | Chores is one section: its rows, each with one button where Overlook can do it, and "All" at its head | three tiles, Waiting for your merge, Due and This week, seventeen rows, no "All" and no button | #229 | fixed |
| O8 | overview | all | Since you looked is a section with a row a change, its mark and its time | a lone box under a bare heading; on the first visit, "The first look." | #229 | fixed |
| O9 | overview | all | the pinned apps are a short row of chips with their logo and state | all ten apps as tiles with a sparkline and a pin, and a second list of the pinned ones | #229; pinning moves to the Apps screen | fixed |
| O10 | overview | all | order: headline, Needs you, areas, Today, the chart, Notices beside Chores, Since you looked, Pinned | headline, Problems, Today, Areas, Since you looked, charts beside events, week, Apps beside Chores | #229 | fixed |
| O11 | overview | rail, phone | one column of full-width sections; the page is 2,125 and 2,605 px tall | 5,006 and 6,662 px tall, mostly tiles, apps and chores | #230: one column, the area tiles two across on the rail and one on a phone, today's figures two across on both. 2,887 and 3,539 px, for the demo has three failing checks, five notices, five chores and Since you looked where the picture has one, two, three and none | fixed |
| O12 | overview | light | sections white on paper, with the line as their edge | the same surfaces and edges, so only the rows above differ | matches; here so that it stays | fixed |
| O13 | overview | all | the fourth figure is the photos added today, with its change on yesterday | every photo there is, and how many were added this week | Immich says how many each person uploaded on each day, so today's stand beside yesterday's once every person's are read. The days are Immich's own, in UTC | fixed |
| O14 | overview | all | every figure's change is on yesterday | only the lookups and the photos added have one: the lookups' over today's whole hours and the same ones yesterday, and it says from how many sources | stays: only a resolver that keeps more than a day and Immich say what yesterday had, and the memory keeps no counts (ADR 0022) | deliberate |
| O15 | overview | all | two notices; the plan of screens has five, then a way to the Timeline's notices | five, the worst first, then the rest unfolds in its place | stays: a notice has no moment, so the Timeline has no notices to show | deliberate |
| O16 | overview | all | a notice says when, such as 03:14 | where it came from, and what its source says of it, which is a time where the source gives one | stays: sources say what is wrong, and most don't say since when | deliberate |
| O17 | overview | rail | today's figures are two across, with no line between the rows | four across, down to a line of words each in two | #230 | fixed |
| O18 | overview | all | a row's two lines are 2 px apart, so a row is 56 px; under a check, who watches it is in `small` and since when in `meta`; failing is in the plain weight | no gap, 52 and 54 px, all in `meta`, and failing as heavy as the name | #230 | fixed |
| O19 | overview | phone | sections 12 px apart, the first 16 px under the bar; on a desktop 28 | 16, 20 and 32 | #230, the space under the bar on every screen | fixed |
| O20 | overview | all | a figure's line is in `small`, its change 8 px before it | in `meta`, 4 px | #230; from how many sources is a line of its own beneath, since the two no longer fit in one | fixed |
| O21 | overview | desktop, rail | a chore's button is its word alone: "Update" | the same control as on the Chores screen, with its icon | #230 | fixed |
| O22 | overview | all | the chevron at a row's end is 14 px | 12 px | stays: the README has an icon at 12, 16 or 20 px only | deliberate |
| O23 | overview | rail | not drawn: every target is 44 px under a finger, as on a phone | the rail's entries 36 px, its mark 40, and the band's way to Sources a line of words | #230: 44 px under a finger, at every width, and the smoke test presses the rail with one | fixed |

## Lists

The specimen draws Clients in full, and a blocked list, guests and people as rows. Every other list is one of these in the design's pieces: Hosts, Guests, Stacks, Devices, Ports, Wi-Fi, Segments, DNS, Stores, Backups, Backup runs, Sync folders, Apps, Ways in, Certificates, Checks, Unwatched and Findings. A row below holds for all of them unless it names one.

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | lists | all | the state is an icon in front of the name, with no column | a State column first, icon and word, which says Unknown forty times over on Clients | #231 | fixed |
| L2 | lists | all | the kind's icon stands between the state and the name | none | #231 | fixed |
| L3 | lists | all | the name has a dotted line beneath, which says it peeks | plain, underlined while the pointer rests on it | #231 | fixed |
| L4 | lists | desktop, rail | one line a row, 48 px | two lines, 60 px: the MAC, the image or the size under the name | #231; what stood under the name is in the close-up, and a long cell ends in an ellipsis | fixed |
| L5 | lists | all | every column head is an eyebrow | heads over figures (Up for, Room, CPU, RAM, Response, Lookups, Blocked) are larger and wider set than the rest | #231 | fixed |
| L6 | Clients | all | the new mark directly after the name | at the far end of the name's column, and on a line of its own on a phone | #231 | fixed |
| L7 | Clients | all | an icon, a gap, "New this week" | the mark touches the word in the saved view | #231 | fixed |
| L8 | Clients | all | columns Name, Person, Address, Joins through, Today, Seen | State, Name, Up for, Address, Joins through, Segment: no Person, no Today, no Seen | stays in part: Name, Person, Address, Joins through and Seen are drawn (#231). No source gives what a client used today, so there is no Today; its segment is a chip | deliberate |
| L9 | Clients | all | four signal bars before the access point's name | words only | stays: no adapter reads a client's signal, and new data is outside #222 | deliberate |
| L10 | lists | all | saved views open the section, with no head over them | a head repeating the screen's title, "Clients, UniFi", with its icon box | #231; a list among others on an area's page keeps its head, which names it | fixed |
| L11 | Clients | all | saved views New this week, Unknown, Busiest today, Poor signal | All, New this week, Unknown 0: no Busiest today, no Poor signal, and empty views shown with a zero | stays in part: the views in the plan that the snapshot fills, with none shown empty and no All (#231). No source gives use or signal, so neither view is there | deliberate |
| L12 | lists | all | the views and the bar share one line beneath them | a line under the head, one under the views, one under the bar, and a heavier one under the column heads | #231 | fixed |
| L13 | lists | all | the search is a 32 px pill, "Search clients" in `small`, with `/` as a key hint | 36 px tall, small corners, "Search Clients" at body size, no hint | #231 | fixed |
| L14 | lists | all | a filter chip is as wide as its words, "State Any", with its chevron close behind | as wide as its longest choice, so the chevron floats far from the value | #231 | fixed |
| L15 | lists | all | a set chip has `press` behind it and a close icon: "Segment Kids ×" | it grows to 250 px, its label climbs to the top edge and away from its value, and has no close icon | #231 | fixed |
| L16 | Clients | all | chips for State, Segment and Wi-Fi | State only | #231. A chip holds one value | fixed |
| L17 | lists | phone | name and one or two columns, everything readable | the table is cut at the right edge: Joins through reads "JOIN", VLAN is gone, and only a sideways swipe finds them | #231. A client's row keeps its name and how it joins; its address and when it was seen are in its close-up | fixed |
| L18 | lists | phone | one line a row (P5) | the second line breaks MACs, images and host names inside the word, over two to six lines | #231 | fixed |
| L19 | lists | phone, rail | the chips fold into one Filter chip on a phone | they wrap to the right, one under another, with the count on a line of its own; on the rail Guests' and Hosts' wrap beneath the search | #231 | fixed |
| L20 | area pages, sections from one source | all | the state a source gives its own things is a notice at most, in yellow | an ember octagon: garage-pi Down, Failing, Missing files, Offline, Routers 18, Middleware in error, 1 of 2 servers down | #231 | fixed |
| L21 | area pages | all | a row's icon is its thing's kind | every row in a section has the area's icon | #231. A check leads with its area's icon | fixed |
| L22 | Network, the resolvers' top lists | all | a bar list: the name, a tick bar, the value, the share, and "All" | "112,480 · 17.5%" at the right, with no bar and no "All" | #231; its link is "Show all" and opens the resolver | fixed |
| L23 | Network, Security | all | the list tabs stay over every list of the area | DNS at `/network/dns` and Certificates at `/security/certificates` have no tabs, so nothing leads to the area's other lists | #231 | fixed |
| L24 | lists | phone | tabs scroll sideways and fade at the edge | they scroll, but are cut hard at the edge, and the chosen one can lie beyond it: Segments shows as "Seg" | #231 | fixed |
| L25 | Guests with three chosen | all | the selection bar takes the list bar's place: "3 chosen", its controls, Clear | "Selected: 3", and every control has the same bolt for an icon | #231 | fixed |
| L26 | Chores | all | one section a kind, the count in its head, one button a row where Overlook can do it | the count is a line under the title, and each row ends in a link, "Do it in GitHub" | #231. A chore Overlook can't do keeps its link, as the plan has | fixed |
| L26a | Chores, overview | all | a row says what to do and by when: "Renew books.example.com, 9 days left" | a certificate's was its host and a raw date, an update's the thing's name alone | #238: a chore's kind and its last day are in the snapshot, and the page words them | fixed |
| L27 | Chores | all | filter chips for the kind | none | #231 | fixed |
| L28 | People | all | a row says what the person is doing now, with chips for their things | "3 things" | stays in part: a row says which clients the person is on now, with chips for their things (#231). What they watch is left out, since a media server's name for them is only a guess (ADR 0028) | deliberate |
| L29 | People | all | two letters on the avatar | one | #231 | fixed |
| L30 | Sources | all | a tile a source: its logo, name and kind, a state pill, a line on what it gives, chips for its areas, and Read in, Every, Since | one table of rows, state icon first, Standby DNS in ember | stays in part: the tile is drawn (#231), with Read in, and the controls granted of those it could have. The snapshot has no Every and no Since | deliberate |
| L31 | Checks | all | the state in front of the name, then the engine, the area, the strip, the response | a State column, the engine and the area as plain cells, and a strip that leaves the table on a phone | #231 | fixed |
| L31a | Checks | rail | every column readable | the last column was cut short | #238: on the rail the area and the check engine leave the table, and are in a check's close-up | fixed |
| L32 | Findings | phone | the address to copy in Mono, kept whole | `/checks/notices/servers` breaks inside "servers" | #231 | fixed |
| L32a | Findings | rail | every column in view | what a finding says ran off the side, and the button that copies its address with it | #238: its words wrap, since a finding has no close-up to hold the rest | fixed |
| L33 | Settings | all | no picture. [docs/screens](../screens/settings.md) has a list of parts | parts in a column at the left, as a row of chips on a phone, with the chosen one on `press` | stays, in the design's pieces, but for its icon boxes (A2) | deliberate |
| L33a | Sync folders | all | blue, and its mark, are for what is new | a folder that was syncing had both | #238: its words are plain | fixed |
| L34 | lists | all | tabs over the title | under the title | stays: pieces.md puts list tabs under the screen head, and the specimen's plate shows the piece alone | deliberate |
| L35 | lists | all | "105 more" and "Show all" at the foot | nothing in the demo, whose longest list has 40 rows | stays: the piece appears past 200 rows, as pieces.md says | deliberate |
| L36 | Network | all | tabs Map, DNS, VPN and Internet among the others | Map, Clients, Devices, Ports, Wi-Fi, Segments | Map came with #234, and DNS is L23. VPN and Internet stay out: no source gives them a list yet, and pages without data are outside #222 | deliberate |

## A close-up

Looked at for a client, a guest, a host, a store, a certificate, a route, a segment, an app, a person and a resolver.

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | close-up | all | three icon buttons: fill the screen, copy the address, close | close alone | #232 | fixed |
| C2 | close-up | all | the square at the head holds the thing's kind icon, or an app's logo | the source's logo: a phone, a guest and a certificate all show a tool | #232. Every client has the phone's icon, as no source says what kind of device one is | fixed |
| C3 | close-up | light | the head's square is `hover` grey with a dark icon | a black square | #232 | fixed |
| C4 | close-up | all | the state pill, then in `ink-3` the check that gives it and since when | one pill, "Unknown · UniFi", naming the source and not a check | #232 | fixed |
| C5 | close-up | all | the new mark after the name | not in the head; "New or known" is a row of facts | #232 | fixed |
| C6 | a guest's close-up | all | what a source says of its own thing is plain | "Exited (1)" in ember | #232 | fixed |
| C7 | close-up | all | three to five facts in one line under the name | none; they are in the list beneath | #232 | fixed |
| C8 | close-up | all | one or two controls, the rest behind ⋯ | up to seven pills over three rows, in from the left edge, each with a bolt | #232. Two stand in the head; only a control with a well-known icon has one | fixed |
| C9 | close-up | all | "Open in UniFi" at the right of the controls, plain words and an arrow | an outlined pill beside the name; on a phone under it, at the right; a client's and a guest's have none | #232. Only a source the config links has a way out, so a client's has none in the demo | fixed |
| C10 | close-up with no password set | all | no control is shown | a paragraph on passwords and YAML stands between the head and the jump row | #232; Settings gives the reason | fixed |
| C11 | close-up | all | the facts begin with what this kind of thing is known by | State, Source and Watched by come first on every kind, repeating the head | #232 | fixed |
| C12 | close-up | all | a MAC is called MAC | the row is called More | #232 | fixed |
| C13 | a client's close-up | all | signal bars beside the access point, its band and its strength | "ap-hall · Home" | stays: no adapter reads a client's signal or band, and new data is outside #222 | deliberate |
| C14 | close-up | all | a chart under its own eyebrow, "Traffic · 24 h", with no frame | a framed tile inside the close-up, with its own range switch, under a second eyebrow | #232 took the frame and the second eyebrow; one range switch stays for all its charts, as docs/screens gives a close-up's charts 24 h, 7 d and 30 d | fixed |
| C15 | close-up | all | a foot that stays: when it was read, from what, and its address in Mono | none | #232 | fixed |
| C16 | close-up | all | ties drawn one step out: the thing in the middle, what it runs on, what it serves | rows of names with a question mark in front of each | #232. Beside the four groups, "Same machine as" and "Watched by" are drawn, which the plan has | fixed |
| C17 | a route's close-up | all | ties only of this thing | Other routes lists every other route of the proxy, none of them tied to it | #232 | fixed |
| C18 | close-up of a thing two sources read | all | their facts side by side, each under its source | one list, from the source that was opened | stays: "From each source" is outside #222, and the snapshot doesn't hold each source's own facts. #232 draws the piece only if that changes | deliberate |
| C19 | close-up | all | Timeline in the jump row, and the thing's events | none | stays: outside #222, as events aren't tied to a thing yet | deliberate |
| C20 | an app's close-up | all | the chain, from the person to the backup | none | stays: a chain worked out from ties is outside #222, and #232 leaves the piece out where the data is missing | deliberate |
| C21 | an app's close-up | all | its ties and its check's strip | Now alone, with four rows | #232 | fixed |
| C22 | close-up | desktop | the list stays in view, with no scrim | the same | matches; here so that it stays | fixed |
| C23 | close-up | rail | 600 px over a scrim | the same width and scrim | matches; here so that it stays | fixed |
| C24 | close-up | phone | fills the screen; controls wrap under the facts | fills the screen; controls are indented 20 px from everything else | #232 | fixed |
| C25 | close-up | all | the trail shows the last five things opened, and the arrow keys walk the list behind it | j and k walk the list and the close-up follows; the arrow keys don't, and the trail names only the area and the list | #232 | fixed |
| C26 | close-up | phone | a swipe from the left edge closes it | closed by its icon, or by going back | #232 | fixed |
| C27 | close-up | desktop, rail | all four corners are rounded, 8 px in from the edge | rounded at the left only | #232; pieces.md said left only, and the picture wins for look | fixed |

## Charts and figures

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | every chart | all | the axis at the left | at the right | #233 | fixed |
| R2 | every chart | all | the legend at the top right, round dots; each line also named at its end | at the foot, square marks, and no names at the ends | #233 | fixed |
| R3 | Servers' charts | all | three series at most, the rest in Other, in ash | four: vps has no colour, so neither its mark nor its line can be seen | #233 | fixed |
| R4 | every line chart | all | dotted lines and nothing else behind | every other day washed in grey | #233 | fixed |
| R5 | every chart | all | a problem's hours washed behind in ember's tint, with a line where it starts | none | #233 | fixed |
| R6 | every chart | all | one series is grey, or thin `ink-2` | a host's and a store's single line is azure | #233 | fixed |
| R7 | Network, lookups by the hour | all | bars, the blocked in front, the newest hour in ink | two grey lines | #233 | fixed |
| R8 | every chart | all | a sentence beneath says its range and its highest | the highest stands over the chart with a full date and "History began Wed, Oct 21" | #233 | fixed |
| R9 | Checks, area pages | all | ninety results; failing is yellow, and only an alerted result is ember | thirty; the colours match | #233; the snapshot keeps thirty results of a check, so the strip is thirty cells | deliberate |
| R10 | area pages, the checks | all | a failing check's reason in the same grey as any line | in ember: "Failed 3 of 6 · Packet loss is over 5%" | #233 | fixed |
| R11 | area pages | phone | the strip goes under the name | it is gone | #233 | fixed |
| R12 | Timeline | all | lanes of 12 px cells with a gap between, degraded in yellow, no reading outlined | one unbroken bar a lane, problems in ember only, diamonds on top | #233; the phone draws every lane, as the picture does, where pieces.md asked for one | fixed |
| R13 | Timeline | all | a switch at the head, Areas or Checks | none | #233 | fixed |
| R14 | Timeline | all | names alone before the lanes, and the last day is Today | an icon before each name, and "Wed 28" | #233 | fixed |
| R15 | close-ups, Storage | all | a room meter of forty 3 px ticks, the figure over it: "1.8 of 4 TB, 45 %" | twenty wide blocks, the share at the right | #233; a list's rows and the overview's tiles, with less room, draw twenty ticks | fixed |
| R16 | Stores | all | a tick bar in the Room column | "55%" | #233 | fixed |
| R17 | a store's close-up | all | a gauge: ticks around the share, the figure in the middle | a room meter | #233 | fixed |
| R18 | Storage, Backups | all | a grid, a guest a row and a night a cell, over 14 nights | a list with the last run | the snapshot keeps each guest's last backup, not its nights, so a grid would be invented | deliberate |
| R19 | Checks, Apps | all | a bar from the least to the most response, a tick at the typical | one number | #233; over the last thirty results, which is what the snapshot keeps. One slow check squeezed every other bar to a tick, so the scale is a square root (#238): a bar twice as long is four times the time | fixed |
| R20 | Storage | all | a ring of what fills a store, three kinds and Other | none on the screen | no source says what fills a store | deliberate |
| R21 | a client's close-up, busiest hours | all | squares on six greys, "Less" to "More", hours 00, 06, 12, 18 | presence in one grey, 12 px tiles, times as 12:00 AM | #233; the busiest hours are in the six greys, and presence in one, since online is yes or no | fixed |
| R22 | every chart | desktop | the moment: a line, and the values in a small raised box | the same: a line, the hour and each series; vps has no mark there either (R3) | #233 | fixed |
| R23 | a close-up's charts | desktop | the same moment on every chart | only on the chart under the pointer | #233 | fixed |
| R24 | every chart | all | one range switch at the screen's head moves every chart | a switch on every chart | #233 | fixed |
| R25 | no screen | all | a stem a day with a dot, "Photos added" | Photos shows its week as a number and blocks | #233; a count over more than two days, such as a resolver's week of lookups, is drawn so | fixed |
| R26 | every chart | all | a table of the chart's values one click away (README section 10; the specimen draws none) | the sentence and the moment, no table | #238: Values, under every chart, unfolds its table, the newest first. The specimen draws none, so it stays folded | fixed |
| R27 | Servers | all | a series keeps its colour from chart to chart | pve was azure over the processor and rose over the memory, since each chart dealt the colours afresh | #238: a screen's charts share one deal | fixed |
| R28 | Storage | all | the parts of a share are greys, and colour says a state | the newest backups were azure, which is for new things | #238: greys, with ember and yellow where the part is down or a notice | fixed |

## The network

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| W1 | Network | desktop, rail | a map: the gateway, the switches, what hangs from each, as pills over a dotted grid | none | #234 | fixed |
| W2 | Network | phone | the same as a tree down the left, one pill a line | none | #234 | fixed |
| W3 | Network | all | clients folded into counts, "ap-hall · 14 on Wi-Fi" | Devices lists the six, with no count of who joins through them | #234 | fixed |
| W4 | Network | all | a link that should answer and doesn't is dashed in ember | shown nowhere | #234; only a check that alerts may draw it in ember | fixed |
| W5 | Ports, a device's close-up | desktop, rail | the switch's front: two rows of ports, speed as a grey underline, PoE as a bolt, and a legend | a list, "switch-rack · Port 7, 2,500 Mbit/s", 23 rows | #234 | fixed |
| W6 | Ports, a device's close-up | phone | the same front, scrolled or folded within its tile | the same list | #234 | fixed |
| W7 | a segment's close-up | all | its 256 addresses as squares: held, kept, the DHCP range, new | opens as a list of the clients on it, with no map | #234 | fixed |
| W8 | Segments | all | the subnet in Mono | Geist | #234, with A6 | fixed |
| W9 | Ports, a device's close-up | all | speeds as 100 Mb/s and 2.5 Gb/s | 100 Mbit/s and 2.5 Gbit/s, the Ports list, the drawings, the close-ups and the speed test alike | stays: a speed has one way to be written, everywhere | deliberate |
| W10 | Ports, a device's close-up | all | the PoE bolt at 10 px | 12 px | stays: an icon is drawn at 12, 16 or 20 px and no other size, which the smoke test holds | deliberate |
| W11 | Network, its map | all | gateway and switch alone, with no count | "switch-rack · 6 by cable", after each device that clients join by cable | stays: [docs/screens](../screens/network.md) folds each device's clients into a count, and a client is either on the map or in one | deliberate |
| W12 | Network, its map | all | every thing up, each with a green tick | a device no check watches has the unknown icon, and one its source warns of has the notice icon and the reason in words | stays: only a watching check gives a state | deliberate |
| W13 | Map | phone | [pieces.md](pieces.md) puts the list first and the map behind a button | the tree down the left, as the specimen draws it | stays: the tree is the list, indented, as docs/screens asks | deliberate |
| W14 | Map | all | pieces.md has pan and zoom, thicker lines for 10 Gb/s, and layers. The specimen draws none | none | stays out of #222: a wide map scrolls in its tile | deliberate |
| W15 | a segment's close-up | all | a /24 | a segment wider than a /24 has no address map | stays: its squares would run to thousands, and the close-up still lists its clients | deliberate |
| W16 | Network, all its drawings | all | uplinks, powered ports, kept addresses and the DHCP range | the same, read from UniFi fields no real console has been seen to give: `uplink`, `last_uplink`, `uplink_mac`, `uplink_remote_port`, `poe_enable`, `use_fixedip`, `dhcpd_enabled`, `dhcpd_start` and `dhcpd_stop` | stays until a console's answer is recorded. One of another type reads as absent, so the drawing loses it and the lists lose nothing | deliberate |
| W17 | a segment's close-up | phone | an address opens its client | a finger can't open one from its square, while a keyboard and a screen reader can | stays: 256 squares of 44 px don't fit a phone (M1), and the segment's clients are under Ties in the same close-up | deliberate |
| W18 | every screen while it waits or has nothing to show | all | no picture says where its words come from | an address no plan names, `/sources.json`, says which sources a reading still waits on and what each adapter asks | stays: a screen with no snapshot yet can't read them from it | deliberate |
| W19 | Chores, the overview | all | a certificate's row says how many days are left | the same, from a field no plan names, a chore's `until`, the day it ends | stays: a chore's own day is when to start on it, which says nothing of when the certificate ends | deliberate |

## Over the page

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| V1 | palette | all | scopes All, Things, Screens and Controls | no Controls, and no control in the results | #235. Controls are there once the owner is signed in and has granted one | fixed |
| V2 | palette | all | Esc as a key hint in the field | in the foot: "esc close" | #235 | fixed |
| V3 | palette | all | the foot: the arrows move, Enter opens, ⌘ Enter opens in its source, `>` controls | move, open, close | #235 | fixed |
| V4 | palette | all | the state icon, then the kind: "Guest" | the kind, then the icon, and a question mark on most rows; Films is listed twice, as a thing and as an app | #235. The question mark stays, as the picture's printer has it: no check watches that thing | fixed |
| V5 | palette | all | key hints as outlined boxes, "g o" in lower case | filled boxes, G O, which vanish into the chosen row | #235 | fixed |
| V6 | palette | all | the list scrolls under the foot with a whole last row | the last row is cut through its middle by the foot | #235 | fixed |
| V7 | palette | phone | the field, the scopes and the results fill the screen | the same; key hints at the right and the foot still show, with no keyboard to use them | #235, which hides the hints and the foot on a phone | fixed |
| V8 | lists, any name | desktop, rail | a peek after a short rest: the state pill, three facts, Open | nothing opens | #235 | fixed |
| V9 | lists, any name | phone | a long press peeks | nothing | #235 | fixed |
| V10 | a close-up's ⋯, a row, a filter chip | all | a menu of rows with icons and key hints, the chosen value ticked | no menu; a filter is the browser's own list of choices | #235. A filter's menu is drawn by the browser from the page's styles; one that doesn't know `appearance: base-select` shows its own list, which works. A row's menu opens with `.`, as a ⋯ on every row would be a column of them | deliberate |
| V11 | dialog | all | the control's own icon in the box | a bolt, whatever the control | #235. A control whose icon isn't known keeps the bolt | fixed |
| V12 | dialog | all | what it touches as rows with state icons in an outlined box, with no heading | an eyebrow, "What it will touch", and a line: "Overlook doesn't know what else depends on this." | #235; the sentence stays where nothing is known | fixed |
| V13 | dialog | all | 24 px around each part, buttons of 32 px with 16 px inside | the parts stand further apart, and the button's words sit against its edge | #235 | fixed |
| V14 | dialog | phone | a sheet from the bottom, the primary on top | the same | matches; here so that it stays | fixed |
| V15 | toast | all | says what came of it: "immich-server restarted" and "Portainer answered in 3.1 s" | says what was asked, "Restart jellyfin", then "jellyfin is running again · 14 s" | #235 | fixed |
| V16 | toast, failed | all | the down icon in ember | the same octagon in yellow | #235, in ember as P6 asks | fixed |
| V17 | toast, done | all | Undo alone; it goes by itself | Undo and a close icon | #235 | fixed |
| V18 | any | all | `?` opens every key, in groups | nothing opens | #235 | fixed |
| V19 | any, while a control runs | all | a band that says "Restarting immich-server", with a line that moves along its foot | the same, over the band for a missing source, each a line of its own on a phone too | #225 (F15) | fixed |

## Controls and fields

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| K1 | any | all | a button has 14 px either side of its words, 12 px when small | 8 px at the left and 12 at the right, with or without an icon, so a button with no icon stands off centre: Cancel, Open in Proxmox | #236. Small in a section, a close-up's head and a toast, as the picture's Update | fixed |
| K2 | any | all | the primary button carries the control's icon | Merge 4 updates has one; a dialog's has none | #236. A control with no icon of its own goes without | fixed |
| K3 | any | all | a running button is grey and says "Restarting…"; one that can't be pressed is grey too | only the band says it is running | #236 | fixed |
| K4 | any | all | plain links, "Show all", "Open in UniFi" with its arrow, have no edge | links out are outlined pills in a close-up, plain elsewhere | #236, #232. Show all under a list stays a small pill, as the picture of a list has it | fixed |
| K5 | saved views, ranges, scopes, the look | light | the chosen part is white, raised, with an edge | a grey fill with no edge | #236 | fixed |
| K6 | the same | all | the switch is a `sunk` well with a line around it | no well in either look, only a line | #236 | fixed |
| K7 | the same | phone | a switch wider than the screen scrolls inside its own ends | it is cut through a word, "Resta", with no fade | #236. Its ends cut the part, under the well's own line, with no fade, as in the picture | fixed |
| K8 | Settings, Lookups | all | a toggle 36 by 20 px, ink when on | the same | matches; here so that it stays | fixed |
| K9 | lists, signed in | all | a 16 px checkbox, ink with a drawn tick | the same | matches; here so that it stays | fixed |
| K10 | sign-in, set-up, a close-up's forms | all | a 36 px field in `sunk` with a line-3 edge, its label over it, its help under it | the same | matches; the wrong value is K11 | fixed |
| K11 | sign-in, set-up | all | a wrong value: an ember edge, the down icon and the reason under the field | not seen: the demo has no server to refuse one | #236, seen against a running Overlook with a wrong code, a wrong address and a refused key. The reason is under the field it is about; one about no field stays by the button | fixed |
| K12 | lists | all | a choice opens a menu in the design's look | the browser's own | #235 for a chip's, #236 for a field's and the language's; a browser that can't be given a menu's look shows its own | fixed |
| K13 | Settings, Ties | all | a copy block: `sunk`, names in `ink-3`, values in `ink-1`, Copy at the top right | the same on a desktop; on a phone Copy covers the first line and long lines are cut | #236. On a phone the lines begin under Copy, and scroll sideways inside the block | fixed |
| K14 | a guest's close-up | all | a log: the time, a notice's mark, the line, and a Follow toggle | none | stays: no adapter reads a log, and new data is outside #222 | deliberate |
| K15 | any | all | an icon button is 32 px with `radius-3`, 44 on a phone | 28 px for fold, refresh and pin, at every width; a close-up's close is 32 px and round | #236. On a phone 32 px are drawn, as in the picture, and 44 answer | fixed |
| K16 | any | all | a switch reads aloud as a radio group (pieces.md) | a group of buttons, the chosen one pressed | stays: each part is reached with Tab as every other button is, and the arrow keys walk the list | deliberate |

## Waiting and setting up

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| E1 | small's Network and Storage | all | a tile with an icon in a box, a square in each corner, "Nothing reads your network yet.", the sources that would fill it as chips, and "Copy the YAML to add one" | a tile with the sources Overlook has an adapter for; it copies the YAML of the first | #237 | fixed |
| E2 | small's People | all | the same tile | the tile, with no source to add, since people come from the owner: it holds the button that adds one, or the way to sign in, and where neither is offered it says to name them in the config | #237 | deliberate |
| E3 | small's overview | all | a section with nothing in it says so with the up mark: "No chores waiting" | each says so with the up mark, on the overview, Chores and Unwatched | #237 | fixed |
| E4 | a list where nothing matches | all | one line, and the way out beside it | one line at 20 px, with Clear beside it | #237 | fixed |
| E5 | any, while it reads | all | the screen's shape in still grey, and "Waiting on UniFi…" when it takes long | the shape in still grey, and the sources a read still waits on once it takes three seconds | #237 | fixed |
| E6 | Network with Standby DNS missing | all | its last figure in `ink-3` with "read 14:02", or a dash and why | a dash and why, in `ink-3`, in the DNS list and the chart. Overlook keeps no last figure, so none is shown | #237 | fixed |
| E7 | a close-up, signed out | all | one pill in the control's place: "Sign in to restart" | one pill, for a restart where there is one | #237 | fixed |
| E8 | sign-in | all | the mark's field of squares lies behind the name, fading to every side | the field lies behind the name and fades to every side | #237 | fixed |
| E9 | sign-in | all | the tile is 360 px with 20 px inside, 24 px under the name | 360 px, 20 px inside, 24 px under the name | #237 | fixed |
| E10 | set-up | all | each step a tile: "Step 1 of 3", its title, its fields, the primary button, corner squares | three numbered tiles with corner squares | #237 | fixed |
| E11 | set-up | all | "Try it", then a pill that says Reading and what was read | seen against a running Overlook: the same pill and words. They stand under the button, whose line also links to the key's README section, and the step holds every adapter, since a homelab runs several | #237 | deliberate |
| E12 | set-up | desktop, rail | a 560 px column, the mark's field behind its head | E8's field, fainter, since setup has a sentence to read over it | #237 | deliberate |

## On a phone

The phone chapter of the specimen draws the overview and a close-up again. Its differences are F16 to F18, H8, N8, T7, O11, L17 to L19, L24, C24, C26, R11, W2, V7 and K7. One more belongs to no screen.

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | all | phone | every target is 44 px | pills are 32 px tall, the saved views and the language 28, the icon buttons 28, the look's switch 24 | #236. What the picture draws smaller, such as a small pill or a name in a list, answers over 44 px without being drawn so; a link in a line of words is as tall as its line. The smoke test presses each | fixed |

## The last comparison

#238 drew every screen and every kind of list and close-up again in the three homelabs, at the three widths, dark and light, and looked at each beside the specimen. What it found and changed beyond the rows above:

| Id | Screen | Where | The picture | The page | Fixed by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Z1 | small and large | all | every piece holds in a homelab of two checks, and in one of ninety | the tables above were made on the busy demo | #238 looked at both on every screen they have | fixed |
| Z2 | all | all | 200 % zoom, forced colours and 320 px: the specimen draws none of them | nothing runs off the side at 320 or 720 px, which is 200 % of a desktop's 1440, and every state reads in forced colours by its icon. At 320 px the Timeline's last two days ran together | #238 | fixed |
| Z3 | all | all | right to left: not drawn | not laid out, and not compared | stays: no translation reads from right to left. The first that does brings it | deliberate |
| Z4 | all but the overview | all | a screen's head is 24 px over what follows, and sections 16 px apart, 12 on a phone | between 8 and 40 px, from a margin on each piece | #238: one distance, `--between` in style.css, and one under the head | fixed |
| Z5 | overview | desktop, rail | an area tile's line, whole | cut short beside the state pill: "40 clients, 3 se…" | #238: it takes a second line | fixed |
| Z6 | palette | all | the first scope is All | it read `views.all`, the name of a word that had gone | #238, and a test now finds any such name in the page's code | fixed |

## Where the plan and the pictures disagree

Each is written down so that the ticket it touches says what it did. The right-hand column is what the rule above gives; the maintainer may settle it otherwise.

| Id | The plan or the words | The picture | Taken until then |
| --- | --- | --- | --- |
| P1 | #227 puts notices inside Needs you and drops the Notices section; #229 draws Notices beside Chores; the overview's plan counts notices under what needs the owner | the overview has Notices beside Chores and only problems and failing checks in Needs you; the specimen's chapter on Needs you shows every kind of row in one section | the overview's own picture: Notices beside Chores, once, and never in both places |
| P2 | the plan for Clients has six saved views for every homelab, Gone 30 days and Blocked among them | four, in one switch | the plan's views where the snapshot fills them, as filter chips past four, as pieces.md says |
| P3 | the plan keeps Ports as a list of its own | ports are drawn on their switch | the front on a switch's close-up and over the Ports list, which stays, since a map has a list beside it |
| P4 | pieces.md: on the rail a count stands beneath its icon | the rail shows one mark, at the corner | the picture, and pieces.md now says the same |
| P5 | the plan for Clients and pieces.md's table: two lines a row on a phone, the name, then how it joins and when it was seen | one line, with the name and one column | the picture |
| P6 | README.md: ember is for a problem, which is a check that alerts; pieces.md: a failed control has the down icon | a failed toast in ember | the picture and pieces.md: the control the owner asked for did not happen |
| P7 | the plan: Checks, People, Sources and Settings are in a menu at the top right of the overview on a phone | the phone's bar ends in the search | the plan, since it says where they are reached from |
| P8 | the plan of screens: `/` is search, from anywhere | `/` is a key hint in a list's own search | the picture: `/` goes to the list's search where the screen is a list, and to the palette everywhere else; ⌘K is the palette on both |
| P9 | the plan gives each area four lines, chosen by a rule | one figure and one line at the foot | the picture; the other three are on the area's page, which the tile opens |
| P10 | the overview's plan counts the chores by kind under Needs you | a Chores section of rows, beside Notices | the picture; [Chores](../screens/overview.md#chores) has a group for each kind, in the plan's order, and one chip that keeps to any of them, with its count |
| P11 | the overview's plan has no figures but the areas', and ends in the last seven days | a strip of today's figures with the lookups by the hour, and no week | the picture; the week is the Timeline's |
| P12 | the overview's plan gives a problem's row the thing it watches, what began near it and its controls | since when, the check engine, what it holds up, the way to the Timeline and a chevron | the picture; the rest is the close-up's, which the row opens (N14) |
| P13 | the overview's plan puts Since you looked beside the notices, or under the areas while there are problems | it stands after Notices and Chores, always | the picture, whose order is O10's |
| P14 | story 5 of #222 gives every row of Needs you an "Around" chip, the way to the Timeline around its trouble | the specimen draws it on a problem's row alone, and a failing check's has none | the picture; a failing check's close-up, which its row opens, shows what happened near its start, and its menu has the way |

## Levelled in the specimen

- The specimen's copy of the icons is the same as [sprite.svg](sprite.svg), symbol for symbol, and its state marks are drawn the same as the sprite's. Its sheet of icons left out four, back, right, plus and ext, and now shows them all.
- The specimen reads [tokens.css](tokens.css) itself, and that file and the sprite are the same as the page's own copies in `web/`.
