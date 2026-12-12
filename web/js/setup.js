// The setup page (ADR 0014): first the setup code from Overlook's log (ADR
// 0018), then every adapter, grouped as the README lists them, each with the
// fields its sources need; each source tried once through Overlook, and
// those that answered put into the two files to save. The code and the keys
// stay in this tab's memory and nowhere else: a reload starts again.

import { choices, listen } from "./choices.js";
import { anchor, dotenv, readme, yaml } from "./config.js";
import { badge, MARK, stateIcon, svg } from "./draw.js";
import { refuse } from "./field.js";
import { AREAS } from "./page.js";
import { english, esc, loadWords, code as machine, say, t, translate, yamlCode } from "./text.js";

const GROUPS = ["checkengines", ...AREAS, "chores"];
const group = (a) => (a.kind === "checkengine" ? "checkengines" : a.area || "chores");
const groupName = (g) => (AREAS.includes(g) ? t(`area.${g}`) : t(`setup.group.${g}`));
const $ = (id) => document.getElementById(id);

// The sources that answered their try, in the order they were added: each
// its adapter's key, its name, and its fields as typed.
const added = [];
let adapters = [];
// The README of the Overlook that runs, which each adapter links.
let base = "";
// The setup code, once Overlook has taken it, sent with every try.
let code = "";

