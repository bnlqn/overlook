// An area's page: its state, its figures for today and its checks, its charts by the hour, those of
// several sources added up, then each section its sources add. Each of an
// area's lists, such as the Servers' guests or the Network's clients, is a
// page of its own beneath the area's, with that list alone. It writes what
// page() says of the area (page.js) and decides nothing.

import { keep, kept } from "./choices.js";
import { answer, dress } from "./closeup.js";
import { decorate, selectable } from "./controls.js";
import {
  appCloseup,
  appsTable,
  areaTabs,
  by,
  chart,
  checkRows,
  closeup,
  figureStrip,
  frontTiles,
  GREEN,
  guestsTable,
  hostsTable,
  isMachine,
  networkTree,
  rangeSwitch,
  resolversTable,
  routesTable,
  section,
  stacksTable,
  stateIcon,
  strip,
  summary,
  svg,
  TONE,
  TONE_COLOUR,
  thingsTable,
  thingView,
  tip,
  word,
} from "./draw.js";
import { drawList, drawTabs, keep as keepViews, listen, walk } from "./lists.js";
import {
  evenColumns,
  OPENED,
  PINNED,
  parseThing,
  parseView,
  reachOf,
  readOpened,
  readPins,
  rememberOpened,
  THING_KINDS,
  thingCloseup,
  togglePin,
} from "./page.js";
import { HERE, PAGES, to } from "./pages.js";
import { pageName, start } from "./shell.js";
import { clock, esc, inSentence, ms, number, t } from "./text.js";
import { nothing } from "./waiting.js";
import { decorate as decorateYours } from "./yours.js";

// The area the page is of, and the kind of thing its list holds: an area's
// own page lists its hosts or its first kind of thing, and each list has a
// page of its own beneath it, which the area's tabs lead to.
const AREA = HERE.area ?? HERE.of;
const KIND = HERE.kind ?? "host";

// The hours every chart on the screen shows: the last day, or all their sources
// keep, which is how it opens. It is in the address, as the timeline's is.
let range = new URLSearchParams(location.search).get("range") === "24h" ? 24 : Number.POSITIVE_INFINITY;
let last = null;

const $ = (id) => document.getElementById(id);

// The lists an area can have, each in a section of area.html named by its id:
// the page's own, which is the Servers area's hosts, guests or stacks, or a
// kind of thing of another area, and the Network area's resolvers and the
// Security area's routes. A list's page shows that
// list alone. Each is looked at as its owner left it, kept
// in the address (the page's own plainly, the others' under their id, as
// routes.sort=to), so that a link or a reload shows the same rows. Some have
// fixed views above them (page.js's VIEWS), which are in the address too.
const LISTS = [
  {
    id: "hosts",
    prefix: "",
    table: (a, view) =>
      ({
        host: () =>
          a.lists
            ? thingsTable(listIn(a), view, last.now)
            : a.hosts
              ? hostsTable(a.hosts, view)
              : a.apps && appsTable(a.apps, view, readPins(kept(PINNED))),
        guest: () => a.guests && guestsTable(a.guests, view, a.hosts?.rows),
        stack: () => a.stacks && stacksTable(a.stacks, view),
      })[THING_KINDS.includes(KIND) ? "host" : KIND](),
  },
  { id: "resolvers", prefix: "resolvers.", table: (a, view) => a.resolvers && resolversTable(a.resolvers, view) },
  { id: "routes", prefix: "routes.", table: (a, view) => a.routes && routesTable(a.routes, view) },
].map((l) => ({
  ...l,
  view: parseView(location.search, l.prefix),
}));

/** The things the page's address names, or the first kind of them. */
const listIn = (a) => a.lists.find((l) => l.kind === KIND) ?? a.lists[0];

/** A list of the area, its rows with a checkbox each where a control works on many; its own page shows it alone. */
function show(l, options) {
  const a = last.areas.find((x) => x.area === AREA);
  const html = (HERE.list ?? l.id) === l.id && l.table(a, l.view);
  drawList(l, html, options);
  if (html) selectable($(l.id), l.id === "hosts" ? KIND : l.id.replace(/s$/, ""));
  return html;
}

// ── The close-up ─────────────────────────────────────────────────────────
// One thing's, opened by its address, #host/Source/name, #resolver/Name,
// #app/Name or #route/Source/name, so that a link, the back button and a reload all show
// it. It sits over the lists, which stay usable at its left, except on a
// phone, where it is the whole screen and the page behind is out of reach.

// A close-up opened from a shared address, such as /servers#guest/Proxmox/105,
// opens over its thing's own list, here Guests, so the address says where it is.
{
  const want = parseThing(location.hash);
  const home = want && !HERE.of && PAGES.find((p) => p.of === AREA && p.kind === want.kind);
  if (home) location.replace(`${to(home.href)}${location.search}${location.hash}`);
}

const panel = $("closeup");
const phone = matchMedia("(max-width: 719.98px)");

// The thing the close-up showed last, which leaving it gives the keyboard back to.
let shown = "";
// Its address.
let from = "";

