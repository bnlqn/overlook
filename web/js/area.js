// An area's page: its state and checks, its charts by the hour, those of
// several sources added up, then each section its sources add. The Servers
// area's guests and stacks are pages of their own, a list each. It writes
// what page() says of the area (page.js) and decides nothing.

import {
  chart,
  checkRows,
  closeup,
  guestsTable,
  hostsTable,
  kindTabs,
  section,
  serverTabs,
  stacksTable,
  stateIcon,
  summary,
  svg,
  TONE,
  thingsTable,
  thingView,
  viewsBar,
  word,
} from "./draw.js";
import {
  guestCloseup,
  hostCloseup,
  nextSort,
  parseAddress,
  parseThing,
  parseView,
  readViews,
  stackCloseup,
  thingCloseup,
  viewQuery,
  withoutView,
  withView,
} from "./page.js";
import { HERE, start } from "./shell.js";
import { t } from "./text.js";

// The area the page is of, and the kind of thing its list holds: the Servers
// area's page lists its hosts, and its guests and stacks have pages beside it.
const AREA = HERE.area ?? HERE.of;
const KIND = { guests: "guest", stacks: "stack" }[HERE.page] ?? "host";

// The hours the charts show: the last day, or all their sources keep, until
// the owner picks.
let range = Number.POSITIVE_INFINITY;
let last = null;

// How the hosts list is looked at, kept in the address, so that a link or a
// reload shows the same rows.
let view = parseView(location.search);

const $ = (id) => document.getElementById(id);

// The views the owner saved, kept by this browser, as the look and the
// language are (ADR 0004: Overlook keeps nothing), and what the owner is in
// the middle of: naming a view, or being asked whether to delete one.
const KEPT = `overlook.views.${HERE.page ?? HERE.area}`;
let ask = null;

function stored() {
  try {
    return readViews(localStorage.getItem(KEPT) ?? "");
  } catch {
    return [];
  }
}

function store(saved) {
  try {
    localStorage.setItem(KEPT, JSON.stringify(saved));
  } catch {
    // A browser that keeps nothing keeps no views.
  }
}

const drawViews = () => {
  $("hosts-views").innerHTML = viewsBar({ saved: stored(), view, ask });
};

// The list of each kind, drawn from its area: the hosts' list is the area's things' where it has them.
const LIST = {
  host: (a) =>
    a.lists
      ? thingsTable(listIn(a), view)
      : a.hosts && hostsTable(a.hosts, view),
  guest: (a) => a.guests && guestsTable(a.guests, view, a.hosts?.rows),
  stack: (a) => a.stacks && stacksTable(a.stacks, view),
};

/** The things the view names, or the first kind of them. */
const listIn = (a) => a.lists.find((l) => l.kind === view.kind) ?? a.lists[0];

/**
 * The page's list. All of it, or with typing only its rows, so that the field
 * stays under the owner's hands; said is what a screen reader is told, which
 * is only after the owner changed the list, never on every new snapshot.
 */
function drawHosts(a, { all = true, said = false } = {}) {
  const h = LIST[KIND](a);
  $("hosts").hidden = !h;
  $("hosts-kinds").hidden = !a.lists || KIND !== "host";
  if (!h) return;
  if (!$("hosts-kinds").hidden) $("hosts-kinds").innerHTML = kindTabs(a.lists, listIn(a).kind);
  drawViews();
  if (all) {
    document.querySelector("#hosts .lst-head").innerHTML = h.head;
    $("hosts-bar").innerHTML = h.bar;
  } else {
    // The count and Clear change as the owner types; the field stays.
    const fresh = document.createElement("div");
    fresh.innerHTML = h.bar;
    const bar = $("hosts-bar");
    bar.querySelector(".list-count").replaceWith(fresh.querySelector(".list-count"));
    const [had, has] = [bar.querySelector("[data-clear]"), fresh.querySelector("[data-clear]")];
    if (had && !has) had.remove();
    else if (!had && has) bar.querySelector(".list-bar").append(has);
  }
  $("hosts-body").innerHTML = h.body;
  if (said) $("hosts-status").textContent = h.said;
}

