// The shell every page sits in: the sidebar, the screen's bar and its band, the
// bottom bar, ⌘K and the tooltips, and start(), which reads the snapshot and
// draws the page from what page() says of it.

import { choiceItems, choices, keep, kept, listen } from "./choices.js";
import { REPO } from "./config.js";
import { ask, bandRows, controlIcon, current, load, said, signOut } from "./controls.js";
import { badge, by, key, kindIcon, kindWord, MARK, stateIcon, svg, tabIcon, link as thingLink, word } from "./draw.js";
import { listenOver } from "./over.js";
import {
  aboutThing,
  asIfNow,
  everyThing,
  OPENED,
  PINNED,
  page,
  reachOf,
  readOpened,
  readPins,
  searchThings,
} from "./page.js";
import { HERE, PAGES, to } from "./pages.js";
import { age, code, drawnAt, esc, loadWords, matches, number, t, tabTitle, translate, when } from "./text.js";
import { wait } from "./waiting.js";

/** A page's name. */
export const pageName = (p) => t(p.words ?? (p.area ? `area.${p.area}` : p.page ? `page.${p.page}` : "page.overview"));

/**
 * The demo, which has no server, marks its pages (demo/main.go): it reads an
 * invented snapshot.json, as if just read, in place of the server's snapshot.
 */
const DEMO = document.documentElement.hasAttribute("data-demo");

const [HOME, CHORES, TIMELINE] = PAGES;
const CHECKS = PAGES.find((p) => p.page === "checks");
const PEOPLE = PAGES.find((p) => p.page === "people");
// Sources and Settings, at the foot of the sidebar.
const SOURCES = PAGES.find((p) => p.page === "sources");
const SETTINGS = PAGES.find((p) => p.page === "settings");

/** The page or area the one showing is a screen of, which the trail and the phone's back arrow name. */
const PARENT = HERE.of ? PAGES.find((p) => (p.area ?? p.page) === HERE.of) : null;

/** The area the page showing is in, which the sidebar marks. */
const inArea = HERE.area ?? PARENT?.area;

/** Where this browser keeps whether the sidebar is folded to its rail. */
const FOLDED = "overlook.folded";

// What the page last said, for ⌘K, the pins and the freshness.
let last = null;

// How many sources were missing at the last reading, so that the bar tells a
// screen reader only when another goes missing.
let missed = null;

// Whether the last read was answered and drawn, which the bar says when it wasn't.
let answered = true;

const $ = (id) => document.getElementById(id);

