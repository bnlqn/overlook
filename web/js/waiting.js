// What a screen shows while it has nothing to show: its shape in grey until
// the first snapshot comes, and a tile where no source fills it, with the
// sources that would (docs/design/pieces.md, Screens in waiting).

import { anchor, example, readme } from "./config.js";
import { stateIcon, svg } from "./draw.js";
import { to } from "./pages.js";
import { english, esc, t } from "./text.js";

/** What Overlook says of its sources: those a reading waits on, and what each adapter asks. Null where it doesn't answer. */
const sources = () =>
  fetch(to("sources.json"), { cache: "no-store" }).then(
    (r) => (r.ok ? r.json() : null),
    () => null,
  );

/** How often a screen that waits asks which sources it waits on, and so how long it waits before it names any. */
const ASK = 3e3;

/**
 * Draws the screen's shape in place of main's own content, still and in
 * grey, and, once it takes long, names the sources it waits on. It gives
 * back two functions: done, which shows the content, and failed, which says
 * that Overlook didn't answer, the shape staying until it does.
 */
export function wait(main) {
  main.insertAdjacentHTML(
    "afterbegin",
    `<div class="wait"><p class="spoken">${t("loading")}</p>
      <div class="wait-head" aria-hidden="true"><i class="h"></i><i></i></div>
      <div class="lst"><div class="wait-rows" aria-hidden="true"><i class="h"></i><i></i><i></i><i></i></div><p class="wait-on" role="status"></p></div></div>`,
  );
  const on = main.querySelector(".wait-on");
  document.body.classList.add("waiting");
  const ask = setInterval(async () => {
    const names = (await sources())?.waiting;
    if (names?.length) on.innerHTML = t("wait.sources", { names });
  }, ASK);
  return {
    failed: () => {
      on.innerHTML = `${stateIcon("notice", false, 12)}${t("overlook.no_answer")}`;
    },
    done: () => {
      clearInterval(ask);
      document.body.classList.remove("waiting");
      main.querySelector(".wait")?.remove();
    },
  };
}

// The adapters, asked for once, by the first tile that needs them.
let adapters;

/**
 * Draws in el what a screen shows that nothing fills, or hides el where what
 * is null. what is { icon, title, about, fills }: its icon, its sentence and
 * what would fill it, as HTML, and, for a screen a source would fill, which
 * adapters would, as a test of one. version is the Overlook that runs,
 * whose README each adapter's chip opens.
 */
export async function nothing(el, what, version) {
  el.hidden = !what;
  if (!what) return;
  const { icon, title, about, fills } = what;
  // Drawn once, so that a new reading never takes the keyboard off its button.
  if (el.querySelector("h2")?.innerHTML === title) return;
  el.className = "nothing squares";
  el.innerHTML = `<span class="ibox">${svg(icon)}</span><h2>${title}</h2><p>${about}</p>`;
  if (!fills) return;
  adapters ??= sources().then((s) => s?.adapters ?? []);
  const mine = (await adapters).filter(fills);
  if (!mine.length || el.querySelector("[data-copy-yaml]")) return;
  const base = readme(version);
  el.querySelector("p").insertAdjacentHTML("beforeend", ` ${t("empty.reads")}`);
  el.insertAdjacentHTML(
    "beforeend",
    `<div class="reads">${mine
      .map((a) => {
        const name = `setup.adapter.${a.key}`;
        return `<a class="fact-chip" href="${esc(`${base}#${anchor(english(name))}`)}" target="_blank" rel="noopener">${t(name)}</a>`;
      })
      .join("")}</div>
    <button type="button" class="action" data-copy-yaml>${svg("copy")}<span role="status">${t("empty.copy")}</span></button>`,
  );
  el.querySelector("[data-copy-yaml]").addEventListener("click", (e) => copy(e.currentTarget, example(mine[0], base)));
}

// Copies the YAML, or, where the browser won't let a page copy, as on an
// address without HTTPS, shows it selected for the owner to copy.
async function copy(button, yaml) {
  const said = button.querySelector("span");
  try {
    await navigator.clipboard.writeText(yaml);
    said.innerHTML = t("setup.copied");
  } catch {
    if (!button.nextElementSibling) button.insertAdjacentHTML("afterend", `<pre><code></code></pre>`);
    const shown = button.nextElementSibling.firstElementChild;
    shown.textContent = yaml;
    getSelection().selectAllChildren(shown);
    said.innerHTML = t("setup.selected");
  }
  setTimeout(() => {
    said.innerHTML = t("empty.copy");
  }, 2000);
}
