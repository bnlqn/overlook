// Controls (ADR 0021): the changes the owner has granted Overlook to make in a
// source, asked for on the page. This file draws a control where it sits, the
// confirmation before it, the band while it runs, the toast after it and the
// bar that works on selected rows, and sends the asking to /control. It
// decides nothing: what is offered, whether the owner is signed in and what
// each level asks are the server's, which refuses what the page forgets. The
// words of each control are its adapter's, in web/i18n/en/<adapter>.json.

import { stateIcon, svg } from "./draw.js";
import { to } from "./pages.js";
import { age, esc, t } from "./text.js";

/**
 * The demo, which has no server to ask, offers no control (demo/main.go marks
 * its pages); so does a server that doesn't answer.
 */
const DEMO = globalThis.document?.documentElement.hasAttribute("data-demo") ?? false;

/** How long a toast with an Undo stays, the plan's ten seconds; one without stays six. */
export const UNDO_FOR = 10e3;
export const TOAST_FOR = 6e3;

/** How often a running control is asked about, in milliseconds. */
const EVERY = 2e3;

const NONE = { password: false, signed: false, token: "", offers: [], running: [], finished: [] };
let state = NONE;
// The results the toast has already told of, so that each is told once.
const told = new Set();
let polling = false;

/**
 * The page's words for one part of a control: its adapter's, for its id,
 * which an offer calls id and a run or a result calls control.
 */
export const wording = (o, part) => `${o.adapter}.control.${o.control ?? o.id}.${part}`;

/** One part of a control's words, written. */
export const said = (o, part, args = {}) => t(wording(o, part), args);

/** What a kind of thing is called in a list, where it isn't things.<kind>. */
const KIND_WORD = { host: "section.hosts", guest: "page.guests", stack: "page.stacks" };

/**
 * Each control's own icon, by its id, which adapters share for what they share.
 * One not here has the bolt, as any change does, where every row has an icon.
 */
const CONTROL_ICON = {
  approve: "check",
  block: "block",
  pause: "clock",
  reconnect: "refresh",
  restart: "refresh",
  resume: "play",
  shutdown: "block",
  start: "play",
  stop: "block",
  unblock: "check",
};

/** The icon of a control. */
export const controlIcon = (id) => CONTROL_ICON[id] ?? "bolt";

/** A pill's icon, which one with no icon of its own goes without: its word is enough there. */
const pillIcon = (id) => (CONTROL_ICON[id] ? svg(CONTROL_ICON[id]) : "");

// ── What is offered, where ───────────────────────────────────────────────

/** The offers that act on a thing of kind, in source, as the server says. */
export const offersFor = (offers, kind, source) => offers.filter((o) => o.kind === kind && o.source === source);

/**
 * The controls of a thing, for its close-up's head or its chore's row: an
 * outlined pill for each, or, where
 * the owner isn't signed in, "Sign in to …" for each, which leads to the
 * sign-in. Ungranted controls are not shown at all. A control on a thing
 * that has one running is greyed, with its reason, and still focusable, and
 * the one that runs says so. running is the id of the one running on this
 * thing, or nothing.
 */
export function headControls(offers, { signed, password }, running = "") {
  const pill = (o) => {
    const data = `data-control="${esc(o.id)}" data-source="${esc(o.source)}"`;
    if (!signed) return password ? `<a class="action" href="${to("signin")}">${said(o, "signin")}</a>` : "";
    if (running === o.id)
      return `<button type="button" class="action" ${data} aria-disabled="true" aria-busy="true">${said(o, "busy")}</button>`;
    const wait = running ? `aria-disabled="true" title="${esc(t("control.busy"))}"` : "";
    return `<button type="button" class="action" ${data} ${wait}>${pillIcon(o.id)}${said(o, "pill")}</button>`;
  };
  // Signed out, one pill in the controls' place, for the one most asked for.
  if (!signed && offers.length) offers = [offers.find((o) => o.id === "restart") ?? offers[0]];
  return offers.map(pill).join("");
}

