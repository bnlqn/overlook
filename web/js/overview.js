// The overview: how everything is, what needs the owner, a tile for each area,
// today's figures over the lookups by the hour, the notices beside the chores,
// what changed since this browser last looked, and the apps it pinned. It
// writes what page() says (page.js) and decides nothing.

import { keep, kept } from "./choices.js";
import { judgedDraw } from "./closeup.js";
import { addDialog, answerChores, choreControls } from "./controls.js";
import {
  areaTile,
  badge,
  eventRow,
  figureStrip,
  lastDay,
  needRows,
  noticeRows,
  quiet,
  stateIcon,
  summary,
  svg,
  todayChart,
  waitingRows,
} from "./draw.js";
import {
  localMinute,
  PINNED,
  readLooked,
  readPins,
  since,
  snoozes,
  snoozeUntil,
  timelineQuery,
  visit,
} from "./page.js";
import { to } from "./pages.js";
import { start } from "./shell.js";
import { esc, say, sideBySide, stamp, t } from "./text.js";

const $ = (id) => document.getElementById(id);

// ── How everything is ────────────────────────────────────────────────────

function renderStatus({ lit, headline, summary: about, facts, day }, read) {
  $("status").className = `status${lit ? ` ${lit}` : ""}`;
  $("status-read").innerHTML = [t("homelab.name"), read && t("status.read", { at: read })].filter(Boolean).join(" · ");
  // A screen reader is told the sentence when it changes, and not at every reading.
  const sentence = say(headline);
  if ($("headline").innerHTML !== sentence) $("headline").innerHTML = sentence;
  $("summary").innerHTML = summary(about);
  $("status-facts").innerHTML = facts.map((f) => `<span>${say(f)}</span>`).join("");
  $("status-day").hidden = !day;
  $("status-day").innerHTML = day ? lastDay(day) : "";
}

// What needs the owner: the problems, then the checks failing, counted in the
// section's head, or one line that there is none. With no check, nothing can
// say so, and the headline says why.
// Keep two pages on the same origin apart. Never save the path of a page
// framed by Home Assistant, whose ingress address can carry a session.
const SNOOZED = window.top === window ? `overlook.snoozed:${location.pathname}` : null;
let expiry;
let inTab = SNOOZED ? null : "";
function renderNeeds(needs, now, change, write = true) {
  clearTimeout(expiry);
  const text = inTab ?? kept(SNOOZED);
  const live = snoozes(needs, text, now, change);
  const ends = Object.values(live);
  const next = ends.length ? JSON.stringify(live) : "";
  if (write && next !== text) {
    if (SNOOZED) keep(SNOOZED, next);
    // If this browser keeps nothing, the snooze still lasts in the open tab.
    inTab = SNOOZED && kept(SNOOZED) === next ? null : next;
  }
  // A custom end may be months away, beyond the limit of a browser timer.
  if (ends.length)
    expiry = setTimeout(() => renderNeeds(last.needs, Date.now()), Math.min(864e5, Math.min(...ends) - now));
  $("needs").hidden = !needs;
  if (!needs) return;
  const { problems, failing } = needs;
  const counts = [
    problems.length && t("week.problems", { n: problems.length }),
    failing.length && t("needs.failing", { n: failing.length }),
  ].filter(Boolean);
  $("needs-n").textContent = counts.length ? sideBySide(counts) : "";
  const list = $("needs-list");
  const focused = document.activeElement?.dataset.snooze;
  list.innerHTML = needRows(needs, now, live) || `<li>${quiet(t("needs.none"))}</li>`;
  if (focused) [...list.querySelectorAll("[data-snooze]")].find((b) => b.dataset.snooze === focused)?.focus();
}

$("needs-list").addEventListener("click", (e) => {
  const button = e.target.closest("[data-snooze]");
  if (!button || !last) return;
  const stretch = button.dataset.snooze;
  if (button.hasAttribute("data-undo")) renderNeeds(last.needs, Date.now(), { stretch, until: null });
  else chooseSnooze(stretch);
});

// Keep the exact stretch the owner chose even if the page reads again while
// the dialog is open. A pass or a new stretch makes the choice harmless.
function chooseSnooze(stretch) {
  const row = last.needs?.problems.find((p) => p.stretch === stretch);
  if (!row) return;
  const { box, close } = addDialog(
    "snooze-title",
    `<h2 id="snooze-title">${t("needs.snooze")} · ${esc(row.check.name)}</h2>
     <p class="detail">${esc(row.check.source)}</p>
     <div class="snooze-times">${[1, 4, 24].map((n) => `<button type="button" class="action" data-hours="${n}">${t("span.hours", { n })}</button>`).join("")}</div>
     <label class="ask"><span>${t("closeup.until")}</span><input type="datetime-local" required min="${localMinute(Date.now() + 60e3)}" max="9999-12-31T23:59"></label>
     <div class="ctl-foot"><button type="button" class="action" data-cancel>${t("control.cancel")}</button>
       <button type="button" class="action strong" data-go>${t("needs.snooze")}</button></div>`,
  );
  const apply = (until) => {
    close();
    renderNeeds(last.needs, Date.now(), { stretch, until });
  };
  for (const button of box.querySelectorAll("[data-hours]"))
    button.addEventListener("click", () => apply(Date.now() + Number(button.dataset.hours) * 3600e3));
  const field = box.querySelector("input");
  field.addEventListener("input", () => field.setCustomValidity(""));
  box.querySelector("[data-go]").addEventListener("click", () => {
    const until = snoozeUntil(field.value, Date.now());
    field.setCustomValidity(until ? "" : t("needs.future"));
    if (field.reportValidity()) apply(until);
  });
  box.showModal();
}

