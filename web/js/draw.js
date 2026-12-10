// The pieces every page draws, as HTML strings: icons, state glyphs, logos,
// tooltips, the strip of results, rows, sections, sparklines, charts by the
// hour as bars or areas, and shares. Every value from the snapshot is escaped
// here or by t().

import { AREAS, factColumn, narrow, RECENT, STATES, thingAddress, VIEWS, WHATS } from "./page.js";
import { PAGES, to } from "./pages.js";
import { clock, code, compact, day, esc, list, ms, number, say, sayCode, span, t, weekday, when } from "./text.js";

// 16 px strokes for the pages, figures and events; apps and tools show their
// own logos.
const ICON = {
  check: '<path d="m3 8.5 3.25 3.25L13 4.75"/>',
  eye: '<path d="M1.5 8S3.75 3.5 8 3.5 14.5 8 14.5 8 12.25 12.5 8 12.5 1.5 8 1.5 8Z"/><circle cx="8" cy="8" r="2"/>',
  pulse: '<path d="M1.75 8.5h2.5l1.75-4.5 3.5 8.5 1.75-4h3"/>',
  server:
    '<rect x="2.5" y="2.5" width="11" height="4.5" rx="1.25"/><rect x="2.5" y="9" width="11" height="4.5" rx="1.25"/><path d="M5 4.75h.01M5 11.25h.01"/>',
  network:
    '<circle cx="8" cy="8" r="5.75"/><path d="M2.25 8h11.5M8 2.25c1.8 1.9 1.8 9.6 0 11.5M8 2.25c-1.8 1.9-1.8 9.6 0 11.5"/>',
  storage:
    '<ellipse cx="8" cy="4" rx="5.25" ry="2"/><path d="M2.75 4v8c0 1.1 2.35 2 5.25 2s5.25-.9 5.25-2V4M2.75 8c0 1.1 2.35 2 5.25 2s5.25-.9 5.25-2"/>',
  apps: '<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1.2"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1.2"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1.2"/><rect x="9" y="9" width="4.5" height="4.5" rx="1.2"/>',
  clock: '<circle cx="8" cy="8" r="5.75"/><path d="M8 4.5V8l2.25 1.5"/>',
  shield: '<path d="M8 1.75 3 3.5v3.75c0 3 2 5.4 5 6.5 3-1.1 5-3.5 5-6.5V3.5Z"/>',
  photos:
    '<rect x="2" y="3" width="12" height="10" rx="2"/><circle cx="5.75" cy="6.5" r="1.1"/><path d="m14 10.5-3.25-3.25L4 13"/>',
  film: '<rect x="2.5" y="2.25" width="11" height="11.5" rx="1.75"/><path d="M5.25 2.25v11.5M10.75 2.25v11.5M2.5 6h2.75M2.5 10h2.75M10.75 6h2.75M10.75 10h2.75"/>',
  search: '<circle cx="7" cy="7" r="4.25"/><path d="m10.25 10.25 3.5 3.5"/>',
  archive:
    '<rect x="2" y="2.75" width="12" height="3.5" rx="1"/><path d="M3 6.25v6a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5v-6M6.5 9h3"/>',
  plug: '<path d="M5.5 1.75v3.5M10.5 1.75v3.5M3.75 5.25h8.5v2a4.25 4.25 0 0 1-8.5 0ZM8 11.5v2.75"/>',
  stack: '<path d="m8 1.75 6 3-6 3-6-3ZM2 8l6 3 6-3M2 11.25l6 3 6-3"/>',
  box: '<path d="m8 1.75 5.75 3v6.5L8 14.25l-5.75-3v-6.5ZM2.25 4.75 8 7.75l5.75-3M8 7.75v6.5"/>',
  download: '<path d="M8 2.25v8M4.75 7 8 10.25 11.25 7M2.75 13.25h10.5"/>',
  play: '<path d="M4.75 2.75v10.5L13 8Z" stroke-linejoin="round"/>',
  cloud:
    '<path d="M4.75 12.75h6.75a3 3 0 0 0 .35-5.98 4.25 4.25 0 0 0-8.1 1.03 2.5 2.5 0 0 0 1 4.95Z" stroke-linejoin="round"/>',
  document: '<path d="M4 1.75h5.25l3 3v9.5H4Z" stroke-linejoin="round"/><path d="M9 1.75V5h3.25M6 8.25h4M6 10.75h4"/>',
  refresh: '<path d="M13.25 8a5.25 5.25 0 1 1-1.54-3.71M13.25 2.5v3h-3"/>',
  // The sidebar's fold, and the menu's three dots.
  sidebar: '<rect x="2" y="2.75" width="12" height="10.5" rx="2"/><path d="M6.25 2.75v10.5"/>',
  more: '<path d="M3.5 8h.01M8 8h.01M12.5 8h.01"/>',
  // Rises and falls, and the keys' hints: the arrows, Return and Command.
  close: '<path d="m4 4 8 8M12 4l-8 8"/>',
  up: '<path d="M8 13.25v-10M4.75 6.5 8 3.25l3.25 3.25"/>',
  down: '<path d="M8 2.75v10M4.75 9.5 8 12.75l3.25-3.25"/>',
  enter: '<path d="M12.75 3.5v4.25h-9M6.75 4.75 3.5 7.75l3.25 3"/>',
  command:
    '<path d="M6 6h4v4H6ZM6 6V4.25A1.75 1.75 0 1 0 4.25 6ZM10 6V4.25A1.75 1.75 0 1 1 11.75 6ZM6 10v1.75A1.75 1.75 0 1 1 4.25 10ZM10 10v1.75A1.75 1.75 0 1 0 11.75 10Z"/>',
  out: '<path d="M6 3.25h6.75V10M12.5 3.5 3.5 12.5"/>',
  pr: '<circle cx="4.5" cy="3.75" r="1.75"/><circle cx="4.5" cy="12.25" r="1.75"/><circle cx="11.5" cy="12.25" r="1.75"/><path d="M4.5 5.5v5M11.5 10.5V6.25a2 2 0 0 0-2-2H7.5M9 2.75 7.5 4.25 9 5.75"/>',
  chevron: '<path d="m6 3.5 4.5 4.5L6 12.5"/>',
  pin: '<path d="M9.5 2.25 13.75 6.5 11.5 7.5 10.5 10.5 5.5 5.5 8.5 4.5ZM5.75 10.25 2.5 13.5"/>',
  caret: '<path d="m4.5 6.5 3.5 3.5 3.5-3.5"/>',
  // The footer's looks, and its languages.
  monitor: '<rect x="2" y="2.75" width="12" height="8.25" rx="1.5"/><path d="M5.5 13.5h5M8 11v2.5"/>',
  sun: '<circle cx="8" cy="8" r="2.75"/><path d="M8 1.5v1.25M8 13.25v1.25M1.5 8h1.25M13.25 8h1.25M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9"/>',
  moon: '<path d="M13.5 9.6A5.75 5.75 0 0 1 6.4 2.5a5.75 5.75 0 1 0 7.1 7.1Z"/>',
  language:
    '<path d="M1.75 3.75h6.5M5 2.25v1.5M6.75 3.75c-.4 2.9-2.2 5-4.75 6M3.25 6c.75 1.6 2 2.85 3.75 3.6"/><path d="m8 14 2.75-6.5L13.5 14M8.9 12h3.7"/>',
};

/**
 * A change in a count, such as "+53 this week", drawn as the design's change:
 * an arrow up and the number in a pill, the rest of the words beside it.
 * ponytail: only rises, since no source words a fall with a sign yet; add the
 * fall's arrow when one does.
 */
export const rise = (html) => html.replace(/\+(\d[\d.,]*)/g, (_, n) => `<span class="change">${svg("up")}${n}</span>`);

/** A key's hint, such as the arrows or Return, drawn; a letter is typed, and several make one chord. The key's word is beside it. */
export const key = (...names) => `<kbd>${names.map((n) => (ICON[n] ? svg(n) : n)).join("")}</kbd>`;

/** One of the page's icons by name; an unknown name draws the pulse. */
export const svg = (name, cls = "ic") =>
  `<svg class="${cls}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name] || ICON.pulse}</svg>`;

// How faint each of the mark's nine squares is, from the near corner, in ink,
// to the far one.
const FADE = [1, 0.66, 0.42, 0.66, 0.42, 0.26, 0.42, 0.26, 0.16];
const LIT = { down: "down", degraded: "between", failing: "between" };

/**
 * The mark (docs/design/README.md section 7): nine squares fading from ink
 * towards one corner, which is lit in the homelab's state's colour while it
 * is down or degraded. It is the page's sign, the name beside it is said by
 * its link, so a screen reader is told nothing of the squares.
 */
export const MARK = (state) => {
  const lit = LIT[state];
  const squares = FADE.map((o, i) => {
    const fill = i === 8 && lit ? `var(--o-${lit})` : `currentColor" opacity="${o}`;
    return `<rect x="${(i % 3) * 5}" y="${Math.floor(i / 3) * 5}" width="3" height="3" rx=".5" fill="${fill}"/>`;
  });
  return `<svg class="mark" viewBox="0 0 13 13" aria-hidden="true">${squares.join("")}</svg>`;
};

/**
 * The tab's icon, as an address: the same mark as icon.svg, with its far
 * corner lit in the homelab's state's colour, so that a tab among many shows
 * a problem. An icon is drawn without the page's stylesheet, so the colours
 * are written out, as tokens.css has them.
 */