/**
 * What a thing holds up, from its close-up's ties, as [{kind, n, state}]: the
 * things tied to it the other way, with how they are now. Empty where the ties don't say, which the
 * confirmation then says, never a guess.
 */
export function reachRows(reach) {
  if (!reach.length) return `<p class="detail">${t("control.reach_unknown")}</p>`;
  return `<ul class="reach">${reach
    .map(
      (r) =>
        `<li>${stateIcon(r.state, true, 12)}<span>${t("control.reach", { kind: t(KIND_WORD[r.kind] ?? `things.${r.kind}`), n: r.n })}</span></li>`,
    )
    .join("")}</ul>`;
}

/**
 * What a chore's row has of controls, where its source offers some for it and
 * the owner may ask for them: its pills, the first most of them, or none, and
 * what answerChores() reads of the row.
 */
export function choreControls(c, most) {
  const offers = c.kind ? offersFor(state.offers, c.kind, c.source).slice(0, most) : [];
  const pills = headControls(offers, state, runningOn(state, c.source, c.thing));
  return {
    acts: pills && `<div class="cu-controls">${pills}</div>`,
    data: `data-source="${esc(c.source)}" data-thing="${esc(c.thing)}" data-name="${esc(c.name)}" data-kind="${esc(c.kind)}"`,
  };
}

/** Asks for the control pressed on a chore's row in box, set once on it. */
export function answerChores(box) {
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-control]");
    if (!b || b.getAttribute("aria-disabled") === "true") return;
    const r = b.closest(".chore").dataset;
    const offer = offersFor(state.offers, r.kind, r.source).find((o) => o.id === b.dataset.control);
    if (offer) ask(offer, [{ id: r.thing, name: r.name }]);
  });
}

/** The id of the control running on a thing of source, or nothing. */
export const runningOn = ({ running }, source, id) =>
  running.find((r) => r.source === source && r.thing === id)?.control ?? "";

// ── The confirmation ─────────────────────────────────────────────────────

/**
 * The confirmation's HTML. offer is what the server offers, items the things
 * it will change, [{name, mark}], mark being the state icon its row has, and
 * reach what they hold up. A stopping control also asks for the name typed, which is only
 * offered for one thing.
 */
export function dialog(offer, items, reach) {
  const name = items.length === 1 ? items[0].name : "";
  const list =
    items.length > 1
      ? `<ul class="reach">${items.map((i) => `<li>${i.mark ?? ""}<span>${esc(i.name)}</span></li>`).join("")}</ul>`
      : "";
  const typed =
    offer.level === "stopping"
      ? `<label class="ask"><span>${t("control.type", { name })}</span><input data-typed autocomplete="off" spellcheck="false"></label>`
      : "";
  const args = { name: name || t("control.these", { n: items.length }), n: items.length };
  return `<div class="ctl-icon"><span class="ibox">${svg(controlIcon(offer.id))}</span></div>
    <h2 id="ctl-title">${said(offer, "title", args)}</h2>
    <p class="body" id="ctl-about">${said(offer, "about", args)}</p>
    ${list}${reachRows(reach)}
    ${typed}
    <p class="meta">${t("control.source", { source: offer.source })}</p>
    <div class="ctl-foot"><button type="button" class="action" data-cancel>${t("control.cancel")}</button><button type="button" class="action strong" data-go${typed ? " disabled" : ""}>${pillIcon(offer.id)}${said(offer, "verb", args)}</button></div>`;
}

// ── The band and the toast ───────────────────────────────────────────────

/**
 * The band's rows for the controls running: the words the adapter gives for
 * it, and a still bar along the foot that is as full as the time Overlook
 * gives the source to show the change has run, redrawn at each answer.
 */
export function bandRows(running, now) {
  return running.map((r) => {
    const done = Math.min(1, Math.max(0, (now - Date.parse(r.since)) / (r.timeout / 1e6)));
    return `<p class="run"><span>${said(r, "running", { name: r.name })}</span><i class="run-bar" style="--run: ${Math.round(done * 100)}%"></i></p>`;
  });
}

