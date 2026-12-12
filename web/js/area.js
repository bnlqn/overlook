// An area's page: its state and checks, its charts by the hour, those of
// several sources added up, then each section its sources add. Each of an
// area's lists, such as the Servers' guests or the Network's clients, is a
// page of its own beneath the area's, with that list alone. It writes what
// page() says of the area (page.js) and decides nothing.

import { decorate, selectable } from "./controls.js";
import {
  appCloseup,
  appsTable,
  chart,
  checkRows,
  closeup,
  guestsTable,
  hostsTable,
  isMachine,
  kindTabs,
  rangeSwitch,
  resolversTable,
  routesTable,
  section,
  serverTabs,
  stacksTable,
  stateIcon,
  summary,
  TONE,
  thingsTable,
  thingView,
  word,
} from "./draw.js";
import {
  nextSort,
  OPENED,
  parseThing,
  parseView,
  reachOf,
  readOpened,
  rememberOpened,
  THING_KINDS,
  thingCloseup,
  viewQuery,
} from "./page.js";
import { HERE, PAGES, to } from "./pages.js";
import { pageName, start } from "./shell.js";
import { t } from "./text.js";
import { decorate as decorateYours } from "./yours.js";

// The area the page is of, and the kind of thing its list holds: an area's
// own page lists its hosts or its things behind a tab for each kind, and each
// list has a page of its own beneath it.
const AREA = HERE.area ?? HERE.of;
const KIND = HERE.kind ?? "host";

// The hours every chart on the screen shows: the last day, or all their sources
// keep, which is how it opens. It is in the address, as the timeline's is.
let range = new URLSearchParams(location.search).get("range") === "24h" ? 24 : Number.POSITIVE_INFINITY;
let last = null;

const $ = (id) => document.getElementById(id);

// The lists an area can have, each in a section of area.html named by its id:
// the page's own, which is the Servers area's hosts, guests or stacks, or the
// Network area's things behind a tab for each kind of them, and the Network
// area's resolvers and the Security area's routes. A list's page shows that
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
            ? thingsTable(listIn(a), view)
            : a.hosts
              ? hostsTable(a.hosts, view)
              : a.apps && appsTable(a.apps, view),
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

/**
 * A list. All of it, or with typing only its rows, so that the field stays
 * under the owner's hands; said is what a screen reader is told, which is
 * only after the owner changed the list, never on every new snapshot.
 */
function drawList(l, a, { all = true, said = false } = {}) {
  // A list's page shows that list alone.
  const h = (HERE.list ?? l.id) === l.id && l.table(a, l.view);
  $(l.id).hidden = !h;
  // With one kind only, as Security's certificates are, there is no tab to go to.
  if (l.id === "hosts") $("hosts-kinds").hidden = !(a.lists?.length > 1) || (HERE.list ?? "hosts") !== "hosts";
  if (!h) return;
  if (l.id === "hosts" && !$("hosts-kinds").hidden) $("hosts-kinds").innerHTML = kindTabs(a.lists, listIn(a).kind);
  $(`${l.id}-views`).innerHTML = h.views ?? "";
  if (all) {
    document.querySelector(`#${l.id} .lst-head`).innerHTML = h.head;
    $(`${l.id}-bar`).innerHTML = h.bar;
  } else {
    // The count and Clear change as the owner types; the field stays.
    const fresh = document.createElement("div");
    fresh.innerHTML = h.bar;
    const bar = $(`${l.id}-bar`);
    bar.querySelector(".list-count").replaceWith(fresh.querySelector(".list-count"));
    const [had, has] = [bar.querySelector("[data-clear]"), fresh.querySelector("[data-clear]")];
    if (had && !has) had.remove();
    else if (!had && has) bar.querySelector(".list-bar").append(has);
  }
  $(`${l.id}-body`).innerHTML = h.body;
  selectable($(l.id), l.id === "hosts" ? KIND : l.id.replace(/s$/, ""));
  if (said) $(`${l.id}-status`).textContent = h.said;
}

/** The address's query, every list's view and the charts' range in it. */
function address() {
  const q = [...LISTS.map((l) => viewQuery(l.view, l.prefix).slice(1)), range === 24 && "range=24h"].filter(Boolean);
  return q.length ? `?${q.join("&")}` : "";
}

