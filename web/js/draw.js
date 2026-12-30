// The pieces every page draws, as HTML strings: icons, state glyphs, logos,
// tooltips, the strip of results, rows, sections, charts by the
// hour as bars or lines, gauges, and shares. Every value from the snapshot is escaped
// here or by t().

import {
  AREAS,
  checkAddress,
  factColumn,
  MACHINE_FACTS,
  NOT_WELL,
  narrow,
  PINS,
  RECENT,
  STATES,
  thingAddress,
  VIEWS,
  WAITING,
  WHATS,
} from "./page.js";
import { PAGES, to } from "./pages.js";
import {
  ago,
  clock,
  code,
  compact,
  day,
  esc,
  inSentence,
  list,
  ms,
  number,
  rightNow,
  say,
  sayCode,
  sideBySide,
  span,
  speed,
  t,
  today,
  weekday,
  when,
} from "./text.js";

// The page's icons are one sprite, sprite.svg, drawn on a 24 px grid in a
// 1.6 px stroke (docs/design/README.md section 7) and shown at 16 or 12 px.
// An icon's name is the page's own, which adapters also use in what they
// report (Icon in the snapshot); this is the sprite's symbol for each.
const ICON = {
  apps: "apps",
  archive: "backup",
  block: "block",
  bolt: "bolt",
  box: "guest",
  caret: "down",
  check: "checks",
  chevron: "chev",
  chore: "chores",
  clock: "timeline",
  close: "close",
  cloud: "cloud",
  command: "cmd",
  copy: "copy",
  dns: "dns",
  document: "document",
  down: "fall",
  download: "download",
  enter: "enter",
  expand: "expand",
  eye: "eye",
  film: "film",
  gateway: "gateway",
  filter: "filter",
  globe: "globe",
  key: "key",
  laptop: "laptop",
  language: "language",
  monitor: "tv",
  moon: "moon",
  more: "more",
  network: "network",
  out: "arrow",
  photos: "photo",
  people: "people",
  phone: "phone",
  pin: "pin",
  play: "play",
  plus: "plus",
  plug: "sources",
  pr: "pr",
  pulse: "overview",
  refresh: "restart",
  search: "search",
  server: "servers",
  settings: "settings",
  shield: "security",
  sidebar: "fold",
  stack: "stack",
  storage: "storage",
  sun: "sun",
  switch: "switch",
  up: "rise",
  wifi: "wifi",
};

/** Whether a kind of thing is a machine: a host or a guest, which share the facts, ties and charts of one. */
export const isMachine = (kind) => kind === "host" || kind === "guest";

/** The sprite's address, beside the page's other files like icons/. */
const SPRITE = to("sprite.svg");

/**
 * A change in a count, such as "+53 this week", drawn as the design's change:
 * an arrow up and the number in a pill, the rest of the words beside it.
 * ponytail: only rises, since no source words a fall with a sign yet; add the
 * fall's arrow when one does.
 */
export const rise = (html) => html.replace(/\+(\d[\d.,]*)/g, (_, n) => `<span class="change">${svg("up")}${n}</span>`);

/**
 * How a figure stands to yesterday's: which way and by how much in a pill,
 * with "on yesterday" beside it, and beneath, from how many of its sources
 * where not all of them keep yesterday. A change that rounds to none is said as one.
 */
function onYesterday({ share, of, total }) {
  const n = Math.round(100 * share);
  const change = t("percent", { n: Math.abs(n) });
  const pill = n
    ? `<span class="change"><span class="spoken">${t(n < 0 ? "change.down" : "change.up", { change })}</span>${svg(n < 0 ? "down" : "up")}<span aria-hidden="true">${change}</span></span>`
    : change;
  const from = of < total ? ` <span class="from">${t("figure.of_sources", { n: of, total })}</span>` : "";
  return `${pill} ${t("change.yesterday")}${from}`;
}

/** A key's hint, such as the arrows or Return, drawn; a letter is typed, and several make one chord. The key's word is beside it. */
export const key = (...names) => `<kbd>${names.map((n) => (ICON[n] ? svg(n) : n)).join("")}</kbd>`;

/** One of the page's icons by name; an unknown name draws the overview's. */
export const svg = (name, cls = "ic") =>
  `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="${SPRITE}#i-${ICON[name] || ICON.pulse}"/></svg>`;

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