export const tabIcon = (state) => {
  const lit = { down: ["#dc5408", "#fa681d"], degraded: ["#a87800", "#f2c03c"], failing: ["#a87800", "#f2c03c"] }[
    state
  ];
  const squares = FADE.map((o, i) => {
    const corner = i === 8 && lit;
    return `<rect class="${corner ? "l" : "m"}" x="${200 + (i % 3) * 215}" y="${200 + Math.floor(i / 3) * 215}" width="129" height="129" rx="21" opacity="${corner ? 1 : o}"/>`;
  });
  const colour = lit ? `.l{fill:${lit[1]}}@media (prefers-color-scheme:light){.l{fill:${lit[0]}}}` : "";
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 960"><style>.c{fill:#161616}.m{fill:#f9fbff}${colour}@media (prefers-color-scheme:light){.c{fill:#f9fbff}.m{fill:#161616}}</style><rect class="c" width="960" height="960" rx="200"/>${squares.join("")}</svg>`,
  )}`;
};

// The state icons, one set of line icons on a 16 px grid, stroked with
// currentColor so that forced colours keep them. A failing check and a
// degraded area share the "!" in a circle: each works, but not wholly. Down
// alone is filled, an octagon with its "!" cut out, and a "!" says something
// is wrong while its outline says how.
const BANG = '<path d="M8 4.75v4M8 11.25h.01"/>';
const TICK = '<path d="m5.25 8.25 1.9 1.9 3.6-4"/>';
const STATE_ICON = {
  up: `<circle cx="8" cy="8" r="6.25"/>${TICK}`,
  failing: `<circle cx="8" cy="8" r="6.25"/>${BANG}`,
  down: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M5.31 1.5h5.38L14.5 5.31v5.38l-3.81 3.81H5.31L1.5 10.69V5.31ZM7.25 5.25v3.25a.75.75 0 0 0 1.5 0V5.25a.75.75 0 0 0-1.5 0ZM8 10.4a.85.85 0 1 0 0 1.7.85.85 0 0 0 0-1.7Z"/>',
  unknown:
    '<circle cx="8" cy="8" r="6.25"/><path d="M6.25 6.4a1.8 1.8 0 1 1 2.6 1.6c-.5.3-.85.65-.85 1.25M8 11.25h.01"/>',
  notice: '<path d="M8 2.25 14.25 13H1.75Z"/><path d="M8 6.5v3M8 11.25h.01"/>',
  chore: `<rect x="2" y="2" width="12" height="12" rx="3.5"/>${TICK}`,
  new: '<path d="M8 1.75c.4 3.3 1.95 4.85 5.25 6.25-3.3 1.4-4.85 2.95-5.25 6.25-.4-3.3-1.95-4.85-5.25-6.25C6.05 6.6 7.6 5.05 8 1.75Z"/>',
};
STATE_ICON.degraded = STATE_ICON.failing;
// Chores in the sidebar and as a page's icon are the chore state's: a check in a rounded square.
ICON.chore = STATE_ICON.chore;

/** Each state's tone. A notice is yellow as a failure is; a chore is ink, as doing is. */
export const TONE = {
  up: "green",
  degraded: "orange",
  failing: "orange",
  down: "red",
  unknown: "gray",
  notice: "orange",
  chore: "ink",
  new: "blue",
};

/**
 * A state's icon, in its tone, at 16 px where it leads a row on its own and
 * 12 beside a word, a logo or in the sidebar. Where no word beside it says
 * the state, it is spoken; beside its word it is hidden.
 */
export const stateIcon = (state, spoken = false, size = 16) =>
  `<svg class="si${size === 12 ? " s12" : ""} tone-${TONE[state]}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STATE_ICON[state]}</svg>${
    spoken ? `<span class="spoken">${word(state)}</span>` : ""
  }`;

/** A state's word. */
export const word = (state) => t(`state.${state}`);

/**
 * The colours of a result that passed and one that failed, from the tokens,
 * so that they change with the page's light or dark look, as every colour
 * here does.
 */
export const GREEN = "var(--o-up)";
export const RED = "var(--o-down)";

/**
 * What a figure or a chart counts by the hour is a quiet grey, the part
 * within it, such as the blocked lookups, a brighter one (the design's one
 * series). Colour means a state, never an area.
 */
export const HOURS = "var(--o-series-whole)";

/** A sparkline's line: ink, thin, with ember only where a result failed. */
export const INK = "var(--o-ink-3)";
const PART = "var(--o-series-part)";

/** The colours that tell apart the parts of one thing, in order; past them, grey. */
export const SERIES = ["var(--o-series-1)", "var(--o-series-2)", "var(--o-series-3)"];

/**
 * What a bar of shares is told apart by: greys, from the most to the least
 * ink, so that a well homelab shows almost no colour. A share with a tone
 * takes the tone's colour instead.
 */
const SHARES = ["var(--o-seq-6)", "var(--o-seq-4)", "var(--o-seq-2)"];

/** A tone's colour, for what a tooltip or a share says about a state. */
export const TONE_COLOUR = {
  green: "var(--o-up)",
  orange: "var(--o-between)",
  red: "var(--o-down)",
  gray: "var(--o-unknown)",
  blue: "var(--o-new)",
};

/**
 * A share's colour: its tone, which means something, or else its slot's,
 * from where its figure starts in the greys. The parts folded into
 * "others", and any past the three, are the last grey.
 */
export const shareColour = (s, i, start = 0) =>
  s.tone
    ? TONE_COLOUR[s.tone]
    : s.others
      ? "var(--o-series-other)"
      : (SHARES[(s.slot ?? i) + start] ?? "var(--o-series-other)");

/** An icon's address: a URL as given, or a file the server has in icons/. */
const iconSrc = (icon) => (/^(https?:)?\/\//.test(icon) ? icon : to(`icons/${icon}`));

/** An app's or a tool's logo on its tile; size is xs, sm, md or lg. */
export const badge = (s, size = "md") =>
  `<span class="app-icon ${size}">${
    s.icon ? `<img src="${esc(iconSrc(s.icon))}" alt="" decoding="async">` : svg("apps")
  }</span>`;

/**
 * A meter's tone. It stays grey however full, since Overlook draws no line of
 * its own for too full; it is orange or red only where a source says so.
 */
const meterTone = (m) => (m.tone === "orange" || m.tone === "red" ? m.tone : "ink");

/** A bar of ticks for how full something is, in its meter's tone. */
export function meter(used, total, tone) {
  return `<span class="meter tone-${meterTone({ used, total, tone })}"><span style="width:${Math.min(100, (100 * used) / total).toFixed(1)}%"></span></span>`;
}

/**
 * A tooltip, for a data-tip attribute, from HTML: a title, rows of a colour,
 * a label and a value, then a line.
 */
export function tip(title, rows = [], note = "") {
  const lines = rows
    .map(
      ([c, label, value]) =>
        `<span class="tr"><i style="--c:${c || "transparent"}"></i><span>${label}</span><span>${value ?? ""}</span></span>`,
    )
    .join("");
  return esc(`<b>${title}</b>${lines}${note ? `<p>${note}</p>` : ""}`);
}

/**
 * The last RECENT results as ticks, oldest first: a short green one for a
 * result that passed, a tall red one for one that failed, so that they
 * differ by more than colour, or an empty one where there's no result yet.
 * A result may bring its own tooltip. What they say in words, lately, is
 * spoken, and shown when the keyboard reaches the row.
 */
export function strip(recent, lately = null) {
  const pad = Array(Math.max(0, RECENT - recent.length)).fill(null);
  const ticks = [...pad, ...recent.slice(-RECENT)].map((r) => {
    if (!r) return "<i></i>";
    const label = t(r.ok ? "result.passed" : "result.failed");
    const tp = r.tip || tip(clock(r.at), [[r.ok ? GREEN : RED, label, ms(r.ms)]], esc(r.why || ""));
    // An area's moment shows the share of its checks that failed then.
    const part = !r.ok && r.bad < 1 ? ` part" style="--bad:${r.bad.toFixed(3)}` : "";
    return `<i class="${r.ok ? "ok" : "bad"}${part}" data-tip="${tp}"></i>`;
  });
  const said = lately ? `<span class="spoken">${say(lately)}</span>` : "";
  return `<span class="strip">${said}${ticks.join("")}</span>`;
}

/**
 * The rows of an area's checks, each linking to its page in its engine: under
 * its name, what its state doesn't say, then, while it fails, why.
 */
export function checkRows(checks) {
  return checks
    .map((c) => {
      const detail = [c.health && say(c.health), c.failing && esc(c.why || "")].filter(Boolean).join(" · ");
      return `<a class="check" href="${esc(c.url)}" target="_blank" rel="noopener">
      ${stateIcon(c.state, true)}
      <span class="copy"><span class="title">${esc(c.name)}${by(c)}</span>${detail ? `<span class="detail">${detail}</span>` : ""}</span>
      ${strip(c.recent, c.lately)}<span class="value">${c.failing ? "" : ms(c.ms)}</span></a>`;
    })
    .join("");
}

/** A figure's meter: its label, its bar, and how full it is. */
export const figureMeter = (m) =>
  `<span class="figure-meter"><span>${m.label ? say(m.label) : ""}</span>${meter(m.used, m.total, m.tone)}<span>${t("percent", { n: Math.round((100 * m.used) / m.total) })}</span></span>`;

/**
 * The kind of thing each section lists, by its title's key, as the icon its
 * rows lead with. A section of a kind not here has its rows lead with their
 * names, and its source's logo in its head says whose it is.
 */
const KIND = {
  "immich.photos": "photos",
  "store.section": "storage",
  "backuprun.section": "archive",
  "pbs.backups": "archive",
  "syncthing.folders": "refresh",
  "syncthing.devices": "server",
  "section.hosts": "server",
  "proxmox.guests": "stack",
  "docker.containers": "box",
  "portainer.environments": "stack",
  "radarr.films": "film",
  "radarr.coming": "film",
  "sonarr.shows": "play",
  "sonarr.coming": "play",
  "prowlarr.indexers": "search",
  "qbittorrent.torrents": "download",
  "mediaserver.section": "play",
  "paperless.documents": "document",
  "nextcloud.files": "cloud",
  "nut.ups": "plug",
  "unifi.internet": "network",
  "unifi.devices": "network",
  "npm.domains": "network",
  "npm.streams": "network",
  "traefik.routing": "network",
  "section.certificates": "shield",
  "resolver.section": "shield",
  "resolver.top_clients": "network",
  "resolver.top_domains": "network",
  "resolver.top_blocked": "shield",
};

/** The state a row's tone stands for, so that its value has an icon too. */
const OF_TONE = { green: "up", orange: "failing", red: "down", gray: "unknown", blue: "new" };

/**
 * A section of the snapshot, as the design's section: its source's logo, its
 * title and its source in its head, then its rows, each a title (and a line
 * under it) and its value, which leads with its state's icon where the row has
 * a tone. With a meter, the meter runs under both and the line goes under the
 * meter, so every row's bar has the same edges. It carries its place among
 * the page's sections, i, so a page in one column can keep their order.
 */
export function section(s, i) {
  // Past twelve rows, a section shows those with a tone that says something
  // is wrong, a nearly full disk's meter too, then its first rows up to
  // twelve; the rest wait behind "Show N more", in their order.
  const wrong = (r) =>
    ["red", "orange", "gray"].includes(r.tone) || (r.meter && ["red", "orange"].includes(meterTone(r.meter)));
  const kept = new Set(s.rows.length > LONG ? s.rows.filter(wrong) : s.rows);
  for (const r of s.rows) if (kept.size < LONG) kept.add(r);
  const order = [...s.rows.filter((r) => kept.has(r)), ...s.rows.filter((r) => !kept.has(r))];
  const kind = KIND[s.title.key];
  const lead = kind ? `<span class="kind">${svg(kind)}</span>` : "";
  const rows = order.map((r) => {
    const title = `<span class="title">${say(r.title)}</span>`;
    const state = OF_TONE[r.tone] ? stateIcon(OF_TONE[r.tone], false, 12) : "";
    const value = r.value
      ? r.tone
        ? `<span class="state tone-${r.tone}">${state}${say(r.value)}</span>`
        : say(r.value)
      : "";
    const detail = r.detail ? say(r.detail) : "";
    if (r.meter) {
      return `<div class="row">${lead}<span class="copy">${title}</span><span class="value">${value}</span>${meter(r.meter.used, r.meter.total, r.meter.tone)}${detail ? `<span class="detail under">${detail}</span>` : ""}</div>`;
    }
    // Several meters, such as a host's processor and memory, sit side by side
    // under the row, each with its label.
    const meters = r.meters?.length ? `<span class="meters under">${r.meters.map(figureMeter).join("")}</span>` : "";
    return `<div class="row">${lead}<span class="copy">${title}${detail ? `<span class="detail">${detail}</span>` : ""}</span><span class="value">${value}</span>${meters}</div>`;
  });
  return `<section class="lst${kind ? " kinds" : ""}" style="--i:${i}"><header class="lst-head">${badge(s, "lg")}<div><h2>${say(s.title)}</h2><p>${esc(s.source ?? "")}</p></div></header>${more(rows, kept.size)}</section>`;
}

/** How many rows a list draws before "N more" and "Show all". */
export const LIMIT = 200;

/**
 * The design's table: a head of buttons that sort, rows under it, and, past
 * LIMIT rows, "N more" with "Show all". columns are { id, label, num } with
 * a message key for each label; a row is { id, cells } with each column's
 * cell, already drawn. view is { sort, desc, all }; unsorted, a list is in
 * the order it opens in, by state. caption is what the list is, with its
 * count, which the table says aloud with how it is sorted.
 */
export function table(columns, rows, view, caption) {
  const sort = view.sort ?? "state";
  const sorted = columns.find((c) => c.id === sort);
  const way = t(view.desc ? "list.descending" : "list.ascending");
  const head = columns
    .map((c) => {
      const on = c.id === sort;
      if (c.plain) return `<th scope="col" class="c-${c.id}">${t(c.label)}</th>`;
      return `<th scope="col" class="c-${c.id}${c.num ? " num" : ""}"${on ? ` aria-sort="${view.desc ? "descending" : "ascending"}"` : ""}><button type="button" data-sort="${c.id}">${t(c.label)}${on ? svg(view.desc ? "down" : "up", "ic arrow") : ""}</button></th>`;
    })
    .join("");
  const shown = view.all ? rows : rows.slice(0, LIMIT);
  const body = shown
    .map(
      (r) =>
        `<tr tabindex="-1" data-id="${esc(r.id)}">${columns.map((c) => `<td class="c-${c.id}${c.num ? " num" : ""}">${r.cells[c.id] ?? ""}</td>`).join("")}</tr>`,
    )
    .join("");
  const rest = rows.length - shown.length;
  return `<div class="tbl"><table><caption class="spoken">${esc(t("list.caption", { list: caption, column: t(sorted.label), way }))}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${
    rest > 0
      ? `<div class="more-rows"><span>${t("list.more", { n: rest })}</span><button type="button" class="action" data-all>${t("list.show_all")}</button></div>`
      : ""
  }`;
}

/**
 * The bar above a table: the search field, a chip for each column worth
 * filtering by, with a menu of its values and their counts, the count of rows
 * shown, and Clear while anything is set. chips are { id, label, options:
 * [[value, said, count]] }; the view's value for a chip is under its id.
 */
export function listBar({ label, chips, view, shown, total }) {
  const set = chips.some((c) => view[c.id]) || view.q;
  const chip = (c) => {
    const options = c.options
      .map(([v, said, n]) => `<option value="${esc(v)}"${view[c.id] === v ? " selected" : ""}>${said} (${n})</option>`)
      .join("");
    return `<label class="chip${view[c.id] ? " set" : ""}"><span>${t(c.label)}</span><select data-filter="${c.id}"><option value="">${t("list.any")}</option>${options}</select>${svg("caret", "ic caret")}</label>`;
  };
  return `<div class="list-bar"><label class="search">${svg("search")}<input type="search" data-search value="${esc(view.q ?? "")}" placeholder="${esc(t("list.search", { list: label }))}" aria-label="${esc(t("list.search", { list: label }))}" autocomplete="off"></label><span class="chips">${chips.map(chip).join("")}</span><span class="list-count">${t("list.count", { shown, total })}</span>${set ? `<button type="button" class="link" data-clear>${t("list.clear")}</button>` : ""}</div>`;
}

/**
 * A list's fixed views above it (the design's saved views): a switch of "All"
 * and each view with how many of the rows it shows, the one in force pressed.
 * Past four they are a filter chip instead, as the list bar's. views are
 * page.js's VIEWS of the list; none gives nothing.
 */
export function viewsBar({ views, rows, view }) {
  if (!views.length) return "";
  const on = view.view ?? "";
  const label = esc(t("views.label"));
  const count = (v) => rows.filter(v.is).length;
  if (views.length > 4) {
    const options = views
      .map((v) => `<option value="${v.id}"${on === v.id ? " selected" : ""}>${t(v.words)} (${count(v)})</option>`)
      .join("");
    return `<div class="views"><label class="chip${on ? " set" : ""}"><span>${label}</span><select data-view-select><option value="">${t("list.any")}</option>${options}</select>${svg("caret", "ic caret")}</label></div>`;
  }
  const choice = (id, name, n) =>
    `<button type="button" data-view="${id}" aria-pressed="${on === id}">${name} <span class="count">${n}</span></button>`;
  return `<div class="views"><div class="switch" role="group" aria-label="${label}">${choice("", t("views.all"), rows.length)}${views.map((v) => choice(v.id, `${v.icon ? stateIcon(v.icon, false, 12) : ""}${t(v.words)}`, count(v))).join("")}</div></div>`;
}

/**
 * The Servers area's hosts as the design's list: a head, the list bar, the
 * table and a line a screen reader is told when the list changes. bar and
 * body are apart, so that typing in the search field redraws the rows and
 * not the field. Where only one source reads hosts, its column is left out,
 * as is a meter no host has.
 */
export function hostsTable(all, view) {
  const sources = [...new Set(all.rows.map((r) => r.source))];
  const has = (k) => all.rows.some((r) => r[k] !== null);
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.host" },
    sources.length > 1 && { id: "source", label: "col.source" },
    { id: "up", label: "col.up", num: true },
    has("cpu") && { id: "cpu", label: "col.cpu", num: true },
    has("ram") && { id: "ram", label: "col.ram", num: true },
    has("disk") && { id: "disk", label: "col.disk", num: true },
  ].filter(Boolean);
  // An address can name a column this list doesn't have.
  if (view.sort && !columns.some((c) => c.id === view.sort)) view = { ...view, sort: undefined, desc: false };
  const rows = narrow(all.rows, view);
  const percent = (f) => (f === null ? "" : t("percent", { n: Math.round(100 * f) }));
  const cells = rows.map((r) => ({
    id: `${r.source}/${r.ref}`,
    cells: {
      state: `<span class="state tone-${TONE[r.state]}">${stateIcon(r.state, false, 12)}${word(r.state)}</span>`,
      name: `<a class="name" href="${thingAddress("host", r.source, r.ref)}">${esc(r.name)}</a>${r.detail ? `<span class="detail">${say(r.detail)}</span>` : ""}<span class="detail also">${[esc(r.source), r.up !== null && span(r.up)].filter(Boolean).join(" · ")}</span>${r.tone && r.says ? `<span class="detail">${reading(r)}</span>` : ""}`,
      source: esc(r.source),
      up: r.up === null ? "" : span(r.up),
      cpu: percent(r.cpu),
      ram: percent(r.ram),
      disk: percent(r.disk),
    },
  }));
  const title = t("section.hosts");
  const counted = `${title}, ${t("list.count", { shown: rows.length, total: all.rows.length })}`;
  const count = (key) => {
    const n = new Map();
    for (const r of all.rows) n.set(r[key], (n.get(r[key]) ?? 0) + 1);
    return n;
  };
  const states = count("state");
  const chips = [
    {
      id: "state",
      label: "col.state",
      options: STATES.filter((s) => states.has(s)).map((s) => [s, word(s), states.get(s)]),
    },
    sources.length > 1 && {
      id: "source",
      label: "col.source",
      options: [...count("source")].map(([s, n]) => [s, esc(s), n]),
    },
  ].filter(Boolean);
  const sorted = columns.find((c) => c.id === (view.sort ?? "state"));
  return {
    head: `<span class="ibox">${svg("server")}</span><div><h2 id="hosts-title">${title}</h2><p>${esc(list(sources))}</p></div>`,
    bar: listBar({ label: title, chips, view, shown: rows.length, total: all.rows.length }),
    body: rows.length
      ? table(columns, cells, view, counted)
      : `${table(columns, [], view, counted)}<p class="empty">${t("list.empty")}</p>`,
    said: t("list.caption", {
      list: counted,
      column: t(sorted.label),
      way: t(view.desc ? "list.descending" : "list.ascending"),
    }),
  };
}

// The page each kind of thing is listed on, and what it is called there.
const LISTED = {
  host: ["servers", "section.hosts", "server", "servers"],
  guest: ["servers", "page.guests", "box", "servers"],
  stack: ["servers", "page.stacks", "stack", "servers"],
  resolver: ["network", "section.resolvers", "network", "network"],
  route: ["security", "section.routes", "plug", "security"],
};

/** The address of a thing from any page: the page that lists it, then its own address. */
export const link = (kind, source, name) => `${to(LISTED[kind][0])}${thingAddress(kind, source, name)}`;

/**
 * A close-up, in the design's order: its head, its jump row, its facts, its
 * ties and, for a host, its charts. kind is host, guest or stack, and c what
 * hostCloseup(), guestCloseup() or stackCloseup() says; tool is the tool that
 * opens its source, if the config links one, so that a close-up is never a
 * dead end: its head has a way out to the source, and its ties lead to the
 * other things it is tied to, each a close-up. now is the moment the charts
 * end at, and range the hours they show.
 */
export function closeup(kind, c, tool, now, range) {
  const h = c[kind];
  const eyebrow = (id, key) => `<h3 class="eyebrow" id="cu-${id}">${t(key)}</h3>`;
  const fact = (name, value) => (value ? `<dt>${name}</dt><dd>${value}</dd>` : "");
  // What each kind of thing says of itself. A resolver is its own source, so
  // its source is left out, and says what its source gave instead; a route
  // says where it sends traffic, in code.
  const facts = [
    fact(t("col.state"), stateCell(h.state)),
    ...(kind === "resolver"
      ? c.facts.map((r) =>
          fact(
            say(r.title),
            [r.value && say(r.value), r.detail && `<span class="detail">${say(r.detail)}</span>`]
              .filter(Boolean)
              .join(" "),
          ),
        )
      : []),
    kind === "route" && fact(t("col.sends_to"), code(h.to)),
    kind === "route" && fact(t("col.kind"), h.kind ? say(h.kind) : ""),
    kind !== "resolver" && fact(t("col.source"), esc(h.source)),
    kind === "guest" && fact(t("col.what"), t(`what.${h.what}`)),
    kind === "stack" && fact(t("col.running"), t("stack.running", { running: h.running, n: h.total })),
    (kind === "host" || kind === "guest") && fact(t("col.up"), h.up === null ? "" : span(h.up)),
    kind !== "stack" && fact(t("closeup.details"), h.detail ? (kind === "guest" ? sayCode : say)(h.detail) : ""),
    (kind === "host" || kind === "guest") && fact(t("col.says"), h.says ? reading(h) : ""),
  ]
    .filter(Boolean)
    .join("");
  const meters =
    kind === "host" && h.row.meters?.length
      ? `<div class="meters">${h.row.meters.map(figureMeter).join("")}</div>`
      : "";
  // What is true now: its facts, and what its source says is busiest in it.
  const busiest = c.busiest?.length
    ? c.busiest
        .map(
          (s) =>
            `<h4 class="eyebrow">${say(s.title)}</h4><ul class="tied">${s.rows.map((r) => `<li><span class="title">${say(r.title)}</span>${r.value ? `<span class="detail">${say(r.value)}</span>` : ""}</li>`).join("")}</ul>`,
        )
        .join("")
    : "";
  // The sections are in the design's order, which the owner learns once: Now, Charts, Ties.
  const sections = [
    [
      "now",
      `<section aria-labelledby="cu-now">${eyebrow("now", "closeup.now")}<dl class="facts">${facts}</dl>${meters}${busiest}</section>`,
    ],
  ];
  if (c.charts?.length) {
    // Each chart is the host's own line, of its own source.
    const own = (x) =>
      chart({ ...x, lacking: [], sources: x.sources.filter((y) => y.name === h.source), by: undefined }, range, now);
    sections.push([
      "charts",
      `<section aria-labelledby="cu-charts">${eyebrow("charts", "closeup.charts")}${c.charts.map(own).join("")}</section>`,
    ]);
  }
  const tied = (head, items) => `<h4 class="eyebrow">${t(head)}</h4><ul class="tied">${items.join("")}</ul>`;
  const li = (state, title, detail = "") =>
    `<li><span class="state tone-${TONE[state]}">${stateIcon(state, true, 12)}</span>${title}${detail}</li>`;
  const named = (thing, kindOf) =>
    `<a class="title" href="${link(kindOf, thing.source, thing.ref ?? thing.name)}">${esc(thing.name)}</a>`;
  const guest = (g) => li(g.state, named(g, "guest"), g.says ? `<span class="detail">${say(g.says)}</span>` : "");
  const ties = [];
  if (kind === "host" || kind === "resolver" || kind === "route") {
    if (kind === "host" && c.guests.length) ties.push(tied("closeup.guests", c.guests.map(guest)));
    if (c.others.length)
      ties.push(
        tied(
          kind === "host" ? "closeup.others" : `closeup.others_${kind}s`,
          c.others.map((o) => li(o.state, named(o, kind), `<span class="detail">${esc(o.source)}</span>`)),
        ),
      );
  } else if (kind === "guest") {
    // The host a guest names is a link where the page lists it, and its name
    // where it doesn't.
    if (h.host)
      ties.push(
        tied("col.host", [
          c.host
            ? li(c.host.state, named(c.host, "host"), `<span class="detail">${esc(c.host.source)}</span>`)
            : `<li><span class="title">${esc(h.host)}</span></li>`,
        ]),
      );
    if (c.stack)
      ties.push(
        tied("col.stack", [
          li(
            c.stack.state,
            named(c.stack, "stack"),
            `<span class="detail">${t("stack.running", { running: c.stack.running, n: c.stack.total })}</span>`,
          ),
        ]),
      );
  } else ties.push(tied("closeup.guests", h.guests.map(guest)));
  if (ties.length)
    sections.push([
      "ties",
      `<section aria-labelledby="cu-ties">${eyebrow("ties", "closeup.ties")}${ties.join("")}</section>`,
    ]);
  const [, list, icon, area] = LISTED[kind];
  const logo = h.icon ? `<img src="${esc(iconSrc(h.icon))}" alt="" decoding="async">` : svg(icon);
  return frame({ area, list, h, logo, tool, sections, lone: kind === "resolver" });
}

/**
 * A close-up's frame: its head, with the way back to the list, its name, its
 * state and the way out to its source, then its jump row and its sections,
 * each [id, html]. h is the thing's row, as the lists have it; a thing that is
 * its own source, as a resolver is, says it once, lone.
 */
function frame({ area = null, list, h, logo, tool, sections, lone = false }) {
  const jump = sections
    .map(
      ([id], i) =>
        `<button type="button" data-jump="cu-${id}"${i ? "" : ' aria-current="true"'}>${t(`closeup.${id}`)}</button>`,
    )
    .join("");
  return `<header class="cu-head">
    <div class="cu-top"><p class="trail">${area ? `<span>${t(`area.${area}`)}</span>${svg("chevron")}` : ""}<a href="#" data-close>${t(list)}</a></p><button type="button" class="cu-close" data-close aria-label="${esc(t("closeup.close"))}">${svg("close")}</button></div>
    <div class="cu-title"><span class="cu-logo">${logo}</span><div><h2 id="cu-name" tabindex="-1">${esc(h.name)}</h2><span class="state pill tone-${TONE[h.state]}">${stateIcon(h.state, false, 12)}${word(h.state)}${lone ? "" : ` · ${esc(h.source)}`}</span></div>${tool ? `<a class="action cu-out" href="${esc(tool.url)}" target="_blank" rel="noopener">${t("closeup.open", { source: h.source })}${svg("out")}</a>` : ""}</div>
  </header>
  <nav class="cu-jump" aria-label="${esc(t("closeup.jump"))}">${jump}</nav>
  <div class="cu-body">${sections.map(([, html]) => html).join("")}</div>`;
}

/**
 * An app's close-up, in the design's order: its head, its jump row and its
 * facts. c is what thingCloseup() says. Its way out is the app itself, so that
 * a close-up is never a dead end; an app is its own source, so it says so once.
 */
export function appCloseup(c) {
  const { app } = c;
  const { link, check } = app.row;
  const fact = (name, value) => (value ? `<dt>${name}</dt><dd>${value}</dd>` : "");
  const facts = [
    fact(t("col.state"), stateCell(app.state)),
    fact(t("col.check"), check ? `${esc(check.name)}${by(check)}` : t("apps.no_check")),
    fact(t("col.response"), app.ms === null ? "" : ms(app.ms)),
    fact(t("closeup.details"), link.description ? esc(link.description) : ""),
    fact(t("closeup.address"), code(link.url)),
  ].join("");
  return frame({
    list: "side.apps",
    h: { name: link.name, state: app.state, source: link.name },
    logo: link.icon ? `<img src="${esc(iconSrc(link.icon))}" alt="" decoding="async">` : svg("apps"),
    tool: { url: link.url },
    lone: true,
    sections: [
      [
        "now",
        `<section aria-labelledby="cu-now"><h3 class="eyebrow" id="cu-now">${t("closeup.now")}</h3><dl class="facts">${facts}</dl></section>`,
      ],
    ],
  });
}

// The facts whose values a machine wrote, in code. UniFi's own words are kept
// for a Segment's VLAN and subnet, as the source names them.
const MACHINE_FACTS = new Set(["unifi.fact.address", "unifi.fact.vlan", "unifi.fact.subnet"]);

/** The new icon after a new thing's name, with its word spoken. */
const newMark = () => `<span class="new">${stateIcon("new", true, 12)}</span>`;

/**
 * A client's week online as a grid: a row a day, oldest first, a column an hour
 * of that day, an hour it was online filled. hours are the memory's, oldest
 * first, ending with the hour of now; a cell before the first or after the
 * last is a gap.
 *
 * ponytail: the memory counts whole hours from UTC, so in a zone that is not
 * on the hour a cell is up to half an hour off the clock; shift the hours by
 * the zone's minutes if an owner is in one.
 */
export function presence(hours, now) {
  const end = Math.floor(now / 3600e3) * 3600e3;
  const days = [];
  hours.forEach((on, i) => {
    const at = new Date(end - (hours.length - 1 - i) * 3600e3);
    const key = at.toDateString();
    let row = days.find((d) => d.key === key);
    if (!row) {
      row = { key, at, cells: Array(24).fill(null) };
      days.push(row);
    }
    row.cells[at.getHours()] = on;
  });
  const rows = days.map(
    (d) =>
      `<span class="day">${weekday(d.at)}</span>${d.cells.map((c) => `<i class="${c === null ? "gap" : c ? "hour on" : "hour"}"></i>`).join("")}`,
  );
  const ticks = [0, 6, 12, 18]
    .map((h) => `<span class="at" style="grid-column:${h + 2} / span 6">${clock(new Date(2000, 0, 1, h))}</span>`)
    .join("");
  return `<div class="presence" role="img" aria-label="${esc(t("closeup.presence", { n: hours.filter(Boolean).length, total: hours.length }))}">
    <span></span>${ticks}${rows.join("")}</div>`;
}

// Storage's kinds of thing, and the icon each leads with.
const STORAGE_KINDS = { store: "storage", backup: "archive", backuprun: "archive", folder: "refresh" };
// Security's kinds of thing, by the icon each is drawn with.
const SECURITY_KINDS = { certificate: "shield" };

/** How many of the things tied to a thing its close-up names before "N more". */
const HELD = 12;

/**
 * The facts a client has from Overlook's memory: when it was first and last
 * seen and whether it is new, or, where there is no memory, that there is
 * none, why, and where it looked.
 */
function remembered(h, memory, now) {
  const fact = (name, value) => (value ? `<dt>${name}</dt><dd>${value}</dd>` : "");
  if (h.kind !== "client") return [];
  if (h.seen)
    return [
      fact(t("closeup.first_seen"), when(h.seen.first, now)),
      fact(t("closeup.last_seen"), when(h.seen.last, now)),
      fact(
        t("closeup.standing"),
        h.seen.new ? `${stateIcon("new", false, 12)}${t("closeup.new")}` : t("closeup.known"),
      ),
    ];
  // Nothing says why where the owner never gave Overlook a memory to open.
  if (!memory?.why) return [];
  return [fact(t("closeup.memory"), say(memory.why)), fact(t("closeup.folder"), code(memory.why.args?.path))];
}

/**
 * A thing's close-up, in the frame a host's has: its facts as its source
 * gives them, the things it is tied to, each a close-up of its own, and the
 * things tied to it, by kind. c is what thingCloseup() says; tool is the tool
 * that opens its source, if the config links one.
 */
export function thingView(c, tool, now = Date.now()) {
  const { thing: h } = c;
  const own = h.kind in STORAGE_KINDS;
  const eyebrow = (id, key) => `<h3 class="eyebrow" id="cu-${id}">${t(key)}</h3>`;
  const fact = (name, value) => (value ? `<dt>${name}</dt><dd>${value}</dd>` : "");
  const facts = [
    fact(t("col.state"), stateCell(h.state)),
    fact(t("col.source"), esc(h.source)),
    fact(t("col.up"), h.up === null ? "" : span(h.up)),
    ...remembered(h, c.memory, now),
    ...h.facts.map((f) => fact(t(f.label.key), (MACHINE_FACTS.has(f.label.key) ? sayCode : say)(f.value))),
    // Storage's things say how they are in their value and their detail.
    fact(
      t("closeup.details"),
      // A certificate's issuer is a fact of its own, so its detail says nothing more.
      [own && h.value && say(h.value), h.kind !== "certificate" && h.detail && sayCode(h.detail)]
        .filter(Boolean)
        .join(" · "),
    ),
  ].join("");
  // A store's room is its one meter, which its row draws with no label.
  const bars = h.kind === "store" ? (h.row.meter ? [h.row.meter] : []) : (h.row.meters ?? []);
  const meters = bars.length ? `<div class="meters">${bars.map(figureMeter).join("")}</div>` : "";
  const sections = [
    [
      "now",
      `<section aria-labelledby="cu-now">${eyebrow("now", "closeup.now")}<dl class="facts">${facts}</dl>${meters}</section>`,
    ],
  ];
  // The design's order: Now, Charts, Ties.
  if (h.seen)
    sections.push([
      "charts",
      `<section aria-labelledby="cu-charts">${eyebrow("charts", "closeup.charts")}<h4 class="eyebrow">${t("closeup.online")}</h4>${presence(h.seen.hours, now)}</section>`,
    ]);
  const li = (r, detail) =>
    `<li><span class="state tone-${TONE[r.state]}">${stateIcon(r.state, true, 12)}</span><a class="title" href="${thingAddress(r.kind, r.source, r.id)}">${esc(r.name)}</a>${detail ? `<span class="detail">${detail}</span>` : ""}</li>`;
  const tied = (head, items, rest = 0) =>
    `<h4 class="eyebrow">${head}</h4><ul class="tied">${items.join("")}</ul>${rest > 0 ? `<p class="detail">${t("list.more", { n: rest })}</p>` : ""}`;
  const ties = [
    c.ties.length && `<ul class="tied">${c.ties.map((x) => li(x.row, say(x.role))).join("")}</ul>`,
    ...c.held.map((x) =>
      tied(
        t(`things.${x.kind}`),
        x.rows.slice(0, HELD).map((r) => li(r)),
        x.rows.length - HELD,
      ),
    ),
  ].filter(Boolean);
  if (ties.length)
    sections.push([
      "ties",
      `<section aria-labelledby="cu-ties">${eyebrow("ties", "closeup.ties")}${ties.join("")}</section>`,
    ]);
  const logo = h.icon
    ? `<img src="${esc(iconSrc(h.icon))}" alt="" decoding="async">`
    : svg(STORAGE_KINDS[h.kind] ?? SECURITY_KINDS[h.kind] ?? "network");
  return frame({
    area: own ? "storage" : h.kind in SECURITY_KINDS ? "security" : "network",
    list: `things.${h.kind}`,
    h,
    logo,
    tool,
    sections,
  });
}

/**
 * The design's list tabs, one for each page of the checks, the one in view
 * marked as the current page. A count follows a tab where something waits.
 */
export function listTabs(here, unwatched) {
  return tabBar("checks.tabs", [["checks"], ["checks/unwatched", unwatched]], here);
}

/**
 * The same tabs for the Servers area's three lists, each shown where it has
 * rows or is the one in view, counted by its rows. With one only, none.
 */
export function serverTabs(here, hosts, guests, stacks) {
  const shown = [
    ["servers/hosts", hosts],
    ["servers/guests", guests],
    ["servers/stacks", stacks],
  ].filter(([page, n]) => n || page === here);
  return shown.length > 1 ? tabBar("servers.tabs", shown, here) : "";
}

function tabBar(label, tabs, here) {
  const words = {
    "servers/hosts": "section.hosts",
    "servers/guests": "page.guests",
    "servers/stacks": "page.stacks",
    "checks/unwatched": "page.unwatched",
  };
  const tab = ([page, count]) =>
    `<a href="${to(page)}"${page === here ? ' aria-current="page"' : ""}>${t(words[page] ?? `page.${page}`)}${count ? `<span class="count">${number(count)}</span>` : ""}</a>`;
  return `<nav class="tabs" aria-label="${esc(t(label))}">${tabs.map(tab).join("")}</nav>`;
}

/**
 * A list of a kind of thing, as hostsTable draws one: its head, the list bar
 * and the table, with what a screen reader is told when it changes. rows are
 * those narrowed already and cells theirs, each by column.
 */
function listOf({ id, icon, title, sub, columns, all, rows, cells, chips, view, views = "" }) {
  if (view.sort && !columns.some((c) => c.id === view.sort)) view = { ...view, sort: undefined, desc: false };
  const counted = `${title}, ${t("list.count", { shown: rows.length, total: all })}`;
  const sorted = columns.find((c) => c.id === (view.sort ?? "state"));
  const body = cells.map((cs, i) => ({
    id: `${rows[i].source}/${rows[i].ref ?? rows[i].id ?? rows[i].name}`,
    cells: cs,
  }));
  return {
    head: `<span class="ibox">${svg(icon)}</span><div><h2 id="${id}-title">${title}</h2><p>${sub}</p></div>`,
    views,
    bar: listBar({ label: title, chips, view, shown: rows.length, total: all }),
    body: rows.length
      ? table(columns, body, view, counted)
      : `${table(columns, [], view, counted)}<p class="empty">${t("list.empty")}</p>`,
    said: t("list.caption", {
      list: counted,
      column: t(sorted.label),
      way: t(view.desc ? "list.descending" : "list.ascending"),
    }),
  };
}

// How many of the list's rows each value of a fact is on, in the order met.
const counts = (rows, key) => {
  const n = new Map();
  for (const r of rows) n.set(r[key], (n.get(r[key]) ?? 0) + 1);
  return n;
};

/**
 * What a thing's source says of it, such as stopped or offline, in the tone the
 * source gives it. It is the source's reading, never the thing's state, which
 * is its check's (ADR 0018). Nothing where the source says nothing is wrong.
 */
const reading = (r) => `<span${r.tone ? ` class="tone-${r.tone}"` : ""}>${say(r.says)}</span>`;

const stateCell = (state) =>
  `<span class="state tone-${TONE[state]}">${stateIcon(state, false, 12)}${word(state)}</span>`;

/**
 * The Checks screen's list: every check, its results said in words as the
 * strip's ticks are drawn, its area and its check engine. Where one engine
 * gives all the checks, its column and chip are left out.
 */
export function checksTable(all, view) {
  const engines = [...new Set(all.rows.map((r) => r.source))];
  const areas = counts(all.rows, "area");
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.check" },
    { id: "area", label: "col.area" },
    { id: "recent", label: "col.recent" },
    all.rows.some((r) => r.ms !== null) && { id: "ms", label: "col.response", num: true },
    engines.length > 1 && { id: "source", label: "col.engine" },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const areaName = (a) => (a ? t(`area.${a}`) : "");
  const cells = rows.map(({ row: c }) => ({
    state: stateCell(c.state),
    name: `<a class="name" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.name)}${by(c)}</a>${[
      c.health && say(c.health),
      c.failing && esc(c.why || ""),
    ]
      .filter(Boolean)
      .map((d) => `<span class="detail">${d}</span>`)
      .join("")}<span class="detail also">${[areaName(c.area), esc(c.source)].filter(Boolean).join(" · ")}</span>`,
    area: areaName(c.area),
    recent: strip(c.recent, c.lately),
    ms: c.failing ? "" : ms(c.ms),
    source: esc(c.source),
  }));
  const states = counts(all.rows, "state");
  const chips = [
    {
      id: "state",
      label: "col.state",
      options: STATES.filter((s) => states.has(s)).map((s) => [s, word(s), states.get(s)]),
    },
    {
      id: "area",
      label: "col.area",
      options: AREAS.filter((a) => areas.has(a)).map((a) => [a, areaName(a), areas.get(a)]),
    },
    engines.length > 1 && {
      id: "source",
      label: "col.engine",
      options: [...counts(all.rows, "source")].map(([s, n]) => [s, esc(s), n]),
    },
  ].filter((c) => c !== false && c.options.length);
  return listOf({
    id: "list",
    icon: "check",
    title: t("page.checks"),
    sub: esc(list(engines)),
    columns,
    all: all.rows.length,
    rows,
    cells,
    chips,
    view,
  });
}

/**
 * The Apps area's list: each app, its state and how fast its check answered,
 * its name opening its close-up. Where an app is down, nothing else on the
 * row says why: its close-up has its check.
 */
export function appsTable(all, view) {
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.name" },
    all.rows.some((r) => r.ms !== null) && { id: "ms", label: "col.response", num: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const cells = rows.map((r) => ({
    state: stateCell(r.state),
    name: `<a class="name" href="${thingAddress("app", r.source, r.name)}">${esc(r.name)}</a>${r.row.link.description ? `<span class="detail">${esc(r.row.link.description)}</span>` : ""}${r.ms === null ? "" : `<span class="detail also">${ms(r.ms)}</span>`}`,
    ms: ms(r.ms),
  }));
  const states = counts(all.rows, "state");
  const chips = [
    {
      id: "state",
      label: "col.state",
      options: STATES.filter((s) => states.has(s)).map((s) => [s, word(s), states.get(s)]),
    },
  ];
  return listOf({
    id: "hosts",
    icon: "apps",
    title: t("side.apps"),
    sub: t("apps.list_hint"),
    columns,
    all: all.rows.length,
    rows,
    cells,
    chips,
    view,
  });
}

/**
 * The Unwatched screen's list: each app and tool no check watches, its state
 * unknown, with the link that opens it.
 */
export function unwatchedTable(all, view) {
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.name" },
    { id: "source", label: "col.kind" },
  ];
  const rows = narrow(all.rows, view);
  const kind = (k) => t(`kind.${k}`);
  const cells = rows.map(({ row: l, source }) => ({
    state: stateCell("unknown"),
    name: `<a class="name" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)}</a>${l.description ? `<span class="detail">${esc(l.description)}</span>` : ""}<span class="detail also">${kind(source)}</span>`,
    source: kind(source),
  }));
  const kinds = counts(all.rows, "source");
  const chips =
    kinds.size > 1 ? [{ id: "source", label: "col.kind", options: [...kinds].map(([k, n]) => [k, kind(k), n]) }] : [];
  return listOf({
    id: "list",
    icon: "eye",
    title: t("page.unwatched"),
    sub: t("unwatched.hint"),
    columns,
    all: all.rows.length,
    rows,
    cells,
    chips,
    view,
  });
}

/**
 * The tabs of an area's lists, one for each kind of thing it has, with its
 * count, the kind in view marked as current. Each is a link to the area's
 * page with that list, so that it works without a script and the address
 * keeps it.
 */
export function kindTabs(lists, kind) {
  const tab = (l) =>
    `<a href="${to(PAGES.find((p) => p.kind === l.kind).href)}" data-kind="${l.kind}"${l.kind === kind ? ' aria-current="page"' : ""}>${t(`things.${l.kind}`)}<span class="count">${number(l.rows.length)}</span></a>`;
  return `<nav class="tabs" aria-label="${esc(t("list.kinds"))}">${lists.map(tab).join("")}</nav>`;
}

/**
 * One list of an area's things as the design's list, as hostsTable draws the
 * hosts: a state, a name that opens the close-up, then the columns the kind
 * has, the processor, memory and uptime of a device and each fact the source
 * gives. of is { kind, rows } as page() says it.
 */
export function thingsTable(of, view) {
  const { kind, rows: all } = of;
  const sources = [...new Set(all.map((r) => r.source))];
  const has = (k) => all.some((r) => r[k] !== null);
  const facts = [...new Set(all.flatMap((r) => r.facts.map((f) => f.label.key)))];
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.name" },
    sources.length > 1 && { id: "source", label: "col.source" },
    has("up") && { id: "up", label: "col.up", num: true },
    has("cpu") && { id: "cpu", label: "col.cpu", num: true },
    has("ram") && { id: "ram", label: "col.ram", num: true },
    ...facts.map((key) => ({ id: factColumn({ key }), label: key })),
    // What a source says of its backups, runs and folders, in its words.
    kind in STORAGE_KINDS && kind !== "store" && { id: "value", label: "closeup.details", plain: true },
  ].filter(Boolean);
  // A view that needs what a row has only where Overlook has a memory is left out without one.
  const fixed = (VIEWS[kind] ?? []).filter((v) => !v.needs || all.some((r) => r[v.needs]));
  // A list of certificates opens with the one that ends first.
  const sorted = kind === "certificate" && !view.sort ? { ...view, sort: "until" } : view;
  const rows = narrow(all, sorted, fixed);
  // A store that isn't well says why first, as its source words it.
  const said = (r) =>
    [
      kind === "store" && r.tone === "red" && r.value && say(r.value),
      kind !== "certificate" && r.detail && sayCode(r.detail),
    ]
      .filter(Boolean)
      .join(" · ");
  const percent = (f) => (f === null ? "" : t("percent", { n: Math.round(100 * f) }));
  const cells = rows.map((r) => ({
    state: stateCell(r.state),
    name: `<a class="name keep" href="${thingAddress(r.kind, r.source, r.id)}">${esc(r.name)}</a>${r.seen?.new ? newMark() : ""}${said(r) ? `<span class="detail">${said(r)}</span>` : ""}`,
    source: esc(r.source),
    up: r.up === null ? "" : span(r.up),
    cpu: percent(r.cpu),
    ram: percent(r.ram),
    value: [r.value && say(r.value), kind !== "store" && kind !== "certificate" && r.detail && sayCode(r.detail)]
      .filter(Boolean)
      .join(" · "),
    ...Object.fromEntries(r.facts.map((f) => [factColumn(f.label), say(f.value)])),
  }));
  const states = counts(all, "state");
  const chips = [
    {
      id: "state",
      label: "col.state",
      options: STATES.filter((s) => states.has(s)).map((s) => [s, word(s), states.get(s)]),
    },
    sources.length > 1 && {
      id: "source",
      label: "col.source",
      options: [...counts(all, "source")].map(([s, n]) => [s, esc(s), n]),
    },
  ].filter(Boolean);
  return listOf({
    id: "hosts",
    icon: STORAGE_KINDS[kind] ?? SECURITY_KINDS[kind] ?? "network",
    title: t(`things.${kind}`),
    sub: esc(list(sources)),
    columns,
    all: all.length,
    rows,
    cells,
    chips,
    view: sorted,
    views: viewsBar({ views: fixed, rows: all, view }),
  });
}

/**
 * The Servers area's guests as the design's list: each VM, LXC container and
 * Docker container, what it is, the host it runs on, which is a link where
 * the host is listed, and what its source says of it. hosts are the area's
 * host rows, which the links are made from.
 */
export function guestsTable(all, view, hosts) {
  const sources = [...new Set(all.rows.map((r) => r.source))];
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.name" },
    { id: "what", label: "col.what" },
    all.rows.some((r) => r.host) && { id: "host", label: "col.host" },
    sources.length > 1 && { id: "source", label: "col.source" },
    { id: "says", label: "col.says" },
    all.rows.some((r) => r.up !== null) && { id: "up", label: "col.up", num: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view, VIEWS.guest);
  const what = (w) => t(`what.${w}`);
  const host = (r) =>
    !r.host
      ? ""
      : hosts?.some((h) => h.source === r.source && h.ref === r.host)
        ? `<a href="${link("host", r.source, r.host)}">${esc(r.host)}</a>`
        : esc(r.host);
  const cells = rows.map((r) => ({
    state: stateCell(r.state),
    name: `<a class="name" href="${thingAddress("guest", r.source, r.ref)}">${esc(r.name)}</a>${r.detail ? `<span class="detail">${sayCode(r.detail)}</span>` : ""}<span class="detail also">${[what(r.what), esc(r.source), r.host && esc(r.host), r.says && say(r.says)].filter(Boolean).join(" · ")}</span>`,
    what: what(r.what),
    host: host(r),
    source: esc(r.source),
    says: r.says ? say(r.says) : "",
    up: r.up === null ? "" : span(r.up),
  }));
  const states = counts(all.rows, "state");
  const kinds = counts(all.rows, "what");
  const chips = [
    {
      id: "state",
      label: "col.state",
      options: STATES.filter((x) => states.has(x)).map((x) => [x, word(x), states.get(x)]),
    },
    {
      id: "what",
      label: "col.what",
      options: WHATS.filter((w) => kinds.has(w)).map((w) => [w, what(w), kinds.get(w)]),
    },
    sources.length > 1 && {
      id: "source",
      label: "col.source",
      options: [...counts(all.rows, "source")].map(([x, n]) => [x, esc(x), n]),
    },
  ].filter(Boolean);
  return listOf({
    id: "hosts",
    icon: "box",
    title: t("page.guests"),
    sub: esc(list(sources)),
    columns,
    all: all.rows.length,
    rows,
    cells,
    chips,
    view,
    views: viewsBar({ views: VIEWS.guest, rows: all.rows, view }),
  });
}

/**
 * The Servers area's stacks as the design's list: each group of guests
 * started together, how many of them are up and the worst state among them.
 */
export function stacksTable(all, view) {
  const sources = [...new Set(all.rows.map((r) => r.source))];
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.stack" },
    sources.length > 1 && { id: "source", label: "col.source" },
    { id: "running", label: "col.running", num: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const running = (r) => t("stack.running", { running: r.running, n: r.total });
  const cells = rows.map((r) => ({
    state: stateCell(r.state),
    name: `<a class="name" href="${thingAddress("stack", r.source, r.name)}">${esc(r.name)}</a><span class="detail also">${[esc(r.source), running(r)].join(" · ")}</span>`,
    source: esc(r.source),
    running: running(r),
  }));
  const states = counts(all.rows, "state");
  const chips = [
    {
      id: "state",
      label: "col.state",
      options: STATES.filter((x) => states.has(x)).map((x) => [x, word(x), states.get(x)]),
    },
    sources.length > 1 && {
      id: "source",
      label: "col.source",
      options: [...counts(all.rows, "source")].map(([x, n]) => [x, esc(x), n]),
    },
  ].filter(Boolean);
  return listOf({
    id: "hosts",
    icon: "stack",
    title: t("page.stacks"),
    sub: esc(list(sources)),
    columns,
    all: all.rows.length,
    rows,
    cells,
    chips,
    view,
  });
}

/**
 * The Network area's resolvers as the design's list: each one's state, its
 * lookups and the share it blocked, with whether it blocks under its name,
 * and a way into its close-up. Its own name is its source, so there is no
 * column for it.
 */
export function resolversTable(all, view) {
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.resolver" },
    { id: "lookups", label: "col.lookups", num: true },
    { id: "blocked", label: "col.blocked", num: true },
  ];
  const rows = narrow(all.rows, view);
  const cells = rows.map((r) => ({
    state: stateCell(r.state),
    name: `<a class="name" href="${thingAddress("resolver", r.source, r.name, r.product)}">${esc(r.name)}</a>${[
      r.blocking && say(r.blocking),
      r.detail && say(r.detail),
    ]
      .filter(Boolean)
      .map((d) => `<span class="detail">${d}</span>`)
      .join("")}`,
    lookups: r.lookups === null ? "" : number(r.lookups),
    blocked: r.blocked === null ? "" : t("percent", { n: r.blocked }),
  }));
  const states = counts(all.rows, "state");
  const chips = [
    {
      id: "state",
      label: "col.state",
      options: STATES.filter((s) => states.has(s)).map((s) => [s, word(s), states.get(s)]),
    },
  ];
  return listOf({
    id: "resolvers",
    icon: "network",
    title: t("section.resolvers"),
    sub: esc(list(all.rows.map((r) => r.name))),
    columns,
    all: all.rows.length,
    rows,
    cells,
    chips,
    view,
  });
}

/**
 * The Network area's routes as the design's list: each one's state, what it
 * is called and where it sends traffic, and the source where more than one
 * gives routes. A phone's row says where it sends under its name.
 */
export function routesTable(all, view) {
  const sources = [...new Set(all.rows.map((r) => r.source))];
  const columns = [
    { id: "state", label: "col.state" },
    { id: "name", label: "col.route" },
    { id: "to", label: "col.sends_to" },
    sources.length > 1 && { id: "source", label: "col.source" },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const cells = rows.map((r) => ({
    state: stateCell(r.state),
    name: `<a class="name" href="${thingAddress("route", r.source, r.name)}">${r.title.name ? esc(r.name) : say(r.title)}</a>${[
      r.kind && say(r.kind),
      r.detail && say(r.detail),
    ]
      .filter(Boolean)
      .map((d) => `<span class="detail">${d}</span>`)
      .join(
        "",
      )}<span class="detail also">${[code(r.to), sources.length > 1 && esc(r.source)].filter(Boolean).join(" · ")}</span>`,
    to: code(r.to),
    source: esc(r.source),
  }));
  const states = counts(all.rows, "state");
  const chips = [
    {
      id: "state",
      label: "col.state",
      options: STATES.filter((s) => states.has(s)).map((s) => [s, word(s), states.get(s)]),
    },
    sources.length > 1 && {
      id: "source",
      label: "col.source",
      options: [...counts(all.rows, "source")].map(([s, n]) => [s, esc(s), n]),
    },
  ].filter(Boolean);
  return listOf({
    id: "routes",
    icon: "plug",
    title: t("section.routes"),
    sub: esc(list(sources)),
    columns,
    all: all.rows.length,
    rows,
    cells,
    chips,
    view,
  });
}

/** How many rows a section shows before the rest wait behind "Show N more". */
const LONG = 12;

/**
 * Rows, the first keep of them shown and the rest behind "Show N more",
 * which shows them in place.
 */
export const more = (rows, keep) =>
  rows.length <= keep
    ? rows.join("")
    : `${rows.slice(0, keep).join("")}<details class="more"><summary><span>${t("more.show", { n: rows.length - keep })}</span><span>${t("more.fewer")}</span></summary>${rows.slice(keep).join("")}</details>`;

/** The source a part came from, after its title, where the page names it. */
export const by = (p) => (p.by ? `<span class="by"> · ${esc(p.by)}</span>` : "");

/**
 * A tile or a chart added up from some of its kind's sources: from how many,
 * those that answered but gave none of it named in its tooltip. From all of
 * them, nothing.
 */
export const fromSources = (p) =>
  p.lacking.length
    ? `<span data-tip="${tip(esc(list(p.lacking)), [], t("figure.gave_none"))}">${t("figure.of_sources", { n: p.sources.length, total: p.sources.length + p.lacking.length })}</span>`
    : "";

/** A summary's parts: each part's texts one after the other, the parts apart. */
export const summary = (parts) => parts.map((part) => part.map(say).join(" ")).join(" · ");

/**
 * A thin line: values left to right, from zero, its last point a dot in ink.
 * Each point's column brings its tooltip, from tips. A stretch of points
 * that fails (fails[i]), with the points either side of it, is drawn again
 * in ember: the one place a sparkline has colour.
 */
export function sparkline(values, color, tips = [], fails = []) {
  const v = values.map((x) => (Number.isFinite(x) ? x : 0));
  const n = v.length;
  if (n < 2) return "";
  const max = Math.max(...v) || 1;
  const step = 100 / (n - 1);
  const pts = v.map((y, i) => `${(step * i).toFixed(1)} ${(27 - (24 * y) / max).toFixed(1)}`);
  const down = [];
  for (let i = 0; i < n; i++) {
    if (!fails[i]) continue;
    let j = i;
    while (fails[j + 1]) j++;
    down.push(`<path class="line down" d="M${pts.slice(Math.max(0, i - 1), Math.min(n, j + 2)).join(" L")}"/>`);
    i = j;
  }
  const dot = `<path class="dot" d="M100 ${(27 - (24 * v[n - 1]) / max).toFixed(1)}h0"/>`;
  const hits = tips
    .map((tp, i) => {
      const x0 = Math.max(0, (i - 0.5) * step);
      const x1 = Math.min(100, (i + 0.5) * step);
      return `<rect class="hit" x="${x0.toFixed(2)}" y="0" width="${(x1 - x0).toFixed(2)}" height="28" data-tip="${tp}"/>`;
    })
    .join("");
  return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><path class="line" d="M${pts.join(" L")}" pathLength="1" style="stroke:${color}"/>${down.join("")}${dot}${hits}</svg>`;
}

