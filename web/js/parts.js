// What Sources and the parts of Settings share: the list of parts that sits
// at the left of each, what a source gives, counted, and the controls the
// owner has granted it. Pure, so that tests can read them without a page.

import { kindWords, svg } from "./draw.js";
import { PAGES, to } from "./pages.js";
import { esc, t } from "./text.js";

/** The parts of Settings, in the order the plan lists them. */
export const PARTS = PAGES.filter((p) => p.of === "settings");

/** The name of a part, as its page says it. */
export const partName = (p) => t(p.words ?? `page.${p.page}`);

/** The list of parts, the one in view marked, as a nav. */
export const partsNav = (here) =>
  `<nav class="parts" aria-label="${esc(t("settings.parts"))}">${PARTS.map(
    (p) =>
      `<a href="${to(p.href)}"${p === here ? ' aria-current="page"' : ""}>${svg(p.icon)}<span>${partName(p)}</span></a>`,
  ).join("")}</nav>`;

/**
 * What a source gives, as [{words, n}]: its things by kind, then its checks,
 * each with the words that name the kind. m is what page() says.
 */
export function gives(m, source) {
  const kinds = new Map();
  for (const x of m.things) if (x.source === source) kinds.set(x.kind, (kinds.get(x.kind) ?? 0) + 1);
  const out = [...kinds].map(([kind, n]) => ({ words: kindWords(kind), n }));
  const checks = m.checks.filter((c) => c.source === source).length;
  return checks ? [...out, { words: "page.checks", n: checks }] : out;
}

/** The controls a source's adapter declares, from /settings.json, and how many of them are granted. */
export function grants(controls, source) {
  const own = controls.filter((c) => c.source === source);
  return { declared: own.length, granted: own.filter((c) => c.granted && c.write).length };
}