/** Keeps the view in the address and draws the list again, the keyboard where it was. */
function change(next, { all = true, focus = null } = {}) {
  view = next;
  ask = null;
  history.replaceState(null, "", `${location.pathname}${viewQuery(view)}${location.hash}`);
  drawHosts(
    last.areas.find((x) => x.area === AREA),
    { all, said: true },
  );
  if (focus) document.querySelector(focus)?.focus();
}

// ── The close-up ─────────────────────────────────────────────────────────
// A host's, opened by its address, #host/Source/name, so that a link, the
// back button and a reload all show it. It sits over the list, which stays
// usable at its left, except on a phone, where it is the whole screen and the
// page behind it is out of reach.

const panel = $("closeup");
const phone = matchMedia("(max-width: 720px)");

// The host the close-up showed last, which leaving it gives the keyboard back to.
let shown = "";

/** Leaving a close-up gives the keyboard back to the row it was opened from. */
function closed() {
  const row = [...document.querySelectorAll("#hosts tbody tr")].find((r) => r.dataset.id === shown);
  shown = "";
  row?.focus();
}

const OPEN = { host: hostCloseup, guest: guestCloseup, stack: stackCloseup };

/** Draws the close-up the address names, or closes it where it names none. */
function drawCloseup(m) {
  const want = parseAddress(location.hash) ?? parseThing(location.hash);
  const a = m.areas.find((x) => x.area === AREA);
  const name = want && (want.name ?? want.id);
  // The page draws the close-ups of the kind it lists; another's is a link to its page. A thing's is the area's.
  const c =
    want &&
    (want.kind in OPEN
      ? want.kind === KIND && OPEN[KIND](a, want.source, name)
      : thingCloseup(a, want.kind, want.source, name));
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
  const id = `${want.source}/${want.name ?? want.id}`;
  const tool = m.tools.find((x) => x.link.name === want.source)?.link;
  panel.innerHTML = c.thing ? thingView(c, tool) : closeup(KIND, c, tool, m.now, range);
  if (id === shown) panel.scrollTop = scrolled;
  if (wasHidden || (inside && id !== shown)) panel.querySelector("#cu-name").focus();
  else if (inside) controls()[at]?.focus();
  shown = id;
}

function draw(m) {
  last = m;
  const a = m.areas.find((x) => x.area === AREA);
  // A guests or stacks page is its list and little else.
  const alone = KIND !== "host";
  const title = t(`area.${a.area}`);
  document.getElementById("title").innerHTML = title;
  document.getElementById("area-icon").innerHTML = svg(HERE.icon);
  $("tabs").innerHTML =
    AREA === "servers" ? serverTabs(HERE.href, a.hosts?.rows.length, a.guests?.rows.length, a.stacks?.rows.length) : "";
  document.getElementById("checks").hidden = alone || !a.checks.length;
  document.querySelector("#checks .checks").innerHTML = checkRows(a.checks);
  // With no checks, its state says nothing, and the summary says why.
  const state = a.checks.length
    ? `<span class="state tone-${TONE[a.state]}">${stateIcon(a.state, false, 12)}${word(a.state)}</span>`
    : "";
  document.getElementById("summary").innerHTML = [state, summary(a.summary)].filter(Boolean).join(" · ");
  drawHosts(a);
  document.getElementById("charts").innerHTML = alone ? "" : a.charts.map((c) => chart(c, range, m.now)).join("");
  // The sections in the order their sources gave them, each source's
  // together, flowing down two columns of about the same height.
  document.getElementById("sections").innerHTML = alone ? "" : a.sections.map((s, i) => section(s, i)).join("");
  drawCloseup(m);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest(".pills button");
  if (!b || !last) return;
  range = b.dataset.hours === "all" ? Number.POSITIVE_INFINITY : +b.dataset.hours;
  draw(last);
});