const rowsOf = () => [...document.querySelectorAll("main .list tbody tr")];

/** Leaving a close-up gives the keyboard back to the row, or the place in a drawing, it was opened from. */
function closed() {
  const row =
    rowsOf().find((r) => r.dataset.id === shown) ??
    [...document.querySelectorAll("#map a, #drawn a")].find((x) => x.hash === from);
  shown = "";
  panel.classList.remove("full");
  row?.focus();
}

/** Draws the close-up the address names, or closes it where it names none. */
function drawCloseup(m) {
  const want = parseThing(location.hash);
  const a = m.areas.find((x) => x.area === AREA);
  const c = want && thingCloseup(a, want.kind, want.source, want.name);
  const wasHidden = panel.hidden;
  $("cu-scrim").hidden = panel.hidden = !c;
  // The page behind a modal close-up can't be reached, by key or by touch.
  const modal = !!c && phone.matches;
  panel.toggleAttribute("aria-modal", modal);
  for (const el of document.querySelectorAll("main, #side, .bbar")) el.inert = modal;
  if (!c) {
    if (!wasHidden) closed();
    return;
  }
  // Drawn again with each reading, the keyboard stays on the control it was on.
  const controls = () => [...panel.querySelectorAll("button, a")];
  const inside = panel.contains(document.activeElement);
  const at = controls().indexOf(document.activeElement);
  const scrolled = panel.scrollTop;
  const id = `${want.source}/${want.name}`;
  const tool = want.kind !== "app" && m.tools.find((x) => x.link.name === want.source)?.link;
  // What the owner says of things, for the ties a close-up draws.
  c.owned = { things: m.things, people: m.people };
  c.read = m.read;
  panel.innerHTML = c.app
    ? appCloseup(c)
    : c.thing
      ? thingView(c, tool, m.now, range)
      : closeup(want.kind, c, tool, m.now, range);
  decorate(panel, {
    kind: want.kind,
    source: want.source,
    id: want.name,
    name: panel.querySelector("#cu-name").textContent,
    reach: reachOf(c),
  });
  // A guest's close-up holds its host too, so the thing is the one of the address's kind.
  const mine = c.thing ?? (isMachine(want.kind) ? c[want.kind] : null);
  if (mine)
    decorateYours(
      panel,
      {
        kind: want.kind,
        source: want.source,
        id: mine.id ?? mine.ref,
        name: mine.name,
        called: mine.called ?? mine.name,
        told: mine.told,
        seen: mine.seen,
      },
      m,
    );
  dress(panel);
  if (id === shown) panel.scrollTop = scrolled;
  if (wasHidden || (inside && id !== shown)) panel.querySelector("#cu-name").focus();
  else if (inside) controls()[at]?.focus();
  // ⌘K opens the last five of these first. A browser that keeps nothing keeps nothing.
  if (id !== shown) {
    const one = { kind: want.kind, source: want.source, name: want.name };
    keep(OPENED, JSON.stringify(rememberOpened(readOpened(kept(OPENED)), one)));
  }
  shown = id;
  from = location.hash;
}

// A moment of all the area's checks: yellow when any failed then, ember when one had alerted, each named in its tooltip.
const moment = (r) =>
  r && {
    ...r,
    tip: tip(
      clock(r.at),
      r.failed.length
        ? r.failed.map(({ check, alerted }) => [
            TONE_COLOUR[alerted ? "red" : "orange"],
            esc(check.name) + by(check),
            t("areas.failed"),
          ])
        : [[GREEN, t("areas.all_passed", { n: r.n }), ""]],
      r.failed.length === 1 ? esc(r.failed[0].why || "") : "",
    ),
  };

// The checks' head: how many are in each state, their middle response time,
// and the worst of them all, result by result, over the rows of each.
function checksHead(a) {
  const counts = a.counts.map(
    ({ state, n }) =>
      `<span class="state">${stateIcon(state, false, 12)}${number(n)} ${inSentence(word(state))}</span>`,
  );
  const time = a.ms === null ? "" : `${t("areas.response")} ${ms(a.ms)}`;
  return [...counts, t("area.checks_hint"), time].filter(Boolean).join(" · ");
}

