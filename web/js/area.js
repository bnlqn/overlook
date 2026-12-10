// An area's page: its state and checks, its charts by the hour, those of
// several sources added up, then each section its sources add. It writes what
// page() says of the area (page.js) and decides nothing.

import {
  chart,
  checkRows,
  closeup,
  hostsTable,
  resolversTable,
  routesTable,
  section,
  stateIcon,
  summary,
  svg,
  TONE,
  viewsBar,
  word,
} from "./draw.js";
import { nextSort, parseThing, parseView, readViews, thingCloseup, viewQuery, withoutView, withView } from "./page.js";
import { HERE, start } from "./shell.js";
import { t } from "./text.js";

// The hours the charts show: the last day, or all their sources keep, until
// the owner picks.
let range = Number.POSITIVE_INFINITY;
let last = null;

const $ = (id) => document.getElementById(id);

// The lists an area can have, each in a section of area.html named by its id:
// the hosts of Servers, the resolvers and the routes of Network. Each is
// looked at as its owner left it, kept in the address (the hosts' plainly, the
// others' under their id, as resolvers.sort=lookups), so that a link or a
// reload shows the same rows. Each has the views its owner saved, kept by this
// browser, as the look and the language are (ADR 0004: Overlook keeps
// nothing), and what the owner is in the middle of: naming a view, or being
// asked whether to delete one.
const LISTS = [
  { id: "hosts", of: (a) => a.hosts, table: hostsTable, prefix: "" },
  { id: "resolvers", of: (a) => a.resolvers, table: resolversTable, prefix: "resolvers." },
  { id: "routes", of: (a) => a.routes, table: routesTable, prefix: "routes." },
].map((l) => ({
  ...l,
  view: parseView(location.search, l.prefix),
  ask: null,
  // The hosts' views are kept where they always were.
  kept: `overlook.views.${HERE.area}${l.id === "hosts" ? "" : `.${l.id}`}`,
}));

function stored(l) {
  try {
    return readViews(localStorage.getItem(l.kept) ?? "");
  } catch {
    return [];
  }
}

function store(l, saved) {
  try {
    localStorage.setItem(l.kept, JSON.stringify(saved));
  } catch {
    // A browser that keeps nothing keeps no views.
  }
}

const drawViews = (l) => {
  $(`${l.id}-views`).innerHTML = viewsBar({ saved: stored(l), view: l.view, ask: l.ask });
};

/**
 * A list. All of it, or with typing only its rows, so that the field stays
 * under the owner's hands; said is what a screen reader is told, which is
 * only after the owner changed the list, never on every new snapshot.
 */
function drawList(l, a, { all = true, said = false } = {}) {
  const rows = l.of(a);
  $(l.id).hidden = !rows;
  if (!rows) return;
  const h = l.table(rows, l.view);
  drawViews(l);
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
  if (said) $(`${l.id}-status`).textContent = h.said;
}

/** The address's query, every list's view in it. */
function address() {
  const q = LISTS.map((l) => viewQuery(l.view, l.prefix).slice(1)).filter(Boolean);
  return q.length ? `?${q.join("&")}` : "";
}

/** Keeps the view in the address and draws the list again, the keyboard where it was. */
function change(l, next, { all = true, focus = null } = {}) {
  l.view = next;
  l.ask = null;
  history.replaceState(null, "", `${location.pathname}${address()}${location.hash}`);
  drawList(
    l,
    last.areas.find((x) => x.area === HERE.area),
    { all, said: true },
  );
  if (focus) document.querySelector(focus)?.focus();
}

// ── The close-up ─────────────────────────────────────────────────────────
// One thing's, opened by its address, #host/Source/name, #resolver/Name or
// #route/Source/name, so that a link, the back button and a reload all show
// it. It sits over the lists, which stay usable at its left, except on a
// phone, where it is the whole screen and the page behind is out of reach.

const panel = $("closeup");
const phone = matchMedia("(max-width: 720px)");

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
  const a = m.areas.find((x) => x.area === HERE.area);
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
  panel.innerHTML = closeup(c, m.tools.find((x) => x.link.name === want.source)?.link, m.now, range);
  if (id === shown) panel.scrollTop = scrolled;
  if (wasHidden || (inside && id !== shown)) panel.querySelector("#cu-name").focus();
  else if (inside) controls()[at]?.focus();
  shown = id;
}

function draw(m) {
  last = m;
  const a = m.areas.find((x) => x.area === HERE.area);
  const title = t(`area.${a.area}`);
  document.getElementById("title").innerHTML = title;
  document.getElementById("area-icon").innerHTML = svg(HERE.icon);
  document.getElementById("checks").hidden = !a.checks.length;
  document.querySelector("#checks .checks").innerHTML = checkRows(a.checks);
  // With no checks, its state says nothing, and the summary says why.
  const state = a.checks.length
    ? `<span class="state tone-${TONE[a.state]}">${stateIcon(a.state, false, 12)}${word(a.state)}</span>`
    : "";
  document.getElementById("summary").innerHTML = [state, summary(a.summary)].filter(Boolean).join(" · ");
  for (const l of LISTS) drawList(l, a);
  document.getElementById("charts").innerHTML = a.charts.map((c) => chart(c, range, m.now)).join("");
  // The sections in the order their sources gave them, each source's
  // together, flowing down two columns of about the same height.
  document.getElementById("sections").innerHTML = a.sections.map((s, i) => section(s, i)).join("");
  drawCloseup(m);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest(".pills button");
  if (!b || !last) return;
  range = b.dataset.hours === "all" ? Number.POSITIVE_INFINITY : +b.dataset.hours;
  draw(last);
});

addEventListener("hashchange", () => last && drawCloseup(last));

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
    if (row && !e.target.closest("a")) row.querySelector("a.name")?.click();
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

  // Saved views: apply one, name the one in force, or delete one when asked.
  $(`${l.id}-views`).addEventListener("click", (e) => {
    const on = (attr) => e.target.closest(`[${attr}]`);
    const named = (attr) => on(attr)?.getAttribute(attr);
    const again = (focus) => {
      drawViews(l);
      document.querySelector(`#${l.id} ${focus}`)?.focus();
    };
    const [chosen, drop] = [named("data-view"), named("data-view-delete")];
    if (chosen !== undefined) {
      const saved = stored(l).find((v) => v.name === chosen);
      return saved && change(l, parseView(saved.query), { focus: `#${l.id} [data-view][aria-pressed=true]` });
    }
    if (on("data-view-save")) {
      l.ask = { save: true };
      return again("[data-view-name]");
    }
    if (drop !== undefined) {
      l.ask = { drop };
      return again("[data-view-keep]");
    }
    if (on("data-view-cancel") || on("data-view-keep")) {
      l.ask = null;
      return again("[data-search]");
    }
    const done = named("data-view-drop-do");
    if (done !== undefined) {
      store(l, withoutView(stored(l), done));
      l.ask = null;
      $(`${l.id}-status`).textContent = t("views.deleted", { name: done });
      again("[data-search]");
    }
  });

  $(`${l.id}-views`).addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $(`${l.id}-views`).querySelector("[data-view-name]").value;
    store(l, withView(stored(l), name, l.view));
    l.ask = null;
    $(`${l.id}-status`).textContent = t("views.saved", { name: name.trim() });
    drawViews(l);
    document.querySelector(`#${l.id} [data-search]`)?.focus();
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