/** The start of each of the last n hours, the last one this hour. */
export function hourStart(i, n, now) {
  const d = new Date(now);
  d.setMinutes(0, 0, 0);
  return new Date(+d - (n - 1 - i) * 3600e3);
}

// The top of a chart's scale: the least of 1, 2, 2.5 or 5 times a power of
// ten that holds v.
function niceMax(v) {
  if (!(v > 0)) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((f) => f * step).find((x) => x >= v);
}

// A number on a chart's scale, short once it's long: "5,000", "250K".
const scaleNumber = (v) => (v >= 1e5 ? compact(v) : number(v));

/** The colours of a chart's series: the whole, then each part within it. */
export const seriesColours = (n) => [HOURS, PART, GREEN, RED].slice(0, n);

/**
 * An hour's tooltip: when it was, each series' count, a part's with its
 * share of the whole, then each source's own whole where several add up.
 */
export function hourTip(series, colours, i, from, { long = false, last = false, sources = [] } = {}) {
  const whole = series[0].hours[i];
  const rows = series.map((s, k) => {
    const v = s.hours[i];
    const share = k ? ` · ${t("percent", { n: whole ? Math.round((100 * v) / whole) : 0 })}` : "";
    return [colours[k], say(s.label), `${number(v)}${share}`];
  });
  for (const s of sources) rows.push(["", esc(s.name), number(s.hours[i])]);
  return tip(hourTitle(from, long), rows, last ? t("chart.so_far") : "");
}