const list = $("hosts");

// A tab shows the list of its kind, with nothing set but the kind.
$("hosts-kinds").addEventListener("click", (e) => {
  const tab = e.target.closest("[data-kind]");
  if (!tab) return;
  e.preventDefault();
  change({ kind: tab.dataset.kind }, { focus: `[data-kind="${tab.dataset.kind}"]` });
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

// A row opens its host, wherever it is pressed but on its own link.
list.addEventListener("click", (e) => {
  const row = e.target.closest("tbody tr");
  if (row && !e.target.closest("a")) row.querySelector("a.name")?.click();
});

// The view with one of its facts set, or left out when it is empty.
const set = (key, value) => ({
  ...Object.fromEntries(Object.entries(view).filter(([k]) => k !== key)),
  ...(value ? { [key]: value } : {}),
});

list.addEventListener("input", (e) => {
  if (!e.target.matches("[data-search]")) return;
  change(set("q", e.target.value), { all: false });
});

list.addEventListener("change", (e) => {
  const key = e.target.dataset.filter;
  if (!key) return;
  change(set(key, e.target.value), { focus: `[data-filter="${key}"]` });
});

list.addEventListener("click", (e) => {
  const sort = e.target.closest("[data-sort]");
  if (sort) return change(nextSort(view, sort.dataset.sort), { focus: `[data-sort="${sort.dataset.sort}"]` });
  if (e.target.closest("[data-clear]"))
    return change(
      {
        ...(view.kind ? { kind: view.kind } : {}),
        ...(view.sort ? { sort: view.sort } : {}),
        ...(view.desc ? { desc: true } : {}),
      },
      { focus: "[data-search]" },
    );
  if (e.target.closest("[data-all]")) return change({ ...view, all: true }, { focus: "[data-all]" });
});

// Saved views: apply one, name the one in force, or delete one when asked.
$("hosts-views").addEventListener("click", (e) => {
  const on = (attr) => e.target.closest(`[${attr}]`);
  const named = (attr) => on(attr)?.getAttribute(attr);
  const again = (focus) => {
    drawViews();
    document.querySelector(focus)?.focus();
  };
  const [chosen, drop] = [named("data-view"), named("data-view-delete")];
  if (chosen !== undefined) {
    const saved = stored().find((v) => v.name === chosen);
    return saved && change(parseView(saved.query), { focus: "[data-view][aria-pressed=true]" });
  }
  if (on("data-view-save")) {
    ask = { save: true };
    return again("[data-view-name]");
  }
  if (drop !== undefined) {
    ask = { drop };
    return again("[data-view-keep]");
  }
  if (on("data-view-cancel") || on("data-view-keep")) {
    ask = null;
    return again("[data-search]");
  }
  const done = named("data-view-drop-do");
  if (done !== undefined) {
    store(withoutView(stored(), done));
    ask = null;
    $("hosts-status").textContent = t("views.deleted", { name: done });
    again("[data-search]");
  }
});

$("hosts-views").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("hosts-views").querySelector("[data-view-name]").value;
  store(withView(stored(), name, view));
  ask = null;
  $("hosts-status").textContent = t("views.saved", { name: name.trim() });
  drawViews();
  document.querySelector("[data-search]")?.focus();
});

// j and k walk the rows, the one reached showing its ring.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !panel.hidden && !e.defaultPrevented) {
    location.hash = "";
    return;
  }
  if (e.key === "Enter" && e.target.matches("#hosts tbody tr")) {
    e.target.querySelector("a.name")?.click();
    return;
  }
  if (e.target.closest("input, select, textarea, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const step = { j: 1, k: -1 }[e.key];
  const rows = [...list.querySelectorAll("tbody tr")];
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
