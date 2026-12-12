// The overview: how everything is, what needs the owner, a tile for each area,
// today by the hour, what happened, the week, the apps, and
// the chores. It writes what page() says (page.js) and decides nothing.

import { answer, show } from "./closeup.js";
import {
  areaTile,
  badge,
  bars,
  by,
  choreRow,
  eventMark,
  INK,
  judgedCloseup,
  lastDay,
  legend,
  more,
  needRows,
  seriesColours,
  seriesOf,
  sparkline,
  stateIcon,
  summary,
  svg,
  TONE_COLOUR,
  tip,
} from "./draw.js";
import { lanes } from "./lanes.js";
import {
  checkCloseup,
  PINNED,
  PINS,
  parseThing,
  readLooked,
  readPins,
  since,
  timelineQuery,
  togglePin,
  visit,
} from "./page.js";
import { to } from "./pages.js";
import { start } from "./shell.js";
import { ago, clock, day, esc, ms, number, say, sideBySide, stamp, t, when } from "./text.js";

const where = (area) => (area ? t(`area.${area}`) : "");
const $ = (id) => document.getElementById(id);

// A figure is written as it is; nothing counts up (design section 8).
const num = (_key, n) => number(n);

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
// section's head, which says alone that there is none. With no check, nothing
// can say so, and the headline says why.
function renderNeeds(needs, now) {
  $("needs").hidden = !needs;
  if (!needs) return;
  const { problems, failing } = needs;
  const counts = [
    problems.length && t("week.problems", { n: problems.length }),
    failing.length && t("needs.failing", { n: failing.length }),
  ].filter(Boolean);
  $("needs-n").textContent = counts.length ? sideBySide(counts) : t("needs.none");
  $("needs-list").hidden = !counts.length;
  $("needs-list").innerHTML = needRows(needs, now);
}

// The close-up the address names, of a problem or of a check, over the page.
function renderCloseup(m) {
  const c = checkCloseup(m, parseThing(location.hash));
  show($("closeup"), $("cu-scrim"), c ? judgedCloseup(c, m.now) : "");
}

// ── The areas: a tile each, opening its page ─────────────────────────────

function renderAreas(tiles) {
  $("areas-block").hidden = !tiles.length;
  $("areas").innerHTML = tiles.map(areaTile).join("");
}

// ── Today by the hour: each figure with hours, as bars, beside the events.
// With none, the week takes their place there ───────────────────────────

function renderHours(tiles, now) {
  const mine = tiles.filter((f) => f.hours?.length);
  $("hours-block").hidden = !mine.length;
  if (mine.length) $("day").after($("week-block"));
  else $("events-block").before($("week-block"));
  $("hours").innerHTML = mine
    .map((f, i) => {
      const series = seriesOf(f);
      const colours = seriesColours(series.length);
      return `<div class="tile chart" style="--i:${i}">
      <div class="chart-head"><span class="label">${svg(f.icon)}${say(f.label)}${by(f)}</span>${legend(series, colours)}</div>
      <div class="chart-top"><span class="figure">${num(`hours.${f.area}.${i}`, f.value)}</span><span class="detail">${f.detail ? say(f.detail) : ""}</span></div>
      ${bars(series, colours, now)}</div>`;
    })
    .join("");
}

// ── This week's events, newest first ─────────────────────────────────────

function renderEvents({ items, empty }, now) {
  $("events").innerHTML =
    items
      .map(
        (it, i) => `<li style="--i:${i}">
    <time class="at" datetime="${new Date(it.at).toISOString()}" title="${when(it.at, now)}">${stamp(it.at, now)}</time><span class="mark">${eventMark(it.mark)}</span><span class="feed-text">${say(it.text)}</span><span class="from">${it.about.map(say).join(" · ")}</span></li>`,
      )
      .join("") || `<li class="empty">${say(empty)}</li>`;
}

// ── Since the browser last looked: what the sources remember of what
// changed after it, kept by this browser alone (D10) ─────────────────────

const LOOKED = "overlook.looked";

// A browser that keeps nothing reads nothing and keeps nothing.
const kept = (name) => {
  try {
    return localStorage.getItem(name) ?? "";
  } catch {
    return "";
  }
};
const keep = (name, value) => {
  try {
    localStorage.setItem(name, JSON.stringify(value));
  } catch {
    // Nothing is kept, so nothing is said to have changed next time.
  }
};

// Where this visit counts from: found on the first draw, kept while the page
// stays open and for a reload within the half hour (visit).
let looked;

function renderSince(items, now) {
  if (looked === undefined) looked = visit(readLooked(kept(LOOKED)), now).from;
  keep(LOOKED, { from: looked, seen: now });
  const said = since(items, looked);
  $("since-hint").textContent = "";
  if (!said) {
    $("since").innerHTML = `<li class="empty">${t("since.first")}</li>`;
    return;
  }
  $("since-hint").innerHTML = t("since.hint", { at: new Date(looked) });
  const rows = said.items.map(
    (it, i) => `<li style="--i:${i}">
    <time class="at" datetime="${new Date(it.at).toISOString()}" title="${when(it.at, now)}">${stamp(it.at, now)}</time><span class="mark">${eventMark(it.mark)}</span><span class="feed-text">${say(it.text)}</span><span class="from">${[where(it.area), esc(it.by ?? it.source)].filter(Boolean).join(" · ")}</span></li>`,
  );
  if (said.more)
    rows.push(
      `<li class="more" style="--i:${rows.length}"><a href="${to("timeline")}${timelineQuery({ at: looked })}">${t("since.more", { n: said.more })}${svg("chevron")}</a></li>`,
    );
  $("since").innerHTML = rows.join("") || `<li class="empty">${t("since.none")}</li>`;
}

