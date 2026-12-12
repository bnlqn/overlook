// What every list does, on an area's page as on the Checks screen: it is
// looked at as its owner left it, which the address keeps, it is searched,
// filtered and sorted, and j and k walk its rows. It writes what draw.js
// makes of a list and decides nothing.

import { nextSort, viewQuery } from "./page.js";

const $ = (id) => document.getElementById(id);

/**
 * Writes a list: html is what one of draw.js's tables gives, or nothing to
 * hide it, and l the list, { id, view, prefix }, whose section holds its
 * parts by its id. said says aloud how it is sorted and what is left, which
 * is only after the owner changed it, never on every new snapshot. typing
 * leaves the field under the owner's hands; with a reading that changed
 * nothing the bar is left alone too, so an open menu stays open.
 */
export function drawList(l, html, { typing = false, said = false } = {}) {
  $(l.id).hidden = !html;
  if (!html) return;
  // A list that is its whole screen has the screen's head, and none of its own.
  const head = document.querySelector(`#${l.id} .lst-head`);
  if (head) head.innerHTML = html.head;
  const bar = $(`${l.id}-bar`);
  if (typing) bar.querySelector(".list-end").outerHTML = endOf(html.bar);
  else if (l.bar !== html.bar) bar.innerHTML = html.bar;
  l.bar = html.bar;
  $(`${l.id}-body`).innerHTML = html.body;
  if (said) $(`${l.id}-status`).textContent = html.said;
}

/** The end of a list's bar, its count and Clear, which change as the owner types. */
export function endOf(bar) {
  const fresh = document.createElement("div");
  fresh.innerHTML = bar;
  return fresh.querySelector(".list-end").outerHTML;
}

/** Keeps the lists' views in the address, and the range its charts show, "24h" or none for all their hours. */
export function keep(lists, range = new URLSearchParams(location.search).get("range")) {
  const q = [...lists.map((l) => viewQuery(l.view, l.prefix).slice(1)), range && `range=${range}`].filter(Boolean);
  history.replaceState(null, "", `${location.pathname}${q.length ? `?${q.join("&")}` : ""}${location.hash}`);
}

/**
 * Listens to the lists of a page, [{ id, prefix, view }], each an element
 * whose changes make its next view: kept in the address, the other lists'
 * beside it, and drawn again by draw(l, options), the keyboard where it was.
 */
export function listen(lists, draw) {
  for (const l of lists) {
    const el = $(l.id);
    const change = (next, focus, typing = false) => {
      l.view = next;
      keep(lists);
      draw(l, { typing, said: true });
      if (focus) el.querySelector(focus)?.focus();
    };
    // The view with one of its facts set, or left out when it is empty.
    const set = (key, value) => {
      const { [key]: _, ...rest } = l.view;
      return value ? { ...rest, [key]: value } : rest;
    };

    el.addEventListener("input", (e) => {
      if (e.target.matches("[data-search]")) change(set("q", e.target.value), null, true);
    });
    el.addEventListener("change", (e) => {
      const key = e.target.dataset.filter;
      if (key) change(set(key, e.target.value), `[data-filter="${key}"]`);
    });
    el.addEventListener("click", (e) => {
      const sort = e.target.closest("[data-sort]")?.dataset.sort;
      if (sort) return change(nextSort(l.view, sort), `[data-sort="${sort}"]`);
      // A fixed view is in force until it is pressed again.
      const view = e.target.closest("[data-view]")?.dataset.view;
      if (view) return change(set("view", view === l.view.view ? "" : view), `[data-view="${view}"]`);
      if (e.target.closest("[data-clear]")) {
        const { sort: by, desc } = l.view;
        return change({ ...(by && { sort: by }), ...(desc && { desc }) }, "[data-search]");
      }
      if (e.target.closest("[data-all]")) return change({ ...l.view, all: true }, "tbody tr");
      // A row opens its close-up, wherever it is pressed but on what it has to press.
      if (!e.target.closest("a, button, .c-sel")) open(e.target.closest("tbody tr"));
    });
  }
}

/** Opens the close-up of a row, where it has one. */
const open = (row) => row?.querySelector('a.name[href^="#"]')?.click();

/**
 * The row j or k walks to from the one in focus, or from the one at from,
 * which then shows its ring; the arrow keys too, from a row, which Return
 * opens. Nothing where the key isn't one of them or is being typed.
 */
export function walk(e, from = -1) {
  if (e.target.closest("input, select, textarea, [contenteditable], [popover], dialog")) return null;
  if (e.metaKey || e.ctrlKey || e.altKey) return null;
  if (e.key === "Enter" && e.target.matches("main .list tbody tr")) {
    open(e.target);
    return null;
  }
  const arrows = from >= 0 || e.target.matches("main .list tbody tr");
  const step = { j: 1, k: -1, ...(arrows && { ArrowDown: 1, ArrowUp: -1 }) }[e.key];
  const rows = [...document.querySelectorAll("main .list tbody tr")];
  if (!step || !rows.length) return null;
  e.preventDefault();
  const focused = rows.indexOf(document.activeElement);
  const at = focused < 0 ? from : focused;
  const row = rows[Math.min(rows.length - 1, Math.max(0, at < 0 ? (step > 0 ? 0 : rows.length - 1) : at + step))];
  row.focus();
  return row;
}

/** Scrolls a row of links, where it scrolls, so that the one in view is in the middle of it. */
export function inSight(nav) {
  const here = nav?.querySelector("[aria-current]");
  if (here) nav.scrollLeft = here.offsetLeft - nav.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2;
}

/** Writes the tabs of a screen's lists where they changed, the one in view in sight where they scroll. */
export function drawTabs(html) {
  const tabs = $("tabs");
  if (tabs.dataset.html === html) return;
  tabs.dataset.html = html;
  tabs.innerHTML = html;
  inSight(tabs.firstElementChild);
}
