// The timeline: what the sources remember of the last day or week, each area
// along it, and every problem and event in a list by day. It writes what
// page() says of the timeline (page.js) and decides nothing.

import { LIMIT, listBar, noMatch, stateIcon, svg } from "./draw.js";
import { fitLanes, lanes } from "./lanes.js";
import { AROUND, narrowTimeline, parseTimeline, timelineQuery } from "./page.js";
import { PAGES } from "./pages.js";
import { start } from "./shell.js";
import { clock, day, esc, say, t, when } from "./text.js";

let last = null;
// How the timeline is looked at, kept in the address, so that a link or a
// reload shows the same moment.
let view = parseTimeline(location.search);
let showAll = false;

const $ = (id) => document.getElementById(id);
const icon = (area) => PAGES.find((p) => p.area === area).icon;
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
  if (!items.length) return last.timeline.items.length ? noMatch() : `<p class="list-empty">${t("timeline.quiet")}</p>`;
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
  const lane = m.timeline.lanes[range];
  $("lanes").hidden = $("lanes-hint").hidden = !lane.rows.length;
  $("lanes").innerHTML = lanes(lane, m.now, icon, view.at ? [view.at - AROUND, view.at + AROUND] : null);
  $("lanes").dataset.from = lane.start;
  $("lanes").dataset.to = lane.end;
  fitLanes($("lanes"));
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
  if (e.target.closest("[data-clear]"))
    return change(view.range ? { range: view.range } : {}, { focus: "[data-search]" });
  if (e.target.closest("[data-all]")) {
    showAll = true;
    return draw(last, { all: false });
  }
  // A click on a lane picks the moment under it, and looks around it; on
  // that moment again, it lets go.
  const track = e.target.closest("#lanes .tl-track");
  if (track && !track.closest(".tl-head")) {
    const { from, to } = $("lanes").dataset;
    const box = track.getBoundingClientRect();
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
