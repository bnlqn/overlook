// The lanes: each area, or each check, along a span as a row of cells, each in
// the worst state of its hours, with a tick over one that had events. Written
// from what page() says of the span (page.js) and decides nothing.

import { by, TONE, TONE_COLOUR, tip, word } from "./draw.js";
import { clock, day, esc, number, rightNow, say, t, today, weekday } from "./text.js";

const at = (left) => `${(100 * left).toFixed(2)}%`;

/** How many lanes show before the rest wait behind "Show N more". */
const LANES = 12;

// How many lines a cell's tooltip has before it counts the rest.
const TOLD = 8;

/** A lane's cells: grey while up, yellow failing, ember down, an outline where nothing is known. */
export const cells = (lane) =>
  lane.cells
    .map((c) => {
      const said = [
        ...c.checks.map((x) => {
          const state =
            c.state === "down" && x.outages.some((o) => o.from < c.to && (!o.to || o.to > c.from)) ? "down" : "failing";
          return [TONE_COLOUR[TONE[state]], esc(x.name) + by(x), word(state)];
        }),
        ...(c.checks.length ? [] : [[TONE_COLOUR[TONE[c.state]], word(c.state), ""]]),
        ...c.events.map((e) => ["", say(e.text) + by(e), clock(e.at)]),
      ];
      const over = said.length - TOLD;
      const title = `${day(c.from)}, ${clock(c.from)} – ${clock(c.to)}`;
      return `<i class="${c.state}${c.events.length ? " event" : ""}" data-from="${+c.from}" data-to="${+c.to}" data-tip="${tip(title, said.slice(0, TOLD), over > 0 ? t("list.more", { n: over }) : "")}"></i>`;
    })
    .join("");

/**
 * The lanes as HTML: the days or the hours along the top, then a lane for each
 * row. A band is a span of moments, [from, to], drawn over every lane, such as
 * the ten minutes each side of one picked.
 */
export function lanes({ days, rows, hourly, end }, band = null) {
  // Every cell is as wide as the next, also the last, which isn't over yet.
  const x = (ms) => {
    const { cells: all } = rows[0];
    const i = all.findLastIndex((c) => +c.from <= ms);
    if (i < 0 || ms >= end) return i < 0 ? 0 : 1;
    return (i + Math.min(1, (ms - all[i].from) / (all[i].to - all[i].from))) / all.length;
  };
  // The last is at the right edge, named for now.
  const marks = hourly
    ? [...days.filter((d) => d.left < 0.9).map((d) => [d.left, clock(d.at)]), [null, rightNow()]]
    : days.map((d, i) => (i === days.length - 1 ? [null, today()] : [d.left, weekday(d.at)]));
  const head = marks.map(([left, text]) =>
    left === null
      ? `<span class="last">${text}</span>`
      : `<span${hourly ? ' class="hour"' : ""} style="left:${at(left)}">${text}</span>`,
  );
  const shade =
    band && rows.length
      ? `<span class="band" style="left:${at(x(band[0]))};width:${at(x(band[1]) - x(band[0]))}"></span>`
      : "";
  const lines = rows.map((row) => {
    // What the lane draws, in words for a screen reader: its problems and how
    // long they lasted, then how many events it had.
    const events = row.cells.reduce((n, c) => n + c.events.length, 0);
    const said = [
      row.problems
        ? `${t("week.problems", { n: row.problems })} · ${t("week.in_all", { ms: row.down })}`
        : row.cells.every((c) => c.state === "unknown")
          ? word("unknown")
          : t("week.no_problems"),
      ...(events ? [t("week.events", { n: events })] : []),
    ];
    const name = row.check ? esc(row.check.name) + by(row.check) : t(`area.${row.area}`);
    return `<div class="lane-row"><span class="lane-name">${name}</span><span class="lane"><span class="spoken">${said.join(" · ")}</span>${cells(row)}${shade}</span></div>`;
  });
  const rest = lines.length - LANES;
  // The times along the top say nothing without the lanes drawn under them, so
  // a screen reader leaves them out.
  return `<div class="lane-row lane-times" aria-hidden="true"><span></span><span>${head.join("")}</span></div>${lines.slice(0, LANES).join("")}${
    rest > 0
      ? `<details class="more"><summary><span>${t("more.show", { n: number(rest) })}</span><span>${t("more.fewer")}</span></summary>${lines.slice(LANES).join("")}</details>`
      : ""
  }`;
}