/**
 * A toast: the outcome's icon, what came of it and, beneath, how long its
 * source took to show it. One that is done goes by itself and offers Undo
 * where the source can take it back. One that failed says what was asked, then
 * what the source said, in the colour of a problem, since what the owner asked
 * for did not happen, and stays until it is closed.
 */
export function toast(r, undo = false) {
  const says = t(r.said, { name: r.name, ...r.args });
  const took = r.took / 1e6;
  if (!r.done) {
    // What was asked is words already, escaped once, so it takes its place after.
    const asked = said(r, "verb", { name: r.name });
    return failed(
      t("control.event.failed", { name: "\0" }).replace("\0", () => asked),
      `${says} · ${age(took)}`,
    );
  }
  return `<div class="toast" role="status">${stateIcon("up", false, 12)}<div><b>${says}</b><p>${t("control.answered", { source: r.source, took })}</p></div>${undo ? `<button type="button" class="action" data-undo>${t("control.undo")}</button>` : ""}</div>`;
}

const failed = (head, says) =>
  `<div class="toast" role="alert">${stateIcon("down", false, 12)}<div>${head ? `<b>${head}</b>` : ""}<p>${says}</p></div><button type="button" class="icon-btn" data-toast-close aria-label="${esc(t("closeup.close"))}">${svg("close")}</button></div>`;

/** A toast for a request the server refused, or couldn't be asked. It stays until it is closed. */
export const problem = (key) => failed("", t(key));

/** The bar that replaces a list's own while rows are selected: how many, a pill for each control, and Clear. */
export function selectionBar(n, offers) {
  const pills = offers
    .map(
      (o) =>
        `<button type="button" class="action" data-many="${esc(o.id)}" data-source="${esc(o.source)}">${pillIcon(o.id)}${said(o, "pill")}</button>`,
    )
    .join("");
  return `<div class="sel-bar"><b>${t("control.selected", { n })}</b>${pills}<button type="button" class="link" data-sel-clear>${t("list.clear")}</button></div>`;
}

// ── Talking to the server ────────────────────────────────────────────────

/** What the server says of controls now, or nothing offered where it doesn't answer. */
async function read() {
  if (DEMO) return NONE;
  try {
    const r = await fetch(to("controls"), { cache: "no-store" });
    return r.ok ? await r.json() : NONE;
  } catch {
    return NONE;
  }
}

/** What /settings.json says, with the controls each source declares, or null where Overlook doesn't answer. */
export async function readSettings() {
  try {
    const r = await fetch(to("settings.json"), { cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/** Reads what is offered, and starts watching any control already running. */
export async function load() {
  use(await read());
}

/** Takes what the server said (or, in the smoke test, a state of its own) and tells the page. */
export function use(next) {
  state = { ...NONE, ...next };
  document.dispatchEvent(new Event("overlook:controls"));
  if (state.running.length && !polling) watch();
}

export const current = () => state;

/**
 * Ends the owner's session, which the server only does for a request that
 * carries the session's token (ADR 0023), then draws the page again as a
 * visitor's. Where the server doesn't answer, the session is not ended, and
 * the page says nothing it could not know.
 */
export async function signOut() {
  try {
    const r = await fetch(to("signout"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: state.token }),
    });
    if (!r.ok) return;
  } catch {
    return;
  }
  location.reload();
}

async function watch() {
  // The demo has no server to ask how a control is going.
  if (DEMO) return;
  polling = true;
  while (state.running.length) {
    await new Promise((r) => setTimeout(r, EVERY));
    const next = await read();
    const fresh = next.finished.filter((f) => !told.has(f.id) && state.running.some((r) => r.id === f.id));
    state = { ...NONE, ...next };
    for (const f of fresh) {
      told.add(f.id);
      const key = `${f.source}/${f.thing}`;
      show(f, pending.get(key));
      pending.delete(key);
    }
    document.dispatchEvent(new Event("overlook:controls"));
    if (fresh.length) document.dispatchEvent(new Event("overlook:read"));
  }
  polling = false;
}

/** Asks the server for one control on one thing. Says why where it was refused. */
async function send(offer, item, confirmed, typed = "") {
  let r;
  try {
    r = await fetch(to("control"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: state.token,
        source: offer.source,
        control: offer.id,
        thing: item.id,
        name: item.name,
        confirmed,
        typed,
      }),
    });
  } catch {
    r = undefined;
  }
  if (r?.ok) return null;
  return (
    {
      401: "control.error.signin",
      403: "control.error.expired",
      409: "control.error.busy",
      422: "control.error.confirm",
    }[r?.status] ?? "control.error.other"
  );
}

