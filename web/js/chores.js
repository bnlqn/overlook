// The Chores screen: what waits for the owner while nothing is broken, each
// kind of chore in a section of its own, such as the updates or the requests
// to answer, and each row saying where to do it. A chip keeps to one kind,
// which the address keeps. It writes what page() says
// of the chores (page.js) and decides nothing.

import { answerChores, choreControls } from "./controls.js";
import { chip, choreName, choreNote, choreRow, more, quiet, stateIcon, svg } from "./draw.js";
import { choresOf, parseChores } from "./page.js";
import { start } from "./shell.js";
import { day, esc, number, t } from "./text.js";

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
function row(mark, c, name, detail) {
  const { acts, data } = choreControls(c);
  return choreRow(mark, name, detail, where(c.source, c.url), c.url, acts, data);
}

let shown;

/** What each group of chores is called, by its id (page.js, CHORE_GROUPS). */
const KINDS = {
  updates: "chores.updates",
  requests: "chores.requests",
  adopt: "chores.adopt",
  certificates: "things.certificate",
  batteries: "chores.batteries",
  list: "chores.list",
};

// The kind the chip keeps to, as ?kind=updates.
let kind = parseChores(location.search);

function draw({ chores, now }) {
  shown = { chores, now };
  const mark = stateIcon("chore");
  // Under Requests, a request's name says enough. One that isn't due yet says from when it is.
  const one = (c) =>
    row(
      mark,
      c,
      c.kind === "request" ? esc(c.name) : choreName(c),
      detail(...choreNote(c, now), c.later && day(c.from)),
    );
  const options = chores.groups.map((g) => [g.id, t(KINDS[g.id]), g.rows.length]);
  // One kind alone has nothing to keep to.
  $("kinds").innerHTML = options.length > 1 || kind ? chip({ id: "kind", label: "col.kind", options }, { kind }) : "";
  const { groups, waiting } = choresOf(chores, kind);
  // With no chore to list, the tile says that nothing waits.
  $("summary").textContent = waiting ? t("chores.waiting", { n: waiting }) : groups.length ? t("chores.nothing") : "";
  $("chores").innerHTML =
    groups
      .map(
        (g) =>
          `<section class="lst"><header class="lst-head"><h2>${t(KINDS[g.id])}</h2><span class="n">${number(g.rows.length)}</span></header>${more(g.rows.map(one), SHOWN)}</section>`,
      )
      .join("") ||
    // With nothing due or this week, the screen says when the next one
    // comes, if one does; with none of the kind the chip keeps to, only that.
    `<section class="lst">${chores.groups.length ? `<p class="empty">${t("list.empty")}</p>` : quiet(chores.next ? t("chores.next", { name: chores.next.name, at: chores.next.from }) : t("chores.nothing"))}</section>`;
}

// What is offered, and what is running, changes the controls the rows hold.
document.addEventListener("overlook:controls", () => shown && draw(shown));
$("kinds").addEventListener("change", (e) => {
  kind = e.target.value;
  history.replaceState(null, "", `${location.pathname}${kind ? `?kind=${kind}` : ""}`);
  draw(shown);
  $("kinds").querySelector("select")?.focus();
});
answerChores($("chores"));

start(draw);
