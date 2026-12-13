// Sources and the parts of Settings that are read, not made (docs/screens/
// settings.md): every source and what it gives, the switch for lookups, the
// controls each source declares and which are granted, the gaps in the
// config, how the owner proves
// who they are, the record, and About. One file draws whichever of them the
// address is, as area.js does for the areas; Ties, which the owner works on,
// is settings.js. It writes what page() says (page.js) and what the server
// says at /settings.json, which holds no key, no address of a source and no
// hash, and it decides nothing. A setting that changes is sent to the server,
// which only a signed-in owner may do (ADR 0023).

import { REPO, readme } from "./config.js";
import { current, wording } from "./controls.js";
import { copyFrom } from "./copy.js";
import { badge, stateIcon, svg } from "./draw.js";
import { inSight } from "./lists.js";
import { productOf } from "./page.js";
import { HERE, PAGES, to } from "./pages.js";
import { gives, grants, PARTS, partName, partsNav } from "./parts.js";
import { pageName, start } from "./shell.js";
import { bytes, code, esc, ms, number, stamp, t, yamlCode } from "./text.js";
import { can, needsPassword, needsSignin, report } from "./yours.js";

const $ = (id) => document.getElementById(id);

/** What /settings.json says, or null where Overlook doesn't answer. */
async function settings() {
  try {
    const r = await fetch(to("settings.json"), { cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/** One part of a control's words, written: its adapter's, for its id. */
const spoken = (o, part, args = {}) => t(wording(o, part), args);

/** A titled section, as every list is: its title and a line under it, then its rows. */
const section = (id, title, line, body) =>
  `<section class="lst" aria-labelledby="${id}-title"><header class="lst-head"><div><h2 id="${id}-title">${title}</h2><p>${line}</p></div></header>${body}</section>`;

/** A row of a label, a note under it, and its value. */
const kv = (label, value, note = "") =>
  `<div class="row kv"><span class="who"><span class="name">${label}</span>${note ? `<span class="detail">${note}</span>` : ""}</span><span class="val">${value}</span></div>`;

/** A line under the rows, where there is something to say that no row holds. */
const note = (html) => `<p class="detail pad">${html}</p>`;

/** A link to Gaps, where there is any, from a note that names something to do. */
const toGaps = (s) => (s?.gaps?.length ? `<a href="${to("settings/gaps")}">${t("gaps.see")}</a>` : "");

/** On or off, as a word and an icon that are not colours. */
const onOff = (on, yes = "settings.on", no = "settings.off") => `${svg(on ? "check" : "close")}${t(on ? yes : no)}`;

// ── Sources ──────────────────────────────────────────────────────────────

/** The areas a source fills: its own, those of its things, and Checks where it gives checks. */
function fills(x, m) {
  const pages = m.things.filter((y) => y.source === x.name).map((y) => PAGES.find((p) => p.kind === y.kind)?.of);
  const areas = [...new Set([x.area, ...pages].filter(Boolean))].map((a) => t(`area.${a}`));
  return m.checks.some((c) => c.source === x.name) ? [...areas, t("page.checks")] : areas;
}

/** One source as a tile: what it is, whether it answered, what it gives, the areas it fills, and how it is read. */
function source(x, m, controls, s) {
  const [state, word] = x.answered ? ["up", "sources.reading"] : ["notice", "sources.no_answer"];
  const line = x.answered
    ? gives(m, x.name)
        .map((g) => `${t(g.words)} ${number(g.n)}`)
        .join(" · ")
    : `${t("sources.didnt", { name: x.name })} ${code(x.error)} ${toGaps(s)}`;
  const chips = fills(x, m)
    .map((a) => `<span class="fact-chip">${a}</span>`)
    .join("");
  const own = grants(controls, x.name);
  const foot = [
    x.answered && [t("sources.read_in"), ms(x.took ?? 0)],
    own.declared && [t("settings.controls"), t("list.count", { shown: own.granted, total: own.declared })],
  ]
    .filter(Boolean)
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join("");
  return `<li class="src"><div class="src-head">${badge(x, "xl")}<span class="who"><span class="name">${esc(x.name)}</span><span class="detail">${esc(productOf(x.adapter))}</span></span><span class="pill is-${state}">${stateIcon(state, false, 12)}${t(word)}</span></div>${line ? `<p>${line}</p>` : ""}${chips ? `<div class="chips">${chips}</div>` : ""}${foot ? `<dl>${foot}</dl>` : ""}</li>`;
}

// ponytail: tiles, with no close-up per source, since the snapshot holds no
// address of a source; what to do about one that doesn't answer is in Gaps.
// Add a close-up when one for a source is built.
function sources(m, s) {
  // What didn't answer first, then the others as they were read.
  const list = [...m.sources].sort((a, b) => a.answered - b.answered);
  const missing = list.filter((x) => !x.answered).length;
  $("summary").innerHTML = list.length
    ? t(missing ? "sources.summary_missing" : "sources.summary", {
        n: list.length,
        read: list.length - missing,
        missing,
      })
    : t("sources.none");
  return list.length
    ? `<ul class="srcs">${list.map((x) => source(x, m, s?.controls ?? [], s)).join("")}</ul>${note(t("sources.in_config"))}`
    : "";
}

// ── The home of Settings ─────────────────────────────────────────────────

function home() {
  $("summary").innerHTML = t("settings.summary");
  const rows = [...PARTS, PAGES_PEOPLE]
    .map(
      (p) =>
        `<a class="row part" href="${to(p.href)}"><span class="kind">${svg(p.icon)}</span><span class="who"><span class="name">${p === PAGES_PEOPLE ? t("page.people") : partName(p)}</span><span class="detail">${t(`settings.line.${p.page}`)}</span></span>${svg("chevron")}</a>`,
    )
    .join("");
  return section("parts", t("page.settings"), t("settings.parts_line"), rows);
}

// ponytail: People stay at /people, linked from here, until they move to
// /settings/people.
/** People are a page of their own, linked from here (docs/screens/settings.md, People). */
const PAGES_PEOPLE = { href: "people", page: "people", icon: "people" };

// ── Gaps ─────────────────────────────────────────────────────────────────

/** The restart that fits where Overlook runs, in the setup page's way of saying it. */
const RESTART = { unraid: "gaps.restart_unraid", homeassistant: "gaps.restart_homeassistant" };

/**
 * One gap: what the config lacks, how to close it, the lines to paste with
 * Copy, and the restart that makes them count. Neutral, never ember: a gap is
 * the config, not the homelab, and it can't be dismissed, only closed.
 */
function gap(x, i, s) {
  // The controls it is about: those it would grant, or those a key that can
  // only read keeps from the owner.
  const own = (s.controls ?? []).filter(
    (c) => c.source === x.source && (x.kind === "controls" || x.controls?.includes(c.id)),
  );
  const rows = own.map((c) => kv(spoken(c, "pill"), t(`controls.level_${c.level}`))).join("");
  const lines = x.lines
    ? `<div class="copy-block" data-lines="${esc(x.lines)}"><button type="button" class="action" data-copy aria-describedby="g-${i}-title"><span>${t("ties.copy")}</span></button><pre>${yamlCode(x.lines)}</pre></div>`
    : "";
  // A source that doesn't answer keeps its error as it came, under what to do.
  const how = `${t(x.how.key, x.how.args)}${x.error ? ` ${code(x.error)}` : ""}`;
  return section(`g-${i}`, t(x.say.key, x.say.args), how, rows + lines);
}

function gaps(_m, s) {
  const list = s?.gaps ?? [];
  $("summary").innerHTML = list.length ? t("gaps.summary", { n: list.length }) : t("gaps.none");
  return list.length ? `${list.map((x, i) => gap(x, i, s)).join("")}${note(t(RESTART[s.runs] ?? "gaps.restart"))}` : "";
}

/** The part Settings opens on: Gaps while there is any, else the list of parts. */
const opening = (s) => (s?.gaps?.length ? PARTS.find((p) => p.page === "gaps") : null);

// ── Lookups ──────────────────────────────────────────────────────────────

/** Sends the switch to the server, which refuses it unless the owner is signed in; the key of the words that say why not, or null. */
async function turn(on) {
  let r;
  try {
    r = await fetch(to("lookups"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: current().token, on }),
    });
  } catch {
    r = undefined;
  }
  if (r?.ok) return null;
  return (
    { 401: "control.error.signin", 403: "control.error.expired", 503: "lookups.error.memory" }[r?.status] ??
    "yours.error.other"
  );
}

function lookups(m, s) {
  const on = !!s?.lookups;
  const may = can(m);
  // Why the switch can't be turned, in the order the owner can mend it: a memory, a password, a sign-in.
  const why = !m.memory?.kept
    ? note(t("lookups.no_memory"))
    : needsPassword(m)
      ? note(t("lookups.no_password"))
      : needsSignin(m)
        ? note(`<a href="${to("signin")}">${t("yours.signin")}</a>`)
        : "";
  const toggle = `<button type="button" class="toggle" role="switch" aria-checked="${on}" aria-label="${esc(t("lookups.toggle"))}" data-lookups${may ? "" : ` aria-disabled="true"`}><i></i></button>`;
  $("summary").innerHTML = t(on ? "lookups.summary_on" : "lookups.summary_off");
  return (
    section(
      "lookups",
      t("settings.lookups"),
      t("lookups.line"),
      kv(t("lookups.toggle"), toggle, t(on ? "lookups.on_note" : "lookups.off_note")),
    ) +
    why +
    note(t("lookups.kept"))
  );
}

// ── Controls ─────────────────────────────────────────────────────────────

function controls(_m, s) {
  const all = s?.controls ?? [];
  const sources = [...new Set(all.map((c) => c.source))];
  $("summary").innerHTML = sources.length ? t("controls.summary", { n: sources.length }) : t("controls.none");
  const blocks = sources.map((name, i) => {
    const own = all.filter((c) => c.source === name);
    const rows = own
      .map((c) => {
        const granted = c.granted && c.write;
        return kv(
          spoken(c, "pill"),
          `${svg(granted ? "check" : "close")}${t(granted ? "controls.granted" : "controls.not_granted")}`,
          t(`controls.level_${c.level}`),
        );
      })
      .join("");
    const writes = own[0].write ? "" : note(`${t("controls.key_reads")} ${toGaps(s)}`);
    return section(`c-${i}`, esc(name), esc(productOf(own[0].adapter)), rows) + writes;
  });
  return `${blocks.join("")}${note(`${t("controls.in_config")} ${toGaps(s)}`)}`;
}

// ── Access ───────────────────────────────────────────────────────────────

// ponytail: what the config and the password say today. Reading is always
// open, and the browsers signed in aren't listed, since a session is a signed
// cookie with nothing kept; add both with the config's `access:` and sessions.
function access(_m, s) {
  $("summary").innerHTML = t(s?.password ? "access.summary_password" : "access.summary_none");
  const rows =
    kv(
      t("access.prove"),
      onOff(!!s?.password, "access.set", "access.not_set"),
      s?.password ? t("access.password_set") : `${t("access.password_none")} ${toGaps(s)}`,
    ) +
    kv(t("access.reading"), t("access.open"), t("access.open_note")) +
    kv(
      t("access.signed"),
      onOff(!!current().signed, "access.signed_in", "access.signed_out") +
        (current().signed ? `<button class="action" type="button" data-signout>${t("signout")}</button>` : ""),
      t(current().signed ? "access.signed_note" : "access.not_signed_note"),
    ) +
    kv(t("access.mcp"), onOff(!!s?.mcp), s?.mcp ? t("access.mcp_on") : `${t("access.mcp_off")} ${toGaps(s)}`);
  return section("access", t("settings.access"), t("access.line"), rows);
}

// ── The record ───────────────────────────────────────────────────────────

/** What a line of the record says, in words: a sign-in, a change to lookups, or a control and what it touched. */
function said(e, m) {
  if (e.control === "signin") return t(`record.signin_${e.outcome}`);
  if (e.control === "signout") return t("record.signout_done");
  if (e.control === "lookups") return t(`record.lookups_${e.name}`);
  const adapter = m.sources.find((x) => x.name === e.source)?.adapter;
  return adapter
    ? spoken({ adapter, control: e.control }, "verb", { name: e.name })
    : `${code(e.control)} ${esc(e.name)}`;
}

/** How a line ended, with an icon that is not a colour. */
const OUTCOME = { asked: "clock", done: "check", failed: "close", refused: "close" };

function record(m, s) {
  const lines = s?.record ?? [];
  $("summary").innerHTML = t("record.summary", { n: lines.length, days: s?.memory?.clients ?? 90 });
  if (!s?.memory?.kept) return section("record", t("settings.record"), t("record.line"), note(t("record.no_memory")));
  const rows = lines
    .map((e) => {
      const result = e.said?.key ? ` · ${t(e.said.key, e.said.args)}` : "";
      return `<div class="row line"><span class="kind">${svg(OUTCOME[e.outcome] ?? "clock")}</span><span class="who"><span class="name">${said(e, m)}</span><span class="detail">${t(`record.outcome_${e.outcome}`)}${result}${e.source ? ` · ${esc(e.source)}` : ""}</span></span><span class="detail">${stamp(new Date(e.at), m.now)}</span></div>`;
    })
    .join("");
  return section("record", t("settings.record"), t("record.line"), rows || `<p class="empty">${t("record.none")}</p>`);
}

// ── About ────────────────────────────────────────────────────────────────

function about(m, s) {
  $("summary").innerHTML = t("about.summary");
  const version = s?.version ?? m.version;
  const link = (href, words) =>
    `<a class="link" href="${href}" target="_blank" rel="noopener">${t(words)}${svg("out")}</a>`;
  const rows =
    kv(t("about.version"), version ? code(version) : t("about.no_version")) +
    kv(t("about.config"), s ? code(s.folder) : "") +
    kv(
      t("about.reads"),
      t("about.counts", { sources: m.sources.length, things: m.things.length, checks: m.checks.length }),
    ) +
    kv(t("about.findings"), number(m.findings?.length ?? 0)) +
    kv(t("access.mcp"), onOff(!!s?.mcp)) +
    kv(t("about.controls"), number((s?.controls ?? []).filter((c) => c.granted && c.write).length));
  const memory = s?.memory?.kept
    ? kv(t("about.memory_file"), code(s.memory.path), t("about.memory_size", { size: bytes(s.memory.size) })) +
      kv(t("about.keep_clients"), t("span.days", { n: s.memory.clients })) +
      kv(t("about.keep_readings"), t("span.days", { n: s.memory.readings }))
    : kv(
        t("about.memory_file"),
        t("settings.off"),
        m.memory?.why
          ? // Only a folder is a gap: a newer file or another failure isn't mended in the config.
            `${t(m.memory.why.key, m.memory.why.args)} ${m.memory.why.key === "memory.why.folder" ? toGaps(s) : ""}`
          : t("about.no_memory"),
      );
  const links = `<div class="pad links">${link(readme(version), "about.readme")}${link(`${REPO}/releases`, "about.releases")}${link(`${REPO}/tree/main/docs/adr`, "about.adrs")}</div>`;
  return (
    section("about", t("settings.about"), t("about.line"), rows) +
    section("memory", t("about.memory"), t("about.memory_line"), memory) +
    note(t("about.no_update")) +
    links
  );
}

// ── The page ─────────────────────────────────────────────────────────────

const DRAW = { sources, settings: home, gaps, lookups, controls, access, record, about };

let last = null;

async function draw(m) {
  last = m;
  const s = await settings();
  const name = pageName(HERE);
  document.getElementById("title").textContent = name;
  const parts = HERE.of === "settings" || HERE.page === "settings";
  // Settings opens on Gaps while there is any, at its own address.
  const here = HERE.page === "settings" ? opening(s) : HERE;
  const body = DRAW[here?.page ?? "settings"](m, s);
  $("setting").innerHTML = `${parts ? partsNav(here) : ""}<div class="set-body">${body}</div>`;
  $("setting").classList.toggle("set", parts);
  inSight($("setting").querySelector(".parts"));
}

document.querySelector("main").addEventListener("click", async (e) => {
  const copied = e.target.closest("[data-copy]");
  if (copied) return copyFrom(copied, copied.parentElement.dataset.lines);
  const b = e.target.closest("[data-lookups]");
  if (!b || b.getAttribute("aria-disabled") === "true") return;
  const why = await turn(b.getAttribute("aria-checked") !== "true");
  if (why) return report(why);
  $("status").textContent = t("lookups.changed");
  if (last) draw(last);
});

document.addEventListener("overlook:controls", () => last && draw(last));

start(draw);