function shell() {
  const entry = (p, here, tail = "") =>
    `<a class="nav" href="${to(p.href)}"${here ? ' aria-current="page"' : ""} data-tip="${pageName(p)}">${svg(p.icon)}<span class="nm">${pageName(p)}</span>${tail}</a>`;
  const count = (id, calm = false) => `<span class="count${calm ? " calm" : ""}" id="${id}" hidden></span>`;
  const areas = PAGES.filter((p) => p.area).map(
    (p) =>
      `<a class="nav" href="${to(p.href)}"${p.area === inArea ? ' aria-current="page"' : ""} data-area="${p.area}" data-tip="${pageName(p)}" hidden>${svg(p.icon)}<span class="nm">${pageName(p)}</span><i class="slot"></i></a>`,
  );
  const group = (words, inner, id = "") =>
    `<div class="grp"${id ? ` id="${id}"` : ""}><p class="eyebrow">${t(words)}</p>${inner}</div>`;
  document.body.classList.toggle("folded", kept(FOLDED) === "1");
  // The demo is most people's first sight of Overlook, reached from a link
  // elsewhere, so a band over the page says it's a demo and leads to the
  // repository. It is no part of the page: the frame under it is the same.
  const demo = DEMO
    ? `<p class="demo-band"><b>${t("demo")}</b><a href="${REPO}" target="_blank" rel="noopener">${t("demo.repo")}${svg("out")}</a></p>`
    : "";
  // ponytail: the config gives the homelab no name, so it has the one the
  // design gives every homelab; when it does, its name goes in the small line.
  document.body.insertAdjacentHTML(
    "afterbegin",
    `${demo}<aside class="side" id="side">
      <div class="ws">
        <a class="ws-name" href="${to("")}"><span class="ws-mark">${MARK()}</span><span class="ws-text"><b>Overlook</b><small>${t("homelab.name")}</small></span><span class="spoken" id="ws-state"></span></a>
        <button class="icon-btn fold" type="button" data-fold aria-pressed="${document.body.classList.contains("folded")}" aria-label="${esc(t("side.fold"))}">${svg("sidebar")}</button>
      </div>
      <nav aria-label="Overlook">
        <div class="grp">
          ${entry(HOME, HERE === HOME, count("problem-count"))}
          ${entry(CHORES, HERE === CHORES, count("chore-count", true))}
          ${entry(TIMELINE, HERE === TIMELINE)}
        </div>
        ${group("side.areas", areas.join(""))}
        ${group("side.watching", entry(CHECKS, [CHECKS, ...PAGES.filter((p) => p.of === "checks")].includes(HERE), count("check-count", true)) + entry(PEOPLE, HERE === PEOPLE).replace("<a ", "<a data-people hidden "))}
        <div class="grp" id="side-pinned" hidden><p class="eyebrow">${t("side.pinned")}</p><div></div></div>
        <div class="grp">${entry(SOURCES, HERE === SOURCES, count("source-count", true))}${entry(SETTINGS, HERE === SETTINGS || HERE.of === "settings")}</div>
      </nav>
    </aside>
    <nav class="bbar" aria-label="Overlook">
      <a class="bb" href="${to("")}"${HERE === HOME ? ' aria-current="page"' : ""}>${svg("pulse")}${pageName(HOME)}${count("bar-count")}</a>
      <button class="bb" type="button" data-sheet="areas-sheet" aria-expanded="false" aria-controls="areas-sheet"${inArea ? ' aria-current="page"' : ""}>${svg("apps")}${t("side.areas")}</button>
      <button class="bb" type="button" data-palette>${svg("search")}${t("search")}</button>
      <a class="bb" href="${to("chores")}"${HERE === CHORES ? ' aria-current="page"' : ""}>${svg("chore")}${pageName(CHORES)}${count("bar-chore-count", true)}</a>
      <a class="bb" href="${to("timeline")}"${HERE === TIMELINE ? ' aria-current="page"' : ""}>${svg("clock")}${pageName(TIMELINE)}</a>
    </nav>
    <div class="sheet" id="areas-sheet" role="group" aria-label="${t("side.areas")}"></div>
    <div class="sheet menu" id="more-sheet" role="group" aria-label="${esc(t("bar.more"))}">${entry(CHECKS, false)}${entry(PEOPLE, false).replace("<a ", "<a data-people hidden ")}${entry(SOURCES, false)}${entry(SETTINGS, false)}</div>
    <div class="scrim" data-menu></div>`,
  );
  // The trail says where the owner is, each step a link but the last; on a
  // phone it is the last alone, after a way back to the parent.
  const trail = [PARENT, HERE].filter(Boolean);
  const steps = trail
    .map((p, i) =>
      i < trail.length - 1
        ? `<li><a href="${to(p.href)}">${pageName(p)}</a>${svg("chevron")}</li>`
        : `<li aria-current="page">${pageName(p)}</li>`,
    )
    .join("");
  const back = PARENT
    ? `<a class="icon-btn back" href="${to(PARENT.href)}" aria-label="${esc(pageName(PARENT))}">${svg("chevron", "ic flip")}</a>`
    : "";
  // The ⋯ menu is the overview's, where a phone finds what the bottom bar has no room for.
  const more =
    HERE === HOME
      ? `<button class="icon-btn more" type="button" data-sheet="more-sheet" aria-expanded="false" aria-controls="more-sheet" aria-label="${esc(t("bar.more"))}">${svg("more")}</button>`
      : "";
  const screen = document.createElement("div");
  screen.className = "screen";
  screen.innerHTML = `<div class="top"><header class="bar">
      ${back}<nav class="crumbs" aria-label="${esc(t("bar.where"))}"><ol>${steps}</ol></nav>
      <span class="bar-end">
        <a class="fresh" id="fresh" href="${to(SOURCES.href)}"></a><span class="spoken" id="fresh-said" role="status"></span>
        <button class="kbd-btn" type="button" data-palette>${svg("search")}<span>${t("search")}</span>${key("command", "K")}</button>${more}
        <button class="icon-btn who" type="button" data-signout hidden data-tip="${esc(t("signout"))}" aria-label="${esc(t("signout"))}">${svg("people")}</button>
      </span></header>
      <div class="band" id="band" role="status" hidden></div></div>`;
  const main = document.querySelector("main");
  main.before(screen);
  screen.append(main);
  // What a control says when it ends, bottom right, over everything (docs/design/pieces.md, Toast).
  screen.insertAdjacentHTML("beforeend", `<div class="toasts" id="toasts" aria-live="polite"></div>`);
  screen.insertAdjacentHTML("beforeend", `<footer class="foot"><span id="powered"></span>${choices()}</footer>`);
  // The areas and the overview's menu open over the page, and shut again with
  // a tap beside them or Esc.
  const sheet = (id) => {
    const open = !!id && !$(id).classList.contains("open");
    for (const s of document.querySelectorAll(".sheet")) s.classList.toggle("open", open && s.id === id);
    document.body.classList.toggle("nav-open", open);
    // The menu hangs from the bar, which the demo's band pushes down until the page scrolls.
    if (open) $("more-sheet").style.top = `${document.querySelector(".bar").getBoundingClientRect().bottom}px`;
    for (const b of document.querySelectorAll("[data-sheet]"))
      b.setAttribute("aria-expanded", String(open && b.dataset.sheet === id));
  };
  document.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-sheet]");
    if (opener) sheet(opener.dataset.sheet);
    else if (e.target.closest("[data-band]")) {
      const open = $("band").classList.toggle("open");
      for (const b of document.querySelectorAll("[data-band]")) b.setAttribute("aria-expanded", String(open));
    } else if (e.target.closest("[data-menu]")) sheet(null);
    else if (e.target.closest("[data-fold]")) {
      const folded = document.body.classList.toggle("folded");
      e.target.closest("[data-fold]").setAttribute("aria-pressed", String(folded));
      keep(FOLDED, folded ? "1" : "0");
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") sheet(null);
  });
  listen();
  palette();
  listenOver(() => last, goTo, pageName);
  tooltips();
  moments();
}

