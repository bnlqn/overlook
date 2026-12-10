// The Chores screen: what waits for the owner while nothing is broken, the
// updates to merge, the chores due and those this week, each row saying where
// to do it. It writes what page() says of the chores (page.js) and decides
// nothing.

import { choreRow, more, stateIcon, svg } from "./draw.js";
import { start } from "./shell.js";
import { ago, day, esc, number, t } from "./text.js";

const $ = (id) => document.getElementById(id);

// Rows kept in sight before "Show N more".
const SHOWN = 12;

/** Where a chore is done: the way there when its source has a page for it, else the source. */
const where = (source, href) => (href ? `${esc(t("chores.do_in", { source }))}${svg("out")}` : esc(source));

const detail = (...parts) => parts.filter(Boolean).map(esc).join(" · ");

function draw({ chores, now }) {
  $("chores-icon").innerHTML = svg("chore");
  $("summary").textContent = chores.waiting ? t("chores.waiting", { n: chores.waiting }) : t("chores.nothing");
  const mark = stateIcon("chore");
  const groups = [
    [
      t("chores.merge"),
      chores.updates.map((u) =>
        choreRow(mark, esc(u.name), detail(ago(new Date(u.at), now)), where(u.source, u.url), u.url),
      ),
    ],
    [
      t("chores.due"),
      chores.due.map((c) => choreRow(mark, esc(c.name), detail(c.note), where(c.source, c.url), c.url)),
    ],
    [
      t("chores.week"),
      chores.week.map((c) => choreRow(mark, esc(c.name), detail(c.note, day(c.from)), where(c.source, c.url), c.url)),
    ],
  ].filter(([, rows]) => rows.length);
  $("chores").innerHTML =
    groups
      .map(
        ([name, rows]) =>
          `<section class="lst"><header class="lst-head"><div><h2>${name}</h2><p>${number(rows.length)}</p></div></header>${more(rows, SHOWN)}</section>`,
      )
      .join("") ||
    // With nothing due or this week, the screen says when the next one
    // comes, if one does.
    (chores.next ? `<p class="empty">${t("chores.next", { name: chores.next.name, at: chores.next.from })}</p>` : "");
}

start(draw);
