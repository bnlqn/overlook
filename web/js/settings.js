// The Ties page in Settings: what the owner knows that no source says (ADR 0028). The
// pairs Overlook only suggests are the same machine, with why, each
// confirmed or refused by the owner and never drawn as a tie until it is; the
// ties the owner made or the config gave, each with where it is kept; and
// the YAML that puts the memory's facts back in the config. It writes what
// page() says (page.js) and decides nothing.

import { current } from "./controls.js";
import { keptIn, kindWords, link, stateIcon, svg, TONE } from "./draw.js";
import { HERE, to } from "./pages.js";
import { partsNav } from "./parts.js";
import { start } from "./shell.js";
import { code, esc, t } from "./text.js";
import { can, keyOf, needsPassword, report, say } from "./yours.js";

const $ = (id) => document.getElementById(id);

/** What each made tie says of its thing, and the fact it is kept as. */
const ROLES = { watched: ["tie.watched", "check"], same: ["tie.same", "same"], person: ["tie.person", "person"] };

/** A thing as a link to its close-up, its state first, and what it is below. */
const thing = (x) =>
  `<span class="state tone-${TONE[x.state]}">${stateIcon(x.state, true, 12)}</span><span class="who"><a class="name" href="${link(x.kind, x.source, x.id)}">${esc(x.name)}</a><span class="detail">${t(kindWords(x.kind))} · ${esc(x.source)}</span></span>`;

/** A section's head: its icon, its title and a line under it. */
const head = (id, icon, title, line) =>
  ($(id).querySelector(".lst-head").innerHTML =
    `<span class="ibox">${svg(icon)}</span><div><h2 id="${id}-title">${title}</h2><p>${line}</p></div>`);

/** A suggestion: both things, why, and the two answers. */
function suggestion(s, may) {
  const answers = may
    ? `<span class="answers"><button type="button" class="action" data-same="${esc(keyOf(s.a))}" data-with="${esc(keyOf(s.b))}">${t("ties.same")}</button><button type="button" class="action" data-not="${esc(keyOf(s.a))}" data-with="${esc(keyOf(s.b))}">${t("ties.not")}</button></span>`
    : "";
  return `<div class="row suggestion"><span class="pair">${thing(s.a)}${thing(s.b)}</span><span class="why">${t(`ties.why_${s.why}`)}</span>${answers}</div>`;
}

/** A tie that was made: the thing, what it is tied to, where it is kept, and how to take it away. */
function made(x, may) {
  const [role, fact] = ROLES[x.kind];
  const other = x.kind === "same" && x.to ? esc(x.to.name) : esc(x.other);
  const end =
    x.from === "config"
      ? `<span class="detail">${t("ties.config_only")}</span>`
      : may
        ? `<button type="button" class="action" data-forget="${esc(keyOf(x.thing))}" data-fact="${fact}">${t("ties.remove")}</button>`
        : "";
  return `<div class="row made"><span class="pair">${thing(x.thing)}</span><span class="why">${t(role)} <b>${other}</b> · ${keptIn(x.from)}</span>${end}</div>`;
}

/** The YAML of the memory's facts, which goes back in the config, or what to say where Overlook can't give it. */
async function yaml() {
  try {
    const r = await fetch(to("things.yaml"), { cache: "no-store" });
    return r.ok ? await r.text() : "";
  } catch {
    return "";
  }
}

let last = null;

async function draw(m) {
  last = m;
  // The list of Settings' parts, drawn once, since it doesn't change.
  $("parts")?.replaceWith(
    Object.assign(document.createElement("div"), { innerHTML: partsNav(HERE) }).firstElementChild,
  );
  const may = can(m);
  const asked = m.suggestions.length;
  $("summary").textContent = t("ties.summary", { n: asked, made: m.made.length });
  head("suggestions", "network", t("ties.suggestions"), t("ties.suggestions_hint"));
  $("suggestions-body").innerHTML = asked
    ? m.suggestions.map((s) => suggestion(s, may)).join("")
    : `<p class="empty">${t("ties.no_suggestions")}</p>`;
  head("made", "check", t("ties.made"), t("ties.made_hint"));
  $("made-body").innerHTML = m.made.length
    ? m.made.map((x) => made(x, may)).join("")
    : `<p class="empty">${t("ties.no_made")}</p>`;
  head("kept", "document", t("ties.kept"), t("ties.kept_hint"));
  const text = m.memory?.kept ? await yaml() : "";
  const why = m.memory?.kept ? "" : `<p class="empty">${t("ties.no_memory")}</p>`;
  const signin =
    m.memory?.kept && current().password && !current().signed
      ? `<p class="detail pad"><a href="${to("signin")}">${t("yours.signin")}</a></p>`
      : needsPassword(m)
        ? `<p class="detail pad">${t("yours.password")}</p>`
        : "";
  $("kept-body").innerHTML =
    why +
    signin +
    (text
      ? `<div class="copy-block"><button type="button" class="action" data-copy><span>${t("ties.copy")}</span></button><pre>${code(text)}</pre></div>`
      : "");
  $("kept-body").dataset.text = text;
}

document.querySelector("main").addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.same) return report(await say("say", b.dataset.same, "same", b.dataset.with));
  if (b.dataset.not) return report(await say("add", b.dataset.not, "not", b.dataset.with));
  if (b.dataset.forget) return report(await say("forget", b.dataset.forget, b.dataset.fact));
  if (b.matches("[data-copy]")) {
    const label = b.querySelector("span");
    try {
      await navigator.clipboard.writeText($("kept-body").dataset.text);
      label.innerHTML = t("ties.copied");
    } catch {
      // Where the browser won't let a page copy, as on an address without HTTPS, the text is selected for the owner to copy.
      getSelection().selectAllChildren(b.parentElement.querySelector("pre"));
      label.innerHTML = t("ties.selected");
    }
    $("status").textContent = label.textContent;
    setTimeout(() => {
      label.innerHTML = t("ties.copy");
    }, 2000);
  }
});

// What is offered, and whether the owner is signed in, changes what may be set.
document.addEventListener("overlook:controls", () => last && draw(last));

start(draw);
