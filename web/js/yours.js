// What the owner says of things, on the page (ADR 0028): naming a thing,
// marking a client known, giving it to a person, saying it is the same
// machine as another and which check watches it. Each is kept in Overlook's
// memory by a POST to /facts, which the server refuses where the config
// says the same fact, and where the owner hasn't signed in or can't. This file
// draws the buttons and the question each asks, and sends the answer; it
// decides nothing, and the snapshot it comes back in carries the result.

import { current, problem, show } from "./controls.js";
import { svg } from "./draw.js";
import { refuse } from "./field.js";
import { watches } from "./page.js";
import { to } from "./pages.js";
import { esc, t } from "./text.js";

/** The kinds of thing that can be the same machine as another. */
const MACHINES = new Set(["host", "guest", "client"]);

/**
 * Whether the owner can set a fact now: Overlook has a memory to keep it in,
 * a password is set, and they have signed in. m is what page() says.
 */
export const can = (m) => !!m.memory?.kept && current().password && current().signed;

/**
 * Whether no fact can be set because no password is. Without one the server
 * refuses every fact (ADR 0028), as a website could otherwise set one
 * through the owner's browser, so the page says so and gives the YAML. The
 * demo, which has no password either, says the same, and it is true there.
 */
export const needsPassword = (m) => !!m.memory?.kept && !current().password;

/** Whether the only thing missing is the owner's sign-in. */
export const needsSignin = (m) => !!m.memory?.kept && current().password && !current().signed;

/** The facts of a thing that the config doesn't say, which the page may set. */
const free = (thing, fact) => thing.told?.from?.[fact] !== "config";

/**
 * Sets a fact in the memory, and makes the page read again. op is say, add or
 * forget. It gives back the key of the words that say why not, or null.
 */
export async function say(op, thing, fact, value = "") {
  let r;
  try {
    r = await fetch(to("facts"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: current().token, op, thing, fact, value }),
    });
  } catch {
    r = undefined;
  }
  if (r?.ok) {
    document.dispatchEvent(new Event("overlook:read"));
    return null;
  }
  return (
    { 401: "control.error.signin", 403: "control.error.expired", 409: "yours.error.config" }[r?.status] ??
    "yours.error.other"
  );
}

/** A thing's address as the owner's facts name it. */
export const keyOf = (x) => `${x.kind}/${x.source}/${x.id}`;

// ── The buttons ──────────────────────────────────────────────────────────

/**
 * The buttons of a thing's close-up that say something of it, in the place
 * the controls sit. thing is its row, with its kind, source, id, name, called
 * and told. Nothing where the owner can't set a fact; a link to sign in where
 * that is all that is missing. Where no password is set, Settings says why.
 */
export function decorate(panel, thing, m) {
  if (!can(m)) {
    // One pill asks for the sign-in: a control's, where the thing has one.
    if (needsSignin(m) && !panel.querySelector(".cu-controls a[href$='signin']"))
      place(panel, `<a class="action" href="${to("signin")}">${t("yours.signin")}</a>`);
    return;
  }
  const buttons = [];
  const named = !["host", "guest"].includes(thing.kind);
  if (named && free(thing, "name")) buttons.push(["name", "document", "yours.name"]);
  if (thing.kind === "client" && thing.seen?.new) buttons.push(["known", "check", "yours.known"]);
  if (named && free(thing, "person")) buttons.push(["person", "people", "yours.person"]);
  if (MACHINES.has(thing.kind) && free(thing, "same")) buttons.push(["same", "network", "yours.same"]);
  if (free(thing, "check") && m.checks.length) buttons.push(["check", "eye", "yours.watched"]);
  if (!buttons.length) return;
  place(
    panel,
    buttons
      .map(
        ([id, icon, words]) =>
          `<button type="button" class="action" data-yours="${id}">${svg(icon)}${t(words)}</button>`,
      )
      .join(""),
  );
  panel.querySelector(".cu-controls").addEventListener("click", (e) => {
    const b = e.target.closest("[data-yours]");
    if (b) ask(b.dataset.yours, thing, m);
  });
}

/** Puts buttons after the close-up's controls, before its way out to its source. */
export function place(panel, html) {
  const box = panel.querySelector(".cu-controls");
  const out = box.querySelector(".cu-out");
  if (out) out.insertAdjacentHTML("beforebegin", html);
  else box.insertAdjacentHTML("beforeend", html);
}

