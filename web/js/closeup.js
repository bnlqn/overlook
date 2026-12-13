// What every close-up does once it is drawn, on an area's page, the overview, Checks, the Timeline and People:
// its trail, its icon buttons, the rest of its controls behind ⋯, the lines
// of its ties, its jump row, and the ways it closes. draw.js writes what it
// says; this file only moves it.

import { current, decorate, offersFor } from "./controls.js";
import { copy } from "./copy.js";
import { judgedCloseup, svg } from "./draw.js";
import { checkCloseup, cutTrail, followTrail, parseThing } from "./page.js";
import { HERE, to } from "./pages.js";
import { esc, t } from "./text.js";
import { addButtons } from "./yours.js";

// Where this tab keeps the trail, since a link in a close-up may lead to
// another page. A browser that keeps nothing has no trail.
const TRAIL = "overlook.trail";
const readTrail = () => {
  try {
    return JSON.parse(sessionStorage.getItem(TRAIL)) ?? undefined;
  } catch {
    return undefined;
  }
};
const keepTrail = (trail) => {
  try {
    sessionStorage.setItem(TRAIL, JSON.stringify(trail));
  } catch {}
};

/** Whether the window is a phone's, where a close-up is the whole screen. */
const onPhone = () => matchMedia("(max-width: 719.98px)").matches;

/** How many controls stand in the head before the rest go behind ⋯. */
const IN_VIEW = 2;

const close = () => {
  location.hash = "";
};

/** Leaves the first two controls in the head, the rest to the menu ⋯ opens (over.js), which a person, who has no controls but one, doesn't have. */
function foldControls(panel) {
  if (parseThing(location.hash)?.kind === "person") return;
  for (const b of [...panel.querySelectorAll(".cu-controls > .action")].slice(IN_VIEW)) b.hidden = true;
  addButtons(
    panel,
    `<button type="button" class="icon-btn" data-more="${esc(location.hash)}" aria-haspopup="menu" aria-label="${esc(t("closeup.more"))}">${svg("more")}</button>`,
  );
}

/** Draws a line from the thing in the middle to each thing tied to it, where they are now. */
function drawLines(box) {
  const me = box.querySelector(".me").getBoundingClientRect();
  const { left, top } = box.getBoundingClientRect();
  const [cx, cy] = [me.left + me.width / 2, me.top + me.height / 2];
  const paths = [...box.querySelectorAll("li .tn")].map((el) => {
    const r = el.getBoundingClientRect();
    const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
    // One over or under it is joined top to foot, one beside it side to side.
    const over = !!el.closest(".tie-mid");
    const from = over ? [cx, y < cy ? me.top : me.bottom] : [x < cx ? me.left : me.right, cy];
    const end = over ? [x, y < cy ? r.bottom : r.top] : [x < cx ? r.right : r.left, y];
    const [x1, y1, x2, y2] = [from[0] - left, from[1] - top, end[0] - left, end[1] - top];
    const mid = (x1 + x2) / 2;
    return `<path class="tie-line" d="M${x1},${y1}C${mid},${y1} ${mid},${y2} ${x2},${y2}"/>`;
  });
  box.querySelector(".tie-lines").innerHTML = paths.join("");
}
const resized = new ResizeObserver((all) => {
  for (const { target } of all) drawLines(target);
});

/** Says whether the close-up fills the screen on its button, and on it. */
function fill(panel, on) {
  panel.classList.toggle("full", on);
  panel.querySelector("[data-fill]")?.setAttribute("aria-pressed", on);
}

/**
 * Finishes a close-up after its HTML and its controls are in place: the trail
 * of what the owner came through, the menu, the lines.
 */
export function dress(panel) {
  const was = cutTrail(readTrail(), location.hash);
  keepTrail({ to: location.hash, items: was });
  panel
    .querySelector(".trail")
    .insertAdjacentHTML(
      "beforeend",
      was.map((x) => `${svg("chevron")}<a href="${esc(x.href)}" data-trail>${esc(x.name)}</a>`).join(""),
    );
  fill(panel, panel.classList.contains("full"));
  foldControls(panel);
  resized.disconnect();
  const ties = panel.querySelector(".tie");
  if (ties) resized.observe(ties);
}

// The address of the close-up show() drew last.
let shown = "";

/** The link a close-up was opened from, by its address. */
const linkTo = (hash) => [...document.querySelectorAll("main a")].find((a) => a.hash === hash);

/**
 * Draws a close-up's HTML, or closes the panel with none. On a phone it is the
 * whole screen, so the page behind is out of reach. Drawn again with each
 * reading, it stays where it was scrolled, and the keyboard on its control.
 * controls puts in the head what the owner can do, before it is finished, and
 * opener finds, by its address, what leaving it gives the keyboard back to. It
 * gives back whether another one than before was drawn.
 */