// ── The apps the browser pinned, with their logo and state ───────────────

let pins = readPins(kept(PINNED));

function renderPinned({ links }) {
  const mine = pins.map((name) => links.find((l) => l.link.name === name)).filter(Boolean);
  $("pinned-block").hidden = !mine.length;
  $("pinned").innerHTML = mine
    .map(
      ({ link: s, state }) =>
        `<a class="pinned-app" href="${esc(s.url)}" target="_blank" rel="noopener">${badge(s, "sm")}<span class="title">${esc(s.name)}</span>${stateIcon(state, true, 12)}</a>`,
    )
    .join("");
}

// ── This week: each area along the last 7 days ───────────────────────────

function renderWeek(week) {
  $("week-block").hidden = !week.rows.length;
  $("week").innerHTML = lanes(week);
}

// ── The apps: each one's door, whether it answers, and how fast lately ───

function renderApps({ links, compact, columns }) {
  $("apps-block").hidden = !links.length;
  // Small tiles show the logo, the name, the dot and the time, the
  // description in the tooltip, and still spoken.
  $("apps").classList.toggle("compact", compact);
  $("apps").style.setProperty("--cols", columns);
  $("apps").innerHTML = links
    .map(({ link: s, check: c, state, foot }, i) => {
      const tint = INK;
      const tips = c
        ? c.recent.map((r) =>
            tip(
              clock(r.at),
              [
                [
                  r.ok ? tint : TONE_COLOUR[r.alerted ? "red" : "orange"],
                  r.ok ? t("apps.answered") : t("apps.failed_after"),
                  ms(r.ms),
                ],
              ],
              esc(r.why || ""),
            ),
          )
        : [];
      const about = compact && s.description ? ` data-tip="${tip(esc(s.name), [], esc(s.description))}"` : "";
      const pinned = pins.includes(s.name);
      // Eight are pinned at most, so the rest wait until one is let go.
      const full = !pinned && pins.length >= PINS;
      return `<div class="app-cell"><a class="app" href="${esc(s.url)}" target="_blank" rel="noopener" style="--i:${i}"${about}>
      <span class="app-top">${badge(s, "lg")}${stateIcon(state, true, 12)}</span>
      <span class="title">${esc(s.name)}</span><span class="${compact ? "spoken" : "detail"}">${esc(s.description || "")}</span>
      <span class="app-foot"><span>${foot ? say(foot) : ms(c.ms)}</span>${
        c
          ? sparkline(
              c.recent.map((r) => r.ms),
              tint,
              tips,
              c.recent.map((r) => (r.ok ? "" : r.alerted ? "down" : "failing")),
            )
          : ""
      }</span></a><button class="icon-btn pin" type="button" data-pin="${esc(s.name)}" aria-pressed="${pinned}"${full ? " disabled" : ""} aria-label="${t(pinned ? "pin.unpin" : "pin.pin", { name: s.name })}" title="${full ? t("pin.full", { n: PINS }) : ""}">${svg("pin")}</button></div>`;
    })
    .join("");
}

// ── The chores: the updates waiting for their merge, then the chores on the
// to-do lists that are due, then those this week. A chore is done when it's
// marked done on its list (ADR 0010) ───────────────────────────────────────

function renderChores({ updates, due, week, next }, now) {
  $("chores-block").hidden = !updates.length && !due.length && !week.length && !next;
  const merge = `<span class="tone-ink">${svg("pr")}</span>`;
  const groups = [
    [
      merge,
      t("chores.merge"),
      updates.map((u) => choreRow(merge, esc(u.name), t("chores.update"), ago(new Date(u.at), now), u.url)),
    ],
    [
      stateIcon("chore"),
      t("chores.due"),
      due.map((c) => choreRow(stateIcon("chore"), esc(c.name) + by(c), esc(c.note || ""), t("chores.due"), c.url)),
    ],
    [
      stateIcon("chore"),
      t("chores.week"),
      week.map((c) => choreRow(stateIcon("chore"), esc(c.name) + by(c), esc(c.note || ""), day(c.from), c.url)),
    ],
  ].filter(([, , rows]) => rows.length);
  $("chores").innerHTML =
    groups
      .map(
        ([mark, name, rows]) => `<div class="group">
    <h3 class="group-head">${mark}<span>${name}</span><span class="n">${number(rows.length)}</span></h3>${more(rows, 5)}</div>`,
      )
      .join("") ||
    // With nothing waiting, due or this week, the block shows only for a chore
    // after it, and with none, it's hidden.
    (next ? `<div class="empty tile">${t("chores.next", { name: next.name, at: next.from })}</div>` : "");
}

$("apps").addEventListener("click", (e) => {
  const pin = e.target.closest("[data-pin]");
  if (!pin || !last) return;
  pins = togglePin(pins, pin.dataset.pin);
  keep(PINNED, pins);
  // The sidebar's Pinned follows.
  document.dispatchEvent(new Event("overlook:pins"));
  renderApps(last.apps);
  renderPinned(last.apps);
  $("apps")
    .querySelector(`[data-pin="${CSS.escape(pin.dataset.pin)}"]`)
    ?.focus();
});

let last = null;

start((m) => {
  last = m;
  renderStatus(m.homelab, m.read);
  renderNeeds(m.needs, m.now);
  renderAreas(m.tiles);
  renderHours(m.today.tiles, m.now);
  renderSince(m.timeline.items, m.now);
  renderEvents(m.events, m.now);
  renderWeek(m.week);
  renderPinned(m.apps);
  renderApps(m.apps);
  renderChores(m.chores, m.now);
  renderCloseup(m);
});
addEventListener("hashchange", () => last && renderCloseup(last));
answer($("closeup"), $("cu-scrim"));
