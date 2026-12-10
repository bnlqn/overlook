// The checks page and the unwatched page: a list each, of the checks the check
// engines give and of the apps and tools none of them watches. It writes what
// page() says (page.js) and decides nothing.

import { checksTable, listTabs, summary, unwatchedTable } from "./draw.js";
import { checkList, nextSort, parseView, viewQuery } from "./page.js";
import { HERE } from "./pages.js";
import { start } from "./shell.js";
import { t } from "./text.js";

// How the list is looked at, kept in the address, so that a link or a reload
// shows the same rows.
let view = parseView(location.search);
let last = null;

const $ = (id) => document.getElementById(id);
const unwatched = HERE.page === "unwatched";

/** The list, with typing only its rows, so that the field stays under the owner's hands. */
function drawList({ all = true, said = false } = {}) {
  const rows = unwatched ? last.unwatched : checkList(last.checks);
  $("list").hidden = !rows;
  if (!rows) return;
  const h = (unwatched ? unwatchedTable : checksTable)(rows, view);
  if (all) {
    document.querySelector("#list .lst-head").innerHTML = h.head;
    $("list-bar").innerHTML = h.bar;
  } else {
    // The count and Clear change as the owner types; the field stays.
    const fresh = document.createElement("div");
    fresh.innerHTML = h.bar;
    const bar = $("list-bar");
    bar.querySelector(".list-count").replaceWith(fresh.querySelector(".list-count"));
    const [had, has] = [bar.querySelector("[data-clear]"), fresh.querySelector("[data-clear]")];
    if (had && !has) had.remove();
    else if (!had && has) bar.querySelector(".list-bar").append(has);
  }
  $("list-body").innerHTML = h.body;
  if (said) $("list-status").textContent = h.said;
}

/** Keeps the view in the address and draws the list again, the keyboard where it was. */
function change(next, { all = true, focus = null } = {}) {
  view = next;
  history.replaceState(null, "", `${location.pathname}${viewQuery(view)}${location.hash}`);
  drawList({ all, said: true });
  if (focus) document.querySelector(focus)?.focus();
}

function draw(m) {
  last = m;
  // The list of what no check watches is a screen of Checks, so Checks is its eyebrow.
  $("eyebrow").hidden = !unwatched;
  $("eyebrow").textContent = unwatched ? t("page.checks") : "";
  $("title").textContent = t(`page.${HERE.page}`);
  const n = m.unwatched?.rows.length ?? 0;
  $("tabs").innerHTML = listTabs(HERE.href, n);
  $("summary").innerHTML = summary(
    unwatched
      ? [[n ? { key: "unwatched.summary", args: { n } } : { key: "unwatched.none" }]]
      : m.checks.length
        ? [
            [{ key: "status.checks", args: { n: m.checks.length } }],
            ...(m.problems.length ? [[{ key: "status.problems", args: { n: m.problems.length } }]] : []),
          ]
        : [[{ key: "area.no_checks" }]],
  );
  drawList();
}

// The view with one of its facts set, or left out when it is empty.
const set = (key, value) => ({
  ...Object.fromEntries(Object.entries(view).filter(([k]) => k !== key)),
  ...(value ? { [key]: value } : {}),
});

const list = $("list");

list.addEventListener("input", (e) => {
  if (!e.target.matches("[data-search]")) return;
  change(set("q", e.target.value), { all: false });
});

list.addEventListener("change", (e) => {
  const key = e.target.dataset.filter;
  if (!key) return;
  change(set(key, e.target.value), { focus: `[data-filter="${key}"]` });
});

list.addEventListener("click", (e) => {
  const sort = e.target.closest("[data-sort]");
  if (sort) return change(nextSort(view, sort.dataset.sort), { focus: `[data-sort="${sort.dataset.sort}"]` });
  if (e.target.closest("[data-clear]"))
    return change(
      { ...(view.sort ? { sort: view.sort } : {}), ...(view.desc ? { desc: true } : {}) },
      { focus: "[data-search]" },
    );
  if (e.target.closest("[data-all]")) return change({ ...view, all: true }, { focus: "[data-all]" });
});

// j and k walk the rows, the one reached showing its ring.
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, select, textarea, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const step = { j: 1, k: -1 }[e.key];
  const rows = [...list.querySelectorAll("tbody tr")];
  if (!step || !rows.length) return;
  e.preventDefault();
  const at = rows.indexOf(document.activeElement);
  rows[Math.min(rows.length - 1, Math.max(0, at < 0 ? (step > 0 ? 0 : rows.length - 1) : at + step))].focus();
});

start(draw);