// The sidebar from what the page says: the areas shown, their state icons, the
// counts of what waits, and the apps the browser pinned, a state icon for each
// with a check. An icon's state is spoken, and an area's problems after it.
function paintShell(m) {
  // The mark is lit in ember while a problem is open, whatever else is up.
  const lit = m.problems.length ? "down" : m.homelab.state;
  $("side").querySelector(".ws-mark").innerHTML = MARK(lit);
  $("ws-state").textContent = word(m.homelab.state);
  // The tab shows the same mark, and how many problems.
  document.querySelector('link[rel="icon"]').href = tabIcon(lit);
  document.title = tabTitle(m.problems.length, HERE === HOME ? "" : pageName(HERE));
  // An area that is up, or that no check judges, is only its name, and its
  // state said aloud; one that isn't up shows its state icon.
  const stateOf = (area) =>
    area.state === "up" || !area.judged
      ? `<span class="spoken">${word(area.state)}</span>`
      : stateIcon(area.state, true, 12);
  const problems = (area) => (area.problems.length ? t("status.problems", { n: area.problems.length }) : "");
  // A count, with its noun said aloud, in each place it shows; nothing where nothing waits.
  const counted = (n, said, ...ids) => {
    for (const id of ids) {
      const c = $(id);
      c.hidden = !n;
      c.innerHTML = n ? `<span aria-hidden="true">${number(n)}</span><span class="spoken">${said}</span>` : "";
    }
  };
  for (const a of document.querySelectorAll(".side [data-area]")) {
    const area = m.areas.find((x) => x.area === a.dataset.area);
    a.hidden = !area.shown;
    a.querySelector(".slot").innerHTML =
      stateOf(area) + (problems(area) ? `<span class="spoken">${problems(area)}</span>` : "");
  }
  // People are in the sidebar once the owner has said who they are, and not before.
  for (const a of document.querySelectorAll("[data-people]")) a.hidden = !m.people.length;
  // What waits for the owner, said with its noun, beside Chores; and the checks that aren't well, beside Checks.
  const waits = m.chores.waiting;
  counted(waits, waits ? t("chores.waiting", { n: waits }) : "", "chore-count", "bar-chore-count");
  const wrong = m.problems.length + m.failing.length;
  counted(wrong, wrong ? t("side.checks_wrong", { n: wrong }) : "", "check-count");
  // How many sources were read, of how many: the one that didn't answer is the freshness's and the band's to say.
  const read = m.sources.length - m.missing.length;
  counted(read, t("sources.summary", { read, n: m.sources.length }), "source-count");
  counted(m.problems.length, t("status.problems", { n: m.problems.length }), "problem-count", "bar-count");
  const shown = PAGES.filter((p) => p.area)
    .map((p) => [p, m.areas.find((x) => x.area === p.area)])
    .filter(([, area]) => area.shown);
  $("areas-sheet").innerHTML = shown
    .map(
      ([p, area]) =>
        `<a href="${to(p.href)}"${p.area === inArea ? ' aria-current="page"' : ""}>${svg(p.icon)}<span class="nm">${pageName(p)}</span>${area.state === "up" ? "" : problems(area) ? `<span>${problems(area)}</span>` : ""}${stateOf(area)}</a>`,
    )
    .join("");
  paintPinned(m);
  // The words say which of them is the link, Overlook's name; it goes to
  // the repository.
  const foot = $("powered");
  foot.innerHTML = t(m.version ? "powered.version" : "powered", { version: m.version });
  const repo = foot.querySelector("a");
  if (repo) Object.assign(repo, { href: REPO, target: "_blank", rel: "noopener" });
  paintBand(m);
}

// The apps this browser pinned on the Apps screen, in the sidebar, each with its
// logo and, where a check watches it, its state.
function paintPinned(m) {
  const mine = readPins(kept(PINNED))
    .map((name) => m.apps.links.find((l) => l.link.name === name))
    .filter(Boolean);
  $("side-pinned").hidden = !mine.length;
  $("side-pinned").querySelector("div").innerHTML = mine
    .map(
      ({ link: s, state }) =>
        `<a class="nav" href="${esc(s.url)}" target="_blank" rel="noopener" data-tip="${esc(s.name)}">${badge(s, "xs")}<span class="nm">${esc(s.name)}</span><i class="slot">${s.check ? stateIcon(state, true, 12) : ""}</i></a>`,
    )
    .join("");
}
document.addEventListener("overlook:pins", () => last && paintPinned(last));
addEventListener("storage", (e) => e.key === PINNED && last && paintPinned(last));