// An hour's tooltip title: "14:00 – 15:00", after its day over a long chart.
const hourTitle = (from, long) => `${long ? `${day(from)}, ` : ""}${clock(from)} – ${clock(+from + 3600e3)}`;

/** A chart's series by colour, in a row. */
export const legend = (series, colours) =>
  `<span class="legend">${series.map((s, k) => `<span><i style="--c:${colours[k]}"></i>${say(s.label)}</span>`).join("")}</span>`;

// Where a chart's scale lines go: the bottom, its quarters or halves, the top.
const gridOf = (max, steps) => Array.from({ length: steps + 1 }, (_, k) => (max * k) / steps);

// A line's last point, a dot with its value beside it in the margin, clear of
// the line. at is how far up the plot it sits, in per cent.
const ending = (text, at, n) =>
  `<span class="end" style="bottom:${at.toFixed(2)}%;--x:${((100 * (n - 0.5)) / n).toFixed(2)}%"><i></i><b>${text}</b></span>`;

// The scale's lines and numbers, but for any number that would sit under the end label.
const scales = (marks, end) =>
  marks
    .map(
      ([at, text]) =>
        `<i class="line" style="bottom:${at.toFixed(2)}%"></i>${end != null && Math.abs(at - end) < 9 ? "" : `<span class="scale" style="bottom:${at.toFixed(2)}%">${text}</span>`}`,
    )
    .join("");

