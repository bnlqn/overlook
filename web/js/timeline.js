// The timeline: what the sources remember of the last day or week, each area
// along it, and every problem and event in a list by day. It writes what
// page() says of the timeline (page.js) and decides nothing.

import { LIMIT, listBar, stateIcon, svg } from "./draw.js";
import { lanes } from "./lanes.js";
import { AROUND, narrowTimeline, parseTimeline, timelineQuery } from "./page.js";
import { start } from "./shell.js";
import { clock, day, esc, say, span, t, when } from "./text.js";

let last = null;
// How the timeline is looked at, kept in the address, so that a link or a
// reload shows the same moment.
let view = parseTimeline(location.search);
let showAll = false;

const $ = (id) => document.getElementById(id);
const set = (name, value) => ({
  ...Object.fromEntries(Object.entries(view).filter(([k]) => k !== name)),
  ...(value ? { [name]: value } : {}),
});

/** One line of the list: its time, its mark, what happened, and where it was read. */
function row(i, now) {
  const mark = i.mark.state ? stateIcon(i.mark.state) : `<span class="tone-${i.mark.tone}">${svg(i.mark.icon)}</span>`;
  // A control says who asked: the owner, or the name a proxy gave.
  const who = i.who && (i.who === "owner" ? t("control.owner") : esc(i.who));
  const from = [t(`area.${i.area}`), esc(i.by ?? i.source), who].filter(Boolean).join(" · ");
  return `<li><time class="at" datetime="${i.at.toISOString()}" title="${when(i.at, now)}">${clock(i.at)}</time><span class="mark">${mark}</span><span class="feed-text">${say(i.text)}</span><span class="from">${from}</span></li>`;
}

/** The list: the moment looked around first, then each day, newest first. */
function body(items, now) {
  if (!items.length)
    return `<p class="list-empty">${t(last.timeline.items.length ? "list.empty" : "timeline.quiet")}</p>`;
  const shown = showAll ? items : items.slice(0, LIMIT);
  const near = view.at ? shown.filter((i) => Math.abs(i.at - view.at) <= AROUND) : [];
  const groups = Map.groupBy(
    shown.filter((i) => !near.includes(i)),
    (i) => day(i.at),
  );
  const block = (head, rows) =>
    `<h3 class="eyebrow">${head}</h3><ol class="feed">${rows.map((i) => row(i, now)).join("")}</ol>`;
  const rest = items.length - shown.length;
  return `${near.length ? block(t("timeline.around", { at: new Date(view.at) }), near) : ""}${[...groups]
    .map(([d, rows]) => block(d, rows))
    .join("")}${
    rest > 0
      ? `<div class="more-rows"><span>${t("list.more", { n: rest })}</span><button type="button" class="action" data-all>${t("list.show_all")}</button></div>`
      : ""
  }`;
}

function chips(all) {
  const options = (pick, said = (v) => esc(v)) =>
    [...Map.groupBy(all, pick)].map(([v, rows]) => [v, said(v), rows.length]);
  return [
    {
      id: "kind",
      label: "timeline.kind",
      options: options(
        (i) => i.kind,
        (v) => t(`timeline.kind_${v}`),
      ),
    },
    {
      id: "area",
      label: "timeline.area",
      options: options(
        (i) => i.area,
        (v) => t(`area.${v}`),
      ),
    },
    { id: "source", label: "timeline.source", options: options((i) => i.source) },
  ];
}