// The band under the bar, only while a source didn't answer: which one, when,
// and which area is missing what it gives, with the way to Sources. Two at
// most, then how many more. On a phone each is one line, whose ⋯ opens the rest.
function paintBand(m) {
  // The reasons, a control running first: two are shown, then how many more.
  const reasons = [
    ...bandRows(current().running, Date.now()),
    ...m.missing.map(
      (s) =>
        `<p class="silent">${stateIcon("notice", false, 12)}<span>${t(s.area ? "band.silent_area" : "band.silent", { name: s.name, at: m.read ?? m.now, area: s.area })}</span><a href="${to(SOURCES.href)}">${t("page.sources")}</a><button class="icon-btn" type="button" data-band aria-expanded="${$("band").classList.contains("open")}" aria-label="${esc(t("bar.more"))}">${svg("more")}</button></p>`,
    ),
  ];
  const rows = reasons.slice(0, 2);
  if (reasons.length > 2) rows.push(`<p class="rest">${t("band.more", { n: reasons.length - 2 })}</p>`);
  $("band").hidden = !rows.length;
  $("band").innerHTML = rows.join("");
}

// A control starting or ending changes the band at once, not at the next reading.
document.addEventListener("overlook:controls", () => last && paintBand(last));

// ponytail: Overlook knows no owner's name, so the top bar's mark of someone
// signed in is the people icon, in the place the plan gives the owner's
// initials (docs/design/pieces.md, Top bar); a proxy's header will give a
// name to take them from. It signs out at once, which costs only a sign-in.
document.addEventListener("overlook:controls", () => {
  for (const b of document.querySelectorAll("button[data-signout].who")) b.hidden = !current().signed;
});
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-signout]")) signOut();
});

// The freshness as it is written: in words, and as short as a phone's bar has
// room for, after the notice's icon where something didn't answer.
function paintFresh(long, short, missing) {
  const el = $("fresh");
  el.className = `fresh${missing ? " missing" : ""}`;
  el.setAttribute("aria-label", long);
  el.innerHTML = `${missing ? stateIcon("notice", false, 12) : ""}<span class="long">${long}</span><span class="short">${short}</span>`;
  return el;
}

// The freshness in the top bar, which opens Sources: how old the reading is, written, and
// counted up every second; when a source didn't answer, how many are missing.
// A screen reader is told only when another goes missing.
function fresh() {
  if (!last || !answered) return;
  const n = last.missing.length;
  const old = last.read === null ? null : Date.now() - last.read;
  const long = n ? t("fresh.missing", { n }) : old === null ? "" : t("fresh.read", { ms: old });
  const el = paintFresh(long, old === null ? "" : age(old), n > 0);
  if (last.read !== null) el.dataset.tip = when(last.read, Date.now());
  if (missed !== n) {
    if (missed !== null && n > missed) $("fresh-said").textContent = long;
    missed = n;
  }
}
setInterval(() => {
  if (!document.hidden) fresh();
}, 1000);

/**
 * The screens a key or ⌘K goes to. A page of Checks, such as Unwatched, is of
 * no area, so it is always there.
 */
const goTo = () =>
  PAGES.filter(
    (p) =>
      (p !== PEOPLE || last?.people.length) &&
      (!(p.area ?? p.of) || (last?.areas.find((a) => a.area === (p.area ?? p.of))?.shown ?? !p.area)),
  );

// The scopes of ⌘K, as chips: everything, the things, the screens, or the controls.
const SCOPES = [
  ["all", "palette.all"],
  ["things", "palette.things"],
  ["screens", "palette.screens"],
  ["controls", "settings.controls"],
];

// How many things ⌘K lists among everything, and in the scope of things.
const SOME = 8;
const MANY = 50;

/** A name with the letters typed in ink-1 and the rest in ink-2, as written, in order. */
function lit(name, typed) {
  const want = [...typed.trim().toLowerCase()];
  let i = 0;
  return [...name].map((ch) => (ch.toLowerCase() === want[i] && ++i ? `<b>${esc(ch)}</b>` : esc(ch))).join("");
}

/** A message's HTML as the plain words it says. */
function plain(html) {
  const el = document.createElement("template");
  el.innerHTML = html;
  return el.content.textContent;
}

