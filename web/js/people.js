// The People screen: each person in the household, with the clients and other
// things that belong to them, as the owner said (ADR 0028), and a close-up of
// each at #person/Name. The page is for the owner, never for them: it shows
// a person and has no screen of their own for anyone. It writes what page()
// says of the people (page.js) and decides nothing.

import { answer, dress } from "./closeup.js";
import { current } from "./controls.js";
import { frame, keptIn, svg, tiedThing, tiesDrawing } from "./draw.js";
import { parseThing, thingAddress } from "./page.js";
import { to } from "./pages.js";
import { start } from "./shell.js";
import { esc, t } from "./text.js";
import { nothing } from "./waiting.js";
import { can, place, question, report, say } from "./yours.js";

const $ = (id) => document.getElementById(id);
const panel = $("closeup");

let last = null;
// Clients named in a row before "+N".
const CHIPS = 4;

/** Up to two initials, the first letters of the first two words of a name. */
const initials = (name) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => [...w][0] ?? "")
    .join("")
    .toLocaleUpperCase();

/** A person as a row: their face, their name, how many things are theirs, and the first of them as chips. */
function row(p) {
  const chips = p.clients
    .slice(0, CHIPS)
    .map((c) => `<span class="fact-chip">${esc(c.name)}</span>`)
    .join("");
  const rest = p.clients.length - CHIPS;
  return `<a class="row person" href="${thingAddress("person", "", p.name)}">
    <span class="face" aria-hidden="true">${esc(initials(p.name))}</span>
    <span class="who"><span class="name">${esc(p.name)}</span><span class="detail">${p.clients.length ? t("people.things", { n: p.clients.length }) : t("people.no_things")}</span></span>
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
  $("cu-scrim").hidden = panel.hidden = !p;
  if (!p) return;
  panel.innerHTML = closeup(p);
  // A person the memory keeps can be taken away; the config's is the config's.
  if (p.from !== "config" && can(last)) {
    place(panel, `<button type="button" class="action" data-forget>${svg("close")}${t("people.remove")}</button>`);
    panel.querySelector("[data-forget]").addEventListener("click", async () => {
      const why = await say("forget", `person/${p.name}`, "name");
      report(why);
      if (!why) location.hash = "";
    });
  }
  dress(panel);
}

function draw(m) {
  last = m;
  $("title").textContent = t("page.people");
  $("summary").textContent = m.people.length ? t("people.summary", { n: m.people.length }) : "";
  nothing($("nothing"), !m.people.length && { icon: "people", title: t("people.none_title"), about: t("people.none") });
  const mayAdd = can(m);
  $("head-end").innerHTML = mayAdd
    ? `<button type="button" class="action" data-add>${svg("plus")}${t("people.add")}</button>`
    : current().password && !current().signed && m.memory?.kept
      ? `<a class="action" href="${to("signin")}">${t("yours.signin")}</a>`
      : "";
  const list = $("people");
  list.hidden = !m.people.length;
  document.querySelector("#people .lst-head").innerHTML =
    `<span class="ibox">${svg("people")}</span><div><h2 id="people-title">${t("page.people")}</h2><p>${t("people.summary", { n: m.people.length })}</p></div>`;
  $("people-body").innerHTML = m.people.map(row).join("");
  drawCloseup();
}

$("head-end").addEventListener("click", (e) => {
  if (e.target.closest("[data-add]")) add();
});
addEventListener("hashchange", () => last && drawCloseup());
document.addEventListener("overlook:controls", () => last && draw(last));
answer(panel, $("cu-scrim"));

start(draw);
