// The Chores screen: what waits for the owner while nothing is broken, the
// updates to merge, the chores due and those this week, each row saying where
// to do it. It writes what page() says of the chores (page.js) and decides
// nothing.

import { ask, current, headControls, offersFor } from "./controls.js";
import { choreRow, more, quiet, stateIcon, svg } from "./draw.js";
import { start } from "./shell.js";
import { ago, day, esc, number, t } from "./text.js";

const $ = (id) => document.getElementById(id);

// Rows kept in sight before "Show N more".
const SHOWN = 12;

/** Where a chore is done: the way there when its source has a page for it, else the source. */
const where = (source, href) => (href ? `${esc(t("chores.do_in", { source }))}${svg("out")}` : esc(source));

const detail = (...parts) => parts.filter(Boolean).map(esc).join(" · ");

/**
 * A chore's row. Where its source offers a control for it and the owner may
 * ask for it, the controls stand where "Do it in" would; otherwise the row is
 * as it was, and the chore is still done where it waits.
 */
function row(mark, c, detail) {
  const state = current();
  const offers = c.kind ? offersFor(state.offers, c.kind, c.source) : [];
  const busy = state.running.some((r) => r.source === c.source && r.thing === c.thing);
  const pills = headControls(offers, state, busy);
  const acts = pills && `<div class="cu-controls">${pills}</div>`;
  const data = `data-source="${esc(c.source)}" data-thing="${esc(c.thing)}" data-name="${esc(c.name)}" data-kind="${esc(c.kind)}"`;
  return choreRow(mark, esc(c.name), detail, where(c.source, c.url), c.url, acts, data);
}

let shown;

function draw({ chores, now }) {
  shown = { chores, now };
  const mark = stateIcon("chore");
  const groups = [
    [
      t("chores.merge"),
      chores.updates.map((u) =>
        choreRow(mark, esc(u.name), detail(ago(new Date(u.at), now)), where(u.source, u.url), u.url),
      ),
    ],
    [t("chores.due"), chores.due.map((c) => row(mark, c, detail(c.note)))],
    [t("chores.week"), chores.week.map((c) => row(mark, c, detail(c.note, day(c.from))))],
  ].filter(([, rows]) => rows.length);
  // With no chore to list, the tile says that nothing waits.
  $("summary").textContent = chores.waiting
    ? t("chores.waiting", { n: chores.waiting })
    : groups.length
      ? t("chores.nothing")
      : "";
  $("chores").innerHTML =
    groups
      .map(
        ([name, rows]) =>
          `<section class="lst"><header class="lst-head"><div><h2>${name}</h2><p>${number(rows.length)}</p></div></header>${more(rows, SHOWN)}</section>`,
      )
      .join("") ||
    // With nothing due or this week, the screen says when the next one
    // comes, if one does.
    `<section class="lst">${quiet(chores.next ? t("chores.next", { name: chores.next.name, at: chores.next.from }) : t("chores.nothing"))}</section>`;
}

// What is offered, and what is running, changes the controls the rows hold.
document.addEventListener("overlook:controls", () => shown && draw(shown));
$("chores").addEventListener("click", (e) => {
  const b = e.target.closest("[data-control]");
  if (!b || b.getAttribute("aria-disabled") === "true") return;
  const r = b.closest(".chore").dataset;
  const offer = offersFor(current().offers, r.kind, r.source).find((o) => o.id === b.dataset.control);
  if (offer) ask(offer, [{ id: r.thing, name: r.name }]);
});

start(draw);