// ⌘K (or /): go to a page, a thing, an app or a tool, or a check in its
// check engine, or choose a look or a language, by typing a few letters of
// it, or an address, a MAC address or a domain. G then a page's key jumps
// there.
function palette() {
  const box = document.createElement("dialog");
  box.className = "palette";
  // The box is a combobox: the focus stays where the owner types, and a
  // screen reader is told which entry the arrows pick.
  box.innerHTML = `<div class="pal-in">${svg("search")}<input id="palette-q" type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" placeholder="${t("palette.placeholder")}" autocomplete="off" spellcheck="false"><button type="button" class="pal-close" aria-label="${esc(t("closeup.close"))}">${key(t("keys.esc"))}${svg("close")}</button></div>
    <div class="pal-scope"><div class="switch" role="group" aria-label="${t("palette.scope")}">${SCOPES.map(([id, words]) => `<button type="button" data-scope="${id}" aria-pressed="${id === "all"}">${t(words)}</button>`).join("")}</div></div>
    <div class="pal-list" id="palette-list" role="listbox"></div><span class="spoken" role="status"></span>
    <footer><span>${key("up", "down")}${t("palette.move")}</span><span>${key(t("keys.enter"))}${t("palette.open")}</span><span>${key("command", ` ${t("keys.enter")}`)}${t("palette.open_source")}</span><span>${key("&gt;")}${t("palette.controls")}</span></footer>`;
  document.body.append(box);
  const input = box.querySelector("input");
  const results = box.querySelector(".pal-list");
  // ">" before the words narrows to the controls, whatever the scope.
  const scoped = () => (input.value.trimStart().startsWith(">") ? "controls" : scope);
  const typed = () => input.value.replace(/^\s*>\s*/, "");
  // Each entry as HTML, and the words it's found by, as written.
  const link =
    (group) =>
    ({ link: s }) => ({
      group,
      name: esc(s.name),
      what: esc(s.description || ""),
      words: [s.name, s.description],
      glyph: badge(s, "sm"),
      href: s.url,
      out: true,
    });
  let scope = "all";
  // A thing opens its close-up, and says its state and kind; what it holds
  // that matched what was typed is said in code where a machine wrote it, such
  // as an address or an image, and as a name where it is one, such as a host.
  const thing = (group, th) => ({
    group,
    name: lit(th.name, input.value.replace(/^\w+:/, "")),
    what: /^\S*[:/]\S*$|^[\d.]+$/.test(th.matched) ? code(th.matched) : esc(th.matched || th.source),
    glyph: svg(kindIcon(th.kind)),
    href: thingLink(th.kind, th.source, th.ref, th.product),
    hint: `<span class="state">${stateIcon(th.state, true, 12)}</span><span class="pal-kind">${t(kindWord(th.kind))}</span>`,
    // The app itself, or the page the thing's source has, for ⌘ Enter.
    source: () => aboutThing(last, { kind: th.kind, source: th.source, name: th.ref })?.url,
    found: true,
  });
  // With nothing typed, the last five things opened, where they are still read.
  const recent = () => {
    const all = last ? everyThing(last.areas) : [];
    return readOpened(kept(OPENED))
      .map((o) => all.find((x) => x.kind === o.kind && x.source === o.source && x.ref === o.name))
      .filter(Boolean)
      .map((th) => thing(t("palette.recent"), th));
  };
  const things = () =>
    input.value.trim()
      ? searchThings(last?.areas ?? [], input.value)
          .slice(0, scope === "things" ? MANY : SOME)
          .map((th) => thing(t("palette.things"), th))
      : recent();
  const screens = () =>
    goTo().map((p) => ({
      group: t("palette.go"),
      name: lit(pageName(p), input.value),
      words: [pageName(p)],
      glyph: svg(p.icon),
      href: to(p.href),
      hint: p.key ? key("g") + key(p.key) : "",
    }));
  // Each control offered, on each thing it acts on, a chore that waits for one
  // among them. Picked, it asks as it would from the thing's close-up.
  const controls = () => {
    const { signed, offers, running } = current();
    if (!signed || !last) return [];
    const acted = [
      ...everyThing(last.areas).map((th) => ({ kind: th.kind, source: th.source, id: th.ref, name: th.name })),
      ...[...last.chores.due, ...last.chores.week]
        .filter((c) => c.kind)
        .map((c) => ({ kind: c.kind, source: c.source, id: c.thing, name: c.name })),
    ];
    // Each word typed is in what the control says: a few letters of it would find a control on nearly everything.
    const words = typed().trim().toLowerCase();
    const has = (verb) => words.split(/\s+/).every((w) => verb.toLowerCase().includes(w));
    return offers
      .flatMap((o) => acted.filter((x) => x.kind === o.kind && x.source === o.source).map((x) => [o, x]))
      .filter(([, x]) => !running.some((r) => r.source === x.source && r.thing === x.id))
      .map(([o, x]) => ({ o, x, verb: plain(said(o, "verb", { name: x.name })) }))
      .filter(({ verb }) => has(verb))
      .slice(0, scoped() === "controls" ? MANY : SOME)
      .map(({ o, x, verb }) => ({
        group: t("settings.controls"),
        name: lit(verb, words),
        glyph: svg(controlIcon(o.id)),
        href: "#",
        hint: `<span class="pal-kind">${t("kind.control")}</span>`,
        act: () => {
          const about = aboutThing(last, { kind: x.kind, source: x.source, name: x.id });
          ask(o, [{ id: x.id, name: x.name }], about ? reachOf(about.c) : []);
        },
        found: true,
      }));
  };
  // Once something is typed, so that the list opens on the homelab: an app is
  // here only where it is not a thing already, the tools, the checks, and the
  // look and the language.
  const elsewhere = () => [
    ...(last ? last.apps.links : [])
      .filter((l) => !everyThing(last.areas).some((th) => th.kind === "app" && th.name === l.link.name))
      .map(link(t("side.apps"))),
    ...(last ? last.tools : []).map(link(t("side.tools"))),
    ...(last ? last.checks : []).map((c) => {
      const area = c.area ? t(`area.${c.area}`) : "";
      return {
        group: t("palette.checks"),
        name: esc(c.name) + by(c),
        what: area,
        words: [c.name, c.by, area],
        glyph: stateIcon(c.state, true),
        href: c.url,
        out: true,
      };
    }),
    ...choiceItems().map((i) => ({ ...i, href: "#" })),
  ];
  const everything = () => {
    const only = scoped();
    const all = only === "all";
    return [
      ...(all || only === "things" ? things() : []),
      ...(all || only === "screens" ? screens() : []),
      ...(only === "controls" || (all && input.value.trim()) ? controls() : []),
      ...(all && input.value.trim() ? elsewhere() : []),
    ];
  };
  let items = [];
  let at = 0;
  // The list ends on a whole row over the foot, never through the middle of one.
  const whole = () => {
    results.style.maxHeight = "";
    if (results.scrollHeight <= results.clientHeight || !box.querySelector("footer").offsetHeight) return;
    const room = results.getBoundingClientRect().top + results.clientHeight - 8;
    const fits = [...results.querySelectorAll(".pal-item")].findLast((a) => a.getBoundingClientRect().bottom <= room);
    if (fits) results.style.maxHeight = `${fits.offsetTop + fits.offsetHeight + 8}px`;
  };
  const draw = () => {
    for (const b of box.querySelectorAll("[data-scope]")) b.setAttribute("aria-pressed", b.dataset.scope === scoped());
    items = everything().filter((i) => i.found || matches(input.value, ...i.words));
    at = Math.max(0, Math.min(at, items.length - 1));
    const rows = items.map(
      (i, n) =>
        (i.group !== items[n - 1]?.group ? `<p class="pal-group">${i.group}</p>` : "") +
        `<a class="pal-item${n === at ? " on" : ""}" href="${esc(i.href)}" data-n="${n}" id="pal-${n}" role="option" aria-selected="${n === at}" ${i.out ? 'target="_blank" rel="noopener"' : ""}>
        ${i.glyph}<span class="title">${i.name}</span>${i.what ? `<span class="detail">${i.what}</span>` : ""}
        <span class="pal-hint">${i.hint || (i.out ? svg("out") : "")}</span></a>`,
    );
    const ungranted = scoped() === "controls" && !typed();
    results.innerHTML =
      rows.join("") || `<p class="pal-empty">${t(ungranted ? "palette.no_controls" : "palette.nothing")}</p>`;
    box.querySelector("[role=status]").textContent = input.value.trim() ? t("palette.found", { n: items.length }) : "";
    whole();
    results.querySelector(".on")?.scrollIntoView({ block: "nearest" });
    if (items.length) input.setAttribute("aria-activedescendant", `pal-${at}`);
    else input.removeAttribute("aria-activedescendant");
  };
  const open = () => {
    input.value = "";
    at = 0;
    box.showModal();
    draw();
    input.focus();
  };
  // In its source, where it has a page there, opens apart, as a source's links do.
  const go = (i, inSource = false) => {
    box.close();
    const source = inSource && i.source?.();
    if (source) window.open(source, "_blank", "noopener");
    else if (i.act) i.act();
    else if (i.out) window.open(i.href, "_blank", "noopener");
    else location.href = i.href;
  };
  input.addEventListener("input", () => {
    at = 0;
    draw();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      at = (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      draw();
    }
    if (e.key === "Enter" && items[at]) {
      e.preventDefault();
      go(items[at], e.metaKey || e.ctrlKey);
    }
  });
  results.addEventListener("mousemove", (e) => {
    const a = e.target.closest(".pal-item");
    if (a && +a.dataset.n !== at) {
      at = +a.dataset.n;
      draw();
    }
  });
  results.addEventListener("click", (e) => {
    const a = e.target.closest(".pal-item");
    if (a) {
      e.preventDefault();
      go(items[+a.dataset.n]);
    }
  });
  box.addEventListener("click", (e) => {
    if (e.target === box || e.target.closest(".pal-close")) box.close();
    const chip = e.target.closest("[data-scope]");
    if (chip) {
      scope = chip.dataset.scope;
      // The ">" typed would hold the list to the controls, whatever was chosen.
      input.value = typed();
      at = 0;
      draw();
      input.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-palette]")) open();
  });
  // A list's bar, wherever it is drawn: a set chip's close lets its value go,
  // and a phone's Filter chip shows the others.
  document.addEventListener("click", (e) => {
    const select = e.target.closest("[data-unset]")?.parentElement.querySelector("select");
    if (select) {
      select.value = "";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const fold = e.target.closest("[data-chips]");
    if (fold) fold.setAttribute("aria-expanded", fold.getAttribute("aria-expanded") !== "true");
  });
  let g = 0;
  document.addEventListener("keydown", (e) => {
    const typing = e.target.closest("input, textarea, [contenteditable]");
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (box.open) box.close();
      else open();
      return;
    }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    // On a list's page / searches the list, as its field says, and elsewhere everything.
    if (e.key === "/") {
      e.preventDefault();
      const field = document.querySelector(".list-bar:not([hidden]) [data-search]");
      if (field) field.focus();
      else open();
      return;
    }
    const p = Date.now() - g < 800 && goTo().find((p) => p.key === e.key.toLowerCase());
    if (p) location.href = to(p.href);
    g = e.key.toLowerCase() === "g" ? Date.now() : 0;
  });
}