/** Keeps the view in the address and draws the list again, the keyboard where it was. */
function change(l, next, { all = true, focus = null } = {}) {
  l.view = next;
  history.replaceState(null, "", `${location.pathname}${address()}${location.hash}`);
  drawList(
    l,
    last.areas.find((x) => x.area === AREA),
    { all, said: true },
  );
  if (focus) document.querySelector(focus)?.focus();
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

const rowsOf = () => [...document.querySelectorAll("main .list tbody tr")];

/** Leaving a close-up gives the keyboard back to the row it was opened from. */
function closed() {
  const row = rowsOf().find((r) => r.dataset.id === shown);
  shown = "";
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
  if (id === shown) panel.scrollTop = scrolled;
  if (wasHidden || (inside && id !== shown)) panel.querySelector("#cu-name").focus();
  else if (inside) controls()[at]?.focus();
  // ⌘K opens the last five of these first. A browser that keeps nothing keeps nothing.
  if (id !== shown) {
    try {
      const one = { kind: want.kind, source: want.source, name: want.name };
      localStorage.setItem(OPENED, JSON.stringify(rememberOpened(readOpened(localStorage.getItem(OPENED) ?? ""), one)));
    } catch {}
  }
  shown = id;
}

function draw(m) {
  last = m;
  const a = m.areas.find((x) => x.area === AREA);
  // A list's page is its list and little else.
  const alone = !!HERE.of;
  // An area's lists are screens of the area, so the area is their eyebrow;
  // its first screen takes the area's own name.
  const area = t(`area.${a.area}`);
  const eyebrow = $("eyebrow");
  eyebrow.hidden = !HERE.of;
  eyebrow.textContent = HERE.of ? area : "";
  document.getElementById("title").innerHTML = HERE.of ? pageName(HERE) : area;
  $("tabs").innerHTML =
    AREA === "servers"
      ? serverTabs(
          HERE.of ? HERE.href : "servers/hosts",
          a.hosts?.rows.length,
          a.guests?.rows.length,
          a.stacks?.rows.length,
        )
      : "";
  document.getElementById("checks").hidden = alone || !a.checks.length;
  document.querySelector("#checks .checks").innerHTML = checkRows(a.checks);
  // With no checks, its state says nothing, and the summary says why.
  const state = a.checks.length
    ? `<span class="state tone-${TONE[a.state]}">${stateIcon(a.state, false, 12)}${word(a.state)}</span>`
    : "";
  document.getElementById("summary").innerHTML = [state, summary(a.summary)].filter(Boolean).join(" · ");
  for (const l of LISTS) drawList(l, a);
  $("range").innerHTML = alone ? "" : rangeSwitch(a.charts, range);
  document.getElementById("charts").innerHTML = alone ? "" : a.charts.map((c) => chart(c, range, m.now)).join("");
  // The sections in the order their sources gave them, each source's
  // together, flowing down two columns of about the same height.
  document.getElementById("sections").innerHTML = alone ? "" : a.sections.map((s, i) => section(s, i)).join("");
  drawCloseup(m);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-hours]");
  if (!b || !last) return;
  const where = b.closest("#closeup") ? "#closeup" : "#range";
  range = b.dataset.hours === "all" ? Number.POSITIVE_INFINITY : +b.dataset.hours;
  history.replaceState(null, "", `${location.pathname}${address()}${location.hash}`);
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

panel.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]")) {
    e.preventDefault();
    location.hash = "";
  }
  const jump = e.target.closest("[data-jump]");
  if (jump) $(jump.dataset.jump).scrollIntoView({ block: "start" });
});
$("cu-scrim").addEventListener("click", () => {
  location.hash = "";
});

// The section in view is the one the jump row marks.
panel.addEventListener("scroll", () => {
  const top = panel.getBoundingClientRect().top + panel.querySelector(".cu-jump").offsetHeight + 16;
  const jumps = [...panel.querySelectorAll("[data-jump]")];
  const here = jumps.findLast((b) => $(b.dataset.jump).getBoundingClientRect().top <= top) ?? jumps[0];
  for (const b of jumps) b.toggleAttribute("aria-current", b === here);
});

// Each list's own controls.
for (const l of LISTS) {
  const list = $(l.id);

  // A row opens its thing, wherever it is pressed but on its own link.
  list.addEventListener("click", (e) => {
    const row = e.target.closest("tbody tr");
    if (row && !e.target.closest("a, .c-sel")) row.querySelector("a.name")?.click();
  });

  // The view with one of its facts set, or left out when it is empty.
  const set = (key, value) => ({
    ...Object.fromEntries(Object.entries(l.view).filter(([k]) => k !== key)),
    ...(value ? { [key]: value } : {}),
  });

  list.addEventListener("input", (e) => {
    if (!e.target.matches("[data-search]")) return;
    change(l, set("q", e.target.value), { all: false });
  });

  list.addEventListener("change", (e) => {
    const key = e.target.dataset.filter;
    if (!key) return;
    change(l, set(key, e.target.value), { focus: `#${l.id} [data-filter="${key}"]` });
  });

  list.addEventListener("click", (e) => {
    const sort = e.target.closest("[data-sort]");
    if (sort) {
      return change(l, nextSort(l.view, sort.dataset.sort), { focus: `#${l.id} [data-sort="${sort.dataset.sort}"]` });
    }
    if (e.target.closest("[data-clear]"))
      return change(
        l,
        { ...(l.view.sort ? { sort: l.view.sort } : {}), ...(l.view.desc ? { desc: true } : {}) },
        { focus: `#${l.id} [data-search]` },
      );
    if (e.target.closest("[data-all]")) return change(l, { ...l.view, all: true }, { focus: `#${l.id} [data-all]` });
  });

  // A fixed view: apply it, or none with All; as a chip past four.
  $(`${l.id}-views`).addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (b) change(l, set("view", b.dataset.view), { focus: `#${l.id} [data-view][aria-pressed=true]` });
  });
  $(`${l.id}-views`).addEventListener("change", (e) => {
    if (e.target.matches("[data-view-select]"))
      change(l, set("view", e.target.value), { focus: `#${l.id} [data-view-select]` });
  });
}

// j and k walk the rows of every list, the one reached showing its ring.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !panel.hidden && !e.defaultPrevented) {
    location.hash = "";
    return;
  }
  if (e.key === "Enter" && e.target.matches("main .list tbody tr")) {
    e.target.querySelector("a.name")?.click();
    return;
  }
  if (e.target.closest("input, select, textarea, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const step = { j: 1, k: -1 }[e.key];
  const rows = rowsOf();
  if (!step || !rows.length) return;
  e.preventDefault();
  // From the close-up, where the keyboard is, j goes on from the row it shows.
  const focused = rows.indexOf(document.activeElement);
  const at = focused < 0 && !panel.hidden ? rows.findIndex((r) => r.dataset.id === shown) : focused;
  const row = rows[Math.min(rows.length - 1, Math.max(0, at < 0 ? (step > 0 ? 0 : rows.length - 1) : at + step))];
  row.focus();
  // With a close-up open, it follows the row walked to.
  if (!panel.hidden) row.querySelector("a.name")?.click();
});

start(draw);
