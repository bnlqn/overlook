// The People screen: each person in the household, with the clients and other
// things that belong to them, as the owner said (ADR 0028), and a close-up of
// each at #person/Name. The page is for the owner, never for them: it shows
// a person and has no screen of their own for anyone. It writes what page()
// says of the people (page.js) and decides nothing.

import { current } from "./controls.js";
import { frame, keptIn, kindWords, link, stateIcon, svg, TONE } from "./draw.js";
import { parseThing, thingAddress } from "./page.js";
import { to } from "./pages.js";
import { start } from "./shell.js";
import { esc, t } from "./text.js";
import { can, question, report, say } from "./yours.js";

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

/** The close-up of a person: what they hold, and the things that are theirs, each a link to its own close-up. */
function closeup(p) {
  const kept = keptIn(p.from);
  const things = p.clients.length
    ? `<ul class="tied">${p.clients
        .map(
          (c) =>
            `<li><span class="state tone-${TONE[c.state]}">${stateIcon(c.state, true, 12)}</span><a class="title" href="${link(c.kind, c.source, c.id)}">${esc(c.name)}</a><span class="detail">${t(kindWords(c.kind))} · ${esc(c.source)}</span></li>`,
        )
        .join("")}</ul>`
    : `<p class="detail">${t("people.no_things")}</p>`;
  const eyebrow = (id) => `<h3 class="eyebrow" id="cu-${id}">${t(`closeup.${id}`)}</h3>`;
  return frame({
    list: "page.people",
    h: { name: p.name, line: t("people.things", { n: p.clients.length }) },
    logo: `<span class="face" aria-hidden="true">${esc(initials(p.name))}</span>`,
    sections: [
      [
        "now",
        `<section aria-labelledby="cu-now">${eyebrow("now")}<dl class="facts"><dt>${t("closeup.things")}</dt><dd>${t("people.things", { n: p.clients.length })}</dd><dt>${t("closeup.kept")}</dt><dd>${kept}</dd></dl></section>`,
      ],
      ["ties", `<section aria-labelledby="cu-ties">${eyebrow("ties")}${things}</section>`],
    ],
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
    panel
      .querySelector(".cu-title")
      .insertAdjacentHTML(
        "afterend",
        `<div class="cu-controls"><button type="button" class="action" data-forget>${svg("close")}${t("people.remove")}</button></div>`,
      );
    panel.querySelector("[data-forget]").addEventListener("click", async () => {
      const why = await say("forget", `person/${p.name}`, "name");
      report(why);
      if (!why) location.hash = "";
    });
  }
}

function draw(m) {
  last = m;
  $("title").textContent = t("page.people");
  $("summary").textContent = m.people.length ? t("people.summary", { n: m.people.length }) : t("people.none");
  const mayAdd = can(m);
  $("head-end").innerHTML = mayAdd
    ? `<button type="button" class="action" data-add>${svg("plus")}${t("people.add")}</button>`
    : current().password && !current().signed && m.memory?.kept
      ? `<a class="action" href="${to("signin")}">${t("yours.signin")}</a>`
      : "";
  const list = $("people");
  list.hidden = !m.people.length;
  $("people-body").innerHTML = m.people.map(row).join("");
  drawCloseup();
}

$("head-end").addEventListener("click", (e) => {
  if (e.target.closest("[data-add]")) add();
});
addEventListener("hashchange", () => last && drawCloseup());
document.addEventListener("overlook:controls", () => last && draw(last));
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

start(draw);