// Anything with data-tip shows it under the pointer, or under a finger while
// it presses. What the keyboard reaches shows its own, or else what its
// strip or its meter says in words, under it, so that a row's results and
// room can be read without a mouse.
function tooltips() {
  const pop = document.createElement("div");
  pop.className = "tip-pop";
  pop.setAttribute("role", "tooltip");
  pop.hidden = true;
  document.body.append(pop);
  // A sidebar entry says its name in a tooltip only on the rail, where the
  // name isn't shown.
  const rail = matchMedia("(min-width: 720px) and (max-width: 1099.98px)");
  const tipped = (el) =>
    el?.matches(".nav") && !rail.matches && !document.body.classList.contains("folded") ? null : el;
  let on = null;
  // The element the keyboard reached, while it shows its tooltip.
  let focused = null;
  const hide = () => {
    on = focused = null;
    pop.hidden = true;
  };
  // Over the point (x, y), or under it with no room above.
  const place = (x, y, below = y + 20) => {
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    pop.style.transform = `translate(${Math.min(Math.max(8, x - w / 2), innerWidth - w - 8)}px, ${y - h - 14 < 8 ? below : y - h - 14}px)`;
  };
  const show = (e) => {
    const el = tipped(e.target.closest?.("[data-tip]"));
    if (el !== on) {
      on = el;
      focused = null;
      pop.hidden = !el;
      if (el) pop.innerHTML = el.dataset.tip;
    }
    if (el) place(e.clientX, e.clientY);
  };
  // Over the strip or the meter, or with none drawn, as on a phone, over the element.
  const placeFocused = () => {
    let r = (focused.dataset.tip ? focused : focused.querySelector(".strip, .meter[data-tip]")).getBoundingClientRect();
    if (!r.width) r = focused.getBoundingClientRect();
    place(r.left + r.width / 2, r.top, r.bottom + 8);
  };
  document.addEventListener("pointermove", show);
  document.addEventListener("pointerdown", show);
  document.addEventListener("pointerout", (e) => {
    if (!e.relatedTarget && !focused) hide();
  });
  document.addEventListener("focusin", (e) => {
    const el = e.target;
    const said =
      el.matches(":focus-visible") &&
      ((tipped(el) && el.dataset.tip) ||
        el.querySelector(".strip > .spoken")?.innerHTML ||
        el.querySelector(".meter[data-tip]")?.dataset.tip);
    // A click focuses what the keys reach too, and leaves a press's hover box be.
    if (!said) return;
    on = null;
    focused = el;
    pop.innerHTML = said;
    pop.hidden = false;
    placeFocused();
  });
  document.addEventListener("focusout", () => focused && hide());
  // A chart's marks are one stop for Tab, and the arrow keys, Home and End move
  // along them. Only its marks: a weekday or a heading beside them is no stop.
  const MARK = '[role="img"][tabindex]';
  document.addEventListener("keydown", (e) => {
    const el = e.target;
    if (!el.matches?.(MARK)) return;
    const row = [...el.parentElement.children].filter((c) => c.matches(MARK));
    const i = row.indexOf(el);
    const next = row[{ ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: row.length - 1 }[e.key]];
    if (!next || next === el) return;
    e.preventDefault();
    el.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  });
  // Moving the focus scrolls the page to it, so a focused tooltip follows.
  addEventListener("scroll", () => (focused ? placeFocused() : hide()), { passive: true });
}