// A chart by the hour is drawn for the eye: its scale, its hours and its
// tooltips say nothing to a screen reader, which hears what the figure or the
// tile's line above it says of the hours instead.

/**
 * The last day by the hour as bars, oldest first, ending with this hour, in
 * the colours its legend has: the whole of each, and each part within it
 * from its foot. Each bar brings its tooltip. Every sixth hour under them,
 * and the scale beside.
 */
export function bars(series, colours, now) {
  const n = series[0].hours.length;
  if (n < 2) return "";
  const max = niceMax(Math.max(...series[0].hours));
  const pct = (v) => `${((100 * v) / max).toFixed(2)}%`;
  const cols = series[0].hours.map((v, i) => {
    const tp = hourTip(series, colours, i, hourStart(i, n, now), { last: i === n - 1 });
    const parts = series
      .slice(1)
      .map((s, k) => `<i style="height:${pct(s.hours[i])};--c:${colours[k + 1]}"></i>`)
      .join("");
    const top = i === n - 1 ? `<b class="top" style="bottom:${pct(v)}">${scaleNumber(v)}</b>` : "";
    return `<span class="hour" style="--i:${i}" data-tip="${tp}">${top}<i class="whole" style="height:${pct(v)};--c:${HOURS}"></i>${parts}</span>`;
  });
  const { marks } = hourAxis(n, now);
  const grid = scales(
    gridOf(max, 2).map((v) => [(100 * v) / max, scaleNumber(v)]),
    null,
  );
  return `<div class="hour-chart" aria-hidden="true"><div class="plot">${grid}<div class="cols">${cols.join("")}</div></div><div class="axis">${marks.join("")}</div></div>`;
}