addEventListener("storage", (e) => {
  if (!last || !SNOOZED || (e.key !== SNOOZED && e.key !== null)) return;
  // Another tab may have a newer reading. Don't overwrite it with this one.
  inTab = null;
  renderNeeds(last.needs, Date.now(), null, false);
});

// ── The areas: a tile each, opening its page ─────────────────────────────

function renderAreas(tiles, now) {
  $("areas-block").hidden = !tiles.length;
  $("areas").innerHTML = tiles.map((tile) => areaTile(tile, now)).join("");
}

// ── Today: the four figures that say most of it, and the lookups by the hour ──

function renderToday({ strip, chart }, now) {
  $("today").hidden = !strip.length;
  $("today-strip").innerHTML = figureStrip(strip, now);
  $("today-chart").hidden = !chart;
  $("today-chart").innerHTML = chart ? todayChart(chart, now) : "";
}

// ── What the sources say is wrong, beside what waits for the owner ───────

function renderNotices(notices) {
  $("notices").hidden = !notices.length;
  $("notices-n").textContent = t("notices.from", { n: notices.length });
  $("notices-list").innerHTML = noticeRows(notices);
}

// The chores waiting now. With none, the section says so, and which comes
// next, if one does. A chore is done when its source says so (ADR 0010).
function renderChores(chores, now) {
  const { next, waiting } = chores;
  $("waiting-n").textContent = waiting ? t("chores.waiting", { n: waiting }) : "";
  $("waiting-list").innerHTML =
    waitingRows(chores.first, now, choreControls) ||
    quiet(next && !chores.week.length ? t("chores.next", { name: next.name, at: next.from }) : t("chores.nothing"));
}

// ── Since the browser last looked: what the sources remember of what
// changed after it, kept by this browser alone (D10) ─────────────────────

const LOOKED = "overlook.looked";

// Where this visit counts from: found on the first draw, kept while the page
// stays open and for a reload within the half hour (visit).
let looked;

function renderSince(items, now) {
  if (looked === undefined) looked = visit(readLooked(kept(LOOKED)), now).from;
  keep(LOOKED, JSON.stringify({ from: looked, seen: now }));
  const said = since(items, looked);
  $("since-n").innerHTML = said ? t("since.hint", { at: new Date(looked) }) : "";
  if (!said) {
    $("since-list").innerHTML = `<li class="empty">${t("since.first")}</li>`;
    return;
  }
  const rows = said.items.map((i) => eventRow(i, stamp(i.at, now), now));
  if (said.more)
    rows.push(
      `<li class="more"><a href="${to("timeline")}${timelineQuery({ at: looked })}">${t("since.more", { n: said.more })}${svg("chevron")}</a></li>`,
    );
  $("since-list").innerHTML = rows.join("") || `<li class="empty">${t("since.none")}</li>`;
}

// ── The apps the browser pinned, with their logo and state. They are pinned
// on the Apps screen ─────────────────────────────────────────────────────

function renderPinned({ links }) {
  const mine = readPins(kept(PINNED))
    .map((name) => links.find((l) => l.link.name === name))
    .filter(Boolean);
  $("pinned").hidden = !mine.length;
  $("pinned-list").innerHTML = mine
    .map(
      ({ link: s, state }) =>
        `<a class="pinned-app" href="${esc(s.url)}" target="_blank" rel="noopener">${badge(s, "sm")}<span class="title">${esc(s.name)}</span>${stateIcon(state, true, 12)}</a>`,
    )
    .join("");
}

// What opens the rest of a section, at its head's far end, drawn once.
const DOORS = [
  ["today", "timeline", "page.timeline"],
  ["waiting", "chores", "chores.all"],
  ["pinned", "apps", "pinned.all"],
];

const closeup = judgedDraw();
let last = null;

start((m) => {
  if (!last)
    for (const [id, href, words] of DOORS)
      $(`${id}-all`).innerHTML = `<a class="action" href="${to(href)}">${t(words)}</a>`;
  last = m;
  renderStatus(m.homelab, m.read);
  renderNeeds(m.needs, m.now);
  renderAreas(m.tiles, m.now);
  renderToday(m.today, m.now);
  renderNotices(m.notices);
  renderChores(m.chores, m.now);
  renderSince(m.timeline.items, m.now);
  renderPinned(m.apps);
  closeup(m);
});
// What is offered, and what is running, changes the controls the chores hold.
document.addEventListener("overlook:controls", () => last && renderChores(last.chores, last.now));
answerChores($("waiting-list"));
