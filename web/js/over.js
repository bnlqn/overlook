// What opens over the page beside a name (docs/design/pieces.md, Over the
// page): the peek, which says how a thing is without leaving, the menu of what
// can be done with it, and the sheet of every key. It writes what page() says
// of a thing (page.js, aboutThing) and what the server offers of it
// (controls.js), and decides nothing.

import { ask, controlIcon, current, offersFor, said } from "./controls.js";
import { key, kindIcon, kindWord, stateIcon, svg, TONE, word } from "./draw.js";
import { aboutThing, parseThing, reachOf, timelineQuery } from "./page.js";
import { to } from "./pages.js";
import { clock, code, esc, say, t } from "./text.js";

/** How long the pointer rests on a name before its peek, the design's delay-peek, and how long after it leaves. */
const REST = 400;
const LEAVE = 150;

/** How long a finger presses a name before its peek, as a phone's own long press. */
const PRESS = 500;

// ── What each draws ──────────────────────────────────────────────────────

/**
 * A peek: the thing's kind icon, name and state, three facts and the way in.
 * Where its check fails, since when comes first; where not, its kind does.
 */
export function peekHtml(a, href) {
  const first = a.since ? [t("peek.since"), `${clock(a.since)} · ${esc(a.by)}`] : [t("col.kind"), t(kindWord(a.kind))];
  const facts = a.facts
    .slice(0, 2)
    .map(([label, value, machine]) => [say(label), machine && value.name ? code(value.name) : say(value)]);
  return `<p class="peek-name">${svg(kindIcon(a.kind))}<span>${esc(a.name)}</span><span class="state pill tone-${TONE[a.state]}">${stateIcon(a.state, false, 12)}${word(a.state)}</span></p>
    <dl>${[first, ...facts].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
    <a class="peek-open" href="${esc(href)}" tabindex="-1"><span>${t("peek.open")}</span><kbd>Enter</kbd></a>`;
}

/**
 * What a thing's menu holds, in its two groups: its controls and its address,
 * then the timeline around its trouble and its source. A control that can't be
 * asked for now is there, greyed. state is what controls.js says is offered,
 * and folded the buttons its close-up has no room for, such as what the owner
 * may say of it, each pressed from here.
 */
export function menuItems(a, state, folded = []) {
  const busy = state.running.some((r) => r.source === a.source && r.thing === a.ref);
  const controls = state.signed
    ? offersFor(state.offers, a.kind, a.source).map((offer) => ({
        icon: controlIcon(offer.id),
        words: said(offer, "pill"),
        key: offer.id === "restart" ? "r" : "",
        offer,
        busy,
      }))
    : [];
  return [
    [...controls, ...folded, { icon: "copy", words: t("closeup.copy"), key: "c", copy: true }],
    [
      a.since && {
        icon: "clock",
        words: t("timeline.around", { at: a.since }),
        href: `${to("timeline")}${timelineQuery({ at: +a.since })}`,
      },
      a.url && {
        icon: "out",
        words: t("closeup.open", { source: a.kind === "app" ? a.name : a.source }),
        href: a.url,
        out: true,
      },
    ].filter(Boolean),
  ].filter((group) => group.length);
}

/** The menu's rows, its groups split by a line. n counts through the groups, as the items flattened. */
export function menuHtml(groups) {
  let n = 0;
  const row = (i) => {
    const inner = `${i.svg ?? svg(i.icon)}<span>${i.words}</span>${i.key ? key(i.key) : ""}`;
    const is = `role="menuitem" tabindex="-1" data-n="${n++}"`;
    return i.href
      ? `<a ${is} href="${esc(i.href)}"${i.out ? ' target="_blank" rel="noopener"' : ""}>${inner}</a>`
      : `<button type="button" ${is}${i.busy ? ` aria-disabled="true" title="${esc(t("control.busy"))}"` : ""}>${inner}</button>`;
  };
  return groups.map((g) => g.map(row).join("")).join("<hr>");
}