export function show(panel, scrim, html, { controls = () => {}, opener = linkTo } = {}) {
  const wasHidden = panel.hidden;
  scrim.hidden = panel.hidden = !html;
  const modal = !!html && onPhone();
  panel.toggleAttribute("aria-modal", modal);
  for (const el of document.querySelectorAll("main, #side, .bbar")) el.inert = modal;
  if (!html) {
    const was = shown;
    shown = "";
    panel.classList.remove("full");
    if (!wasHidden) opener(was)?.focus();
    return false;
  }
  const all = () => [...panel.querySelectorAll("button, a")];
  const inside = panel.contains(document.activeElement);
  const at = all().indexOf(document.activeElement);
  const scrolled = panel.scrollTop;
  const same = location.hash === shown;
  panel.innerHTML = html;
  controls();
  dress(panel);
  panel.scrollTop = same ? scrolled : 0;
  if (wasHidden || (inside && !same)) panel.querySelector("#cu-name").focus();
  else if (inside) all()[at]?.focus();
  shown = location.hash;
  return !same;
}

/**
 * Sets up the close-up of a check or a problem over the page showing, which the
 * overview, Checks and the Timeline each have, and gives back the function
 * that draws the one the address names from what page() says, to call with
 * each reading.
 */
export function judgedDraw() {
  const panel = document.getElementById("closeup");
  const scrim = document.getElementById("cu-scrim");
  let last = null;
  // What /settings.json says, for a problem's line to Gaps: read once, when a problem is first opened.
  let settings = null;
  let asked = false;
  const draw = (m) => {
    last = m;
    const want = parseThing(location.hash);
    if (want?.kind === "problem" && !asked) {
      asked = true;
      fetch(to("settings.json"), { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => {
          settings = s;
          if (s && last) draw(last);
        })
        .catch(() => {});
    }
    const c = checkCloseup(m, want, settings);
    // Where its head already holds a control, the line has nothing to add.
    if (c?.gap && offersFor(current().offers, c.acts.kind, c.acts.source).length) c.gap = null;
    // A problem's head holds the controls of the one thing its check watches, as that thing's own close-up does.
    show(panel, scrim, c ? judgedCloseup(c, m.now, `page.${HERE.page ?? "overview"}`) : "", {
      controls: () => c.acts && decorate(panel, c.acts),
    });
  };
  addEventListener("hashchange", () => last && draw(last));
  document.addEventListener("overlook:controls", () => last && draw(last));
  answer(panel, scrim);
  return draw;
}

/** Copies the address of the close-up, and says so on its button. */
async function copyAddress(panel, button) {
  await copy(location.href, panel);
  button.innerHTML = `${svg("check")}<span class="spoken" role="status">${t("copied")}</span>`;
}

/** What a close-up answers to, set once on the panel it is drawn in. */
export function answer(panel, scrim) {
  const jumps = () => [...panel.querySelectorAll("[data-jump]")];

  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button, a");
    if (!b) return;
    if (b.matches("[data-close]")) {
      e.preventDefault();
      close();
    } else if (b.matches("[data-jump]")) document.getElementById(b.dataset.jump).scrollIntoView({ block: "start" });
    else if (b.matches("[data-fill]")) fill(panel, !panel.classList.contains("full"));
    else if (b.matches("[data-copy-address]")) copyAddress(panel, b);
    // A link to another thing adds this one to the trail it leaves.
    else if (b.hash && !b.target && !b.matches("[data-trail]"))
      keepTrail(
        followTrail(
          readTrail()?.items ?? [],
          {
            name: panel.querySelector("#cu-name").textContent,
            href: `${location.pathname}${location.search}${location.hash}`,
          },
          b.hash,
        ),
      );
  });
  scrim.addEventListener("click", close);

  // The section in view is the one the jump row marks; at the foot it is the last, which may be too short to reach the top.
  panel.addEventListener("scroll", () => {
    const top = panel.getBoundingClientRect().top + panel.querySelector(".cu-jump").offsetHeight + 16;
    const all = jumps();
    const foot = panel.scrollTop > 0 && panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2;
    const here =
      (foot && all.at(-1)) ||
      all.findLast((b) => document.getElementById(b.dataset.jump).getBoundingClientRect().top <= top) ||
      all[0];
    for (const b of all) b.toggleAttribute("aria-current", b === here);
  });

  // On a phone a swipe from the left edge closes it, as going back does.
  let from = null;
  panel.addEventListener(
    "touchstart",
    (e) => {
      const [p] = e.touches;
      from = e.touches.length === 1 && p.clientX < 24 && onPhone() ? p : null;
    },
    { passive: true },
  );
  panel.addEventListener("touchend", (e) => {
    const [p] = e.changedTouches;
    if (from && p.clientX - from.clientX > 80 && Math.abs(p.clientY - from.clientY) < p.clientX - from.clientX) close();
    from = null;
  });

  // Escape in what is open over it closes that alone (over.js).
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden && !e.defaultPrevented) close();
  });
}