function draw(m, { all = true } = {}) {
  last = m;
  const range = view.range ?? "7d";
  // The chips offer the values of the range alone, so that none offers a
  // value that shows nothing.
  const inRange = narrowTimeline(m.timeline.items, { range }, m.now);
  const items = narrowTimeline(m.timeline.items, view, m.now);
  $("summary").innerHTML = t(`timeline.summary_${range}`, { n: inRange.length });
  $("range").innerHTML = ["24h", "7d"]
    .map(
      (r) =>
        `<button type="button" data-range="${r}" aria-pressed="${r === range}">${t(`timeline.range_${r}`)}</button>`,
    )
    .join("");
  const by = view.lanes ?? "areas";
  const lane = m.timeline.lanes[range][by];
  $("lanes-block").hidden = $("lanes-hint").hidden = !m.timeline.lanes[range].areas.rows.length;
  $("lanes-span").textContent = range === "24h" ? t("chart.day") : span(7 * 864e5);
  $("lanes-by").innerHTML = [
    ["areas", "side.areas"],
    ["checks", "page.checks"],
  ]
    .map(([id, words]) => `<button type="button" data-lanes="${id}" aria-pressed="${id === by}">${t(words)}</button>`)
    .join("");
  // What the owner unfolded stays so when the page is read again.
  const open = $("lanes").querySelector("details")?.open;
  $("lanes").innerHTML = lanes(lane, view.at ? [view.at - AROUND, view.at + AROUND] : null);
  if (open) $("lanes").querySelector("details")?.setAttribute("open", "");
  const bar = listBar({
    label: t("timeline.list"),
    chips: chips(inRange),
    view,
    shown: items.length,
    total: inRange.length,
  });
  if (all) $("record-bar").innerHTML = bar;
  else {
    // The count and Clear change as the owner types; the field stays.
    const fresh = document.createElement("div");
    fresh.innerHTML = bar;
    const current = $("record-bar");
    current.querySelector(".list-count").replaceWith(fresh.querySelector(".list-count"));
    const [had, has] = [current.querySelector("[data-clear]"), fresh.querySelector("[data-clear]")];
    if (had && !has) had.remove();
    else if (!had && has) current.querySelector(".list-bar").append(has);
  }
  $("record-body").innerHTML = body(items, m.now);
  return items;
}

/** Keeps the view in the address and draws again, the keyboard where it was. */
function change(next, { all = true, focus = null } = {}) {
  view = next;
  showAll = false;
  history.replaceState(null, "", `${location.pathname}${timelineQuery(view)}${location.hash}`);
  const items = draw(last, { all });
  $("record-status").textContent = t("list.count", { shown: items.length, total: items.length });
  if (focus) document.querySelector(focus)?.focus();
}

document.addEventListener("click", (e) => {
  const range = e.target.closest("[data-range]");
  if (range) {
    const r = range.dataset.range;
    return change(set("range", r === "7d" ? "" : r), { focus: `[data-range="${r}"]` });
  }
  const by = e.target.closest("[data-lanes]");
  if (by) {
    const id = by.dataset.lanes;
    return change(set("lanes", id === "areas" ? "" : id), { focus: `[data-lanes="${id}"]` });
  }
  if (e.target.closest("[data-clear]"))
    return change(
      { ...(view.range ? { range: view.range } : {}), ...(view.lanes ? { lanes: view.lanes } : {}) },
      { focus: "[data-search]" },
    );
  if (e.target.closest("[data-all]")) {
    showAll = true;
    return draw(last, { all: false });
  }
  // A click on a lane picks the moment under it, and looks around it; on
  // that moment again, it lets go.
  const cell = e.target.closest("#lanes .lane [data-from]");
  if (cell) {
    const { from, to } = cell.dataset;
    const box = cell.getBoundingClientRect();
    const at = Math.round(+from + ((e.clientX - box.left) / box.width) * (to - from));
    change(set("at", view.at && Math.abs(view.at - at) <= AROUND ? "" : at));
  }
});

$("record").addEventListener("input", (e) => {
  if (e.target.matches("[data-search]")) change(set("q", e.target.value), { all: false });
});

$("record").addEventListener("change", (e) => {
  const id = e.target.dataset.filter;
  if (id) change(set(id, e.target.value), { focus: `[data-filter="${id}"]` });
});

start((m) => draw(m));
