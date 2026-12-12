// The Chores screen: what waits for the owner while nothing is broken, the
// updates to merge, the requests to answer, the chores due and those this
// week, each in a section of its own and each row saying where to do it. A
// chip keeps to one kind, which the address keeps. It writes what page() says
// of the chores (page.js) and decides nothing.

import { ask, current, headControls, offersFor } from "./controls.js";
import { chip, choreRow, more, quiet, stateIcon, svg } from "./draw.js";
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

// What the chip keeps to: ?kind=updates, requests or chores.
const KINDS = { updates: "chores.updates", requests: "chores.requests", chores: "chores.title" };
const asked = new URLSearchParams(location.search).get("kind");
let kind = asked in KINDS ? asked : "";

function draw({ chores, now }) {
  shown = { chores, now };
  const mark = stateIcon("chore");
  const due = (c) => row(mark, c, detail(c.note));
  const later = (c) => row(mark, c, detail(c.note, day(c.from)));
  const asks = (c) => c.kind === "request";
  const rest = (c) => !asks(c);
  const every = [
    [
      "updates",
      t("chores.merge"),
      chores.updates.map((u) =>
        choreRow(mark, esc(u.name), detail(ago(new Date(u.at), now)), where(u.source, u.url), u.url),
      ),
    ],
    ["requests", t("chores.requests"), [...chores.due.filter(asks).map(due), ...chores.week.filter(asks).map(later)]],
    ["chores", t("chores.due"), chores.due.filter(rest).map(due)],
    ["chores", t("chores.week"), chores.week.filter(rest).map(later)],
  ].filter(([, , rows]) => rows.length);
  const options = Object.entries(KINDS)
    .map(([id, words]) => [id, t(words), every.filter(([k]) => k === id).reduce((n, [, , rows]) => n + rows.length, 0)])
    .filter(([, , n]) => n);
  // One kind alone has nothing to keep to.
  $("kinds").innerHTML = options.length > 1 || kind ? chip({ id: "kind", label: "col.kind", options }, { kind }) : "";
  const groups = every.filter(([k]) => !kind || k === kind);
  // With no chore to list, the tile says that nothing waits.
  $("summary").textContent = chores.waiting
    ? t("chores.waiting", { n: chores.waiting })
    : every.length
      ? t("chores.nothing")
      : "";
  $("chores").innerHTML =
    groups
      .map(
        ([, name, rows]) =>
          `<section class="lst"><header class="lst-head"><h2>${name}</h2><span class="n">${number(rows.length)}</span></header>${more(rows, SHOWN)}</section>`,
      )
      .join("") ||
    // With nothing due or this week, the screen says when the next one
    // comes, if one does; with none of the kind the chip keeps to, only that.
    `<section class="lst">${every.length ? `<p class="empty">${t("list.empty")}</p>` : quiet(chores.next ? t("chores.next", { name: chores.next.name, at: chores.next.from }) : t("chores.nothing"))}</section>`;
}

// What is offered, and what is running, changes the controls the rows hold.
document.addEventListener("overlook:controls", () => shown && draw(shown));
$("kinds").addEventListener("change", (e) => {
  kind = e.target.value;
  history.replaceState(null, "", `${location.pathname}${kind ? `?kind=${kind}` : ""}`);
  draw(shown);
  $("kinds").querySelector("select")?.focus();
});
$("chores").addEventListener("click", (e) => {
  const b = e.target.closest("[data-control]");
  if (!b || b.getAttribute("aria-disabled") === "true") return;
  const r = b.closest(".chore").dataset;
  const offer = offersFor(current().offers, r.kind, r.source).find((o) => o.id === b.dataset.control);
  if (offer) ask(offer, [{ id: r.thing, name: r.name }]);
});

start(draw);
