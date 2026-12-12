// The checks page and the unwatched page: a list each, of the checks the check
// engines give and of the apps and tools none of them watches. It writes what
// page() says (page.js) and decides nothing.

import { judging } from "./closeup.js";
import { checksTable, findingsTable, listTabs, quiet, summary, unwatchedTable } from "./draw.js";
import { drawList, drawTabs, listen, walk } from "./lists.js";
import { checkList, parseView } from "./page.js";
import { HERE } from "./pages.js";
import { start } from "./shell.js";
import { t } from "./text.js";
import { nothing } from "./waiting.js";

// How the list is looked at, kept in the address, so that a link or a reload
// shows the same rows.
const LIST = { id: "list", prefix: "", view: parseView(location.search) };
let last = null;

const $ = (id) => document.getElementById(id);
const closeup = judging();
const unwatched = HERE.page === "unwatched";
const findings = HERE.page === "findings";

function show(l, options) {
  const rows = findings ? last.findings : unwatched ? last.unwatched : checkList(last.checks);
  drawList(l, rows && (findings ? findingsTable : unwatched ? unwatchedTable : checksTable)(rows, l.view), options);
}

function draw(m) {
  last = m;
  $("title").textContent = t(`page.${HERE.page}`);
  const n = m.unwatched?.rows.length ?? 0;
  drawTabs(listTabs(HERE.href, n, m.findings?.rows.length ?? 0));
  $("summary").innerHTML = summary(
    findings
      ? [[{ key: "findings.summary", args: { n: m.findings?.rows.length ?? 0 } }]]
      : unwatched
        ? n
          ? [[{ key: "unwatched.summary", args: { n } }]]
          : []
        : m.checks.length
          ? [
              [{ key: "status.checks", args: { n: m.checks.length } }],
              ...(m.problems.length ? [[{ key: "status.problems", args: { n: m.problems.length } }]] : []),
            ]
          : [],
  );
  nothing(
    $("nothing"),
    !unwatched &&
      !findings &&
      !m.checks.length && {
        icon: "check",
        title: t("status.no_checks"),
        about: t("setup.group.checkengines_ask"),
        fills: (a) => a.kind === "checkengine",
      },
    m.version,
  );
  $("quiet").hidden = !unwatched || n > 0;
  $("quiet").innerHTML = quiet(t("unwatched.none"));
  show(LIST);
  closeup(m);
}

listen([LIST], show);

const list = $("list");

// Copies a finding's address, which an engine is given to run, or, where the
// browser won't let a page copy, as on an address without HTTPS, selects it
// for the owner to copy.
list.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-copy]");
  if (!button) return;
  const label = button.querySelector("span");
  const address = new URL(button.dataset.copy, location.href).href;
  try {
    await navigator.clipboard.writeText(address);
    label.innerHTML = t("finding.copied");
  } catch {
    getSelection().selectAllChildren(button.closest("tr").querySelector("code"));
    label.innerHTML = t("finding.selected");
  }
  $("list-status").textContent = label.textContent;
  setTimeout(() => {
    label.innerHTML = t("finding.copy");
  }, 2000);
});

document.addEventListener("keydown", (e) => walk(e));

start(draw);
