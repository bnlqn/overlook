// The shell every page sits in: the sidebar, the panel's bar, ⌘K and the
// tooltips, and start(), which reads the snapshot and draws the page from
// what page() says of it.

import { choiceItems, choices, listen } from "./choices.js";
import { REPO } from "./config.js";
import { badge, by, key, MARK, stateIcon, svg, tabIcon, word } from "./draw.js";
import { asIfNow, page } from "./page.js";
import { drawnAt, esc, loadWords, matches, number, t, tabTitle, translate } from "./text.js";

/** The pages, in the sidebar's order; key goes after G to jump there. */
export const PAGES = [
  { href: "./", icon: "pulse", key: "o" },
  { href: "chores", icon: "chore", key: "c", words: "chores.title" },
  { href: "servers", area: "servers", icon: "server", key: "s" },
  { href: "network", area: "network", icon: "network", key: "n" },
  { href: "storage", area: "storage", icon: "storage", key: "d" },
  { href: "apps", area: "apps", icon: "apps", key: "a" },
  // The checks, and what no check watches: pages of their own, not areas.
  { href: "checks", page: "checks", icon: "check", key: "k" },
  { href: "unwatched", page: "unwatched", icon: "eye", key: "u" },
  { href: "timeline", page: "timeline", icon: "clock", key: "t" },
  // The Servers area's other lists: pages of their own, in the area they are of.
  { href: "guests", page: "guests", of: "servers", icon: "box" },
  { href: "stacks", page: "stacks", of: "servers", icon: "stack" },
];

/** A page's name. */
export const pageName = (p) => t(p.words ?? (p.area ? `area.${p.area}` : p.page ? `page.${p.page}` : "page.overview"));

/**
 * The demo, which has no server, marks its pages (demo/main.go): it reads an
 * invented snapshot.json, as if just read, in place of the server's snapshot.
 */
const DEMO = document.documentElement.hasAttribute("data-demo");

const TIMELINE = PAGES.find((p) => p.href === "timeline");

/** The page showing. */
export const HERE = PAGES.find((p) => p.href !== "./" && p.href === location.pathname.split("/").pop()) || PAGES[0];

/** The area the page showing is in, which the sidebar marks. */
const inArea = HERE.area ?? HERE.of;

// What the page last said, for ⌘K.
let last = null;