// A chart under the pointer, or under a finger, shows its moment: a line across
// it and the values then, in a box beside the line that changes sides at the
// edge. In a close-up every chart shows the same moment, so that what happened
// then reads across them.
function moments() {
  let on = [];
  const hide = () => {
    for (const chart of on) chart.classList.remove("on");
    on = [];
  };
  const show = (e) => {
    const chart = e.target.closest?.(".hour-chart");
    if (!chart) return hide();
    const steps = JSON.parse(chart.dataset.moments);
    const box = chart.querySelector(".plot").getBoundingClientRect();
    const along = (e.clientX - box.left) / box.width;
    const n = steps.length;
    const i = chart.matches(".lines") ? Math.round(along * (n - 1)) : Math.floor(along * n);
    const [at] = steps[Math.min(n - 1, Math.max(0, i))];
    const all = [...(chart.closest(".closeup")?.querySelectorAll(".hour-chart") ?? [chart])];
    for (const other of on) if (!all.includes(other)) other.classList.remove("on");
    on = all;
    for (const other of all) {
      const own = other === chart ? steps : JSON.parse(other.dataset.moments);
      // The step that holds the moment; one that began after it has none there.
      const k = own.findLastIndex(([from]) => from <= at);
      other.classList.toggle("on", k >= 0);
      if (k < 0) continue;
      const plot = other.querySelector(".plot");
      const moment = other.querySelector(".moment");
      moment.innerHTML = own[k][1];
      const x = plot.clientWidth * (other.matches(".lines") ? k / (own.length - 1) : (k + 0.5) / own.length);
      other.querySelector(".cur").style.left = `${x}px`;
      const beside = x + 12 + moment.offsetWidth > plot.clientWidth ? x - 12 - moment.offsetWidth : x + 12;
      const edge = other.getBoundingClientRect().left - plot.getBoundingClientRect().left;
      moment.style.left = `${Math.max(beside, edge)}px`;
    }
  };
  document.addEventListener("pointermove", show);
  document.addEventListener("pointerdown", show);
  document.addEventListener("pointerout", (e) => {
    if (!e.relatedTarget) hide();
  });
}

