// The lanes: each area along a span, its problems in ember and its events as
// diamonds, as the overview draws the week and the timeline the day and the
// week. Written from what page() says of the span (page.js) and decides nothing.

import { by, GREEN, RED, svg, tip } from "./draw.js";
import { clock, date, esc, say, span, t, weekday, when } from "./text.js";

const at = (left) => `${(100 * left).toFixed(2)}%`;

/**
 * The lanes as HTML: the ticks along the top, a lane for each area, which
 * icon(area) draws the icon of. A band is a span of moments, [from, to], drawn
 * over every lane, such as the ten minutes each side of one picked.
 */
export function lanes({ days, rows, hourly, start, end }, now, icon, band = null) {
  const x = (ms) => Math.min(1, Math.max(0, (ms - start) / (end - start)));
  const head = days.map(
    (d, i) =>
      `<span style="left:${at(d.left)}"${!hourly && i === days.length - 1 ? ' class="today"' : ""}>${
        hourly ? `<b>${clock(d.at)}</b>` : `<span class="wd">${weekday(d.at)} </span><b>${date(d.at)}</b>`
      }</span>`,
  );
  const shade = band
    ? `<span class="tl-band" style="left:${at(x(band[0]))};width:${at(x(band[1]) - x(band[0]))}"></span>`
    : "";
  const lines = rows.map((row, i) => {
    const summary = tip(
      t("week.area", { area: row.area }),
      row.outages.length
        ? [[RED, t("week.problems", { n: row.outages.length }), t("week.in_all", { ms: row.down })]]
        : [[GREEN, t("week.no_problems"), ""]],
    );
    const outages = row.outages.map((o) => {
      const tips = [
        [RED, o.to ? t("week.was_down") : t("week.down"), o.to ? span(o.ms) : t("week.for", { ms: o.ms })],
        ["", t("week.from"), when(o.from, now)],
        ...(o.to ? [["", t("week.back"), when(o.to, now)]] : []),
      ];
      return `<span class="tl-out${o.to ? "" : " now"}" style="left:${at(o.left)};width:${at(o.width)}" data-tip="${tip(esc(o.check.name), tips)}"></span>`;
    });
    const diamonds = row.events.map(({ events, left, bad }) => {
      const colour = (e) => (e.tone === "red" ? RED : "var(--o-ink-3)");
      const tp =
        events.length === 1
          ? tip(say(events[0].text) + by(events[0]), [[colour(events[0]), when(events[0].at, now), ""]])
          : tip(
              t("week.events", { n: events.length }),
              events.map((e) => [colour(e), say(e.text) + by(e), clock(new Date(e.at))]),
            );
      return `<span class="tl-ms${bad ? " bad" : ""}${events.length > 1 ? " many" : ""}" style="left:${at(left)}" data-tip="${tp}"></span>`;
    });
    // What the row draws, in words for a screen reader: its problems and
    // how long they lasted, then how many events it had.
    const events = row.events.reduce((n, e) => n + e.events.length, 0);
    const said = [
      row.outages.length
        ? `${t("week.problems", { n: row.outages.length })} · ${t("week.in_all", { ms: row.down })}`
        : t("week.no_problems"),
      ...(events ? [t("week.events", { n: events })] : []),
    ];
    return `<div class="tl-row" style="--i:${i}">
      <span class="tl-label">${svg(icon(row.area))}${t(`area.${row.area}`)}</span>
      <span class="tl-track"><span class="spoken">${said.join(" · ")}</span><span class="tl-bar" data-tip="${summary}"></span>${shade}${outages.join("")}${diamonds.join("")}</span></div>`;
  });
  // The ticks along the top say nothing without the rows drawn under them,
  // so a screen reader leaves them out.
  return `<div class="tl-row tl-head" aria-hidden="true"><span></span><span class="tl-track">${head.join("")}</span></div>
    <div class="tl-grid">${days.map((d) => `<i style="left:${at(d.left)}"></i>`).join("")}</div>${lines.join("")}`;
}

/**
 * An area's name longer than its column holds, as Storage is in Spanish,
 * widens the column, and the tick lines move with it.
 */
export function fitLanes(el) {
  const widest = Math.max(0, ...[...el.querySelectorAll(".tl-label")].map((l) => l.scrollWidth));
  el.style.setProperty("--fit", `${widest}px`);
}