// ── What the owner does ──────────────────────────────────────────────────

const $ = (id) => document.getElementById(id);

/**
 * Shows a toast; a failure stays until it is closed, the rest for six seconds,
 * ten with an Undo, and while the pointer or the keyboard is on it.
 */
export function show(r, undo = null, html = toast(r, !!undo && r.done)) {
  const box = $("toasts");
  if (!box) return;
  const el = document.createElement("div");
  el.innerHTML = html;
  const node = el.firstElementChild;
  box.append(node);
  const gone = () => node.remove();
  node.addEventListener("click", (e) => {
    if (e.target.closest("[data-toast-close]")) gone();
    if (e.target.closest("[data-undo]")) {
      gone();
      undo();
    }
  });
  if (!r.done) return;
  let timer = 0;
  const stay = () => clearTimeout(timer);
  const leave = () => {
    stay();
    timer = setTimeout(gone, undo ? UNDO_FOR : TOAST_FOR);
  };
  for (const on of ["pointerenter", "focusin"]) node.addEventListener(on, stay);
  for (const off of ["pointerleave", "focusout"]) node.addEventListener(off, leave);
  leave();
}

/** Says why a request was refused, in a toast that stays until it is closed. */
const refused = (key) => show({ done: false }, null, problem(key));

/**
 * A dialog in the page, as HTML, named by the element titled, which Cancel and
 * Escape take away again, as does the close it gives back. Its caller shows it.
 */
export function addDialog(titled, html) {
  const box = document.createElement("dialog");
  box.className = "ctl";
  box.setAttribute("aria-labelledby", titled);
  box.innerHTML = html;
  document.body.append(box);
  const close = () => {
    box.close();
    box.remove();
  };
  box.addEventListener("cancel", () => setTimeout(() => box.remove()));
  box.querySelector("[data-cancel]").addEventListener("click", close);
  return { box, close };
}

/**
 * Asks for offer on items, [{id, name}]: at once for a gentle control, after
 * the confirmation for the others, which names what it will touch. reach is
 * what the things hold up, from their ties.
 */
export async function ask(offer, items, reach = []) {
  if (offer.level === "gentle") return run(offer, items, false, "");
  const { box, close } = addDialog("ctl-title", dialog(offer, items, reach));
  box.setAttribute("role", "alertdialog");
  box.setAttribute("aria-describedby", "ctl-about");
  const go = box.querySelector("[data-go]");
  const field = box.querySelector("[data-typed]");
  field?.addEventListener("input", () => {
    go.disabled = field.value !== items[0].name;
  });
  go.addEventListener("click", () => {
    const typed = field?.value ?? "";
    close();
    run(offer, items, true, typed);
  });
  box.showModal();
  // Focus starts on Cancel, and Return doesn't confirm until the primary is
  // focused, since neither button is in a form.
  box.querySelector("[data-cancel]").focus();
  return box;
}

async function run(offer, items, confirmed, typed) {
  for (const item of items) {
    const why = await send(offer, item, confirmed, typed);
    if (why) refused(why);
  }
  // The band follows what the server says is running.
  use(await read());
  const undo = state.offers.find((o) => o.source === offer.source && o.id === offer.undo && o.level === "gentle");
  // An undo is told of once the control has ended, with its result.
  if (undo && items.length === 1) pending.set(`${offer.source}/${items[0].id}`, () => ask(undo, items));
}

// The undo of the control running on a thing, kept to hand to its toast.
const pending = new Map();

// ── Where controls sit ───────────────────────────────────────────────────

