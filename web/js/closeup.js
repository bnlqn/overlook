// A close-up's panel over a page that has no list to walk: the overview and
// People. An area's lists are walked behind theirs, so area.js has its own.

const $ = (id) => document.getElementById(id);
const panel = $("closeup");
const phone = matchMedia("(max-width: 719.98px)");

// The address it was opened by, whose link leaving it gives the keyboard back to.
let opened = "";

/**
 * Shows a close-up's HTML, or closes the panel with none. On a phone it is the
 * whole screen, and the page behind is out of reach. Drawn again with each
 * reading, it stays where it was scrolled, and the keyboard on its control.
 */
export function showCloseup(html) {
  const wasHidden = panel.hidden;
  $("cu-scrim").hidden = panel.hidden = !html;
  const modal = !!html && phone.matches;
  panel.toggleAttribute("aria-modal", modal);
  for (const el of document.querySelectorAll("main, #side, .bbar")) el.inert = modal;
  if (!html) {
    if (!wasHidden) document.querySelector(`main a[href="${CSS.escape(opened)}"]`)?.focus();
    opened = "";
    return;
  }
  const controls = () => [...panel.querySelectorAll("button, a")];
  const inside = panel.contains(document.activeElement);
  const at = controls().indexOf(document.activeElement);
  const scrolled = panel.scrollTop;
  const same = opened === location.hash;
  panel.innerHTML = html;
  panel.scrollTop = same ? scrolled : 0;
  if (wasHidden || (inside && !same)) panel.querySelector("#cu-name").focus();
  else if (inside) controls()[at]?.focus();
  opened = location.hash;
}

panel.addEventListener("click", (e) => {
  if (e.target.closest("[data-close]")) {
    e.preventDefault();
    location.hash = "";
  }
  const jump = e.target.closest("[data-jump]");
  if (jump) $(jump.dataset.jump).scrollIntoView({ block: "start" });
});
$("cu-scrim").addEventListener("click", () => {
  location.hash = "";
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !panel.hidden && !e.defaultPrevented) location.hash = "";
});