/**
 * Where the keyboard is, as the way to it from the page's root, for drawing
 * the page again to replace what it was on: what it returns moves the focus
 * to whatever is there then, of the same kind, so that a new snapshot every
 * minute never sends the keyboard back to the top.
 */
function whereFocused() {
  const was = document.activeElement;
  if (!was || was === document.body) return null;
  const way = [];
  for (let el = was; el.parentElement; el = el.parentElement) way.unshift([...el.parentElement.children].indexOf(el));
  return () => {
    if (document.contains(was)) return;
    const now = way.reduce((el, i) => el?.children[i], document.documentElement);
    if (now?.tagName === was.tagName) now.focus({ preventScroll: true });
  };
}

/**
 * Draws the page from a new snapshot now, every minute while it shows, on
 * coming back to it, and when something the owner did has changed it. draw gets what page() says of the snapshot, at the moment it was
 * read.
 */
export async function start(draw) {
  await loadWords();
  translate(document);
  shell();
  load();
  const waits = wait(document.querySelector("main"));
  const run = async () => {
    document.body.classList.add("loading");
    try {
      const read = await fetch(to(DEMO ? "snapshot.json" : "snapshot"), { cache: "no-store" }).then(
        (r) => (r.ok ? r.json() : null),
        () => null,
      );
      // The one moment the page is drawn for, so that nothing on it reads
      // the clock again.
      const now = Date.now();
      drawnAt(now);
      const m = read && page(DEMO ? asIfNow(read, now) : read, now);
      answered = !!m;
      if (!m) {
        paintFresh(t("overlook.no_answer"), "", true);
        waits.failed();
        return;
      }
      const place = whereFocused();
      paintShell(m);
      waits.done();
      // What the owner unfolded stays so when the page is read again, where it has as many to unfold.
      const folds = () => [...document.querySelectorAll("details")];
      const open = folds().map((d) => d.open);
      draw(m);
      const after = folds();
      if (after.length === open.length) for (const [i, d] of after.entries()) d.open ||= open[i];
      place?.();
      // Kept only once drawn, so that ⌘K and the freshness go on from what the page shows.
      last = m;
      fresh();
    } catch (e) {
      // The server sent the snapshot, so its log has nothing to say: the
      // page says it couldn't draw it, keeps what it drew before, and leaves
      // the error in the console for whoever looks.
      // ponytail: a draw that fails partway leaves the parts it reached
      // drawn from the new snapshot; keep a copy of the panel to put back if
      // that ever misleads.
      console.error(e);
      answered = false;
      paintFresh(t("overlook.undrawn"), "", true);
    } finally {
      document.body.classList.remove("loading");
    }
  };
  run();
  setInterval(() => {
    if (!document.hidden) run();
  }, 60e3);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) run();
  });
  // What the owner did changed something: a control ended, or a fact was said.
  document.addEventListener("overlook:read", run);
}