// The state icons are the sprite's, on a 16 px grid like the design's and
// stroked with currentColor so that forced colours keep them. A failing check
// and a degraded area share the "!" in a circle: each works, but not wholly.
// Down alone is filled, an octagon with its "!" cut out, and a "!" says
// something is wrong while its outline says how.
const STATE_ICON = {
  up: "up",
  failing: "failing",
  degraded: "failing",
  down: "down",
  unknown: "unknown",
  notice: "notice",
  chore: "chore",
  new: "new",
};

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
  `<svg class="si${size === 12 ? " s12" : ""} tone-${TONE[state]}" viewBox="0 0 16 16" aria-hidden="true"><use href="${SPRITE}#s-${STATE_ICON[state]}"/></svg>${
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

const PART = "var(--o-series-part)";

/** The colours that tell apart the parts of one thing, in order; past them, grey. */
export const SERIES = ["var(--o-series-1)", "var(--o-series-2)", "var(--o-series-3)"];

/**
 * What a bar of shares is told apart by: greys, from the most to the least
 * ink, so that a well homelab shows almost no colour. A share that is wrong
 * takes its tone's colour instead.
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
 * A share's colour: its slot's grey, or what is wrong with it, orange or red.
 * The parts folded into "others", any past the three, and one its source
 * leaves out, are the last grey. One it counts is ink, not blue, which means
 * new and nothing else.
 */
export function shareColour(s, i) {
  if (s.tone === "orange" || s.tone === "red") return TONE_COLOUR[s.tone];
  if (s.tone) return s.tone === "gray" ? "var(--o-unknown)" : SHARES[0];
  return (!s.others && SHARES[s.slot ?? i]) || "var(--o-series-other)";
}

/** An icon's address: a URL as given, or a file the server has in icons/. */
const iconSrc = (icon) => (/^(https?:)?\/\//.test(icon) ? icon : to(`icons/${icon}`));

/** An app's or a tool's logo on its tile; size is xs, sm, md or xl. */
export const badge = (s, size = "md") =>
  `<span class="app-icon ${size}">${
    s.icon ? `<img src="${esc(iconSrc(s.icon))}" alt="" decoding="async">` : svg("apps")
  }</span>`;

/**
 * A meter's tone. It stays grey however full, since Overlook draws no line of
 * its own for too full. Where its source says something is wrong, whichever
 * word it uses, it is a notice, and so orange; only a check that watches the
 * thing, whose state is given, makes it red, while it is down.
 */
const meterTone = (tone, state) =>
  ({ failing: "orange", down: "red" })[state] ?? (tone === "orange" || tone === "red" ? "orange" : "ink");

/**
 * A bar of ticks for how full something is, n of them, filled to the share in
 * its meter's tone: forty on their own, twenty where they share a line. state
 * is its thing's, where a check may watch it, and hover the words its hover
 * box says.
 */
export function meter({ used, total, tone }, n = 40, state = "", hover = "") {
  const on = Math.round(Math.min(1, used / total) * n);
  return `<span class="meter tone-${meterTone(tone, state)}"${hoverBox(hover && bubble(hover))} style="--n:${n}"><span style="--on:${on}"></span></span>`;
}

/**
 * A store's room in words, for its meter and its gauge alike, so that the two
 * never disagree: how much is used, how much is free and its size, and about
 * when it will be full where the memory forecasts it.
 */
const roomSaid = ({ used, total, fullIn }) =>
  [
    t("store.room_used", {
      n: Math.round(100 * Math.min(1, used / total)),
      free: Math.max(0, total - used),
      size: total,
    }),
    fullIn && t("store.full_in", { n: fullIn }),
  ]
    .filter(Boolean)
    .join(" · ");

/**
 * One share on its own, large: 48 ticks round three quarters of a circle,
 * filled to it, with the share in the middle and its caption, what it is of,
 * under it. name is the thing's, for a screen reader, state its, and hover the
 * words its hover box says.
 */
export function gauge({ used, total, tone }, name, caption, state = "", hover = "") {
  const share = Math.min(1, used / total);
  const percent = t("percent", { n: Math.round(100 * share) });
  const ticks = Array.from({ length: 48 }, (_, i) => {
    const a = ((135 + (i * 270) / 47) * Math.PI) / 180;
    const at = (r, k) => `x${k}="${(90 + r * Math.cos(a)).toFixed(1)}" y${k}="${(82 + r * Math.sin(a)).toFixed(1)}"`;
    return `<line${i < Math.round(48 * share) ? ' class="on"' : ""} ${at(66, 1)} ${at(78, 2)}/>`;
  });
  return `<div class="gauge tone-${meterTone(tone, state)}" role="img"${hoverBox(hover && bubble(hover))} aria-label="${esc(name)}, ${percent}, ${caption}"><svg viewBox="0 0 180 160" aria-hidden="true">${ticks.join("")}</svg><b>${percent.replace(/(\D+)$/, "<small>$1</small>")}</b><span>${caption}</span></div>`;
}

/**
 * A bubble's words: a title, rows of a colour, a label and a value, then a
 * line, as a tooltip and a chart's moment have them.
 */
function bubble(title, rows = [], note = "") {
  const lines = rows
    .map(
      ([c, label, value]) =>
        `<span class="tr"><i style="--c:${c || "transparent"}"></i><span>${label}</span><span>${value ?? ""}</span></span>`,
    )
    .join("");
  return `<b>${title}</b>${lines}${note ? `<p>${note}</p>` : ""}`;
}

/** A bubble as a tooltip, for a data-tip attribute. */
export const tip = (...said) => esc(bubble(...said));

/** The attribute that shows words in the hover box; none for no words. */
const hoverBox = (words) => (words ? ` data-tip="${esc(words)}"` : "");

/**
 * A mark of a chart the keyboard reaches, from the words of its hover box:
 * they show there, and a screen reader hears them as its name. Of a row of
 * them only the newest is a stop, and the arrow keys, Home and End move along
 * the row (shell.js), so that a chart costs the keys one press of Tab.
 */
const keyedAttrs = (words, newest) =>
  ` role="img" tabindex="${newest ? 0 : -1}" aria-label="${words
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/"/g, "&quot;")}"${hoverBox(words)}`;

// How many lines a lane cell's hover box has before it counts the rest.
const TOLD = 8;

/**
 * A lane cell's words, as the Timeline lanes and the headline's last 24 hours
 * say them: when it was, each check that failed in it, and what happened.
 */
export function cellSaid(c) {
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
  return bubble(title, said.slice(0, TOLD), over > 0 ? t("list.more", { n: over }) : "");
}

/**
 * The last RECENT results, a cell each, the newest at the right: grey for one
 * that passed, yellow for one that failed and ember for one its check engine
 * had alerted on, or an empty one where there's no result yet.
 * A result may bring its own tooltip. What they say in words, lately, is
 * spoken, and shown when the keyboard reaches the row.
 */
export function strip(recent, lately = null) {
  const pad = Array(Math.max(0, RECENT - recent.length)).fill(null);
  const ticks = [...pad, ...recent.slice(-RECENT)].map((r) => {
    if (!r) return "<i></i>";
    const kind = r.ok ? "ok" : r.alerted ? "bad alerted" : "bad";
    const colour = r.ok ? GREEN : r.alerted ? RED : TONE_COLOUR.orange;
    const label = t(r.ok ? "result.passed" : "result.failed");
    const tp = r.tip || tip(clock(r.at), [[colour, label, ms(r.ms)]], esc(r.why || ""));
    return `<i class="${kind}" data-tip="${tp}"></i>`;
  });
  const said = lately ? `<span class="spoken">${say(lately)}</span>` : "";
  return `<span class="strip">${said}${ticks.join("")}</span>`;
}

/** The slowest of the checks' highest response times, as the top of the scale their bars share. */
export const slowest = (checks) => niceMax(Math.max(0, ...checks.map((c) => c?.most ?? 0)));

/**
 * A check's response times as a bar from the least to the most of its last
 * results that passed, on a scale up to top, with a tick at the middle one,
 * and the middle again as a number in a slot of its own after the bar, so
 * that a column's numbers end in one line. Its hover names the fastest,
 * middle and slowest. Nothing for a check that gives no times.
 */
export function responses(check, top) {
  const times = check.recent
    .filter((r) => r.ok && Number.isFinite(r.ms))
    .map((r) => r.ms)
    .sort((a, b) => a - b);
  if (!times.length) return "";
  const [low, mid, high] = [times[0], times[times.length >> 1], times.at(-1)];
  // By the square root, so that one slow check doesn't squeeze the rest to ticks.
  const part = (v) => 100 * Math.sqrt(v / top);
  const x = (v) => `${part(v).toFixed(1)}%`;
  const said = tip(t("response.window", { n: RECENT }), [
    ["", t("response.fastest"), ms(low)],
    ["", t("response.middle"), ms(mid)],
    ["", t("response.slowest"), ms(high)],
  ]);
  return `<span class="responses" role="img" aria-label="${t("response.range", { low, mid, high })}" data-tip="${said}"><i style="left:${x(low)};width:${(part(high) - part(low)).toFixed(1)}%"></i><b style="left:${x(mid)}"></b><span>${ms(mid)}</span></span>`;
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

/** A figure's meter: its label and how full it is, over its bar of n ticks. */
export const figureMeter = (m, n = 20) =>
  `<span class="figure-meter"><span>${m.label ? say(m.label) : ""}</span><b>${t("percent", { n: Math.round((100 * m.used) / m.total) })}</b>${meter(m, n)}</span>`;

/**
 * The kind of thing each section lists, by its title's key, as the icon its
 * rows lead with. A section of a kind not here has its rows lead with their
 * names.
 */
const KIND = {
  "immich.photos": "photos",
  "store.section": "storage",
  "backuprun.section": "archive",
  "pbs.backups": "archive",
  "syncthing.folders": "refresh",
  "syncthing.devices": "laptop",
  "section.hosts": "server",
  "proxmox.guests": "box",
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
  "nut.ups": "bolt",
  "unifi.internet": "globe",
  "unifi.devices": "switch",
  "npm.domains": "globe",
  "npm.streams": "globe",
  "traefik.routing": "globe",
  "section.certificates": "key",
  "resolver.section": "dns",
};

/**
 * The state a row's tone stands for, so that its value has an icon too. What
 * a source says is wrong of its own things is a notice at most: only a check
 * says a thing is down. Blue, which a source gives what is under way, has none,
 * since on the page blue is for what is new.
 */
const OF_TONE = { green: "up", orange: "notice", red: "notice", gray: "unknown" };

/** What a source says of its own thing, its tone's icon before it, in yellow at most. */
const toned = (tone, said) =>
  OF_TONE[tone]
    ? `<span class="state tone-${TONE[OF_TONE[tone]]}">${stateIcon(OF_TONE[tone], false, 12)}${said}</span>`
    : said;

/** How many ticks a bar list's bar has. */
const TICKS = 20;

/**
 * A resolver's top list as the design's bar list: each name, a bar of ticks
 * for its count beside the greatest, the count, and its share of all the
 * lookups where the source says it. A bar says its name, count and share
 * under the pointer. "Show all" leads to the resolver's close-up.
 */
function barList(s, i, product) {
  const value = (r) => r.value?.args?.n ?? 0;
  const most = Math.max(...s.rows.map(value), 1);
  const shares = s.rows.some((r) => r.value?.args?.share !== undefined);
  const rows = s.rows.map((r) => {
    const on = Math.round((TICKS * value(r)) / most);
    const ticks = Array.from({ length: TICKS }, (_, k) => (k < on ? '<i class="on"></i>' : "<i></i>")).join("");
    const share = r.value?.args?.share;
    const shown = share === undefined ? "" : t("percent", { n: share });
    const bar = tip(say(r.title), [["", number(value(r)), shown]]);
    const address = r.detail ? ` data-tip="${tip(say(r.title), [], sayCode(r.detail))}"` : "";
    return `<li><span class="title"${address}>${say(r.title)}</span><span class="tickbar" aria-hidden="true" data-tip="${bar}">${ticks}</span><span class="n">${number(value(r))}</span>${shares ? `<span class="share">${shown}</span>` : ""}</li>`;
  });
  const all = product
    ? `<a class="link" href="${link("resolver", s.source, s.source, product)}">${t("list.show_all")}${svg("out")}</a>`
    : "";
  return `<section class="lst" style="--i:${i}"><header class="lst-head"><div><h2>${say(s.title)}</h2><p>${esc(s.source)}</p></div>${all}</header><ul class="blist${shares ? " shared" : ""}">${rows.join("")}</ul></section>`;
}

/**
 * A section of the snapshot, as the design's section: its title and its
 * source in its head, then its rows, each a title (and a line
 * under it) and its value, which leads with its state's icon where the row has
 * a tone. With a meter, the meter runs under both and the line goes under the
 * meter, so every row's bar has the same edges. It carries its place among
 * the page's sections, i, so a page in one column can keep their order. A
 * resolver's top list is a bar list; product is its resolver's, for its link.
 */
export function section(s, i, product = "") {
  if (s.title.key?.startsWith("resolver.top_")) return barList(s, i, product);
  // Past twelve rows, a section shows those with a tone that says something
  // is wrong, a nearly full disk's meter too, then its first rows up to
  // twelve; the rest wait behind "Show N more", in their order.
  const wrong = (r) => ["red", "orange", "gray"].includes(r.tone) || (r.meter && meterTone(r.meter.tone) !== "ink");
  const kept = new Set(s.rows.length > LONG ? s.rows.filter(wrong) : s.rows);
  for (const r of s.rows) if (kept.size < LONG) kept.add(r);
  const order = [...s.rows.filter((r) => kept.has(r)), ...s.rows.filter((r) => !kept.has(r))];
  const kind = KIND[s.title.key];
  const lead = kind ? `<span class="kind">${svg(kind)}</span>` : "";
  const rows = order.map((r) => {
    const title = `<span class="title">${say(r.title)}</span>`;
    const value = r.value ? toned(r.tone, say(r.value)) : "";
    const detail = r.detail ? say(r.detail) : "";
    if (r.meter) {
      return `<div class="row">${lead}<span class="copy">${title}</span><span class="value">${value}</span>${meter(r.meter)}${detail ? `<span class="detail under">${detail}</span>` : ""}</div>`;
    }
    // Several meters, such as a host's processor and memory, sit side by side
    // under the row, each with its label.
    const meters = r.meters?.length
      ? `<span class="meters under">${r.meters.map((m) => figureMeter(m)).join("")}</span>`
      : "";
    return `<div class="row">${lead}<span class="copy">${title}${detail ? `<span class="detail">${detail}</span>` : ""}</span><span class="value">${value}</span>${meters}</div>`;
  });
  return `<section class="lst${kind ? " kinds" : ""}" style="--i:${i}"><header class="lst-head"><div><h2>${say(s.title)}</h2><p>${esc(s.source ?? "")}</p></div></header>${more(rows, kept.size)}</section>`;
}

/** A section with nothing wrong or waiting in it: one line with the up mark (docs/design/pieces.md, All quiet). */
export const quiet = (words) => `<p class="quiet">${stateIcon("up")}${words}</p>`;

/** A list where nothing matches: one line, and the way out beside it. */
export const noMatch = () =>
  `<p class="empty no-match">${t("list.empty")}<button type="button" class="link" data-clear>${t("list.clear")}</button></p>`;

/** How many rows a list draws before "N more" and "Show all". */
export const LIMIT = 200;

/**
 * The design's table: a head of buttons that sort, rows of one line under it,
 * and, past LIMIT rows, "N more" with "Show all". columns are { id, label,
 * num, opt, words } with a message key for each label: num is right-aligned
 * figures, opt is left out on a phone, and words is a source's own words, cut
 * with an ellipsis, since its thing's close-up has them whole. A row is { id,
 * cells } with each column's cell, already drawn. view is { sort, desc, all };
 * unsorted, a list is in the order it opens in, by state, which is the icon
 * before each name and no column. caption is what the list is, with its
 * count, which the table says aloud with how it is sorted.
 */
export function table(columns, rows, view, caption) {
  const cls = (c) => `c-${c.id}${["num", "opt", "words"].map((k) => (c[k] ? ` ${k}` : "")).join("")}`;
  const head = columns
    .map((c) => {
      const on = c.id === view.sort;
      if (c.plain) return `<th scope="col" class="${cls(c)}">${t(c.label)}</th>`;
      return `<th scope="col" class="${cls(c)}"${on ? ` aria-sort="${view.desc ? "descending" : "ascending"}"` : ""}><button type="button" data-sort="${c.id}">${t(c.label)}${on ? svg(view.desc ? "down" : "up", "ic arrow") : ""}</button></th>`;
    })
    .join("");
  const shown = view.all ? rows : rows.slice(0, LIMIT);
  const body = shown
    .map(
      (r) =>
        `<tr tabindex="-1" data-id="${esc(r.id)}">${columns.map((c) => `<td class="${cls(c)}">${r.cells[c.id] ?? ""}</td>`).join("")}</tr>`,
    )
    .join("");
  const rest = rows.length - shown.length;
  return `<div class="tbl"><table><caption class="spoken">${esc(sortedBy(columns, view, caption))}</caption><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${
    rest > 0
      ? `<div class="more-rows"><span>${t("list.more", { n: rest })}</span><button type="button" class="action" data-all>${t("list.show_all")}</button></div>`
      : ""
  }`;
}

/** What a list is and how it is sorted, as a screen reader is told it. */
const sortedBy = (columns, view, caption) =>
  t("list.caption", {
    list: caption,
    column: t(columns.find((c) => c.id === view.sort)?.label ?? "col.state"),
    way: t(view.desc ? "list.descending" : "list.ascending"),
  });

/**
 * A filter chip: a column's name and the value it keeps to, as wide as its
 * words, under a select that takes the clicks and the keyboard and that a
 * phone opens as its own picker. Set, it ends in a button that lets the value
 * go (shell.js). c is { id, label, options: [[value, said, count]] }; the
 * view's value for it is under its id.
 */
export function chip(c, view) {
  const on = view[c.id];
  const options = c.options
    .map(([v, said, n]) => `<option value="${esc(v)}"${on === v ? " selected" : ""}>${said} (${n})</option>`)
    .join("");
  const value = on ? (c.options.find(([v]) => v === on)?.[1] ?? esc(on)) : t("list.any");
  const name = t(c.label);
  return `<span class="chip${on ? " kept" : ""}"><span class="k">${name}</span><span class="v">${value}</span><select data-filter="${c.id}" aria-label="${esc(name)}"><option value="">${t("list.any")}</option>${options}</select>${
    on
      ? `<button type="button" data-unset aria-label="${esc(`${t("list.clear")}: ${name}`)}">${svg("close")}</button>`
      : svg("caret")
  }</span>`;
}

/** A chip's column over some rows: each value they have, in order's order or as met, said and counted. */
const chipOf = (rows, id, label, said = esc, order = null) => {
  const n = counts(rows, id);
  const values = order ?? [...n.keys()].filter((v) => v !== null && v !== undefined && v !== "").sort();
  return { id, label, options: values.filter((v) => n.has(v)).map((v) => [v, said(v), n.get(v)]) };
};

/** The chip of the states some rows have, the worst first. */
const stateChip = (rows) => chipOf(rows, "state", "col.state", word, STATES);

/**
 * The bar above a table: the search field, which / reaches (shell.js), a chip
 * for each column worth filtering by, with a menu of its values and their
 * counts, the count of rows shown, and Clear while anything is set
 * and a row is left; with none, Clear is beside the line that says so
 * (noMatch). A phone folds the chips not set behind one, Filter, which
 * shell.js opens.
 */
export function listBar({ label, chips, view, shown, total }) {
  const set = chips.some((c) => view[c.id]) || view.q || view.view;
  const search = esc(t("list.search", { list: inSentence(label) }));
  const fold = chips.length
    ? `<button type="button" class="chip fold" data-chips aria-expanded="false">${svg("filter")}${t("list.filter")}</button>`
    : "";
  return `<div class="list-bar"><label class="search">${svg("search")}<input type="search" data-search value="${esc(view.q ?? "")}" placeholder="${search}" aria-label="${search}" autocomplete="off">${key("/")}</label>${fold}${chips.map((c) => chip(c, view)).join("")}<span class="list-end"><span class="list-count">${t("list.count", { shown, total })}</span>${set && shown ? `<button type="button" class="link" data-clear>${t("list.clear")}</button>` : ""}</span></div>`;
}

/**
 * A list's fixed views above its bar (the design's saved views): a switch of
 * each view that shows a row, with how many, the one in force pressed, which
 * a second press lets go. Past four they are a filter chip instead, as the
 * list bar's. views are page.js's VIEWS of the list; none gives nothing.
 */
export function viewsBar({ views, rows, view }) {
  const count = (v) => rows.filter(v.is).length;
  const kept = views.map((v) => [v, count(v)]).filter(([v, n]) => n || v.id === view.view);
  if (!kept.length) return "";
  const choices =
    kept.length > 4
      ? chip({ id: "view", label: "views.label", options: kept.map(([v, n]) => [v.id, t(v.words), n]) }, view)
      : `<div class="switch" role="group" aria-label="${esc(t("views.label"))}">${kept
          .map(
            ([v, n]) =>
              `<button type="button" data-view="${v.id}" aria-pressed="${view.view === v.id}">${v.icon ? stateIcon(v.icon, false, 12) : ""}${t(v.words)}<span class="count">${n}</span></button>`,
          )
          .join("")}</div>`;
  return `<div class="views">${choices}</div>`;
}

// A name that is only an address a machine wrote, as a client's with no name is.
const MAC = /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i;

/**
 * A row's name: its state, its kind, then the name, as written or a message,
 * dotted under as it opens, and what marks it.
 */
const named = (state, icon, name, href, mark = "") =>
  `<span class="nm">${stateIcon(state, true, 12)}${svg(icon)}<a class="name" ${href}>${typeof name === "string" ? (MAC.test(name) ? code(name) : esc(name)) : say(name)}</a>${mark}</span>`;

/**
 * The Servers area's hosts as the design's list. Where only one source reads
 * hosts, its column is left out, as is a meter no host has.
 */
export function hostsTable(all, view) {
  const sources = [...new Set(all.rows.map((r) => r.source))];
  const has = (k) => all.rows.some((r) => r[k] !== null);
  const columns = [
    { id: "name", label: "col.host" },
    sources.length > 1 && { id: "source", label: "col.source", opt: true },
    { id: "says", label: "closeup.details", opt: true, words: true, plain: true },
    has("cpu") && { id: "cpu", label: "col.cpu", num: true },
    has("ram") && { id: "ram", label: "col.ram", num: true },
    has("disk") && { id: "disk", label: "col.disk", num: true, opt: true },
    { id: "up", label: "col.up", num: true, opt: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const percent = (f) => (f === null ? "" : t("percent", { n: Math.round(100 * f) }));
  const cells = rows.map((r) => ({
    name: named(r.state, "server", r.name, `href="${thingAddress("host", r.source, r.ref)}"`),
    source: esc(r.source),
    says: [r.tone && r.says && reading(r), r.detail && say(r.detail)].filter(Boolean).join(" · "),
    up: r.up === null ? "" : span(r.up),
    cpu: percent(r.cpu),
    ram: percent(r.ram),
    disk: percent(r.disk),
  }));
  return listOf({
    id: "hosts",
    title: t("section.hosts"),
    sources,
    columns,
    all: all.rows,
    rows,
    cells,
    chips: [stateChip(all.rows), chipOf(all.rows, "source", "col.source")],
    view,
  });
}

// The page each kind of thing is listed on, and what it is called there.
const LISTED = {
  host: ["servers", "section.hosts", "server", "servers"],
  guest: ["servers", "page.guests", "box", "servers"],
  stack: ["servers", "page.stacks", "stack", "servers"],
  resolver: ["network", "section.resolvers", "dns", "network"],
  route: ["security", "section.routes", "globe", "security"],
};

/** The address of a thing from any page: the page that lists it, then its own address. */
export const link = (kind, source, name, product = "") =>
  `${to(homeOf(kind).href)}${thingAddress(kind, source, name, product)}`;

/** The page a kind of thing is listed on: its own list's, else its area's. */
const homeOf = (kind) =>
  PAGES.find((p) => (p.area ?? p.page) === (LISTED[kind]?.[0] ?? "")) ??
  PAGES.find((p) => p.kind === kind) ??
  PAGES.find((p) => p.area === "apps");

/** An area's icon, which leads its checks; one of no area has the check's. */
const areaIcon = (area) => PAGES.find((p) => area && p.area === area)?.icon ?? "check";

/** The icon of a kind of thing, which a list's tab has. */
export const kindIcon = (kind) =>
  LISTED[kind]?.[2] ?? (judged(kind) ? "check" : kind === "person" ? "people" : homeOf(kind).icon);

/** Whether a kind is a check or a problem of one, which is no thing of a list. */
const judged = (kind) => kind === "check" || kind === "problem";

/** What a kind of thing is called, as its list is. */
export const kindWords = (kind) => LISTED[kind]?.[1] ?? (kind === "app" ? "kind.app" : `things.${kind}`);

/** What one of a kind is called, as a peek and the palette say it. */
export const kindWord = (kind) => (judged(kind) ? "col.check" : `kind.${kind}`);

/** A state as a pill, where the state is the subject: a close-up's head, a peek, and the setup page's sources, in words of its own. */
export const statePill = (state, words = word(state)) =>
  `<span class="pill is-${STATE_ICON[state]}">${stateIcon(state, false, 12)}${words}</span>`;

// ── The close-up ─────────────────────────────────────────────────────────

/** A fact as a name and a value, in a list so that one with no value is none. */
const fact = (name, value) => (value ? [[name, value]] : []);

/** Facts as a description list's rows. */
const factRows = (facts) => facts.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join("");

/** How many facts a close-up's head holds, so that they read in one line. */
const IN_HEAD = 3;

/**
 * A close-up, in the design's order: its head, its jump row, its sections,
 * Now, Charts, Ties and Timeline, and its foot. A section with nothing in it is left
 * out, and so is its name in the jump row.
 *
 * - area and list are the words of the way back to the list it is in;
 * - h is the thing's row, as the lists have it, and kind what it is;
 * - logo is an app's, which takes the place of its kind's icon;
 * - status says after the state which check gives it, and since when;
 * - facts are [name, html], what tells this kind of thing apart: the head
 *   takes the first, and Now the rest, then more, which are facts as well, and
 *   now, what it holds besides;
 * - charts, ties and timeline are those sections' HTML;
 * - tool is the tool that opens its source, if the config links one, so that
 *   a close-up is never a dead end;
 * - read is when the page was read, and sources the names it was read from;
 * - address is where the close-up is.
 */
export function frame({
  area,
  list,
  h,
  kind,
  logo,
  status = "",
  facts,
  more = [],
  now = "",
  charts,
  ties,
  timeline,
  tool,
  aside = "",
  ...foot
}) {
  // Now keeps one where it would hold nothing else.
  const head = facts.slice(0, Math.min(IN_HEAD, more.length || now ? facts.length : facts.length - 1));
  const rest = [...facts.slice(head.length), ...more];
  const sections = [
    ["now", (rest.length ? `<dl class="facts">${factRows(rest)}</dl>` : "") + now],
    ["charts", charts],
    ["ties", ties],
    ["timeline", timeline],
  ].filter(([, html]) => html);
  const jump = sections
    .map(
      ([id], i) =>
        `<button type="button" data-jump="cu-${id}"${i ? "" : ' aria-current="true"'}>${t(`closeup.${id}`)}</button>`,
    )
    .join("");
  const button = (data, icon, words) =>
    `<button type="button" class="icon-btn" ${data} aria-label="${esc(t(words))}">${svg(icon)}</button>`;
  return `<header class="cu-head">
    <div class="cu-top"><p class="trail">${area ? `<span>${t(`area.${area}`)}</span>${svg("chevron")}` : ""}<a href="#" data-close>${t(list)}</a></p>${button("data-fill", "expand", "closeup.fill")}${button("data-copy-address", "copy", "closeup.copy")}${button("data-close", "close", "closeup.close")}</div>
    <div class="cu-title"><span class="cu-logo">${logo ?? svg(kindIcon(kind))}</span><div><div class="cu-name"><h2 id="cu-name" tabindex="-1">${esc(h.name)}</h2>${h.seen?.new ? newMark() : ""}</div><p class="cu-status">${h.state ? statePill(h.state) : ""}${status ? `<span>${status}</span>` : ""}</p></div></div>
    ${head.length ? `<dl class="cu-facts">${head.map((f) => `<div>${factRows([f])}</div>`).join("")}</dl>` : ""}
    <div class="cu-controls">${tool ? `<a class="cu-out" href="${esc(tool.url)}" target="_blank" rel="noopener">${t("closeup.open", { source: h.source })}${svg("out")}</a>` : ""}</div>
    ${aside ? `<p class="cu-gap">${aside}</p>` : ""}
  </header>
  <nav class="cu-jump" aria-label="${esc(t("closeup.jump"))}">${jump}</nav>
  <div class="cu-body">${sections.map(([id, html]) => `<section aria-labelledby="cu-${id}"><h3 class="eyebrow" id="cu-${id}">${t(`closeup.${id}`)}</h3>${html}</section>`).join("")}</div>
  ${footLine(foot)}`;
}

/** A close-up's foot: what it was read from and when, and its address. */
const footLine = ({ read, sources = [], address }) =>
  `<footer class="cu-foot">${read && sources.length ? `${t("closeup.read", { names: sources, at: read })} · ` : ""}${code(decodeURI(address))}</footer>`;

/**
 * What a close-up's head says after a thing's state: the check that gives it,
 * or that none watches it, with the way to what no check watches, and how long
 * it has been up, as its source says it. A kind of thing that no check can be
 * tied to says nothing of checks.
 */
function statusLine(h) {
  const check =
    h.told === undefined
      ? ""
      : h.told?.check
        ? esc(h.told.check)
        : `<a href="${to("checks/unwatched")}">${t("closeup.not_watched")}</a>`;
  const said = h.says ?? h.value;
  return [check, (h.up ?? null) !== null && said && say(said)].filter(Boolean).join(" · ");
}

/**
 * A name in a pill too narrow for it. A port's begins with its device's, as
 * its neighbours' do, so the start is cut and the end that tells it apart stays.
 */
function endKept(name) {
  const at = name.lastIndexOf(" · ");
  return at < 0 ? esc(name) : `<span>${esc(name.slice(0, at))}</span><span>${esc(name.slice(at))}</span>`;
}

/** What a thing's pill holds, where things are drawn joined to each other: its icon, its name as HTML and its state. */
const thingPill = (icon, name, state) =>
  `${svg(icon)}<span class="title">${name}</span>${state ? stateIcon(state, true, 12) : ""}`;

/** How many of one kind a group of ties draws before "N more". */
const HELD = 12;

/**
 * A close-up's ties, one step out: the thing in the middle, and round it the
 * things it is tied to, in groups. It is a list under a heading for each
 * group, as a screen reader hears it and a phone draws it; the lines between
 * them are drawn over it once it is on the page (closeup.js).
 *
 * - me is the thing: { kind, name, state };
 * - left, top, bottom and right are groups: { head, items, rest }, each item
 *   { kind, name, state, href }, and rest what of them isn't drawn, as words.
 *
 * Nothing where no group has a thing.
 */
export function tiesDrawing(me, { left = [], top = [], bottom = [], right = [] }) {
  const inner = (x) => thingPill(kindIcon(x.kind), endKept(x.name), x.state);
  const tied = (x) =>
    `<li>${x.href ? `<a class="tn" href="${x.href}">${inner(x)}</a>` : `<span class="tn">${inner(x)}</span>`}</li>`;
  const groups = (all) =>
    all
      .filter((g) => g.items.length)
      .map(
        (g) =>
          `<div class="tie-group"><h4 class="eyebrow">${t(g.head)}</h4><ul>${g.items.map(tied).join("")}</ul>${(g.rest ?? []).map((r) => `<p class="detail">${r}</p>`).join("")}</div>`,
      )
      .join("");
  if (![left, top, bottom, right].some((all) => groups(all))) return "";
  return `<div class="tie"><svg class="tie-lines" aria-hidden="true"></svg><div class="tie-side">${groups(left)}</div><div class="tie-mid">${groups(top)}<span class="tn me">${inner(me)}</span>${groups(bottom)}</div><div class="tie-side end">${groups(right)}</div></div>`;
}

/** A row of a list as a thing that is tied to another. */
export const tiedThing = (kind, r) => ({
  kind,
  name: r.name,
  state: r.state,
  href: link(kind, r.source, r.ref ?? r.id ?? r.name, r.product),
});

/**
 * A close-up's charts, each of its own source alone, over the hours shown,
 * which one switch over them picks, with the stretches of the check that
 * watches the thing, h. A week of counts also says which hours are busiest.
 */
function ownCharts(charts, h, range, now) {
  const week = charts.find((c) => !c.measures && c.series[0].hours.length >= 168);
  const drawn = charts.map((c) =>
    chart({ ...c, lacking: [], silent: [], stretches: h.told?.stretches }, range, now, { bare: true, beside: charts }),
  );
  return rangeSwitch(charts, range) + drawn.join("") + (week ? busiestHours(week.series[0].hours, now) : "");
}

/**
 * The close-up of a host, a guest, a stack, a resolver or a route. c is what
 * thingCloseup() says; tool is the tool that opens its source, if the config
 * links one. now is the moment the charts end at, and range the hours they
 * show.
 */
export function closeup(kind, c, tool, now = Date.now(), range = Number.POSITIVE_INFINITY) {
  const h = c[kind];
  const says = kind === "guest" ? sayCode : say;
  const facts = {
    host: () => [
      ...(c.guests.length ? fact(t("closeup.guests"), number(c.guests.length)) : []),
      ...(h.row.meters ?? []).flatMap((m) =>
        fact(m.label ? say(m.label) : "", t("percent", { n: Math.round((100 * m.used) / m.total) })),
      ),
    ],
    guest: () => [
      ...fact(t("col.what"), t(`what.${h.what}`)),
      ...fact(t("col.host"), esc(h.host ?? "")),
      ...fact(t("col.stack"), esc(h.stack ?? "")),
    ],
    stack: () => fact(t("col.running"), t("stack.running", { running: h.running, n: h.total })),
    resolver: () =>
      c.facts.flatMap((r) =>
        fact(
          say(r.title),
          [r.value && say(r.value), r.detail && `<span class="detail">${say(r.detail)}</span>`]
            .filter(Boolean)
            .join(" "),
        ),
      ),
    route: () => [...fact(t("col.kind"), h.kind ? say(h.kind) : ""), ...fact(t("col.sends_to"), code(h.to))],
  }[kind]();
  const more = [
    // What its source says of it is plain: its state is its check's. How long it has been up is in its head.
    ...fact(t("col.says"), (h.up ?? null) === null && h.says ? say(h.says) : ""),
    ...fact(t("closeup.details"), kind !== "stack" && h.detail ? says(h.detail) : ""),
  ];
  const meters =
    kind === "host" && h.row.meters?.length
      ? `<div class="meters">${h.row.meters.map((m) => figureMeter(m, 40)).join("")}</div>`
      : "";
  // What is true now: its facts, and what its source says is busiest in it.
  const busiest = (c.busiest ?? [])
    .map(
      (s) =>
        `<h4 class="eyebrow">${say(s.title)}</h4><ul class="tied">${s.rows.map((r) => `<li><span class="title">${say(r.title)}</span>${r.value ? `<span class="detail">${say(r.value)}</span>` : ""}</li>`).join("")}</ul>`,
    )
    .join("");
  const charts = (c.charts ?? []).map((x) => ({ ...x, sources: x.sources.filter((y) => y.name === h.source) }));
  const mine = ownTies(h, c.owned);
  const tied = (head, of, rows) => ({
    head,
    items: rows.slice(0, HELD).map((r) => tiedThing(of, r)),
    rest: rows.length > HELD ? [t("list.more", { n: rows.length - HELD })] : [],
  });
  // The host a guest names is a link where the page lists it, and its name where it doesn't.
  const host = kind === "guest" && h.host && (c.host ? tiedThing("host", c.host) : { kind: "host", name: h.host });
  const held = kind === "host" ? c.guests : kind === "stack" ? h.guests : [];
  const asked = c.clients ?? [];
  const ties = tiesDrawing(
    { kind, name: h.name, state: h.state },
    {
      left: [{ head: "tie.runs_on", items: host ? [host] : [] }],
      top: [tied("tie.part_of", "stack", kind === "guest" && c.stack ? [c.stack] : []), ...mine.top],
      bottom: mine.bottom,
      right: [
        tied(kind === "stack" ? "closeup.guests" : "tie.serves", "guest", held),
        {
          head: "tie.serves",
          items: asked.slice(0, HELD).map((l) => tiedThing("client", l.client)),
          rest: asked.length > HELD ? [t("list.more", { n: asked.length - HELD })] : [],
        },
      ],
    },
  );
  const [, list, , area] = LISTED[kind];
  return frame({
    area,
    list,
    h,
    kind,
    status: statusLine(h),
    facts,
    more,
    now: meters + busiest,
    charts: ownCharts(charts, h, range, now),
    ties: ties && ties + mine.kept + lookupTies(asked),
    tool,
    read: c.read,
    sources: [h.source],
    address: thingAddress(kind, h.source, h.ref ?? h.name, h.product),
  });
}

/**
 * An app's close-up: its check's response and results, its address, and the
 * check that watches it. c is what thingCloseup() says. Its way out is the app
 * itself, so that a close-up is never a dead end.
 */
export function appCloseup(c) {
  const { app } = c;
  const { link: app_, check } = app.row;
  const results = check?.recent?.length
    ? `<h4 class="eyebrow">${t("col.recent")}</h4>${strip(check.recent, check.lately)}`
    : "";
  return frame({
    list: "side.apps",
    h: { name: app_.name, state: app.state, source: app_.name },
    kind: "app",
    logo: app_.icon ? `<img src="${esc(iconSrc(app_.icon))}" alt="" decoding="async">` : undefined,
    status: check ? `${esc(check.name)}${by(check)}` : t("apps.no_check"),
    facts: [
      ...fact(t("col.response"), app.ms === null ? "" : ms(app.ms)),
      ...fact(t("closeup.address"), code(app_.url)),
    ],
    more: fact(t("closeup.details"), app_.description ? esc(app_.description) : ""),
    now: results,
    ties: tiesDrawing(
      { kind: "app", name: app_.name, state: app.state },
      {
        bottom: [
          { head: "tie.watched", items: check ? [{ kind: "check", name: check.name, state: check.state }] : [] },
        ],
      },
    ),
    tool: { url: app_.url },
    read: c.read,
    sources: check ? [check.source] : [],
    address: thingAddress("app", "", app_.name),
  });
}

/**
 * What the owner needs to see to, as rows: the problems, then the checks
 * failing that aren't yet problems. A row opens its close-up wherever it is
 * pressed but on a problem's way to the Timeline at its start. Past five of
 * either, the rest are on Checks. A snoozed problem stays in sight after
 * them, so the owner can always undo it.
 */
export function needRows({ problems, failing }, now, snoozed = {}) {
  const row = ({ check: c, href, around, holds, stretch }) => {
    const until = snoozed[stretch];
    const action = stretch && t(until ? "control.undo" : "needs.snooze");
    const state = c.problem ? "down" : "failing";
    // A check whose engine doesn't say how many failures make a problem says how many it had.
    const how = c.problem
      ? word("down")
      : c.threshold
        ? t("needs.failing_of", { run: c.run, threshold: c.threshold })
        : say(c.health);
    const since = [c.since && t("needs.since", { at: c.since }), c.problem && c.since && span(now - c.since)].filter(
      Boolean,
    );
    const said = [
      since.length && `<span>${since.join(" · ")}</span>`,
      esc(c.source),
      c.problem && holds > 0 && t("needs.holds", { n: holds }),
      until && t("needs.snoozed", { at: new Date(until) }),
    ].filter(Boolean);
    return `<li class="need${c.problem ? " two" : ""}">${stateIcon(state)}<div class="copy"><span><a class="title strong" href="${esc(href)}">${esc(c.name)}</a> <span class="state tone-${TONE[state]}">${how}</span></span><span class="detail">${said.join(" · ")}</span></div>${
      stretch
        ? `<button class="action" type="button" data-snooze="${esc(stretch)}"${until ? " data-undo" : ""} aria-label="${action} · ${esc(c.name)} · ${esc(c.source)}">${action}</button>`
        : ""
    }${
      c.problem && around ? `<a class="action" href="${to(around)}">${t("timeline.around", { at: c.since })}</a>` : ""
    }${svg("chevron", "ic chevron")}</li>`;
  };
  const some = (rows, state) =>
    rows.slice(0, NEEDS).map(row).join("") +
    (rows.length > NEEDS
      ? `<li class="need"><a class="title strong" href="${to("checks")}?state=${state}">${t("list.more", { n: rows.length - NEEDS })}</a>${svg("chevron", "ic chevron")}</li>`
      : "");
  const waiting = ({ stretch }) => !!snoozed[stretch];
  return (
    some(
      problems.filter((p) => !waiting(p)),
      "down",
    ) +
    some(failing, "failing") +
    problems.filter(waiting).map(row).join("")
  );
}

/** How many problems, and how many failing checks, the overview lists before the rest. */
const NEEDS = 5;

/**
 * What the sources say is wrong, as rows, the first WAITING of them in sight:
 * each what its source says, then the source and the rest of what it says. A
 * row opens the thing it is about, or the page of its area where that has no
 * close-up. notices are page()'s.
 */
export const noticeRows = (notices) =>
  more(
    notices.map(({ area, source, row, open }) => {
      const href = open ? link(open.kind, open.source, open.id) : to(PAGES.find((p) => p.area === area).href);
      const said = [esc(source), row.detail && say(row.detail)].filter(Boolean).join(" · ");
      return `<div class="need">${stateIcon("notice")}<div class="copy"><span><a class="title" href="${esc(href)}">${say(row.title)}${row.value ? ` ${say(row.value)}` : ""}</a></span><span class="detail">${said}</span></div></div>`;
    }),
    WAITING,
  );

/**
 * What a chore asks of the owner, as HTML: what its kind has them do, with the
 * days a certificate has left, or its name where that says it already, as a
 * to-do list's, a pull request's and a battery's do.
 */
export function choreName({ kind, name, pull, left }) {
  if (!kind || pull || kind === "battery") return esc(name);
  if (kind !== "certificate") return t(`chore.${kind}`, { name });
  return left < 0 ? t("chore.expired", { name }) : t("chore.certificate", { name, n: left });
}

/** What else is known of a chore: how long a pull request has waited, its note, and the day its certificate ends. */
export const choreNote = (c, now) =>
  [c.pull && ago(c.from, now), c.note, c.until && day(`${c.until}T00:00`)].filter(Boolean);

/**
 * The first chores that wait now, as page() picks them, as rows: where each
 * waits and the rest of what is known of it, and at the right its one
 * button, the first control the owner may ask for, or the way to where it is
 * done. controls gives a chore's, as controls.js's choreControls() does.
 */
export function waitingRows(first, now, controls) {
  const open = `<span class="open">${t("peek.open")}${svg("out")}</span>`;
  return first
    .map((c) => {
      const { acts, data } = controls(c, 1);
      const detail = [c.source, ...choreNote(c, now)].map(esc).join(" · ");
      return choreRow(stateIcon("chore"), choreName(c), detail, c.url ? open : "", c.url, acts, data);
    })
    .join("");
}

/**
 * The close-up of a check or of a problem of it, in the frame and the order
 * every close-up has. c is what checkCloseup() says, and list the words of
 * the screen it is opened over. Its way out is the check's own page in its
 * check engine.
 */
export function judgedCloseup(c, now, list = "page.overview") {
  const { check, stretch } = c;
  const began = stretch?.from ?? check.since;
  const group = (head, items) => `<h4 class="eyebrow">${t(head)}</h4><ul class="tied">${items.join("")}</ul>`;
  const near = c.near?.map(
    (i) =>
      `<li>${eventMark(i.mark)}<span class="title">${say(i.text)}</span><span class="detail">${clock(i.at)}${i.area ? ` · ${t(`area.${i.area}`)}` : ""}</span></li>`,
  );
  const past = c.past
    .slice(0, HELD)
    .map(
      (o) =>
        `<li>${stateIcon("down", true, 12)}<a class="title" href="${checkAddress(check, o.from)}">${when(o.from, now)}</a><span class="detail">${span((o.to ?? now) - o.from)}</span></li>`,
    );
  return frame({
    list,
    h: { name: check.name, state: check.state, source: check.source },
    logo: svg("check"),
    status: [esc(check.source), check.state === "failing" && say(check.health)].filter(Boolean).join(" · "),
    facts: [
      ...fact(t("closeup.since"), began ? `${when(began, now)} · ${span((stretch?.to ?? now) - began)}` : ""),
      ...fact(t("closeup.until"), stretch?.to ? when(stretch.to, now) : ""),
      ...fact(t("col.area"), check.area ? t(`area.${check.area}`) : ""),
    ],
    // What its last result says is why only while the stretch goes on.
    more: fact(t("closeup.why"), check.failing && !stretch?.to ? code(check.why) : ""),
    now: check.recent.length ? `<h4 class="eyebrow">${t("col.recent")}</h4>${strip(check.recent, check.lately)}` : "",
    ties: tiesDrawing(
      { kind: "check", name: check.name, state: check.state },
      { bottom: [{ head: "closeup.watches", items: c.watches.map((x) => tiedThing(x.kind, x)) }] },
    ),
    timeline: [
      near && (near.length ? group("closeup.near", near) : `<p class="detail">${t("closeup.near_none")}</p>`),
      past.length && group("closeup.past", past),
    ]
      .filter(Boolean)
      .join(""),
    tool: check.url && { url: check.url },
    // Quiet, and only a way to Gaps: nothing here says a control would end the problem.
    aside: c.gap && `${t(c.gap.key, c.gap.args)} <a href="${to("settings/gaps")}">${t("gaps.see")}</a>`,
    read: c.read,
    sources: [check.source],
    address: c.address,
  });
}

/** An event's mark: the state it brought, or its icon in its tone. */
const eventMark = (m) => (m.state ? stateIcon(m.state) : `<span class="tone-${m.tone}">${svg(m.icon)}</span>`);

/**
 * One thing that happened, as page()'s timeline has it: its time, at, its
 * mark, what happened, which opens the close-up it has, and where it was read
 * and who asked for it, the owner or the name a proxy gave.
 */
export function eventRow(i, at, now) {
  const who = i.who && (i.who === "owner" ? t("control.owner") : esc(i.who));
  const from = [i.area && t(`area.${i.area}`), esc(i.by ?? i.source), who].filter(Boolean).join(" · ");
  const said = i.href ? `<a href="${esc(i.href)}">${say(i.text)}</a>` : say(i.text);
  return `<li><time class="at" datetime="${new Date(i.at).toISOString()}" title="${when(i.at, now)}">${at}</time><span class="mark">${eventMark(i.mark)}</span><span class="feed-text">${said}</span><span class="from">${from}</span></li>`;
}

/** Where a fact the owner's is kept, said: the config's, which can't be changed on the page, or set on it. */
export const keptIn = (from) => (from === "config" ? t("tie.config") : t("tie.set"));

/**
 * The ties the owner made, or the config gave (ADR 0028): the person a thing
 * belongs to and the thing it is the same machine as, for over it in the
 * drawing, the check that watches it, for under it, and kept, where each is
 * kept, since the config's can't be changed on the page. owned is the page's
 * things and people.
 */
function ownTies(h, owned) {
  const told = h.told ?? {};
  const top = [];
  const bottom = [];
  const kept = [];
  const keep = (head, name, from) => kept.push(...fact(t(head), `${esc(name)} · ${keptIn(told.from?.[from])}`));
  if (told.person) {
    const href = `${to("people")}${thingAddress("person", "", told.person)}`;
    top.push({ head: "tie.person", items: [{ kind: "person", name: told.person, href }] });
    keep("tie.person", told.person, "person");
  }
  if (told.same) {
    const [kind, source, ...id] = told.same.split("/");
    const other = owned?.things.find((x) => x.kind === kind && x.source === source && x.id === id.join("/"));
    const name = other?.name ?? told.same;
    const href = other && link(kind, source, other.id);
    top.push({ head: "tie.same", items: [{ kind, name, state: other?.state, href }] });
    keep("tie.same", `${name} · ${source}`, "same");
  }
  if (told.check) {
    bottom.push({ head: "tie.watched", items: [{ kind: "check", name: told.check, state: told.state }] });
    keep("tie.watched", told.check, "check");
  }
  return { top, bottom, kept: kept.length ? `<dl class="facts">${factRows(kept)}</dl>` : "" };
}

/**
 * The clients a resolver serves by the lookups that came from each client's
 * address (ADR 0025), each with how many, and what the tie rests on, said
 * once.
 */
function lookupTies(clients) {
  if (!clients.length) return "";
  const items = clients.map(
    (l) =>
      `<li><a class="title" href="${link("client", l.client.source, l.client.id)}">${esc(l.client.name)}</a><span class="detail">${t("lookups.tie", { n: l.n, ms: l.over })}</span></li>`,
  );
  return `<h4 class="eyebrow">${t("closeup.lookups_from")}</h4><ul class="tied">${items.join("")}</ul><p class="detail">${t("lookups.note")}</p>`;
}

/** The new icon after a new thing's name, with its word spoken. */
const newMark = () => `<span class="new">${stateIcon("new", true, 12)}</span>`;

/**
 * The hours of a week as squares: a row a day, oldest first, with its weekday
 * at the left, a column an hour, and 00, 06, 12 and 18 named beneath. cell(v)
 * is the class an hour with the value v is drawn in, and told(v) what it says
 * under the pointer and to the keys, which stop at the newest hour and move
 * along the rest. An hour before the first or after now is left blank.
 *
 * ponytail: the memory counts whole hours from UTC, so in a zone that is not
 * on the hour a cell is up to half an hour off the clock; shift the hours by
 * the zone's minutes if an owner is in one.
 */
function weekGrid(hours, now, label, cell, told) {
  const end = Math.floor(now / 3600e3) * 3600e3;
  const days = [];
  hours.forEach((v, i) => {
    const at = new Date(end - (hours.length - 1 - i) * 3600e3);
    const key = at.toDateString();
    let row = days.find((d) => d.key === key);
    if (!row) {
      row = { key, at, cells: Array(24).fill("<i></i>") };
      days.push(row);
    }
    const words = bubble(`${weekday(at)} ${clock(at)}`, [["", told(v), ""]]);
    row.cells[at.getHours()] = `<i class="${cell(v)}"${keyedAttrs(words, i === hours.length - 1)}></i>`;
  });
  const rows = days.map((d) => `<span class="day">${weekday(d.at)}</span>${d.cells.join("")}`);
  const ticks = [0, 6, 12, 18]
    .map((h) => `<span class="at" style="grid-column:${h + 2} / span 6">${String(h).padStart(2, "0")}</span>`)
    .join("");
  return `<div class="week-grid" role="group" aria-label="${esc(label)}">${rows.join("")}${ticks}</div>`;
}

/**
 * The hours a client was online over the last week: an hour online in grey, an
 * hour offline an empty outline, since being online is no state.
 */
export const presence = (hours, now) =>
  weekGrid(
    hours,
    now,
    t("closeup.presence", { n: hours.filter(Boolean).length, total: hours.length }),
    (on) => (on ? "hour on" : "hour"),
    (on) => t(on ? "closeup.online" : "closeup.offline"),
  );

/** The busiest hours of a week of counts, in six greys, from the least to the most. */
export function busiestHours(hours, now) {
  const week = hours.slice(-168);
  const most = Math.max(...week) || 1;
  const level = (v) => Math.max(1, Math.ceil((6 * v) / most));
  const at = hourStart(week.indexOf(Math.max(...week)), week.length, now);
  const label = t("chart.says_busiest", { at: `${day(at)}, ${clock(at)}`, n: Math.max(...week) });
  const greys = [1, 2, 3, 4, 5, 6].map((k) => `<i class="seq-${k}"></i>`).join("");
  return `<div class="chart bare"><div class="chart-head"><h4 class="eyebrow">${t("chart.busiest_hours")}</h4><span class="scale-key" aria-hidden="true">${t("chart.less")} ${greys} ${t("chart.more")}</span></div>${weekGrid(week, now, label, (v) => `seq-${level(v)}`, number)}</div>`;
}

/**
 * The facts a client has from Overlook's memory: when it was first and last
 * seen, or, where there is no memory, that there is none, why, and where it
 * looked.
 */
function remembered(h, memory, now) {
  if (h.kind !== "client") return [];
  if (h.seen)
    return [
      ...fact(t("closeup.first_seen"), `${when(h.seen.first, now)} · ${ago(new Date(h.seen.first), now)}`),
      ...fact(t("closeup.last_seen"), when(h.seen.last, now)),
    ];
  // Nothing says why where the owner never gave Overlook a memory to open.
  if (!memory?.why) return [];
  return [...fact(t("closeup.memory"), say(memory.why)), ...fact(t("closeup.folder"), code(memory.why.args?.path))];
}

/**
 * A thing's close-up, in the frame a host's has: its facts as its source
 * gives them, the things it is tied to, each a close-up of its own, and the
 * things tied to it, by kind. c is what thingCloseup() says; tool is the tool
 * that opens its source, if the config links one.
 */
export function thingView(c, tool, now = Date.now(), range = Number.POSITIVE_INFINITY) {
  const { thing: h } = c;
  const own = homeOf(h.kind).of === "storage";
  const client = h.kind === "client";
  const given = h.facts.map((f) => [
    f.label.key,
    fact(t(f.label.key), (MACHINE_FACTS.has(f.label.key) ? sayCode : say)(f.value)),
  ]);
  const through = (c.lookups ?? []).map((l) => `${esc(l.resolver.name)} · ${t("lookups.tie", { n: l.n, ms: l.over })}`);
  // A client is known by whose it is, the Wi-Fi or the port it is on, and its
  // address; any other thing by its source's facts in their order.
  const joined = client && c.ties.find((x) => x.row.kind === "wifi" || x.row.kind === "port");
  const known = given.filter(([key]) => !client || key === "unifi.fact.address");
  const facts = [
    ...(client ? fact(t("tie.person"), esc(h.told?.person ?? "")) : []),
    ...(joined ? fact(say(joined.role), esc(joined.row.name)) : []),
    ...known.flatMap(([, f]) => f),
  ];
  const more = [
    ...remembered(h, c.memory, now),
    ...given.filter((f) => !known.includes(f)).flatMap(([, f]) => f),
    ...fact(t("closeup.called"), h.called && h.called !== h.name ? esc(h.called) : ""),
    // A client's detail is its hardware address. Storage's things say how they
    // are in their value and their detail, and a certificate's issuer is a
    // fact of its own, so its detail says nothing more.
    ...fact(
      t(client ? "closeup.mac" : "closeup.details"),
      [own && h.value && say(h.value), h.kind !== "certificate" && h.detail && sayCode(h.detail)]
        .filter(Boolean)
        .join(" · "),
    ),
    ...fact(
      t("closeup.lookups_through"),
      through.length ? `${through.join(", ")}<span class="detail">${t("lookups.note")}</span>` : "",
    ),
  ];
  // A store's room is the one share it has, so it is drawn large.
  const room = h.kind === "store" && h.row.meter;
  const meters = room
    ? gauge(room, h.name, t("store.room", { used: room.used, size: room.total }), h.state, roomSaid(room))
    : h.row.meters?.length
      ? `<div class="meters">${h.row.meters.map((m) => figureMeter(m, 40)).join("")}</div>`
      : "";
  // A thing's charts are its own source's.
  const kept = h.charts.map((x) => ({ ...x, sources: [{ name: h.source, hours: x.series[0].hours }] }));
  const online = h.seen ? `<h4 class="eyebrow">${t("closeup.online")}</h4>${presence(h.seen.hours, now)}` : "";
  const mine = ownTies(h, c.owned);
  const drawn = tiesDrawing(h, {
    left: [
      {
        head: own ? "tie.runs_on" : "tie.through",
        items: [
          ...c.ties.map((x) => tiedThing(x.row.kind, x.row)),
          ...(c.lookups ?? []).map((l) => tiedThing("resolver", l.resolver)),
        ],
      },
    ],
    top: mine.top,
    bottom: mine.bottom,
    right: [
      {
        head: "tie.serves",
        items: c.held.flatMap((x) => x.rows.slice(0, HELD).map((r) => tiedThing(x.kind, r))),
        rest: c.held
          .filter((x) => x.rows.length > HELD)
          .map((x) => `${t(`things.${x.kind}`)} · ${t("list.more", { n: x.rows.length - HELD })}`),
      },
    ],
  });
  return frame({
    area: homeOf(h.kind).of,
    list: `things.${h.kind}`,
    h,
    kind: h.kind,
    status: statusLine(h),
    facts,
    more,
    now:
      meters +
      (c.front ? `<h4 class="eyebrow">${frontTitle(c.front)}</h4>${switchFront(c.front)}` : "") +
      (c.addresses
        ? `<h4 class="eyebrow">${esc(h.name)} · ${esc(c.addresses.net)}</h4>${addressMap(c.addresses, h.source)}`
        : ""),
    charts: online + ownCharts(kept, h, range, now),
    ties: drawn && drawn + mine.kept,
    tool,
    read: c.read,
    sources: [h.source, ...(c.lookups ?? []).map((l) => l.resolver.name)],
    address: thingAddress(h.kind, h.source, h.id),
  });
}

/**
 * The network's map: each device as a pill, what joins through it at its
 * right, or under it on a phone, as a list in a list, which is how a screen
 * reader hears it. Clients are folded into counts but for the ones page()
 * names; without whole, as on the Network's own page, only those that are down
 * are drawn. A device its source says isn't well, which no check watches, has
 * that in words and a notice: only a check's problem is dashed in ember.
 */
export function networkTree(map, whole = true) {
  const branch = (n, top) => {
    const { row } = n;
    const shown = n.children.filter((c) => whole || c.row.kind === "device" || c.row.state === "down");
    const folded = n.children.filter((c) => !shown.includes(c));
    const wifi = n.wifi + folded.filter((c) => !c.port).length;
    const cable = n.cable + folded.filter((c) => c.port).length;
    const client = row.kind === "client";
    const unwell = !client && row.state === "unknown" && (row.tone === "orange" || row.tone === "red");
    const notes = unwell
      ? [say(row.value)]
      : [
          client && n.port && t("map.port", { n: n.port }),
          wifi && t("map.wifi", { n: wifi }),
          cable && t("map.cable", { n: cable }),
        ];
    const icon = client
      ? kindIcon(row.told?.same?.split("/")[0] ?? "client")
      : row.is === "access_point"
        ? "wifi"
        : top && n.children.length
          ? "gateway"
          : "switch";
    const down = row.state === "down";
    const says = [esc(row.name), ...notes.filter(Boolean)].join(" · ");
    const under = shown.length ? `<ul>${shown.map((c) => branch(c, false)).join("")}</ul>` : "";
    return `<li class="${[down && "dn", n.fast && "fast"].filter(Boolean).join(" ")}"><a class="tn${down ? " dn" : ""}" href="${thingAddress(row.kind, row.source, row.id)}">${thingPill(icon, says, unwell ? "notice" : row.state)}</a>${under}</li>`;
  };
  const apart =
    map.joined || map.roots.length < 2 ? "" : `<p class="detail">${t("map.apart", { names: map.sources })}</p>`;
  return `${apart}<div class="tree"><ul>${map.roots.map((n) => branch(n, true)).join("")}</ul></div>`;
}

// A link's speeds, in Mbit/s, each the grey it is drawn in: a slow port is not
// a state. They start at the second grey, so that the slowest still shows.
const SPEEDS = [
  [10, 2],
  [100, 3],
  [1000, 4],
  [2500, 5],
  [5000, 6],
  [10000, 6],
];
const speedGrey = (mbit) => `var(--o-seq-${(SPEEDS.find(([s]) => mbit <= s) ?? SPEEDS.at(-1))[1]})`;

/** A front's name: its device's, and how many ports it has. */
const frontTitle = ({ row, ports }) => t("front.title", { device: row.name, n: ports.length });

/** Past this many ports, a device has them in two rows, the odd over the even. */
const ONE_ROW = 8;

/**
 * A device's front: its ports as they sit on it, each a link to its own
 * close-up where it has a link, its speed a grey along its foot, a bolt where
 * it powers what is plugged in, and dashed where what is on it is down; then
 * what each mark means.
 */
export function switchFront({ ports, row }) {
  const two = ports.length > ONE_ROW;
  const inOrder = two ? [...ports.filter((p) => p.n % 2), ...ports.filter((p) => !(p.n % 2))] : ports;
  const port = (p) => {
    const name = t("front.port", { n: p.n });
    const said = [
      p.speed && speed(p.speed),
      p.poe && t("front.poe"),
      p.down && t("front.silent"),
      ...p.on.map((r) => esc(r.name)),
      !p.id && !p.on.length && t("front.empty"),
    ].filter(Boolean);
    const thing = p.id ? ["port", p.id] : p.on.length && [p.on[0].kind, p.on[0].id];
    const socket = `<i class="${p.down ? "dn" : p.id ? "on" : ""}" style="--sp:${speedGrey(p.speed)}">${p.poe ? svg("bolt") : ""}</i><b aria-hidden="true">${p.n}</b>`;
    const about = `data-tip="${tip(name, [], said.join(" · "))}"`;
    return `<li class="port">${
      thing
        ? `<a href="${thingAddress(thing[0], row.source, thing[1])}" aria-label="${name}, ${said.join(", ")}" ${about}>${socket}</a>`
        : `<span ${about}>${socket}<span class="spoken">${name}, ${said.join(", ")}</span></span>`
    }</li>`;
  };
  const silent = ports.filter((p) => p.down).map((p) => number(p.n));
  const marks = [
    ...SPEEDS.map(([s, grey]) => `<span><i style="--c:var(--o-seq-${grey})"></i>${speed(s)}</span>`),
    ports.some((p) => p.poe) && `<span>${svg("bolt")}${t("front.poe")}</span>`,
    silent.length && `<span>${stateIcon("down", false, 12)}${t("front.silent_on", { ports: silent })}</span>`,
  ];
  return `<ul class="front" style="--ports:${two ? Math.ceil(ports.length / 2) : ports.length}">${inOrder.map(port).join("")}</ul><p class="marks">${marks.filter(Boolean).join("")}</p>`;
}

/** The fronts of an area's devices, a tile each. */
export const frontTiles = (fronts) =>
  fronts
    .map((f) => `<section class="tile plate"><h2 class="eyebrow">${frontTitle(f)}</h2>${switchFront(f)}</section>`)
    .join("");

/**
 * A segment's addresses as squares, sixteen a row: held by a client, which it
 * links to, kept for one, in the range DHCP hands out, new or free; then what
 * each square means.
 */
export function addressMap({ cells }, source) {
  const cell = ({ ip, as, row }) => {
    const about = `data-tip="${row ? tip(esc(row.name), [], `${ip} · ${t(`addresses.${as}`)}`) : tip(ip, [], t(`addresses.${as}`))}"`;
    return row
      ? `<a class="${as}" href="${thingAddress("client", source, row.id)}" aria-label="${ip}, ${esc(row.name)}, ${t(`addresses.${as}`)}" ${about}></a>`
      : `<i class="${as}" ${about}></i>`;
  };
  const marks = ["held", "kept", "range", "new"].filter((as) => cells.some((c) => c.as === as));
  const label = t("addresses.summary", { held: cells.filter((c) => c.row).length, n: cells.length });
  return `<div class="amap" role="group" aria-label="${label}">${cells.map(cell).join("")}</div><p class="marks">${marks.map((as) => `<span><i class="${as}"></i>${t(`addresses.${as}`)}</span>`).join("")}</p>`;
}

/**
 * The design's list tabs, one for each page of the checks, the one in view
 * marked as the current page. A count follows a tab where something waits.
 */
export function listTabs(here, unwatched, findings) {
  return tabBar("checks.tabs", [["checks"], ["checks/unwatched", unwatched], ["checks/findings", findings]], here);
}

/**
 * The tabs of an area: its overview, then each of its lists that has rows or
 * is the one in view, counted by them, so that every list of the area leads
 * to the others. Each is a link to a page of its own. With no list, none.
 */
export function areaTabs(a, here) {
  // The map is no list, so its tab has no count.
  const rows = (p) =>
    p.list === "hosts"
      ? (a.lists?.find((l) => l.kind === p.kind) ?? a[`${p.kind}s`])?.rows.length
      : a[p.list]?.rows?.length;
  const lists = PAGES.filter((p) => p.of === a.area && p.list)
    .filter((p) => (p.list === "map" ? a.map : rows(p)) || p.href === here)
    .map((p) => [p.href, rows(p)]);
  return lists.length ? tabBar("list.kinds", [[a.area], ...lists], here) : "";
}

function tabBar(label, tabs, here) {
  const words = (href) => {
    const p = PAGES.find((x) => x.href === href);
    return p.area ? "page.overview" : (p.words ?? `page.${p.page}`);
  };
  const tab = ([href, count]) =>
    `<a href="${to(href)}"${href === here ? ' aria-current="page"' : ""}>${t(words(href))}${count ? `<span class="count">${number(count)}</span>` : ""}</a>`;
  return `<nav class="tabs" aria-label="${esc(t(label))}">${tabs.map(tab).join("")}</nav>`;
}

/**
 * A list of a kind of thing: its head, its views and the list bar, the table,
 * what a screen reader is told when it changes, and what it holds, which is
 * the line under its screen's title. bar and body are apart, so that typing
 * in the search field redraws the rows and not the field. all are the list's
 * rows, rows those narrowed already and cells theirs, each by column. sub and
 * holds are lines of the list's own, in place of its sources.
 */
function listOf({ id, title, sources = [], sub, holds, columns, all, rows, cells, chips, view, views = "" }) {
  // An address can name a column this list doesn't have.
  if (view.sort && !columns.some((c) => c.id === view.sort)) view = { ...view, sort: undefined, desc: false };
  const n = all.length;
  const counted = `${title}, ${t("list.count", { shown: rows.length, total: n })}`;
  const body = cells.map((cs, i) => ({
    id: `${rows[i].source}/${rows[i].ref ?? rows[i].id ?? rows[i].name}`,
    cells: cs,
  }));
  // A column whose rows all say one thing has nothing to narrow.
  const worth = chips.filter((c) => c.id === "state" || c.options.length > 1 || view[c.id]);
  return {
    head: `<div><h2 id="${id}-title">${title}</h2><p>${sub ?? esc(list(sources))}</p></div>`,
    holds: holds ?? sub ?? t("list.holds", { n, sources }),
    bar: `${views}${listBar({ label: title, chips: worth, view, shown: rows.length, total: n })}`,
    body: `${table(columns, body, view, counted)}${rows.length ? "" : noMatch()}`,
    said: sortedBy(columns, view, counted),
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
 * is its check's (ADR 0018 (ties)). Nothing where the source says nothing is wrong.
 */
const reading = (r) => toned(r.tone, say(r.says));

/**
 * The Checks screen's list: every check, its results said in words as the
 * strip's ticks are drawn, its area and its check engine, its name opening
 * its close-up, or its problem's. Where one engine
 * gives all the checks, its column and chip are left out.
 */
export function checksTable(all, view) {
  const engines = [...new Set(all.rows.map((r) => r.source))];
  const areaName = (a) => (a ? t(`area.${a}`) : "");
  // Why one fails, and what its engine says of its health.
  const says = (c) => [c.health && say(c.health), c.failing && esc(c.why || "")].filter(Boolean).join(" · ");
  const columns = [
    { id: "name", label: "col.check" },
    all.rows.some((r) => says(r.row)) && { id: "says", label: "closeup.details", opt: true, words: true, plain: true },
    engines.length > 1 && { id: "source", label: "col.engine", opt: true },
    { id: "area", label: "col.area", opt: true },
    { id: "recent", label: "col.recent" },
    all.rows.some((r) => r.ms !== null) && { id: "ms", label: "col.response", opt: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const top = slowest(all.rows.map((r) => r.row));
  const cells = rows.map(({ row: c, href }) => ({
    name: named(c.state, areaIcon(c.area), c.name, `href="${esc(href)}"`, by(c)),
    says: says(c),
    area: areaName(c.area),
    recent: strip(c.recent, c.lately),
    ms: c.failing ? "" : responses(c, top),
    source: esc(c.source),
  }));
  return listOf({
    id: "list",
    title: t("page.checks"),
    sources: engines,
    columns,
    all: all.rows,
    rows,
    cells,
    chips: [
      stateChip(all.rows),
      chipOf(all.rows, "area", "col.area", areaName, AREAS),
      chipOf(all.rows, "source", "col.engine"),
    ],
    view,
  });
}

/**
 * The Apps area's list: each app, its state and how fast its check answered,
 * its name opening its close-up, and the button that pins it to the overview
 * in this browser: pins are the names pinned. Where an app is down, nothing
 * else on the row says why: its close-up has its check.
 */
export function appsTable(all, view, pins = []) {
  const columns = [
    { id: "name", label: "col.name" },
    all.rows.some((r) => r.row.link.description) && {
      id: "says",
      label: "closeup.details",
      opt: true,
      words: true,
      plain: true,
    },
    all.rows.some((r) => r.ms !== null) && { id: "ms", label: "col.response" },
    { id: "pin", label: "pinned.title", plain: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const top = slowest(all.rows.map((r) => r.row.check));
  const pin = (name) => {
    const on = pins.includes(name);
    // Eight are pinned at most, so the rest wait until one is let go.
    const full = !on && pins.length >= PINS;
    return `<button class="icon-btn pin" type="button" data-pin="${esc(name)}" aria-pressed="${on}"${full ? ` disabled title="${t("pin.full", { n: PINS })}"` : ""} aria-label="${t(on ? "pin.unpin" : "pin.pin", { name })}">${svg("pin")}</button>`;
  };
  const cells = rows.map((r) => ({
    name: named(r.state, "apps", r.name, `href="${thingAddress("app", r.source, r.name)}"`),
    says: esc(r.row.link.description ?? ""),
    ms: r.ms === null ? "" : responses(r.row.check, top),
    pin: pin(r.name),
  }));
  return listOf({
    id: "hosts",
    title: t("side.apps"),
    sub: t("apps.list_hint"),
    columns,
    all: all.rows,
    rows,
    cells,
    chips: [stateChip(all.rows)],
    view,
  });
}

/**
 * The Unwatched screen's list: each app and tool no check watches, its state
 * unknown, with the link that opens it.
 */
export function unwatchedTable(all, view) {
  const columns = [
    { id: "name", label: "col.name" },
    all.rows.some((r) => r.row.description) && {
      id: "says",
      label: "closeup.details",
      opt: true,
      words: true,
      plain: true,
    },
    { id: "source", label: "col.kind" },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const kind = (k) => t(`kind.${k}`);
  const cells = rows.map(({ row: l, source }) => ({
    name: named("unknown", "apps", l.name, `href="${esc(l.url)}" target="_blank" rel="noopener"`),
    says: esc(l.description ?? ""),
    source: kind(source),
  }));
  return listOf({
    id: "list",
    title: t("page.unwatched"),
    columns,
    all: all.rows,
    rows,
    cells,
    chips: [chipOf(all.rows, "source", "col.kind", kind)],
    view,
  });
}

// A finding's kind as its words are keyed, where the address has a hyphen.
const WHILE = { "new-clients": "new_clients" };

/**
 * The Findings screen's list: the four addresses a check engine may run, each
 * with what makes it fail and what it says now, and a pill that copies its
 * address. Four rows that never change in number, so it has no search, chips
 * or sorting.
 */
export function findingsTable(all) {
  const columns = [
    { id: "name", label: "col.address", plain: true },
    { id: "fails", label: "col.fails_while", plain: true, opt: true },
    { id: "says", label: "col.found", plain: true, opt: true },
    { id: "copy", label: "col.copy", plain: true },
  ];
  const body = all.rows.map(({ row: f, state }) => ({
    id: f.address,
    cells: {
      name: `<span class="nm">${stateIcon(state, true, 12)}${code(`/${f.address}`)}</span>`,
      fails: t(`finding.while.${WHILE[f.kind] ?? f.kind}`, { n: Number(/days=(\d+)/.exec(f.address)?.[1]) || 0 }),
      says: say(f.says),
      copy: `<button type="button" class="action" data-copy="${esc(to(f.address))}">${svg("copy")}<span>${t("finding.copy")}</span></button>`,
    },
  }));
  const title = t("page.findings");
  const counted = `${title}, ${t("list.count", { shown: body.length, total: body.length })}`;
  return {
    bar: "",
    body: table(columns, body, {}, counted),
    said: counted,
  };
}

// What a phone's row of each kind shows beside its name: the one or two
// columns that tell its rows apart. The rest are left out there.
const ON_PHONE = {
  client: ["joins"],
  device: ["up"],
  port: ["speed"],
  wifi: ["clients"],
  segment: ["subnet"],
  store: ["room"],
  certificate: ["until"],
};

/**
 * One list of an area's things as the design's list: a name that opens the
 * close-up, then the columns the kind has, each fact the source gives, what it
 * says of the thing, and the processor, memory and uptime of a device. A
 * client's are whose it is, what it joins through, its address and when it was
 * last seen; its segment is a chip. of is { kind, rows } as page() says it,
 * and now the moment a client was last seen before.
 */
export function thingsTable(of, view, now) {
  const { kind, rows: all } = of;
  const client = kind === "client";
  const sources = [...new Set(all.map((r) => r.source))];
  const has = (k) => all.some((r) => r[k] !== null && r[k] !== undefined);
  // A source's words of a thing that isn't well, then what it adds of it. A
  // client's is its MAC address, and a certificate's is a column already.
  const said = (r) =>
    client || kind === "certificate"
      ? ""
      : [
          r.value && (NOT_WELL.has(r.tone) || (homeOf(kind).of === "storage" && kind !== "store"))
            ? toned(r.tone, say(r.value))
            : "",
          r.detail && sayCode(r.detail),
        ]
          .filter(Boolean)
          .join(" · ");
  const facts = [...new Map(all.flatMap((r) => r.facts.map((f) => [f.label.key, f]))).values()]
    .map(({ label }) => ({ id: factColumn(label), label: label.key }))
    // Who issued a certificate can be as long as its every domain.
    .map((c) => ({
      ...c,
      words: c.id === "issuer",
      num: typeof all.find((r) => r[c.id] !== undefined)[c.id] === "number",
    }));
  const fact = (id) => facts.find((c) => c.id === id);
  const columns = [
    { id: "name", label: "col.name" },
    ...(client
      ? [has("person") && { id: "person", label: "col.person" }, fact("joins"), fact("address")]
      : facts.filter((c) => !c.num)),
    sources.length > 1 && { id: "source", label: "col.source" },
    all.some(said) && { id: "value", label: "closeup.details", words: true, plain: true },
    ...(client ? [] : facts.filter((c) => c.num)),
    has("cpu") && { id: "cpu", label: "col.cpu", num: true },
    has("ram") && { id: "ram", label: "col.ram", num: true },
    !client && has("up") && { id: "up", label: "col.up", num: true },
    client && has("last") && { id: "last", label: "col.seen", num: true },
  ]
    .filter(Boolean)
    .map((c) => ({ ...c, opt: c.id !== "name" && !(ON_PHONE[kind] ?? ["value"]).includes(c.id) }));
  // A view that needs what a row has only where Overlook has a memory is left out without one.
  const fixed = (VIEWS[kind] ?? []).filter((v) => !v.needs || all.some((r) => r[v.needs]));
  // A list of certificates opens with the one that ends first.
  const sorted = kind === "certificate" && !view.sort ? { ...view, sort: "until" } : view;
  const rows = narrow(all, sorted, fixed);
  const percent = (f) => (f === null ? "" : t("percent", { n: Math.round(100 * f) }));
  const cells = rows.map((r) => ({
    name: named(
      r.state,
      kindIcon(kind),
      r.name,
      `href="${thingAddress(r.kind, r.source, r.id)}"`,
      r.seen?.new ? newMark() : "",
    ),
    person: r.person ? esc(r.person) : `<span class="gone">—</span>`,
    source: esc(r.source),
    value: said(r),
    up: r.up === null ? "" : span(r.up),
    last: r.up !== null ? t("ago.now") : r.seen ? ago(new Date(r.seen.last), now) : "",
    cpu: percent(r.cpu),
    ram: percent(r.ram),
    ...Object.fromEntries(
      r.facts.map((f) => [factColumn(f.label), (MACHINE_FACTS.has(f.label.key) ? sayCode : say)(f.value)]),
    ),
    // A store's room is a share, so it is drawn as one beside its number.
    ...(kind === "store" && r.row.meter
      ? {
          room: `<span class="room">${meter(r.row.meter, 20, r.state, roomSaid(r.row.meter))}<span>${percent(r.row.meter.used / r.row.meter.total)}</span></span>`,
        }
      : {}),
  }));
  const segments = counts(all, "segment");
  segments.delete(undefined);
  const fresh = all.filter((r) => r.seen?.new).length;
  return listOf({
    id: "hosts",
    title: t(`things.${kind}`),
    sources,
    holds: client
      ? [
          t("holds.clients", { n: all.length }),
          segments.size && t("holds.segments", { n: segments.size }),
          fresh && t("holds.new", { n: fresh }),
        ]
          .filter(Boolean)
          .join(" · ")
      : undefined,
    columns,
    all,
    rows,
    cells,
    chips: [
      stateChip(all),
      ...(client ? [chipOf(all, "segment", "unifi.fact.segment"), chipOf(all, "wifi", "things.wifi")] : []),
      chipOf(all, "source", "col.source"),
    ],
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
    { id: "name", label: "col.name" },
    { id: "what", label: "col.what", opt: true },
    all.rows.some((r) => r.host) && { id: "host", label: "col.host", opt: true },
    sources.length > 1 && { id: "source", label: "col.source", opt: true },
    { id: "says", label: "col.says", words: true, plain: true },
    all.rows.some((r) => r.up !== null) && { id: "up", label: "col.up", num: true, opt: true },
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
    name: named(r.state, "box", r.name, `href="${thingAddress("guest", r.source, r.ref)}"`),
    what: what(r.what),
    host: host(r),
    source: esc(r.source),
    says: r.says ? reading(r) : "",
    up: r.up === null ? "" : span(r.up),
  }));
  return listOf({
    id: "hosts",
    title: t("page.guests"),
    sources,
    columns,
    all: all.rows,
    rows,
    cells,
    chips: [
      stateChip(all.rows),
      chipOf(all.rows, "what", "col.what", what, WHATS),
      chipOf(all.rows, "source", "col.source"),
    ],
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
    { id: "name", label: "col.stack" },
    sources.length > 1 && { id: "source", label: "col.source", opt: true },
    { id: "running", label: "col.running", num: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const cells = rows.map((r) => ({
    name: named(r.state, "stack", r.name, `href="${thingAddress("stack", r.source, r.name)}"`),
    source: esc(r.source),
    running: t("stack.running", { running: r.running, n: r.total }),
  }));
  return listOf({
    id: "hosts",
    title: t("page.stacks"),
    sources,
    columns,
    all: all.rows,
    rows,
    cells,
    chips: [stateChip(all.rows), chipOf(all.rows, "source", "col.source")],
    view,
  });
}

/**
 * The Network area's resolvers as the design's list: whether each blocks, its
 * lookups and the share it blocked, and a way into its close-up. Its own name
 * is its source, so there is no column for it.
 */
export function resolversTable(all, view) {
  const columns = [
    { id: "name", label: "col.resolver" },
    all.rows.some((r) => r.blocking) && { id: "blocking", label: "resolver.blocking", opt: true, plain: true },
    all.rows.some((r) => r.detail) && { id: "says", label: "closeup.details", opt: true, words: true, plain: true },
    { id: "lookups", label: "col.lookups", num: true, opt: true },
    { id: "blocked", label: "col.blocked", num: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const cells = rows.map((r) => ({
    name: named(r.state, "dns", r.name, `href="${thingAddress("resolver", r.source, r.name, r.product)}"`),
    blocking: r.blocking ? say(r.blocking) : "",
    says: r.detail ? say(r.detail) : "",
    lookups: r.silent ? `<span class="gone">—</span>` : r.lookups === null ? "" : number(r.lookups),
    blocked: r.silent
      ? `<span class="gone">— ${t("setup.didnt")}</span>`
      : r.blocked === null
        ? ""
        : t("percent", { n: r.blocked }),
  }));
  return listOf({
    id: "resolvers",
    title: t("section.resolvers"),
    sub: esc(list(all.rows.map((r) => r.name))),
    columns,
    all: all.rows,
    rows,
    cells,
    chips: [stateChip(all.rows)],
    view,
  });
}

/**
 * The Security area's routes as the design's list: what each is called, where
 * it sends traffic, what its source says of it, and the source where more than
 * one gives routes.
 */
export function routesTable(all, view) {
  const sources = [...new Set(all.rows.map((r) => r.source))];
  // Its kind, and what is wrong where its source says so.
  const says = (r) => [r.kind && toned(r.tone, say(r.kind)), r.detail && say(r.detail)].filter(Boolean).join(" · ");
  const columns = [
    { id: "name", label: "col.route" },
    { id: "to", label: "col.sends_to" },
    { id: "says", label: "closeup.details", opt: true, words: true, plain: true },
    sources.length > 1 && { id: "source", label: "col.source", opt: true },
  ].filter(Boolean);
  const rows = narrow(all.rows, view);
  const cells = rows.map((r) => ({
    name: named(r.state, "globe", r.title, `href="${thingAddress("route", r.source, r.name)}"`),
    to: code(r.to),
    says: says(r),
    source: esc(r.source),
  }));
  return listOf({
    id: "routes",
    title: t("section.routes"),
    sources,
    columns,
    all: all.rows,
    rows,
    cells,
    chips: [stateChip(all.rows), chipOf(all.rows, "source", "col.source")],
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
  p.lacking?.length
    ? `<span data-tip="${tip(esc(list(p.lacking)), [], t("figure.gave_none"))}">${t("figure.of_sources", { n: p.sources.length, total: p.sources.length + p.lacking.length })}</span>`
    : "";

/** A summary's parts: each part's texts one after the other, the parts apart. */
export const summary = (parts) => parts.map((part) => part.map(say).join(" ")).join(" · ");

/**
 * The headline's last 24 hours: a cell an hour, the newest at the right, in
 * ember where there was a problem and in yellow where a check only failed,
 * with nothing where no check was watched yet. In words for a screen reader:
 * how many problems there were, how long they lasted and how many hours had a
 * failure.
 */
export function lastDay({ hours, problems, ms, failing }) {
  const said = [
    ...(problems ? [t("week.problems", { n: problems }), t("week.in_all", { ms })] : [t("week.no_problems")]),
    ...(failing ? [t("status.day_failing", { n: failing })] : []),
  ];
  const cells = hours.map((h, i) => {
    const state = h.state ?? "unknown";
    const words = cellSaid({ from: h.at, to: h.to, state, checks: h.checks, events: [] });
    return `<i class="${state}"${keyedAttrs(words, i === hours.length - 1)}></i>`;
  });
  const ticks = [0, 6, 12, 18].map((i) => `<span>${clock(hours[i].at)}</span>`);
  return `<p class="eyebrow">${t("status.day")}</p><span class="spoken">${said.join(" · ")}</span>
    <div class="cells">${cells.join("")}</div>
    <div class="ticks" aria-hidden="true">${ticks.join("")}<span>${t("status.now")}</span></div>`;
}

/**
 * Hours as ticks, grey with the newest in ink, the highest the full height.
 * Each takes its attributes from marks: its hover box, and where the keys
 * reach it, its name. A tick with no name is empty, so a screen reader passes
 * over it.
 */
export function hourTicks(hours, marks = []) {
  const max = Math.max(...hours) || 1;
  const ticks = hours.map((v, i) => `<i style="--h:${(Math.max(0, v) / max).toFixed(2)}"${marks[i] ?? ""}></i>`);
  return `<span class="tk">${ticks.join("")}</span>`;
}

/** A value as a figure shows it: its number, then what follows the number smaller, such as % or days. */
const figured = (value) => say(value).replace(/([^\d]+)$/, "<small>$1</small>");

/**
 * An area's tile on the overview, which opens the area: its icon in a box,
 * its name, what it holds and, where it isn't up, its state; its one figure
 * beside the ticks of its last hours, each saying its hour in a figure's
 * hours' words; and a line at its foot, its worst. The area's name is the
 * link, stretched over the tile, so that the ticks the keys reach aren't
 * inside it.
 */
export function areaTile({ area, state, holds, figure, ticks, said, foot }, now) {
  const { icon, href } = PAGES.find((p) => p.area === area);
  const what = figure
    ? `<span class="tv">${figured(figure.value)}${figure.unit ? `<small> ${say(figure.unit)}</small>` : ""}</span><span class="tl">${say(figure.label)}</span>`
    : "";
  const last = (said?.length ?? 0) - 1;
  const marks = (said || []).map((v, k) =>
    keyedAttrs(hourTip(hourStart(k, said.length, now), [[HOURS, say(figure.label), say(v)]], k === last), k === last),
  );
  return `<div class="area-tile" data-area="${area}">
    <span class="tile-h"><span class="ibox">${svg(icon)}</span><span class="nm"><a href="${to(href)}"><b>${t(`area.${area}`)}</b></a><span>${sideBySide(holds.map(say))}</span></span>${state ? statePill(state) : ""}</span>
    ${what}${ticks ? hourTicks(ticks, marks) : ""}
    <span class="ts">${foot.mark ? stateIcon(foot.mark, true, 12) : ""}<span>${foot.text.map(say).join(" · ")}</span></span></div>`;
}

/** A figure's hours as series: its own, then the part within them, if any. */
const seriesOf = (f) => [{ label: f.label, hours: f.hours }, ...(f.within ? [f.within] : [])];

/**
 * Figures side by side, as one strip: each its label, with a notice's mark
 * where its source says something of it is wrong, its number and unit, a line
 * on it, such as how it stands to yesterday, and its hours, its shares and
 * its meters. A value is a number, or a text such as a share.
 *
 * A label has no room for its source, so the line under the number starts with
 * it. A tile several figures share is none of their sources': each of the
 * others is named after its number, and every one in the bar. One added up
 * from some of its sources says so.
 */
export const figureStrip = (tiles, now) =>
  tiles
    .map((f) => {
      const hours = f.hours || [];
      const series = seriesOf(f);
      const colours = seriesColours(series.length);
      const marks = hours.map((_, k) =>
        hoverBox(hourTip(hourStart(k, hours.length, now), countRows(series, colours, k), k === hours.length - 1)),
      );
      const line = f.wide
        ? ""
        : f.also
          ? list(f.also.map(also))
          : [f.change && onYesterday(f.change), f.by && esc(f.by), f.detail && say(f.detail), fromSources(f)]
              .filter(Boolean)
              .join(" · ");
      const drawn = `${hours.length ? hourTicks(hours, marks) : ""}${f.shares?.length || f.wide ? shares(f) : ""}${(f.meters || []).map((m) => figureMeter(m)).join("")}`;
      const wrong = f.tone === "orange" || f.tone === "red";
      return `<div class="fig${f.wide ? " wide" : ""}"><span class="fl">${wrong ? stateIcon("notice", true, 12) : ""}<span>${say(f.label)}</span></span>
      <span class="fv">${typeof f.value === "number" ? number(f.value) : figured(f.value)}${f.unit ? `<small> ${say(f.unit)}</small>` : ""}</span>
      <span class="sub">${rise(line)}</span>${drawn ? `<span class="viz">${drawn}</span>` : ""}</div>`;
    })
    .join("");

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

// A number on a chart's scale, short once it's long: "5K".
const scaleNumber = (v) => (v >= 1000 ? compact(v) : number(v));

/** The colours of a chart's series: the whole, then its part, then any more, all greys, since a colour says a state. */
export const seriesColours = (n) => Array.from({ length: n }, (_, i) => [HOURS, PART][i] ?? OTHER);

// What an hour or a day of a count says: each series' count, a part's with its
// share of the whole and before it, then each source's own whole where several
// add up.
function countRows(series, colours, i, sources = []) {
  const whole = series[0].hours[i];
  const rows = series.map((s, k) => {
    const v = s.hours[i];
    const share = k ? ` · ${t("percent", { n: whole ? Math.round((100 * v) / whole) : 0 })}` : "";
    return [colours[k], say(s.label), `${number(v)}${share}`];
  });
  return [...rows.reverse(), ...sources.map((s) => ["", esc(s.name), number(s.hours[i])])];
}

/** An hour's words, for a figure's or a tile's hours: when it was, its rows, and whether it is this one so far. */
const hourTip = (from, rows, last) => bubble(hourTitle(from), rows, last ? t("chart.so_far") : "");

// An hour's title: "14:00 – 15:00", after its day over a long chart.
const hourTitle = (from, long = false) => `${long ? `${day(from)}, ` : ""}${clock(from)} – ${clock(+from + 3600e3)}`;

/**
 * A chart's series by colour, in a row. Those past the three colours share
 * one name, in ash, unless there is only one.
 */
function legend(series, colours) {
  const rest = series.filter((_, k) => colours[k] === OTHER);
  const named = series.map((s, k) => [colours[k], say(s.label)]).filter(([c]) => rest.length < 2 || c !== OTHER);
  if (rest.length > 1) named.push([OTHER, t("shares.others", { n: rest.length })]);
  return `<span class="legend">${named.map(([c, label]) => `<span><i style="--c:${c}"></i>${label}</span>`).join("")}</span>`;
}

// The scale: a dotted line and its number at the left, for each [per cent up, text].
const scales = (marks) =>
  marks
    .map(
      ([at, text]) =>
        `<i class="line" style="bottom:${at}%"></i><span class="scale" style="bottom:${at}%">${text}</span>`,
    )
    .join("");
const countScale = (max) => scales([0, 50, 100].map((at) => [at, scaleNumber((max * at) / 100)]));

// The stretches within a span, from and to its ends as moments.
const within = (stretches, from, to) => stretches.filter((s) => s.from < to && (!s.to || s.to > from));

/**
 * The stretches the check engines remember, washed behind a chart from from
 * to to, failing in yellow's tint and down in ember's over it, with a line
 * where each starts.
 */
const washes = (stretches, from, to, now) =>
  within(stretches, from, to)
    .sort((a, b) => (a.state === "down") - (b.state === "down"))
    .map((s) => {
      const x = (at) => (100 * (Math.min(Math.max(at, from), to) - from)) / (to - from);
      return `<i class="wash ${s.state}${s.from < from ? " cut" : ""}" style="left:${x(s.from).toFixed(2)}%;width:${(x(s.to ?? now) - x(s.from)).toFixed(2)}%"></i>`;
    })
    .join("");

// The rows a moment has for the stretches within it: what was failing or down.
const stretchRows = (stretches, from, to) =>
  within(stretches, from, to).map((s) => [TONE_COLOUR[TONE[s.state]], esc(s.name), word(s.state)]);

/**
 * A chart's frame. moments are what each step says under the pointer, as
 * [when it starts, its bubble], which the page's script shows beside a line
 * across the chart (shell.js). marks are the times under it, each [per cent
 * along, text]; every other one gives way where the chart is narrow.
 *
 * A chart by the hour is drawn for the eye: its scale, its hours and its
 * moments say nothing to a screen reader, which hears the sentence beneath it.
 */
function plot(kind, { body, marks, moments, ends = 0 }) {
  const names = marks.map(
    ([at, text, lastly], i) =>
      `<span class="${[lastly && "last", (marks.length - 1 - i) % 2 && "alt"].filter(Boolean).join(" ")}" style="left:${at.toFixed(2)}%">${text}</span>`,
  );
  return `<div class="hour-chart ${kind}" aria-hidden="true"${ends ? ` style="--ends:${ends}ch"` : ""} data-moments="${esc(JSON.stringify(moments))}"><div class="plot">${body}<i class="cur"></i><div class="moment"></div></div><div class="axis">${names.join("")}</div></div>`;
}

/**
 * How many bars before the newest its number, centred over it, reaches over, in
 * a chart of n bars wide px across. A narrow one has the width of a phone's.
 * ponytail: a character counts as 6 px, since nothing here measures text; a
 * larger type would need that number changed with it.
 */
function reached(text, n, wide) {
  const step = wide / n;
  return Math.min(n - 1, Math.max(0, Math.ceil((text.length * 6) / 2 / step + 0.5) - 1));
}

/**
 * A count as bars, oldest first, ending with this hour: the whole of each in a
 * quiet grey, and each part within it in front, from its foot, the newest the
 * brightest with its number above, clear of the bars it reaches over. Over more than two days it counts by the
 * day, a stem with a dot for each, from the first whole day it has.
 * stretches are washed behind it, and sources are each source's own whole
 * where several add up.
 */
export function bars(series, colours, now, { stretches = [], sources = [] } = {}) {
  const n = series[0].hours.length;
  if (n < 2) return "";
  const by = byDay(n, now);
  const steps = by ? by.starts : Array.from({ length: n }, (_, i) => +hourStart(i, n, now));
  const shown = by ? series.map(by.sum) : series;
  const each = sources.length > 1 ? (by ? sources.map(by.sum) : sources) : [];
  const last = steps.length - 1;
  const to = (i) => steps[i + 1] ?? (by ? +new Date(steps[i]).setHours(24) : steps[i] + 3600e3);
  const max = niceMax(Math.max(...shown[0].hours));
  const pct = (v) => `${((100 * v) / max).toFixed(2)}%`;
  const cols = shown[0].hours.map((v, i) => {
    const parts = shown
      .slice(1)
      .map((s, k) => `<i style="height:${pct(s.hours[i])};--c:${colours[k + 1]}"></i>`)
      .join("");
    const clear = (wide) => pct(Math.max(...shown[0].hours.slice(last - reached(number(v), steps.length, wide))));
    const top =
      i === last ? `<b class="newest" style="--wide:${clear(800)};--narrow:${clear(280)}">${number(v)}</b>` : "";
    return `<span class="hour">${top}<i class="whole" style="height:${pct(v)};--c:${HOURS}"></i>${parts}</span>`;
  });
  const moments = steps.map((from, i) => [
    from,
    bubble(
      by ? (i === last ? today() : day(from)) : hourTitle(from, n > 24),
      [...countRows(shown, colours, i, each), ...stretchRows(stretches, from, Math.min(to(i), now))],
      i === last && !by ? t("chart.so_far") : "",
    ),
  ]);
  const marks = steps
    .map((from, i) => [(100 * (i + 0.5)) / steps.length, by ? weekday(from) : clock(from), from])
    .filter(([, , from]) => by || new Date(from).getHours() % (n > 24 ? 6 : 3) === 0)
    .map(([at, text]) => [at, text]);
  if (by) marks[last][1] = today();
  return plot(by ? "days" : "bars", {
    body: `${washes(stretches, steps[0], to(last), now)}${countScale(max)}<div class="cols">${cols.join("")}</div>`,
    marks,
    moments,
  });
}

// Over more than two days, the first whole day's start and each after it, and
// how to add hours up by them.
function byDay(n, now) {
  if (n <= 48) return null;
  const at = Array.from({ length: n }, (_, i) => i).filter((i) => hourStart(i, n, now).getHours() === 0);
  return {
    starts: at.map((i) => +hourStart(i, n, now)),
    sum: (s) => ({
      ...s,
      hours: at.map((from, k) => s.hours.slice(from, at[k + 1] ?? n).reduce((a, v) => a + v, 0)),
    }),
  };
}

/** The places of the most series with the highest mean, in their order. */
export function busiest(series, most) {
  const mean = (s) => s.hours.reduce((a, v) => a + v, 0) / (s.hours.length || 1);
  return series
    .map((s, k) => [mean(s), k])
    .sort((a, b) => b[0] - a[0])
    .slice(0, most)
    .map(([, k]) => k)
    .sort((a, b) => a - b);
}

/** The lines past the three colours: ash, named together. */
const OTHER = "var(--o-series-other)";

/**
 * Each level's colour: alone, a thin line in grey ink; up to three, their
 * slot's; past three, the highest over the hours theirs and the rest ash.
 * charts are a screen's: those of the same things as these choose together,
 * so that a host has one colour in all of them.
 */
export function lineColours(series, charts = []) {
  if (series.length === 1) return ["var(--o-series-line)"];
  const names = (all) => all.map((s) => say(s.label)).join();
  const alike = charts.map((c) => c.series).filter((all) => names(all) === names(series));
  const over = alike.length ? series.map((_, k) => ({ hours: alike.flatMap((all) => all[k].hours) })) : series;
  const kept = new Set(busiest(over, SERIES.length));
  let slot = 0;
  return series.map((_, k) => (kept.has(k) ? SERIES[slot++] : OTHER));
}

// Names at lines' ends, each [per cent up, text], moved apart where two would
// sit on one another.
function apart(names) {
  const gap = 12;
  const out = names.toSorted((a, b) => a[0] - b[0]);
  out.forEach((e, i) => {
    if (i) e[0] = Math.max(e[0], out[i - 1][0] + gap);
  });
  for (let i = out.length - 1, top = 100; i >= 0; i--, top -= gap) out[i][0] = Math.min(out[i][0], top);
  return out;
}

/**
 * Levels by the hour as lines from 0 to 100%, oldest first, ending now, in
 * the colours its legend has, such as each host's processor. One alone ends in
 * a dot with its value; several are named at their ends. A moment has every
 * line, highest first. stretches are washed behind them.
 */
export function lines(series, colours, now, { stretches = [] } = {}) {
  const n = series[0].hours.length;
  if (n < 2) return "";
  const at = (i) => hourStart(i, n, now);
  const percent = (v) => t("percent", { n: Math.round(v) });
  const path = (h) => h.map((v, i) => `${i ? "L" : "M"}${i},${(100 - v).toFixed(2)}`).join("");
  // The grey ones first, so the coloured ones are drawn over them.
  const strokes = series
    .map((s, k) => [colours[k], `<path class="stroke" d="${path(s.hours)}" style="stroke:${colours[k]}"/>`])
    .sort((a, b) => (b[0] === OTHER) - (a[0] === OTHER))
    .map(([, line]) => line)
    .join("");
  const moments = Array.from({ length: n }, (_, i) => {
    const rows = series
      .map((s, k) => ({ v: s.hours[i], row: [colours[k], say(s.label), percent(s.hours[i])] }))
      .sort((a, b) => b.v - a.v)
      .map((r) => r.row);
    const washed = stretchRows(stretches, +at(i), Math.min(+at(i) + 3600e3, now));
    return [+at(i), bubble(hourTitle(at(i), n > 24), [...rows, ...washed], i === n - 1 ? t("chart.so_far") : "")];
  });
  let end = "";
  let ends = 0;
  if (series.length === 1) {
    // Its value stands clear of the line before it.
    const { hours } = series[0];
    const high = Math.max(...hours.slice(-Math.ceil(n * 0.15)));
    end = `<i class="dot" style="bottom:${hours[n - 1]}%"></i><b class="newest" style="bottom:${high}%">${percent(hours[n - 1])}</b>`;
  } else {
    const named = series
      .map((s, k) => [s.hours[n - 1], say(s.label), colours[k], s.label.name?.length ?? 8])
      .filter(([, , c]) => c !== OTHER);
    ends = Math.min(12, Math.max(...named.map(([, , , long]) => long)));
    end = apart(named)
      .map(([up, label]) => `<span class="end" style="bottom:${up.toFixed(2)}%">${label}</span>`)
      .join("");
  }
  return plot("lines", {
    body: `${washes(stretches, +at(0), now, now)}${scales([0, 50, 100].map((v) => [v, percent(v)]))}
    <svg viewBox="0 0 ${n - 1} 100" preserveAspectRatio="none" aria-hidden="true">${strokes}</svg>${end}`,
    marks: lineMarks(n, now),
    moments,
    ends,
  });
}

// The times under n hours of lines: over more than two days, each day where it
// starts, the last named today; over fewer, every sixth hour, then now. One
// that would run into the last gives way.
function lineMarks(n, now) {
  const hours = Array.from({ length: n }, (_, i) => hourStart(i, n, now));
  const x = (i) => (100 * i) / (n - 1);
  const long = n > 48;
  // Past a week, one day in every so many is named, by its date.
  const step = Math.ceil(n / 24 / 8);
  const marks = hours
    .map((d, i) => [x(i), d])
    .filter(([, d]) => d.getHours() % (long ? 24 : 6) === 0)
    .filter((_, i, all) => !long || (i < all.length - 1 && (all.length - 1 - i) % step === 0))
    .map(([at, d]) => [at, long ? (step > 1 ? day(d) : weekday(d)) : clock(d)]);
  return [...marks.filter(([at]) => at < (long ? 94 : 90)), [100, long ? today() : rightNow(), true]];
}

/**
 * The switch over the range a screen's charts show, between the last day and
 * every hour the longest of them has; none where there is nothing more.
 */
export function rangeSwitch(charts, range) {
  const all = Math.max(0, ...charts.map((c) => c.series[0].hours.length));
  if (all <= 24) return "";
  return `<div class="pills">${[24, all]
    .map(
      (h) =>
        `<button type="button" data-hours="${h === all ? "all" : h}" aria-pressed="${h === 24 ? range === 24 : range !== 24}">${h === all ? t("chart.days", { n: Math.round(all / 24) }) : t("timeline.range_24h")}</button>`,
    )
    .join("")}</div>`;
}

/**
 * What a chart says in words, under it: a count's sums and its busiest hour or
 * day; a level's range, its highest and where it is now, or of several, which
 * was the highest; then whose stretches are washed behind it.
 */
function says(c, series, stretches, now) {
  const n = series[0].hours.length;
  const from = hourStart(0, n, now);
  const on = (i) => {
    const at = hourStart(i, n, now);
    return n > 24 ? `${day(at)}, ${clock(at)}` : clock(at);
  };
  const said = [];
  if (c.measures) {
    const percent = (v) => t("percent", { n: Math.round(v) });
    const [high, i, of] = series
      .flatMap((s) => s.hours.map((v, i) => [v, i, s]))
      .reduce((a, b) => (b[0] > a[0] ? b : a));
    said.push(
      series.length === 1
        ? t("chart.says_level", {
            low: percent(Math.min(...of.hours)),
            high: percent(high),
            at: on(i),
            last: percent(of.hours[n - 1]),
          })
        : t("chart.says_highest", {
            name: of.label.name ?? t(of.label.key, of.label.args),
            high: percent(high),
            at: on(i),
          }),
    );
  } else {
    const by = byDay(n, now);
    const [whole, ...parts] = by ? series.map(by.sum) : series;
    const sum = (s) => s.hours.reduce((a, v) => a + v, 0);
    const all = sum(whole);
    const most = Math.max(...whole.hours);
    const i = whole.hours.indexOf(most);
    said.push(
      [
        `${say(whole.label)} ${number(all)}`,
        ...parts.map((s) => `${say(s.label)} ${t("percent", { n: all ? Math.round((1000 * sum(s)) / all) / 10 : 0 })}`),
      ].join(" · "),
      t("chart.says_busiest", { at: by ? day(by.starts[i]) : on(i), n: most }),
    );
  }
  const washed = within(stretches, from, now);
  if (washed.length) said.push(t("chart.washed", { names: [...new Set(washed.map((s) => s.name))] }));
  return said.join(" · ");
}

/**
 * The overview's one chart: today's hours as bars, the figures over it naming
 * its series, so it has no head; what it says is for a screen reader.
 */
export const todayChart = (series, now) =>
  `${bars(series, seriesColours(series.length), now)}<p class="spoken">${says({}, series, [], now)}</p>`;

/**
 * A chart over its last range hours or all it has: its title and the range,
 * its legend where it has several series, the chart, and what it says in
 * words, with its values in a table one press away. bare is a close-up's, its
 * title an eyebrow and no tile round it; beside is the charts it stands among.
 */
export function chart(c, range, now, { bare = false, beside = [c] } = {}) {
  const all = c.series[0].hours.length;
  const n = Math.min(range, all);
  const last = (x) => ({ ...x, hours: x.hours.slice(all - n) });
  const series = c.series.map(last);
  const colours = c.measures ? lineColours(series, beside) : seriesColours(series.length);
  const stretches = c.stretches ?? [];
  const over = n <= 24 ? t("chart.day") : t("chart.all", { ms: n * 3600e3 });
  const gone = c.silent.length ? `<span class="gone">${t("source.no_answer", { names: c.silent })}</span>` : "";
  const head = bare
    ? `<h4 class="eyebrow">${say(c.title)} · ${over}</h4>`
    : `<div><h2 class="tile-title">${say(c.title)}${by(c)}</h2><p class="detail">${[over, fromSources(c), gone].filter(Boolean).join(" · ")}</p></div>`;
  return `<section class="${bare ? "chart bare" : "tile chart"}">
    <div class="chart-head">${head}${series.length > 1 ? legend(series, colours) : ""}</div>
    ${c.measures ? lines(series, colours, now, { stretches }) : bars(series, colours, now, { stretches, sources: c.sources.map(last) })}
    <p class="says">${says(c, series, stretches, now)}</p>${values(c, series, now)}</section>`;
}

/**
 * A chart's values as a table, folded until it is asked for: a row for each
 * hour or, as the bars have it, each day, the newest first, and a column for
 * each series.
 */
function values(c, series, now) {
  const n = series[0].hours.length;
  if (n < 2) return "";
  const by = c.measures ? null : byDay(n, now);
  const shown = by ? series.map(by.sum) : series;
  const said = (v) => (c.measures ? t("percent", { n: Math.round(v) }) : number(v));
  const rows = shown[0].hours.map((_, i) => {
    const from = by ? by.starts[i] : hourStart(i, n, now);
    return `<tr><th scope="row">${by ? day(from) : n > 24 ? `${day(from)}, ${clock(from)}` : clock(from)}</th>${shown.map((s) => `<td>${said(s.hours[i])}</td>`).join("")}</tr>`;
  });
  return `<details class="values"><summary>${t("chart.values")}</summary><div tabindex="0"><table>
    <thead><tr><th scope="col">${t("col.when")}</th>${shown.map((s) => `<th scope="col">${say(s.label)}</th>`).join("")}</tr></thead>
    <tbody>${rows.reverse().join("")}</tbody></table></div></details>`;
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
export function shares(f) {
  const all = fold(f.shares || []);
  const colours = all.map((s, i) => shareColour(s, i));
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
export const choreRow = (mark, title, detail, meta, href, acts = "", data = "") => {
  // A row with controls can't be one link, since a button isn't in a link: the
  // title leads to the source and the controls take the place of where it is done.
  if (acts) {
    const name = href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${title}</a>` : title;
    return `<div class="chore" ${data}>${mark}<span class="copy"><span class="title">${name}</span>${detail ? `<span class="detail">${detail}</span>` : ""}</span>${acts}</div>`;
  }
  const copy = `${mark}<span class="copy"><span class="title">${title}</span>${detail ? `<span class="detail">${detail}</span>` : ""}</span><span class="meta">${meta}</span>`;
  return href
    ? `<a href="${esc(href)}" target="_blank" rel="noopener" class="chore">${copy}</a>`
    : `<div class="chore">${copy}</div>`;
};
