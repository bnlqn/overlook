// The pieces every page draws, as HTML strings: icons, state glyphs, logos,
// tooltips, the strip of results, rows, sections, sparklines, charts by the
// hour as bars or areas, and shares. Every value from the snapshot is escaped
// here or by t().

import { AREAS, factColumn, narrow, RECENT, STATES, thingAddress, VIEWS, WHATS } from "./page.js";
import { PAGES, to } from "./pages.js";
import { ago, clock, code, compact, day, esc, list, ms, number, say, sayCode, span, t, weekday, when } from "./text.js";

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
  globe: "globe",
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

/** The icon of a kind of thing, which a list's tab has. */
export const kindIcon = (kind) =>
  LISTED[kind]?.[2] ?? NETWORK_KINDS[kind] ?? STORAGE_KINDS[kind] ?? SECURITY_KINDS[kind] ?? homeOf(kind).icon;

/** What a kind of thing is called, as its list is. */
export const kindWords = (kind) => LISTED[kind]?.[1] ?? (kind === "app" ? "kind.app" : `things.${kind}`);

// ── The close-up ─────────────────────────────────────────────────────────

/** A fact as a name and a value, in a list so that one with no value is none. */
const fact = (name, value) => (value ? [[name, value]] : []);

/** Facts as a description list's rows. */
const factRows = (facts) => facts.map(([name, value]) => `<dt>${name}</dt><dd>${value}</dd>`).join("");

/** How many facts a close-up's head holds, so that they read in one line. */
const IN_HEAD = 3;

/**
 * A close-up, in the design's order: its head, its jump row, its sections,
 * Now, Charts and Ties, and its foot. A section with nothing in it is left
 * out, and so is its name in the jump row.
 *
 * - area and list are the words of the way back to the list it is in;
 * - h is the thing's row, as the lists have it, and kind what it is;
 * - logo is an app's, which takes the place of its kind's icon;
 * - status says after the state which check gives it, and since when;
 * - facts are [name, html], what tells this kind of thing apart: the head
 *   takes the first, and Now the rest, then more, which are facts as well, and
 *   now, what it holds besides;
 * - charts and ties are those sections' HTML;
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
  tool,
  ...foot
}) {
  // Now keeps one where it would hold nothing else.
  const head = facts.slice(0, Math.min(IN_HEAD, more.length || now ? facts.length : facts.length - 1));
  const rest = [...facts.slice(head.length), ...more];
  const sections = [
    ["now", (rest.length ? `<dl class="facts">${factRows(rest)}</dl>` : "") + now],
    ["charts", charts],
    ["ties", ties],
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
    <div class="cu-title"><span class="cu-logo">${logo ?? svg(kindIcon(kind))}</span><div><div class="cu-name"><h2 id="cu-name" tabindex="-1">${esc(h.name)}</h2>${h.seen?.new ? newMark() : ""}</div><p class="cu-status">${h.state ? `<span class="pill is-${STATE_ICON[h.state]}">${stateIcon(h.state, false, 12)}${word(h.state)}</span>` : ""}${status ? `<span>${status}</span>` : ""}</p></div></div>
    ${head.length ? `<dl class="cu-facts">${head.map((f) => `<div>${factRows([f])}</div>`).join("")}</dl>` : ""}
    <div class="cu-controls">${tool ? `<a class="cu-out" href="${esc(tool.url)}" target="_blank" rel="noopener">${t("closeup.open", { source: h.source })}${svg("out")}</a>` : ""}</div>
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
  const inner = (x) => thingPill(x.kind === "check" ? "check" : kindIcon(x.kind), esc(x.name), x.state);
  const node = (x) =>
    `<li>${x.href ? `<a class="tn" href="${x.href}">${inner(x)}</a>` : `<span class="tn">${inner(x)}</span>`}</li>`;
  const groups = (all) =>
    all
      .filter((g) => g.items.length)
      .map(
        (g) =>
          `<div class="tie-group"><h4 class="eyebrow">${t(g.head)}</h4><ul>${g.items.map(node).join("")}</ul>${(g.rest ?? []).map((r) => `<p class="detail">${r}</p>`).join("")}</div>`,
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

/** A close-up's charts, each of its own source alone, over the hours shown. */
const ownCharts = (charts, range, now) =>
  charts.map((x) => chart({ ...x, lacking: [], by: undefined }, range, now)).join("");

/**
 * The close-up of a host, a guest, a stack, a resolver or a route. c is what
 * thingCloseup() says; tool is the tool that opens its source, if the config
 * links one. now is the moment the charts end at, and range the hours they
 * show.
 */