/**
 * Many hours as lines, oldest first, ending with this hour, in the colours
 * its legend has: the whole, and each part within it, each a thin line with
 * no fill, the whole ending in a dot with its value. Each hour is a
 * column that lights up under the pointer and brings its tooltip, with each
 * source's own whole when several add up. Over more than two days, the days
 * alternate in shade and are named under their middle; over fewer, every
 * sixth hour is. The scale is beside.
 */
export function areas(series, colours, sources, now) {
  const n = series[0].hours.length;
  if (n < 2) return "";
  const { long, at, bands, marks } = hourAxis(n, now);
  const max = niceMax(Math.max(...series[0].hours));
  const y = (v) => (100 - (100 * v) / max).toFixed(2);
  const line = (h) => h.map((v, i) => `${i ? "L" : "M"}${i + 0.5},${y(v)}`).join("");
  const lines = series
    .map((s, k) => `<path class="stroke" d="${line(s.hours)}" style="stroke:${colours[k]}"/>`)
    .join("");
  const cols = series[0].hours
    .map((_, i) => {
      const tp = hourTip(series, colours, i, at(i), {
        long,
        last: i === n - 1,
        sources: sources.length > 1 ? sources : [],
      });
      return `<g class="col"><rect class="hit" x="${i}" y="0" width="1" height="100" data-tip="${tp}"/><line class="cur" x1="${i + 0.5}" x2="${i + 0.5}" y1="0" y2="100"/></g>`;
    })
    .join("");
  const last = series[0].hours[n - 1];
  const end = (100 * last) / max;
  const grid = scales(
    gridOf(max, 4).map((v) => [(100 * v) / max, scaleNumber(v)]),
    end,
  );
  return `<div class="hour-chart areas${long ? " long" : ""}" aria-hidden="true"><div class="plot">${grid}
    <svg viewBox="0 0 ${n} 100" preserveAspectRatio="none" aria-hidden="true">${bands}<g class="series">${lines}</g>${cols}</svg>${ending(scaleNumber(last), end, n)}
  </div><div class="axis">${marks.join("")}</div></div>`;
}