function shell() {
  const group = (id, name) =>
    `<details class="sec" id="${id}" open hidden><summary>${t(name)}${svg("caret", "ic caret")}</summary><div></div></details>`;
  const areas = PAGES.filter((p) => p.area).map(
    (p) =>
      `<a class="nav" href="${p.href}"${p.area === inArea ? ' aria-current="page"' : ""} data-area="${p.area}" data-tip="${pageName(p)}" hidden>${svg(p.icon)}<span class="nm">${pageName(p)}</span><i class="slot"></i><span class="count" hidden></span></a>`,
  );
  document.documentElement.classList.add("boot");
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<aside class="side" id="side">
      <div class="ws">
        <a class="ws-name" href="./"><span class="ws-mark">${MARK()}</span><span class="ws-text"><b>Overlook</b><small id="ws-state"></small></span></a>
      </div>
      <nav aria-label="Overlook">
        <a class="nav" href="./"${HERE === PAGES[0] ? ' aria-current="page"' : ""} data-tip="${pageName(PAGES[0])}">${svg("pulse")}<span class="nm">${pageName(PAGES[0])}</span><span class="count" id="problem-count" hidden></span></a>
        ${PAGES.filter((p) => p.page === "checks")
          .map(
            (p) =>
              `<a class="nav" href="${p.href}"${["checks", "unwatched"].includes(HERE.page) ? ' aria-current="page"' : ""} data-tip="${pageName(p)}">${svg(p.icon)}<span class="nm">${pageName(p)}</span></a>`,
          )
          .join("")}
        <a class="nav" href="timeline"${HERE === TIMELINE ? ' aria-current="page"' : ""} data-tip="${pageName(TIMELINE)}">${svg("clock")}<span class="nm">${pageName(TIMELINE)}</span></a>
        <a class="nav" href="chores"${HERE.href === "chores" ? ' aria-current="page"' : ""} data-tip="${pageName(PAGES[1])}">${svg("chore")}<span class="nm">${pageName(PAGES[1])}</span><span class="count calm" id="chore-count" hidden></span></a>
        <details class="sec" open><summary>${t("side.areas")}${svg("caret", "ic caret")}</summary>${areas.join("")}</details>
        ${group("side-apps", "side.apps")}
        ${group("side-tools", "side.tools")}
      </nav>
      <div class="side-foot">
        <svg class="ring" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="6"/></svg>
        <span id="refreshed">${t("loading")}</span>${key("command", "K")}
      </div>
    </aside>
    <nav class="bbar" aria-label="Overlook">
      <a class="bb" href="./"${HERE === PAGES[0] ? ' aria-current="page"' : ""}>${svg("pulse")}${pageName(PAGES[0])}<span class="count" id="bar-count" hidden></span></a>
      <button class="bb" type="button" data-areas aria-expanded="false" aria-controls="areas-sheet"${HERE !== PAGES[0] && HERE !== TIMELINE ? ' aria-current="page"' : ""}>${svg("apps")}${t("side.areas")}</button>
      <a class="bb" href="timeline"${HERE === TIMELINE ? ' aria-current="page"' : ""}>${svg("clock")}${pageName(TIMELINE)}</a>
      <button class="bb" type="button" data-palette>${svg("search")}${t("search")}</button>
    </nav>
    <div class="sheet" id="areas-sheet" role="group" aria-label="${t("side.areas")}"></div>
    <div class="scrim" data-menu></div>`,
  );
  // The demo is most people's first sight of Overlook, reached from a link
  // elsewhere, so its bar, which stays in sight, says it's a demo and leads
  // to the repository. The short words take the long ones' place on a phone.
  const demo = DEMO
    ? `<a class="demo-link" href="${REPO}" target="_blank" rel="noopener"><span class="demo-tag">${t("demo")}</span><span class="demo-long">${t("demo.repo")}</span><span class="demo-short">${t("demo.repo.short")}</span>${svg("out")}</a>`
    : "";
  const panel = document.createElement("div");
  panel.className = "panel";
  panel.innerHTML = `<header class="bar">
      <span class="crumb">${svg(HERE.icon)}<span>${pageName(HERE)}</span></span>
      <span class="bar-end">
        ${demo}
        <button class="icon-btn spin" type="button" data-refresh aria-label="${t("refresh")}">${svg("refresh")}</button>
        <button class="kbd-btn" type="button" data-palette>${svg("search")}<span>${t("search")}</span>${key("command", "K")}</button>
      </span></header>`;
  const main = document.querySelector("main");
  main.before(panel);
  panel.append(main);
  panel.insertAdjacentHTML("beforeend", `<footer class="foot"><span id="powered"></span>${choices()}</footer>`);
  // The areas open over the bottom bar, and shut again with a tap beside
  // them or Esc.
  const sheet = (open) => {
    document.body.classList.toggle("nav-open", open);
    document.querySelector("[data-areas]").setAttribute("aria-expanded", String(open));
  };
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-areas]")) sheet(!document.body.classList.contains("nav-open"));
    else if (e.target.closest("[data-menu]")) sheet(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") sheet(false);
  });
  listen();
  palette();
  tooltips();
}

// The sidebar from what the page says: the areas shown, their state icons, the
// count of problems, and the apps and tools, a state icon for each with a check.
// An icon's state is spoken, as the count's problems are.
function paintShell(m) {
  document.querySelector(".ws-mark").innerHTML = MARK(m.homelab.state);
  document.getElementById("ws-state").textContent = word(m.homelab.state);
  // The tab shows the mark in the homelab's state, and how many problems.
  document.querySelector('link[rel="icon"]').href = tabIcon(m.homelab.state);
  document.title = tabTitle(m.problems.length, HERE === PAGES[0] ? "" : pageName(HERE));
  // An area that is up is only its name and its state, said aloud; one that
  // isn't shows its state icon and how many problems are in it.
  const stateOf = (area) =>
    area.state === "up" ? `<span class="spoken">${word("up")}</span>` : stateIcon(area.state, true, 12);
  const problems = (area) => (area.problems.length ? t("status.problems", { n: area.problems.length }) : "");
  for (const a of document.querySelectorAll(".side [data-area]")) {
    const area = m.areas.find((x) => x.area === a.dataset.area);
    a.hidden = !area.shown;
    a.querySelector(".slot").innerHTML = stateOf(area);
    const count = a.querySelector(".count");
    count.hidden = !area.problems.length;
    count.innerHTML = area.problems.length
      ? `<span aria-hidden="true">${number(area.problems.length)}</span><span class="spoken">${problems(area)}</span>`
      : "";
  }
  // What waits for the owner, said with its noun, beside Chores.
  const waits = m.chores.waiting;
  const waiting = waits ? t("chores.waiting", { n: waits }) : "";
  const chore = document.getElementById("chore-count");
  chore.hidden = !waits;
  chore.innerHTML = waits
    ? `<span aria-hidden="true">${number(waits)}</span><span class="spoken">${waiting}</span>`
    : "";
  document.getElementById("areas-sheet").innerHTML = `${PAGES.filter((p) => p.area)
    .map((p) => [p, m.areas.find((x) => x.area === p.area)])
    .filter(([, area]) => area.shown)
    .map(
      ([p, area]) =>
        `<a href="${p.href}"${p.area === inArea ? ' aria-current="page"' : ""}>${svg(p.icon)}<span class="nm">${pageName(p)}</span>${area.state === "up" ? "" : problems(area) ? `<span>${problems(area)}</span>` : ""}${stateOf(area)}</a>`,
    )
    .join(
      "",
    )}<a href="chores"${HERE.href === "chores" ? ' aria-current="page"' : ""}>${svg("chore")}<span class="nm">${pageName(PAGES[1])}</span>${waiting ? `<span>${waiting}</span>` : ""}</a>`;
  const link = ({
    link: s,
    state,
  }) => `<a class="nav" href="${esc(s.url)}" target="_blank" rel="noopener" data-tip="${esc(s.name)}">
    ${badge(s, "xs")}<span class="nm">${esc(s.name)}</span><i class="slot">${s.check ? stateIcon(state, true, 12) : ""}</i></a>`;
  for (const [id, links] of [
    ["side-apps", m.apps.links],
    ["side-tools", m.tools],
  ]) {
    const sec = document.getElementById(id);
    // Past twelve, a group starts folded, so the one under it stays in
    // sight; once shown, it stays as the owner leaves it.
    if (sec.hidden && links.length > 12) sec.open = false;
    sec.hidden = !links.length;
    sec.querySelector("div").innerHTML = links.map(link).join("");
  }
  const count = document.getElementById("problem-count");
  const n = m.problems.length;
  for (const c of [count, document.getElementById("bar-count")]) {
    c.hidden = !n;
    c.innerHTML = `<span aria-hidden="true">${number(n)}</span><span class="spoken">${t("status.problems", { n })}</span>`;
  }
  // The words say which of them is the link, Overlook's name; it goes to
  // the repository.
  const foot = document.getElementById("powered");
  foot.innerHTML = t(m.version ? "powered.version" : "powered", { version: m.version });
  const repo = foot.querySelector("a");
  if (repo) Object.assign(repo, { href: REPO, target: "_blank", rel: "noopener" });
}

// ⌘K (or /): go to a page, open an app or a tool, or a check in its check
// engine, or choose a look or a language, by typing a few letters of it. G
// then a page's key jumps there.
function palette() {
  const box = document.createElement("dialog");
  box.className = "palette";
  // The box is a combobox: the focus stays where the owner types, and a
  // screen reader is told which entry the arrows pick.
  box.innerHTML = `<div class="pal-in">${svg("search")}<input id="palette-q" type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" placeholder="${t("palette.placeholder")}" autocomplete="off" spellcheck="false"></div>
    <div class="pal-list" id="palette-list" role="listbox"></div>
    <footer><span>${key("up")}${key("down")} ${t("palette.move")}</span><span>${key("enter")} ${t("palette.open")}</span><span><kbd>esc</kbd> ${t("palette.close")}</span></footer>`;
  document.body.append(box);
  const input = box.querySelector("input");
  const results = box.querySelector(".pal-list");
  const pages = () =>
    PAGES.filter((p) => !(p.area ?? p.of) || last?.areas.find((a) => a.area === (p.area ?? p.of)).shown);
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
  const everything = () => [
    ...pages().map((p) => ({
      group: t("palette.go"),
      name: pageName(p),
      words: [pageName(p)],
      glyph: svg(p.icon),
      href: p.href,
      hint: p.key ? `<kbd>G</kbd><kbd>${p.key.toUpperCase()}</kbd>` : "",
    })),
    ...(last ? last.apps.links : []).map(link(t("side.apps"))),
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
    // The look and the language, once something is typed, so that the list
    // opens on the homelab.
    ...(input.value.trim() ? choiceItems().map((i) => ({ ...i, href: "#" })) : []),
  ];
  let items = [];
  let at = 0;
  const draw = () => {
    items = everything().filter((i) => matches(input.value, ...i.words));
    at = Math.max(0, Math.min(at, items.length - 1));
    const rows = items.map(
      (i, n) =>
        (i.group !== items[n - 1]?.group ? `<p class="pal-group">${i.group}</p>` : "") +
        `<a class="pal-item${n === at ? " on" : ""}" href="${esc(i.href)}" data-n="${n}" id="pal-${n}" role="option" aria-selected="${n === at}" ${i.out ? 'target="_blank" rel="noopener"' : ""}>
        ${i.glyph}<span class="title">${i.name}</span>${i.what ? `<span class="detail">${i.what}</span>` : ""}
        <span class="pal-hint">${i.hint || (i.out ? svg("out") : "")}</span></a>`,
    );
    results.innerHTML = rows.join("") || `<p class="pal-empty">${t("palette.nothing")}</p>`;
    results.querySelector(".on")?.scrollIntoView({ block: "nearest" });
    if (items.length) input.setAttribute("aria-activedescendant", `pal-${at}`);
    else input.removeAttribute("aria-activedescendant");
  };
  const open = () => {
    input.value = "";
    at = 0;
    draw();
    box.showModal();
    input.focus();
  };
  const go = (i) => {
    box.close();
    if (i.act) i.act();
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
      go(items[at]);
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
    if (e.target === box) box.close();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-palette]")) open();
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
    if (e.key === "/") {
      e.preventDefault();
      open();
      return;
    }
    const p = Date.now() - g < 800 && pages().find((p) => p.key === e.key.toLowerCase());
    if (p) location.href = p.href;
    g = e.key.toLowerCase() === "g" ? Date.now() : 0;
  });
}

// Anything with data-tip shows it under the pointer, or under a finger while
// it presses. What the keyboard reaches shows its own, or else what its
// strip says in words, under it, so that a strip's results can be read
// without a mouse.
function tooltips() {
  const pop = document.createElement("div");
  pop.className = "tip-pop";
  pop.setAttribute("role", "tooltip");
  pop.hidden = true;
  document.body.append(pop);
  // A sidebar entry says its name in a tooltip only on the rail, where the
  // name isn't shown.
  const rail = matchMedia("(min-width: 720px) and (max-width: 1099.98px)");
  const tipped = (el) => (el?.matches(".nav") && !rail.matches ? null : el);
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
  // Over the strip, or with none drawn, as on a phone, over the element.
  const placeFocused = () => {
    let r = (focused.dataset.tip ? focused : focused.querySelector(".strip")).getBoundingClientRect();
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
      ((tipped(el) && el.dataset.tip) || el.querySelector(".strip > .spoken")?.innerHTML);
    if (!said) return hide();
    on = null;
    focused = el;
    pop.innerHTML = said;
    pop.hidden = false;
    placeFocused();
  });
  document.addEventListener("focusout", () => focused && hide());
  // Moving the focus scrolls the page to it, so a focused tooltip follows.
  addEventListener("scroll", () => (focused ? placeFocused() : hide()), { passive: true });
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
 * coming back to it, and on ↻. The ring in the sidebar runs down to the next
 * read. draw gets what page() says of the snapshot, at the moment it was
 * read.
 */
export async function start(draw) {
  await loadWords();
  translate(document);
  shell();
  const run = async () => {
    document.body.classList.add("loading");
    try {
      const read = await fetch(DEMO ? "snapshot.json" : "snapshot", { cache: "no-store" }).then(
        (r) => (r.ok ? r.json() : null),
        () => null,
      );
      // The one moment the page is drawn for, so that nothing on it reads
      // the clock again.
      const now = Date.now();
      drawnAt(now);
      const m = read && page(DEMO ? asIfNow(read, now) : read, now);
      document.getElementById("refreshed").innerHTML = m ? t("updated", { at: now }) : t("overlook.no_answer");
      if (!m) return;
      last = m;
      const place = whereFocused();
      paintShell(m);
      draw(m);
      place?.();
    } finally {
      document.body.classList.remove("loading");
      const ring = document.querySelector(".ring circle:last-child");
      ring.style.animation = "none";
      ring.getBoundingClientRect();
      ring.style.animation = "";
      setTimeout(() => document.documentElement.classList.remove("boot"), 1200);
    }
  };
  run();
  setInterval(() => {
    if (!document.hidden) run();
  }, 60e3);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) run();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-refresh]")) run();
  });
}