function draw(m) {
  last = m;
  const a = m.areas.find((x) => x.area === AREA);
  // A list's page is its list and little else.
  const alone = !!HERE.of;
  document.getElementById("title").innerHTML = alone ? pageName(HERE) : t(`area.${a.area}`);
  drawTabs(areaTabs(a, HERE.href));
  document.getElementById("checks").hidden = alone || !a.checks.length;
  $("checks-hint").innerHTML = checksHead(a);
  $("checks-all").innerHTML = strip(a.strip.map(moment), a.lately);
  // What its sources count for today, each with its hours, parts and meters.
  const figures = alone ? [] : m.today.tiles.filter((f) => f.area === AREA);
  $("figures").hidden = !figures.length;
  // As many to a row as make the rows even, a wide one counting two.
  const slots = figures.reduce((n, f) => n + (f.wide ? 2 : 1), 0);
  $("figures-strip").style.setProperty("--cols", evenColumns(slots, 6));
  $("figures-strip").innerHTML = figureStrip(figures, m.now);
  document.querySelector("#checks .checks").innerHTML = checkRows(a.checks);
  const lists = LISTS.map((l) => show(l)).filter(Boolean);
  // With no checks, its state says nothing, and the summary says why.
  const state = a.checks.length
    ? `<span class="state tone-${TONE[a.state]}">${stateIcon(a.state, false, 12)}${word(a.state)}</span>`
    : "";
  // A list's screen says what it holds, and the area's how it is.
  $("summary").innerHTML =
    alone && lists.length ? lists[0].holds : [state, summary(a.summary)].filter(Boolean).join(" · ");
  // Nothing in the area, or not what this list holds: what would fill it.
  const bare = HERE.list === "map" ? !a.map : alone ? LISTS.every((l) => $(l.id).hidden) : !a.shown;
  // Something of the area is read, or would be had its source answered.
  const some = a.shown || m.sources.some((s) => s.area === AREA);
  nothing(
    $("nothing"),
    bare && {
      icon: HERE.icon,
      title: t(some ? "area.empty" : `empty.${AREA}`),
      about: t(`empty.${AREA}_about`),
      // A resolver gives no devices to map.
      fills: (x) =>
        HERE.list === "resolvers"
          ? x.kind === "resolver"
          : (x.area === AREA && !(HERE.list === "map" && x.kind === "resolver")) || (AREA === "storage" && x.storage),
    },
    m.version,
  );
  // The Network's own page has its devices alone, and leads to the whole map.
  $("map").hidden = alone || !a.map;
  $("map").innerHTML = $("map").hidden
    ? ""
    : `<h2 class="eyebrow"><a href="${to("network/map")}">${t("page.map")}${svg("chevron")}</a></h2>${networkTree(a.map, false)}`;
  $("drawn").innerHTML =
    HERE.list === "map" && a.map
      ? `<section class="tile plate">${networkTree(a.map)}</section>`
      : KIND === "port" && HERE.list
        ? frontTiles(a.fronts)
        : "";
  $("range").innerHTML = alone ? "" : rangeSwitch(a.charts, range);
  document.getElementById("charts").innerHTML = alone
    ? ""
    : a.charts.map((c) => chart(c, range, m.now, { beside: a.charts })).join("");
  // The sections in the order their sources gave them, each source's
  // together, flowing down two columns of about the same height.
  const product = (s) => a.resolvers?.rows.find((r) => r.source === s.source)?.product;
  document.getElementById("sections").innerHTML = alone
    ? ""
    : a.sections.map((s, i) => section(s, i, product(s))).join("");
  drawCloseup(m);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-hours]");
  if (!b || !last) return;
  const where = b.closest("#closeup") ? "#closeup" : "#range";
  range = b.dataset.hours === "all" ? Number.POSITIVE_INFINITY : +b.dataset.hours;
  keepViews(LISTS, range === 24 ? "24h" : "");
  draw(last);
  document.querySelector(`${where} [data-hours="${b.dataset.hours}"]`)?.focus();
});

addEventListener("hashchange", () => last && drawCloseup(last));
// What is offered, and what is running, changes the controls the close-up and the lists show.
document.addEventListener("overlook:controls", () => {
  if (!last) return;
  drawCloseup(last);
  for (const l of LISTS) selectable($(l.id), l.id === "hosts" ? KIND : l.id.replace(/s$/, ""));
});

answer(panel, $("cu-scrim"));

// A list's own page names it once, at its top. The map is no list.
if (LISTS.some((l) => l.id === HERE.list)) {
  document.querySelector(`#${HERE.list} .lst-head`).remove();
  $(HERE.list).setAttribute("aria-labelledby", "title");
}

listen(LISTS, show);

// The button on an app's row pins it to the overview and to the sidebar, in this browser alone.
$("hosts").addEventListener("click", (e) => {
  const pin = e.target.closest("[data-pin]");
  if (!pin) return;
  keep(PINNED, JSON.stringify(togglePin(readPins(kept(PINNED)), pin.dataset.pin)));
  document.dispatchEvent(new Event("overlook:pins"));
  show(LISTS[0]);
  $("hosts")
    .querySelector(`[data-pin="${CSS.escape(pin.dataset.pin)}"]`)
    ?.focus();
});

// j and k walk the rows of every list, the one reached showing its ring, and
// so do the arrow keys from a row or with a close-up open; from anywhere else
// they scroll the page, as they do everywhere.
document.addEventListener("keydown", (e) => {
  // From the close-up, where the keyboard is, j goes on from the row it shows.
  const row = walk(e, panel.hidden ? -1 : rowsOf().findIndex((r) => r.dataset.id === shown));
  // With a close-up open, it follows the row walked to.
  if (row && !panel.hidden) row.querySelector("a.name")?.click();
});

start(draw);