/**
 * The axis under n hours ending with this one: over more than two days, the
 * days alternate in shade and are named under their middle; over fewer,
 * every sixth hour is.
 */
function hourAxis(n, now) {
  const long = n > 48;
  const at = (i) => hourStart(i, n, now);
  const left = (x) => `${((100 * x) / n).toFixed(2)}%`;
  let bands = "";
  const marks = [];
  if (long) {
    const starts = [0, ...Array.from({ length: n }, (_, i) => i).filter((i) => i && at(i).getHours() === 0)];
    starts.forEach((from, k) => {
      const to = starts[k + 1] ?? n;
      // Every other calendar day is shaded, so a day keeps its shade as the hours go by.
      if (Math.round(new Date(at(from)).setHours(0, 0, 0, 0) / 864e5) % 2) {
        bands += `<rect class="band" x="${from}" y="0" width="${to - from}" height="100"/>`;
      }
      if ((to - from) / n >= 0.08)
        marks.push(`<span style="left:${left((from + to) / 2)}">${weekday(at(from))}</span>`);
    });
  } else {
    for (let i = 0; i < n; i++) {
      if (at(i).getHours() % 6 === 0) marks.push(`<span style="left:${left(i + 0.5)}">${clock(at(i))}</span>`);
    }
  }
  return { long, at, bands, marks };
}