/**
 * Puts the controls of a thing into its close-up's head, before its way out
 * to its source, "Open in …". thing is {kind, source,
 * id, name, reach}.
 */
export function decorate(panel, thing) {
  const offers = offersFor(state.offers, thing.kind, thing.source);
  const html = headControls(offers, state, runningOn(state, thing.source, thing.id));
  if (!html) return;
  const box = panel.querySelector(".cu-controls");
  box.insertAdjacentHTML("afterbegin", html);
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-control]");
    if (!b || b.getAttribute("aria-disabled") === "true") return;
    const offer = offers.find((o) => o.id === b.dataset.control);
    ask(offer, [{ id: thing.id, name: thing.name }], thing.reach);
  });
}

// ── Rows selected, many at once ──────────────────────────────────────────

const selected = new Set();

/**
 * Adds a checkbox to each row of a list whose kind has gentle or disruptive
 * controls the owner may ask for, and a bar for what works on the rows
 * selected, in place of the list bar. A stopping control is for one thing at
 * a time, from its close-up. Where nothing is offered, or the owner isn't
 * signed in, the list is as it was.
 */
export function selectable(list, kind) {
  const bar = list.querySelector("[id$='-bar']");
  const rows = [...list.querySelectorAll("tbody tr")];
  const offers = state.offers.filter((o) => o.kind === kind && o.level !== "stopping");
  list.querySelector(".sel-bar")?.remove();
  bar.querySelector(".list-bar")?.removeAttribute("hidden");
  if (!state.signed || !offers.length || !rows.length) return;
  const head = list.querySelector("thead tr");
  if (head && !head.querySelector(".c-sel"))
    head.insertAdjacentHTML(
      "afterbegin",
      `<th class="c-sel"><input type="checkbox" data-select-all aria-label="${esc(t("control.select_all"))}"></th>`,
    );
  for (const row of rows) {
    if (row.querySelector(".c-sel")) continue;
    const name = row.querySelector("a.name")?.textContent ?? "";
    row.insertAdjacentHTML(
      "afterbegin",
      `<td class="c-sel"><input type="checkbox" data-select aria-label="${esc(t("control.select_row", { name }))}"${selected.has(row.dataset.id) ? " checked" : ""}></td>`,
    );
  }
  const names = new Map(rows.map((r) => [r.dataset.id, r.querySelector("a.name")?.textContent ?? ""]));
  const mark = (id) => rows.find((r) => r.dataset.id === id)?.querySelector(".si")?.outerHTML;
  for (const id of [...selected]) if (!names.has(id)) selected.delete(id);
  const paint = () => {
    list.querySelector(".sel-bar")?.remove();
    const some = selected.size > 0;
    bar.querySelector(".list-bar")?.toggleAttribute("hidden", some);
    if (some) bar.insertAdjacentHTML("beforeend", selectionBar(selected.size, offers));
    for (const row of rows) {
      const on = selected.has(row.dataset.id);
      row.classList.toggle("chosen", on);
      row.querySelector("[data-select]").checked = on;
    }
    const every = list.querySelector("[data-select-all]");
    every.checked = selected.size === rows.length;
    every.indeterminate = some && !every.checked;
  };
  paint();
  list.onchange = (e) => {
    const box = e.target.closest("[data-select], [data-select-all]");
    if (!box) return;
    const some = box.matches("[data-select]") ? [box.closest("tr")] : rows;
    for (const { dataset } of some) box.checked ? selected.add(dataset.id) : selected.delete(dataset.id);
    paint();
  };
  bar.onclick = (e) => {
    if (e.target.closest("[data-sel-clear]")) {
      selected.clear();
      return paint();
    }
    const many = e.target.closest("[data-many]");
    if (!many) return;
    const offer = offers.find((o) => o.id === many.dataset.many && o.source === many.dataset.source);
    // The row's id is its source's name, then the thing's own identifier.
    const items = [...selected]
      .filter((id) => id.startsWith(`${offer.source}/`))
      .map((id) => ({ id: id.slice(offer.source.length + 1), name: names.get(id), mark: mark(id) }));
    ask(offer, items);
  };
}
