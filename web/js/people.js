// The People screen: each person in the household, with the clients and other
// things that belong to them, as the owner said (ADR 0028), and a close-up of
// each at #person/Name. The page is for the owner, never for them: it shows
// a person and has no screen of their own for anyone. It writes what page()
// says of the people (page.js) and decides nothing.

import { answer, show } from "./closeup.js";
import { frame, keptIn, svg, tiedThing, tiesDrawing } from "./draw.js";
import { parseThing, thingAddress } from "./page.js";
import { to } from "./pages.js";
import { start } from "./shell.js";
import { esc, t } from "./text.js";
import { nothing } from "./waiting.js";
import { addButtons, can, needsSignin, question, report, say } from "./yours.js";

const $ = (id) => document.getElementById(id);
const panel = $("closeup");

let last = null;
// Clients named in a row before "+N".
const CHIPS = 4;

/** Two initials: the first letters of a name's first two words, or the first two of its only one. */
const initials = (name) => {
  const [one = "", two = ""] = name.trim().split(/\s+/);
  return (two ? [...one][0] + [...two][0] : [...one].slice(0, 2).join("")).toLocaleUpperCase();
};

/** What a person is on now: their clients that are online, by name. */
const now = (p) => {
  const on = p.clients.filter((c) => c.here).map((c) => c.name);
  if (!p.clients.length) return t("people.no_things");
  return on.length ? t("people.on", { names: on }) : t("people.off");
};

/** A person as a row: their face, their name, what they are on now, and the first of their things as chips. */
function row(p) {
  const chips = p.clients
    .slice(0, CHIPS)
    .map((c) => `<span class="fact-chip">${esc(c.name)}</span>`)
    .join("");
  const rest = p.clients.length - CHIPS;
  return `<a class="row person" href="${thingAddress("person", "", p.name)}">
    <span class="face" aria-hidden="true">${esc(initials(p.name))}</span>
    <span class="who"><span class="name">${esc(p.name)}</span><span class="detail">${now(p)}</span></span>
    <span class="chips">${chips}${rest > 0 ? `<span class="fact-chip">${t("list.more", { n: rest })}</span>` : ""}</span>
  </a>`;
}

/** The close-up of a person: where they are kept, and the things that are theirs, each a link to its own close-up. */
function closeup(p) {
  return frame({
    list: "page.people",
    h: p,
    logo: `<span class="face" aria-hidden="true">${esc(initials(p.name))}</span>`,
    status: t("people.things", { n: p.clients.length }),
    facts: [[t("closeup.kept"), keptIn(p.from)]],
    ties: p.clients.length
      ? tiesDrawing(
          { kind: "person", name: p.name },
          { right: [{ head: "closeup.things", items: p.clients.map((c) => tiedThing(c.kind, c)) }] },
        )
      : `<p class="detail">${t("people.no_things")}</p>`,
    address: thingAddress("person", "", p.name),
  });
}

/** Asks for a new person's name, and keeps them. */
function add() {
  question({
    icon: "people",
    title: t("people.add_title"),
    ask: t("people.add_ask"),
    field: `<input data-value maxlength="200" autocomplete="off">`,
    save: (name) => (name ? say("say", `person/${name}`, "name", name) : "yours.error.empty"),
  });
}

/** Draws the close-up the address names, or closes it where it names none. */
function drawCloseup() {
  const want = parseThing(location.hash);
  const p = want?.kind === "person" && last.people.find((x) => x.name === want.name);
  const controls = () => {
    // A person the memory keeps can be taken away; the config's is the config's.
    if (p.from === "config" || !can(last)) return;
    addButtons(panel, `<button type="button" class="action" data-forget>${svg("close")}${t("people.remove")}</button>`);
    panel.querySelector("[data-forget]").addEventListener("click", async () => {
      const why = await say("forget", `person/${p.name}`, "name");
      report(why);
      if (!why) location.hash = "";
    });
  };
  show(panel, $("cu-scrim"), p ? closeup(p) : "", { controls });
}

function draw(m) {
  last = m;
  $("title").textContent = t("page.people");
  $("summary").textContent = m.people.length ? t("people.summary", { n: m.people.length }) : "";
  // Adding one is at the screen's head, or with nobody yet, where the screen says so.
  const add = can(m)
    ? `<button type="button" class="action" data-add>${svg("plus")}${t("people.add")}</button>`
    : needsSignin(m)
      ? `<a class="action" href="${to("signin")}">${t("yours.signin")}</a>`
      : "";
  $("head-end").innerHTML = m.people.length ? add : "";
  nothing(
    $("nothing"),
    !m.people.length && {
      icon: "people",
      title: t("people.none_title"),
      about: t(can(m) ? "people.none" : needsSignin(m) ? "people.none_signin" : "people.none_config"),
      act: add,
    },
  );
  const list = $("people");
  list.hidden = !m.people.length;
  $("people-body").innerHTML = m.people.map(row).join("");
  drawCloseup();
}

document.querySelector("main").addEventListener("click", (e) => {
  if (e.target.closest("[data-add]")) add();
});
addEventListener("hashchange", () => last && drawCloseup());
document.addEventListener("overlook:controls", () => last && draw(last));
answer(panel, $("cu-scrim"));

start(draw);