/**
 * The places of the series with the highest mean, at most most of them, in
 * their order: past most, the rest give way.
 */
export function busiest(series, most) {
  if (series.length <= most) return series.map((_, k) => k);
  const mean = (s) => s.hours.reduce((a, v) => a + v, 0) / (s.hours.length || 1);
  return series
    .map((s, k) => [mean(s), k])
    .sort((a, b) => b[0] - a[0])
    .slice(0, most - 1)
    .map(([, k]) => k)
    .sort((a, b) => a - b);
}

/** A line among many that isn't one of the highest: thin and grey. */
const QUIET = "var(--o-ink-ash)";

/**
 * Each level's colour: its slot's, or past three, the highest
 * over the hours theirs and the rest grey, each keeping its place among them.
 */
export function lineColours(series) {
  const kept = new Set(busiest(series, SERIES.length + 1));
  let slot = 0;
  return series.map((_, k) => (kept.has(k) ? SERIES[slot++] : QUIET));
}

/**
 * Levels by the hour as lines from 0 to 100%, oldest first, ending with this
 * hour, in the colours its legend has, such as each host's processor. Each hour is a column that lights up
 * under the pointer, its tooltip every line at that hour, highest first.
 */
export function lines(series, colours, now) {
  const n = series[0].hours.length;
  if (n < 2) return "";
  const { long, at, bands, marks } = hourAxis(n, now);
  const path = (h) => h.map((v, i) => `${i ? "L" : "M"}${i + 0.5},${(100 - v).toFixed(2)}`).join("");
  // The grey ones first, so the coloured ones are drawn over them.
  const order = series
    .map((_, k) => k)
    .sort((a, b) => (colours[a] === QUIET) - (colours[b] === QUIET))
    .reverse();
  const strokes = order
    .map(
      (k) =>
        `<path class="stroke${colours[k] === QUIET ? " quiet" : ""}" d="${path(series[k].hours)}" style="stroke:${colours[k]}"/>`,
    )
    .join("");
  const cols = Array.from({ length: n }, (_, i) => {
    const rows = series
      .map((s, k) => ({ v: s.hours[i], row: [colours[k], say(s.label), t("percent", { n: Math.round(s.hours[i]) })] }))
      .sort((a, b) => b.v - a.v)
      .map((r) => r.row);
    return `<g class="col"><rect class="hit" x="${i}" y="0" width="1" height="100" data-tip="${tip(hourTitle(at(i), long), rows, i === n - 1 ? t("chart.so_far") : "")}"/><line class="cur" x1="${i + 0.5}" x2="${i + 0.5}" y1="0" y2="100"/></g>`;
  }).join("");
  // One line says its last value at its end; several are named by the legend.
  const last = series.length === 1 ? series[0].hours[n - 1] : null;
  const grid = scales(
    [0, 50, 100].map((v) => [v, t("percent", { n: v })]),
    last,
  );
  const end = last == null ? "" : ending(t("percent", { n: Math.round(last) }), last, n);
  return `<div class="hour-chart areas lines${long ? " long" : ""}" aria-hidden="true"><div class="plot">${grid}
    <svg viewBox="0 0 ${n} 100" preserveAspectRatio="none" aria-hidden="true">${bands}<g class="series">${strokes}</g>${cols}</svg>${end}
  </div><div class="axis">${marks.join("")}</div></div>`;
}

/**
 * A chart in a tile, over its last range hours or all it has: its title, the
 * range's sums and busiest hour, or for levels the highest, the switch
 * between the last day and every hour when there are more, the chart, and
 * its legend, in the colours it's drawn in.
 */
export function chart(c, range, now) {
  const all = c.series[0].hours.length;
  const n = Math.min(range, all);
  const cut = (x) => ({ ...x, hours: x.hours.slice(all - n) });
  const series = c.series.map(cut);
  // A count's whole is a line in ink, its parts in the greys of the bars.
  const colours = c.measures ? lineColours(series) : ["var(--o-series-line)", ...seriesColours(series.length).slice(1)];
  const when = (i) => {
    const at = hourStart(i, n, now);
    return `<b>${n > 24 ? `${day(at)}, ` : ""}${clock(at)}</b>`;
  };
  const sum = (hours) => hours.reduce((a, v) => a + v, 0);
  const whole = sum(series[0].hours);
  // Levels say which was highest and when; counts, their sums and the
  // busiest hour.
  const [top, topAt, topOf] = series
    .flatMap((s) => s.hours.map((v, i) => [v, i, s]))
    .reduce((a, b) => (b[0] > a[0] ? b : a));
  const sums = c.measures
    ? [`${t("chart.highest")} <b>${say(topOf.label)} ${t("percent", { n: Math.round(top) })}</b>`, when(topAt)]
    : [
        `${say(series[0].label)} <b>${number(whole)}</b>`,
        ...series
          .slice(1)
          .map(
            (s) =>
              `${say(s.label)} <b>${t("percent", { n: whole ? Math.round((1000 * sum(s.hours)) / whole) / 10 : 0 })}</b>`,
          ),
        `${t("chart.busiest")} ${when(series[0].hours.indexOf(Math.max(...series[0].hours)))}`,
      ];
  if (c.lacking.length) sums.push(fromSources(c));
  const pills =
    all > 24
      ? `<div class="pills">${[24, all]
          .map(
            (h) =>
              `<button type="button" data-hours="${h === all ? "all" : h}" aria-pressed="${h === n}">${h === all ? t("chart.all", { ms: all * 3600e3 }) : t("chart.day")}</button>`,
          )
          .join("")}</div>`
      : "";
  return `<section class="tile chart">
    <div class="chart-head"><div><h2 class="tile-title">${say(c.title)}${by(c)}</h2><div class="detail">${sums.join(" · ")}</div></div>${pills}</div>
    ${c.measures ? lines(series, colours, now) : areas(series, colours, c.sources.map(cut), now)}
    ${legend(series, colours)}</section>`;
}

/**
 * Shares past most folded into one, the smallest first, so that each one
 * kept has a colour of its own. Shares with a tone mean something one by
 * one, such as each guest backed up or not, and are never folded.
 */
export function fold(shares, most = 8) {
  if (shares.length <= most || shares.some((s) => s.tone)) return shares;
  const kept = new Set([...shares].sort((a, b) => b.value - a.value).slice(0, most - 1));
  const rest = shares.filter((s) => !kept.has(s));
  const whole = shares.reduce((sum, s) => sum + s.value, 0);
  const others = {
    label: { key: "shares.others", args: { n: rest.length } },
    value: rest.reduce((sum, s) => sum + s.value, 0),
    others: true,
    rows: rest.map((s) => ({
      title: s.label,
      value: { key: "percent", args: { n: Math.round((100 * s.value) / whole) } },
    })),
  };
  return [...shares.filter((s) => kept.has(s)), others];
}

/**
 * A figure's shares as one bar, each as wide as its share of the whole, in
 * its colour, past eight the smallest folded into one. Its tooltip is its
 * label over its rows, or over its value and share. A wide tile's figures
 * are named under it.
 */
export function shares(f, start = 0) {
  const all = fold(f.shares || []);
  const colours = all.map((s, i) => shareColour(s, i, start));
  const whole = all.reduce((sum, s) => sum + s.value, 0);
  const parts = all.map((s, i) => {
    const c = colours[i];
    const rows = s.rows?.length
      ? s.rows.map((r, k) => [k ? "" : c, say(r.title), r.value ? say(r.value) : ""])
      : [[c, number(s.value), t("percent", { n: Math.round((100 * s.value) / whole) })]];
    return `<i class="${s.tone ? `tone-${s.tone}` : ""}" style="flex:${s.value};--c:${c}" data-tip="${tip(say(s.label) + by(s), rows)}"></i>`;
  });
  const bar = all.length ? `<span class="shares${all.length > 12 ? " many" : ""}">${parts.join("")}</span>` : "";
  // A wide tile names each figure under the bar, in its part's colour, or
  // grey where its part was folded away or it has none.
  const names = f.wide
    ? `<span class="parts">${[f, ...f.also]
        .map((g, slot) => {
          const k = all.findIndex((s) => s.slot === slot);
          return `<span><i style="--c:${k < 0 ? "var(--o-series-other)" : colours[k]}"></i>${also(g)}</span>`;
        })
        .join("")}</span>`
    : "";
  return bar + names;
}

/** A figure that shares a tile, after the first: its number and unit, and its source where the page names it. */
export const also = (f) => `${number(f.value)}${f.unit ? ` ${say(f.unit)}` : ""}${by(f)}`;

/**
 * A chore's row: its mark, what it is, a line under it, and what it waits in
 * at the right, which is the way to do it when the row links there.
 */
export const choreRow = (mark, title, detail, meta, href) => {
  const copy = `${mark}<span class="copy"><span class="title">${title}</span>${detail ? `<span class="detail">${detail}</span>` : ""}</span><span class="meta">${meta}</span>`;
  return href
    ? `<a href="${esc(href)}" target="_blank" rel="noopener" class="chore">${copy}</a>`
    : `<div class="chore">${copy}</div>`;
};