export function closeup(kind, c, tool, now, range) {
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
      ? `<div class="meters">${h.row.meters.map(figureMeter).join("")}</div>`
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
    charts: ownCharts(charts, range, now),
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

// The facts whose values a machine wrote, in code. UniFi's own words are kept
// for a Segment's VLAN and subnet, as the source names them.
const MACHINE_FACTS = new Set(["unifi.fact.address", "unifi.fact.vlan", "unifi.fact.subnet"]);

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

// The Network's kinds of thing, by the icon each is drawn with, and a person's.
// ponytail: every client is a phone, since no source says what kind of device
// one is; take its own icon once one does.
const NETWORK_KINDS = {
  client: "phone",
  device: "switch",
  port: "plug",
  wifi: "wifi",
  segment: "network",
  person: "people",
};
// Storage's kinds of thing, and the icon each leads with.
const STORAGE_KINDS = { store: "storage", backup: "archive", backuprun: "archive", folder: "refresh" };
// Security's kinds of thing, by the icon each is drawn with.
const SECURITY_KINDS = { certificate: "shield" };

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
  const own = h.kind in STORAGE_KINDS;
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
  // A store's room is its one meter, which its row draws with no label.
  const bars = h.kind === "store" ? (h.row.meter ? [h.row.meter] : []) : (h.row.meters ?? []);
  const meters = bars.length ? `<div class="meters">${bars.map(figureMeter).join("")}</div>` : "";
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
    area: own ? "storage" : h.kind in SECURITY_KINDS ? "security" : "network",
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
    charts: online + ownCharts(kept, range, now),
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
  const node = (n, top) => {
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
    const under = shown.length ? `<ul>${shown.map((c) => node(c, false)).join("")}</ul>` : "";
    return `<li class="${[down && "dn", n.fast && "fast"].filter(Boolean).join(" ")}"><a class="tn${down ? " dn" : ""}" href="${thingAddress(row.kind, row.source, row.id)}">${thingPill(icon, says, unwell ? "notice" : row.state)}</a>${under}</li>`;
  };
  const apart =
    map.joined || map.roots.length < 2 ? "" : `<p class="detail">${t("map.apart", { names: map.sources })}</p>`;
  return `${apart}<div class="tree"><ul>${map.roots.map((n) => node(n, true)).join("")}</ul></div>`;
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
const speedWords = (mbit) => (mbit < 1000 ? t("front.mbit", { n: mbit }) : t("front.gbit", { n: mbit / 1000 }));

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
      p.speed && speedWords(p.speed),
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
    ...SPEEDS.map(([s, grey]) => `<span><i style="--c:var(--o-seq-${grey})"></i>${speedWords(s)}</span>`),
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
    "checks/findings": "page.findings",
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
 * is its check's (ADR 0018 (ties)). Nothing where the source says nothing is wrong.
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
    { id: "state", label: "col.state", plain: true },
    { id: "address", label: "col.address", plain: true },
    { id: "fails", label: "col.fails_while", plain: true },
    { id: "says", label: "col.found", plain: true },
    { id: "copy", label: "col.copy", plain: true },
  ];
  const body = all.rows.map(({ row: f, state }) => ({
    id: f.address,
    cells: {
      state: stateCell(state),
      address: `${code(`/${f.address}`)}<span class="detail also">${say(f.says)}</span>`,
      fails: t(`finding.while.${WHILE[f.kind] ?? f.kind}`, { n: Number(/days=(\d+)/.exec(f.address)?.[1]) || 0 }),
      says: say(f.says),
      copy: `<button type="button" class="action" data-copy="${esc(to(f.address))}">${svg("copy")}<span>${t("finding.copy")}</span></button>`,
    },
  }));
  const title = t("page.findings");
  const counted = `${title}, ${t("list.count", { shown: body.length, total: body.length })}`;
  return {
    head: `<span class="ibox">${svg("search")}</span><div><h2 id="list-title">${title}</h2><p>${t("findings.hint")}</p></div>`,
    bar: "",
    body: table(columns, body, {}, counted),
    said: counted,
  };
}

/**
 * The tabs of an area's lists, one for each kind of thing it has, with its
 * count, the kind in view marked as current. Each is a link to the area's
 * page with that list, so that it works without a script and the address
 * keeps it. map says whether the Network's map comes before them.
 */
export function kindTabs(lists, kind, map = false) {
  const first = map
    ? `<a href="${to("network/map")}"${kind === "map" ? ' aria-current="page"' : ""}>${t("page.map")}</a>`
    : "";
  const tab = (l) =>
    `<a href="${to(PAGES.find((p) => p.kind === l.kind).href)}" data-kind="${l.kind}"${l.kind === kind ? ' aria-current="page"' : ""}>${t(`things.${l.kind}`)}<span class="count">${number(l.rows.length)}</span></a>`;
  return `<nav class="tabs" aria-label="${esc(t("list.kinds"))}">${first}${lists.map(tab).join("")}</nav>`;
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
    ...Object.fromEntries(
      r.facts.map((f) => [factColumn(f.label), (MACHINE_FACTS.has(f.label.key) ? sayCode : say)(f.value)]),
    ),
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
  const cells = hours.map((h) => `<i class="${h.state ?? "unknown"}"></i>`);
  const ticks = [0, 6, 12, 18].map((i) => `<span>${clock(hours[i].at)}</span>`);
  return `<p class="eyebrow">${t("status.day")}</p><span class="spoken">${said.join(" · ")}</span>
    <div class="cells" aria-hidden="true">${cells.join("")}</div>
    <div class="ticks" aria-hidden="true">${ticks.join("")}<span>${t("status.now")}</span></div>`;
}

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
  // Where its history began is as far back as it has hours, whatever range it shows.
  sums.push(t("chart.began", { at: +hourStart(0, all, now) }));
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