/** The sheet of every key, grouped as the owner meets them. pages are those with a key that are shown. */
export function keysHtml(pages, name) {
  const groups = [
    [t("palette.go"), pages.map((p) => [name(p), key("g") + key(p.key)])],
    [
      t("list.kinds"),
      [
        [t("keys.walk"), key("j") + key("k")],
        [t("peek.open"), key("Enter")],
        [t("keys.peek"), key(t("keys.space"))],
      ],
    ],
    [
      t("keys.closeup"),
      [
        [t("keys.menu"), key(".")],
        [t("closeup.close"), key("Esc")],
      ],
    ],
    [
      t("keys.anywhere"),
      [
        [t("keys.find"), key("command", "K") + key("/")],
        [t("keys.every"), key("?")],
      ],
    ],
  ];
  const row = ([does, keys]) => `<dt>${does}</dt><dd>${keys}</dd>`;
  return groups.map(([head, rows]) => `<h3 class="eyebrow">${head}</h3><dl>${rows.map(row).join("")}</dl>`).join("");
}

// ── Opening them ─────────────────────────────────────────────────────────

/** Puts a box under an element, or over it with no room beneath, inside the window. */
function place(box, under) {
  const r = under.getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: h } = box;
  box.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left))}px`;
  box.style.top = `${r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6}px`;
}

/** The link to a thing's close-up that an element is or is in, but for those in what is open over the page. */
const nameAt = (el) => {
  const a = el.closest?.("a[href*='#']");
  return a && !a.closest("dialog, .peek, .thing-menu") && parseThing(a.hash) ? a : null;
};

/** The name a key is about: the one the keyboard is on, or that of the row it is on. */
const nameOn = (el) => nameAt(el) ?? (el.matches?.("tr, li") ? [...el.querySelectorAll("a")].find(nameAt) : null);

/** Listens for what opens a peek, a menu or the keys. last gives what page() last said, pages what ⌘K goes to. */
export function listenOver(last, pages, pageName) {
  peeks(last);
  menus(last);
  document.addEventListener("keydown", (e) => {
    if (e.key !== "?" || typing(e) || document.querySelector("dialog[open]")) return;
    e.preventDefault();
    const box = document.createElement("dialog");
    box.className = "ctl keys";
    box.setAttribute("aria-labelledby", "keys-title");
    box.innerHTML = `<h2 class="eyebrow" id="keys-title">${t("keys.title")}</h2>${keysHtml(
      pages().filter((p) => p.key),
      pageName,
    )}`;
    document.body.append(box);
    box.addEventListener("close", () => box.remove());
    box.addEventListener("click", (c) => c.target === box && box.close());
    box.showModal();
  });
}

const typing = (e) =>
  e.metaKey || e.ctrlKey || e.altKey || !!e.target.closest?.("input, select, textarea, [contenteditable]");

function peeks(last) {
  const box = document.createElement("div");
  box.className = "peek";
  box.id = "peek";
  box.setAttribute("role", "tooltip");
  box.hidden = true;
  document.body.append(box);
  let on = null;
  let wait = 0;
  let leave = 0;
  // Where a finger pressed, and whether its press opened a peek, which its click then must not pass.
  let from = null;
  let pressed = false;

  const hide = () => {
    clearTimeout(wait);
    clearTimeout(leave);
    on?.removeAttribute("aria-describedby");
    on = null;
    box.hidden = true;
  };
  const show = (a) => {
    clearTimeout(wait);
    clearTimeout(leave);
    const about = last() && aboutThing(last(), parseThing(a.hash));
    if (!about || !a.isConnected) return hide();
    on?.removeAttribute("aria-describedby");
    on = a;
    box.innerHTML = peekHtml(about, a.getAttribute("href"));
    box.hidden = false;
    place(box, a);
    a.setAttribute("aria-describedby", "peek");
  };

  document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch") return;
    if (e.target.closest?.(".peek")) return clearTimeout(leave);
    const a = nameAt(e.target);
    clearTimeout(wait);
    if (a && a === on) return clearTimeout(leave);
    if (on) {
      clearTimeout(leave);
      leave = setTimeout(hide, LEAVE);
    }
    if (a) wait = setTimeout(() => show(a), REST);
  });

  // A finger: a press on a name peeks, and a touch beside the peek closes it.
  document.addEventListener("pointerdown", (e) => {
    pressed = false;
    if (e.target.closest?.(".peek")) return;
    hide();
    const a = e.pointerType === "touch" && nameAt(e.target);
    if (!a) return;
    from = [e.clientX, e.clientY];
    wait = setTimeout(() => {
      pressed = true;
      show(a);
    }, PRESS);
  });
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch" && from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10)
      clearTimeout(wait);
  });
  for (const end of ["pointerup", "pointercancel"])
    document.addEventListener(end, (e) => {
      if (e.pointerType === "touch") clearTimeout(wait);
    });
  // The phone's own menu of a link would cover the peek its press asked for.
  document.addEventListener("contextmenu", (e) => {
    if (e.pointerType !== "touch") return;
    const a = nameAt(e.target);
    if (!a) return;
    e.preventDefault();
    pressed = true;
    show(a);
  });
  document.addEventListener(
    "click",
    (e) => {
      if (pressed) {
        e.preventDefault();
        e.stopPropagation();
        pressed = false;
      } else if (on) hide();
    },
    true,
  );

  // The keyboard: Space held on a name, or on its row. Enter opens what is
  // peeked at, and Esc closes the peek before anything under it.
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === " " && !typing(e)) {
        const a = nameOn(e.target);
        if (!a) return;
        e.preventDefault();
        if (!e.repeat) show(a);
      } else if (!on) return;
      else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        hide();
      } else if (e.key === "Enter" && document.activeElement === document.body) on.click();
    },
    true,
  );
  document.addEventListener("keyup", (e) => e.key === " " && on && hide());
  document.addEventListener("focusout", () => on && document.activeElement !== document.body && hide());
  addEventListener("scroll", () => on && hide(), { passive: true, capture: true });
}

function menus(last) {
  // ponytail: one menu, filled each time it opens; a menu in a menu would need a second.
  const box = document.createElement("div");
  box.className = "thing-menu";
  box.setAttribute("role", "menu");
  box.popover = "auto";
  document.body.append(box);
  let items = [];
  let about = null;
  let opener = null;
  let address = "";
  const rows = () => [...box.querySelectorAll("[role=menuitem]")];

  const open = (hash, under) => {
    about = last() && aboutThing(last(), parseThing(hash));
    if (!about) return;
    const folded = [...document.querySelectorAll(".cu-controls > .action[hidden]:not([data-control])")]
      .filter(() => under.matches("[data-more]"))
      .map((press) => ({
        svg: press.querySelector("svg")?.outerHTML ?? "",
        words: esc(press.textContent.trim()),
        press,
      }));
    const groups = menuItems(about, current(), folded);
    items = groups.flat();
    opener = document.activeElement === document.body ? under : document.activeElement;
    address = new URL(hash, location.href).href;
    box.setAttribute("aria-label", about.name);
    box.innerHTML = menuHtml(groups);
    box.showPopover();
    place(box, under);
    rows()[0].focus();
  };
  const close = () => {
    box.hidePopover();
    if (opener?.isConnected) opener.focus();
  };
  const choose = async (i, row) => {
    if (i.busy) return;
    if (i.href) return box.hidePopover();
    if (i.copy) {
      await copy(address, box);
      row.querySelector("span").innerHTML = t("ties.copied");
      setTimeout(() => box.matches(":popover-open") && close(), 1000);
      return;
    }
    close();
    if (i.press) return i.press.click();
    ask(i.offer, [{ id: about.ref, name: about.name }], reachOf(about.c));
  };

  box.addEventListener("click", (e) => {
    const row = e.target.closest("[role=menuitem]");
    if (row) choose(items[+row.dataset.n], row);
  });
  box.addEventListener("keydown", (e) => {
    // The menu's keys are its own: none reaches the list or the close-up under it.
    e.stopPropagation();
    const all = rows();
    const at = all.indexOf(document.activeElement);
    const go = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[e.key];
    if (go !== undefined) {
      e.preventDefault();
      all.at(go % all.length).focus();
    } else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") close();
    else if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      const n = items.findIndex((i) => i.key && i.key === e.key.toLowerCase());
      if (n >= 0) {
        e.preventDefault();
        choose(items[n], all[n]);
      }
    }
  });

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-more]");
    if (b) open(b.dataset.more, b);
  });
  // "." is the menu of the close-up in view, or of the row the keyboard is on.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "." || typing(e) || document.querySelector("dialog[open]")) return;
    const more = document.querySelector("[data-more]");
    const a = nameOn(e.target);
    if (!more && !a) return;
    e.preventDefault();
    if (more) open(more.dataset.more, more);
    else open(a.hash, a);
  });
  // A control starting or ending changes what the menu may offer, so it closes rather than say what was.
  document.addEventListener("overlook:controls", () => box.matches(":popover-open") && box.hidePopover());
}

/** Copies an address, with a field within to select it in. A browser lets a page at an address without HTTPS, as many homelabs are, copy only what is selected. */
export async function copy(text, within) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.className = "spoken";
    const was = document.activeElement;
    within.append(field);
    field.select();
    document.execCommand("copy");
    field.remove();
    was?.focus();
  }
}