const post = (body) =>
  fetch("setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// Shows the code's form, saying why, in place of the adapters, under the code
// where it is the code that was refused; or, with no reason, the adapters,
// once Overlook has taken the code.
function ask(why, refused = false) {
  const form = $("code-form");
  const answer = form.querySelector(".answer");
  answer.className = "answer bad";
  answer.innerHTML = why && !refused ? bad(why) : "";
  refuse(form.elements.code, refused ? why : "");
  $("code").hidden = why === undefined;
  $("read").hidden = why !== undefined;
  if (why === undefined) $("groups").querySelector("summary").focus();
  else form.elements.code.focus();
}

// Asks Overlook whether the code typed is the one in its log: the code
// alone, with no source, which it answers with nothing when it is.
async function takeCode(form) {
  const button = form.querySelector("button");
  const typed = form.elements.code.value.trim();
  button.disabled = true;
  let r;
  try {
    r = await post({ code: typed });
  } catch {
    r = undefined;
  } finally {
    button.disabled = false;
  }
  if (r?.ok) {
    code = typed;
    form.reset();
    return ask();
  }
  if (r?.status === 401) return ask(t("setup.code_wrong"), true);
  ask(r ? esc((await r.text()).trim()) : t("overlook.no_answer"));
}

// The fields that hold what a machine wrote, which are set in Mono.
const MACHINE = new Set(["url", "host", "alertmanager", "ca", "repos", "datastore", "ups", "server_name"]);

// One field of a source to type.
function field(ask) {
  const label = t(`setup.field.${ask.field}`);
  return `<label class="ask"><span>${label}${ask.optional ? `<i>${t("setup.optional")}</i>` : ""}</span>
    <input name="${ask.field}" type="${ask.key ? "password" : "text"}"${MACHINE.has(ask.field) || ask.key ? ' class="machine"' : ""} placeholder="${esc(ask.example ?? "")}"
      autocomplete="off" spellcheck="false" autocapitalize="off"${ask.optional ? "" : " required"}></label>`;
}

function adapter(a) {
  const asks = [...a.asks.filter((k) => !k.optional), ...a.asks.filter((k) => k.optional)];
  const link = `${base}#${anchor(english(`setup.adapter.${a.key}`))}`;
  return `<details class="tile adapter" id="adapter-${a.key}">
    <summary>${svg("caret", "ic caret")}${badge({ icon: a.icon }, "xs")}<span class="adapter-name">${t(`setup.adapter.${a.key}`)}</span><span class="n"></span></summary>
    <ul class="added"></ul>
    <form class="asks" data-key="${a.key}">
      ${asks.map(field).join("")}
      <div class="asks-foot">
        <button class="action strong" type="submit">${t("setup.try")}</button>
        <a class="readme" href="${link}" target="_blank" rel="noreferrer">${t("setup.readme")}${svg("out")}</a>
        <p class="answer" role="status"></p>
      </div>
    </form>
  </details>`;
}

// A state pill (docs/design/pieces.md): whether the source is read.
const pill = (state, word) => `<span class="pill is-${state}">${stateIcon(state, false, 12)}${word}</span>`;

// What a try found and where, in the page's words, or that it found nothing.
function found(got, fields) {
  const parts = [
    got.checks && t("setup.found.checks", { n: got.checks }),
    got.problems && t("setup.found.problems", { n: got.problems }),
    got.sections && t("setup.found.sections", { n: got.sections }),
    got.charts && t("setup.found.charts", { n: got.charts }),
    got.figures && t("setup.found.figures", { n: got.figures }),
    got.events && t("setup.found.events", { n: got.events }),
    got.chores && t("setup.found.chores", { n: got.chores }),
  ].filter(Boolean);
  // An address as typed may lack its scheme, and a source such as GitHub has none to give.
  const from = URL.parse(fields.url ?? "")?.hostname || fields.host || got.name;
  const said = parts.length ? t("setup.read_from", { what: parts, from }) : t("setup.answered_empty");
  return `${pill("up", t("setup.reading"))}<span>${said}</span>`;
}

// Why a try failed, as what to do about it, which the server words, with
// the error as Overlook got it beneath.
const reason = (got) => `${say(got.why)}<span class="detail">${esc(got.error)}</span>`;

// The same beside the button, where it is about no one field; or the error
// alone, when it's the config's own, such as "key is missing", or one of no
// kind the server tells apart.
const why = (got) => (got.why ? `${pill("down", t("setup.didnt"))}<span>${reason(got)}</span>` : bad(esc(got.error)));

// Why there is nothing to read yet, where the source itself said nothing.
const bad = (html) => `${stateIcon("down", false, 12)}<span>${html}</span>`;

// The field each kind of failure is about, the first of them an adapter asks
// for; a kind not here is about no one field.
const ADDRESS = ["url", "host", "alertmanager"];
const ABOUT = {
  certificate: ["ca"],
  certificate_name: ["server_name"],
  plain: ADDRESS,
  refused: ADDRESS,
  localhost: ADDRESS,
  no_host: ADDRESS,
  local: ADDRESS,
  timeout: ADDRESS,
  not_found: ADDRESS,
};

/** The name of the field that a try's answer is about, or undefined. */
function about(got, asks) {
  const kind = got.why?.key.replace("setup.why.", "");
  if (kind === "key") return asks.find((a) => a.key)?.field;
  return ABOUT[kind]?.find((f) => asks.some((a) => a.field === f));
}

async function tryOne(form) {
  const a = adapters.find((x) => x.key === form.dataset.key);
  const answer = form.querySelector(".answer");
  const button = form.querySelector("button");
  const fields = {};
  for (const ask of a.asks) {
    const v = form.elements[ask.field].value.trim();
    if (v) fields[ask.field] = ask.list ? v.split(/[\s,]+/).filter(Boolean) : v;
  }
  const tell = (tone, html) => {
    answer.className = `answer ${tone}`;
    answer.innerHTML = html;
  };
  for (const ask of a.asks) refuse(form.elements[ask.field]);
  button.disabled = true;
  tell("", t("setup.trying"));
  let got;
  try {
    const r = await post({ code, adapter: a.key, fields });
    // Overlook has started again, with a new code, since this tab took one.
    got = r.status === 401 ? { code: false } : r.ok ? await r.json() : { error: (await r.text()).trim() };
  } catch {
    got = {};
  } finally {
    button.disabled = false;
  }
  if (got.code === false) {
    tell("", "");
    return ask(t("setup.code_again"), true);
  }
  if (!got.name && !got.error) return tell("bad", bad(t("overlook.no_answer")));
  const wrong = got.error && about(got, a.asks);
  if (wrong) {
    // A source that refused the key did answer.
    tell("bad", got.why.key === "setup.why.key" ? "" : pill("down", t("setup.didnt")));
    refuse(form.elements[wrong], reason(got));
    return form.elements[wrong].focus();
  }
  if (got.error) return tell("bad", why(got));
  if (added.some((s) => s.name === got.name)) return tell("bad", bad(t("setup.same_name", { name: got.name })));
  added.push({ adapter: a.key, name: got.name, fields });
  form.reset();
  tell("good", found(got, fields));
  draw();
}

// The sources added, under each adapter, and the two files.
function draw() {
  for (const a of adapters) {
    const mine = added.filter((s) => s.adapter === a.key);
    const entry = $(`adapter-${a.key}`);
    entry.querySelector(".n").textContent = mine.length || "";
    entry.querySelector(".added").innerHTML = mine
      .map(
        (s) =>
          `<li>${stateIcon("up")}<b>${esc(s.name)}</b>${machine(s.fields.url ?? s.fields.host ?? [s.fields.repos].flat().join(" "))}
          <button class="icon-btn" type="button" data-drop="${added.indexOf(s)}" aria-label="${t("setup.drop")}">${svg("close")}</button></li>`,
      )
      .join("");
  }
  $("files").hidden = !added.length;
  $("yaml").innerHTML = yamlCode(yaml(adapters, added, base));
  $("env").textContent = dotenv(adapters, added);
}

// Copies a file's text, or, where the browser won't let a page copy, as on
// an address without HTTPS, selects it for the owner to copy.
async function copy(button) {
  const pre = $(button.dataset.copy);
  const label = button.querySelector("span");
  try {
    await navigator.clipboard.writeText(pre.textContent);
    label.innerHTML = t("setup.copied");
  } catch {
    getSelection().selectAllChildren(pre);
    label.innerHTML = t("setup.selected");
  }
  setTimeout(() => {
    label.innerHTML = t("setup.copy");
  }, 2000);
}

// Saves a file under the name its button gives. Its type isn't text, since a
// browser adds .txt to a text file whose name has none, such as env.
function download(button) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([$(button.dataset.save).textContent], { type: "application/octet-stream" }));
  a.download = button.dataset.name;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function start() {
  await loadWords();
  translate(document);
  // The look and the language, chosen here as on the page.
  document.querySelector("main").insertAdjacentHTML("afterend", `<footer class="foot">${choices()}</footer>`);
  listen();
  document.title = t("setup.title");
  $("hello-mark").innerHTML = MARK();
  const steps = [...document.querySelectorAll(".step > .eyebrow")];
  for (const [i, el] of steps.entries()) el.innerHTML = t("setup.step", { n: i + 1, of: steps.length });
  $("code-form").insertAdjacentHTML("afterbegin", field({ field: "code" }));
  const setup = await fetch("setup").then((r) => r.json());
  adapters = setup.adapters;
  base = readme(setup.version);
  if (setup.unraid) {
    $("code-ask").innerHTML = t("setup.code_ask_unraid");
    $("restart").innerHTML = t("setup.restart_unraid");
  }
  if (setup.homeassistant) {
    $("code-ask").innerHTML = t("setup.code_ask_homeassistant");
    $("restart").innerHTML = t("setup.restart_homeassistant");
  }
  $("groups").innerHTML = GROUPS.map(
    (g) => `<section class="block">
      <h3 class="block-title">${groupName(g)}</h3>${g === "checkengines" ? `<p class="block-ask">${t("setup.group.checkengines_ask")}</p>` : ""}
      <div class="adapters">${adapters
        .filter((a) => group(a) === g)
        .map(adapter)
        .join("")}</div>
    </section>`,
  ).join("");
  document.addEventListener("submit", (e) => {
    e.preventDefault();
    if (e.target.id === "code-form") takeCode(e.target);
    else tryOne(e.target);
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.drop) {
      added.splice(+b.dataset.drop, 1);
      draw();
    } else if (b?.dataset.copy) copy(b);
    else if (b?.dataset.save) download(b);
  });
  draw();
  // Once Overlook is back with its config, it answers /setup no more, and
  // this tab becomes the page; while it's away, restarting, the page says so.
  setInterval(async () => {
    let away = false;
    try {
      if ((await fetch("setup", { cache: "no-store" })).status === 404) location.reload();
    } catch {
      away = true;
    }
    $("away").hidden = !away;
  }, 2000);
}

start();