// ── The question ─────────────────────────────────────────────────────────

/** What each of the buttons asks, and the fact it sets. */
const QUESTIONS = {
  name: { fact: "name", icon: "document", title: "yours.name_title", ask: "yours.name_ask" },
  person: { fact: "person", icon: "people", title: "yours.person_title", ask: "yours.person_ask" },
  same: { fact: "same", icon: "network", title: "yours.same_title", ask: "yours.same_ask" },
  check: { fact: "check", icon: "eye", title: "yours.watched_title", ask: "yours.watched_ask" },
};

/** The field a question is answered in, with what is said now already in it. */
function field(id, thing, m) {
  const watcher = m.checks.find((c) => watches(c, thing.told));
  const check = watcher && `${watcher.source}/${watcher.name}`;
  const now = { name: thing.told?.name, person: thing.told?.person, same: thing.told?.same, check }[id] ?? "";
  if (id === "name")
    return `<input data-value maxlength="200" autocomplete="off" value="${esc(now)}" placeholder="${esc(thing.called ?? "")}">`;
  if (id === "person")
    return `<input data-value maxlength="200" autocomplete="off" list="people-list" value="${esc(now)}"><datalist id="people-list">${m.people.map((p) => `<option value="${esc(p.name)}"></option>`).join("")}</datalist>`;
  const options =
    id === "same"
      ? m.things
          .filter((x) => MACHINES.has(x.kind) && keyOf(x) !== keyOf(thing))
          .map((x) => [keyOf(x), `${x.name} · ${x.source}`])
      : m.checks.map((c) => [`${c.source}/${c.name}`, `${c.name} · ${c.source}`]);
  return `<select data-value><option value="">${t("yours.none")}</option>${options.map(([v, label]) => `<option value="${esc(v)}"${v === now ? " selected" : ""}>${esc(label)}</option>`).join("")}</select>${svg("caret")}`;
}

/**
 * Asks a question in the control dialog's frame: an icon, a title and the
 * field that answers it, as HTML, then Cancel and Save, which calls save with
 * what was typed and keeps the dialog open, with why, if it gives back the
 * key of a reason.
 */
export function question({ icon, title, ask, field: answer, save }) {
  const box = document.createElement("dialog");
  box.className = "ctl";
  box.setAttribute("aria-labelledby", "yours-title");
  box.innerHTML = `<div class="ctl-icon"><span class="ibox">${svg(icon)}</span></div>
    <h2 id="yours-title">${title}</h2>
    <label class="ask"><span>${ask}</span>${answer}</label>
    <div class="ctl-foot"><button type="button" class="action" data-cancel>${t("control.cancel")}</button><button type="button" class="action strong" data-go>${t("yours.save")}</button></div>`;
  document.body.append(box);
  const close = () => {
    box.close();
    box.remove();
  };
  box.addEventListener("cancel", () => setTimeout(() => box.remove()));
  box.querySelector("[data-cancel]").addEventListener("click", close);
  box.querySelector("[data-go]").addEventListener("click", async () => {
    const value = box.querySelector("[data-value]");
    const why = await save(value.value.trim());
    if (!why) return close();
    refuse(value, t(why));
  });
  // Return saves, as it does in any field.
  box.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("input")) box.querySelector("[data-go]").click();
  });
  box.showModal();
  box.querySelector("[data-value]").focus();
}

/** Asks one question of a thing, and keeps the answer. */
async function ask(id, thing, m) {
  if (id === "known") return report(await say("say", keyOf(thing), "known", "1"));
  const q = QUESTIONS[id];
  question({
    icon: q.icon,
    title: t(q.title, { name: thing.name }),
    ask: t(q.ask),
    field: field(id, thing, m),
    save: (value) => keep(id, thing, value, m),
  });
}

/** Keeps an answer: no value takes the fact back; a person new to the page is added first. */
async function keep(id, thing, value, m) {
  const fact = QUESTIONS[id].fact;
  if (!value) return say("forget", keyOf(thing), fact);
  if (id === "person" && !m.people.some((p) => p.name === value)) {
    const why = await say("say", `person/${value}`, "name", value);
    if (why) return why;
  }
  return say("say", keyOf(thing), fact, value);
}

/** Tells the owner why a fact wasn't kept, in a toast that stays until it is closed. */
export const report = (why) => {
  if (why) show({ done: false }, null, problem(why));
};
