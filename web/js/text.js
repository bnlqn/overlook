// The page's words (ADR 0006), and how it writes numbers, times, sizes and
// spans: English, under the viewer's language wherever a translation has it.
// And whether the letters typed into ⌘K match a name.

import { UP } from "./pages.js";

let words = { en: {}, mine: {} };
let locale = "en";
let numbers = new Intl.NumberFormat(locale);
// The moment the page is drawn for, which a message's {at:when} counts from.
let moment = Number.NaN;

/** Uses the English table, the viewer's own, and the viewer's locale. */
export function setWords(en, mine = {}, viewer = "en") {
  words = { en, mine };
  locale = viewer;
  numbers = new Intl.NumberFormat(locale);
}

/**
 * Sets the moment the page is drawn for, as start() reads it, which a
 * message's {at:when} counts from: a message can't be handed it, as ago()
 * and when() are.
 */
export function drawnAt(now) {
  moment = now;
}

/** The languages the page speaks: English, and a file in i18n/ for each other. */
export const LANGUAGES = ["de", "en", "es", "fr", "it", "ja", "ko", "pl", "pt", "ru", "zh"];

// A language whose file speaks one way of writing it, named so that the
// browser writes its numbers and dates that way too: Chinese written
// simply, and Portuguese as Brazil writes it.
const TAG = { pt: "pt-BR", zh: "zh-Hans" };

/** A language's own name for itself, as the footer lists it: "Deutsch", "日本語". */
export function autonym(code) {
  const tag = TAG[code] ?? code;
  const name = new Intl.DisplayNames([tag], { type: "language" }).of(tag);
  return name[0].toLocaleUpperCase(tag) + name.slice(1);
}

/**
 * The language the page speaks in, and the locale its numbers and dates
 * follow: the one the viewer chose in the footer, or their browser's. A
 * choice of the browser's own language keeps its region, as en-GB's dates.
 */
export function viewerLanguage(chosen, browser = "en") {
  if (!LANGUAGES.includes(chosen) || browser.split("-")[0].toLowerCase() === chosen) return browser;
  return TAG[chosen] ?? chosen;
}

/** Where this browser keeps the language the viewer chose in the footer. */
export const LANGUAGE = "overlook.language";

/** The language the viewer chose in the footer, kept in this browser, or none. */
export function chosenLanguage() {
  try {
    return localStorage.getItem(LANGUAGE) ?? "";
  } catch {
    return "";
  }
}

/** Reads the English table and the one for the viewer's language. */
export async function loadWords(viewer = viewerLanguage(chosenLanguage(), navigator.language || "en")) {
  const get = (language) =>
    fetch(`${UP}i18n/${language}.json`).then(
      (r) => (r.ok ? r.json() : {}),
      () => ({}),
    );
  const base = viewer.split("-")[0].toLowerCase();
  const [en, mine] = await Promise.all([get("en"), base === "en" ? {} : get(base)]);
  setWords(en, mine, viewer);
  // The page says which language its words are in, so that a screen reader
  // reads them in it and Chinese and Japanese take their own glyphs.
  // ponytail: one file a language, so zh-TW reads zh.json's Simplified
  // Chinese and pt-PT pt.json's Brazilian Portuguese; a file per region,
  // tried before its language's, if a translation for one comes.
  document.documentElement.lang = Object.keys(mine).length ? base : "en";
}

/** Escapes text for HTML, attributes included. */
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * A message as HTML: its values escaped, numbers and {name:format}s written
 * the viewer's way, and the plural form that `n` calls for in the language
 * the message came from.
 */
export function t(key, args = {}) {
  const own = Object.hasOwn(words.mine, key);
  const entry = own ? words.mine[key] : words.en[key];
  if (entry === undefined) return esc(key);
  const form =
    typeof entry === "string"
      ? entry
      : (entry[new Intl.PluralRules(own ? locale : "en").select(args.n)] ?? entry.other);
  return form.replace(/\{(\w+)(?::(\w+))?\}/g, (_, name, as) => {
    const v = args[name];
    if (as) return FORMAT[as](v);
    return typeof v === "number" ? numbers.format(v) : esc(v ?? "");
  });
}

/**
 * A list's name inside a sentence, such as "Search clients": its capital goes
 * where it is only the capital a title starts with, so DNS and Wi-Fi keep
 * theirs, and German keeps every noun's.
 */
export const inSentence = (name) =>
  !locale.startsWith("de") && /^\p{Lu}\p{Ll}+( \p{Ll}+)*$/u.test(name) ? name.toLocaleLowerCase(locale) : name;

/** A message as the English table has it, such as a README heading. */
export const english = (key) => words.en[key] ?? key;

/** A snapshot's text: a message, or a name as written. */
export const say = (x) => (x.key ? t(x.key, x.args) : esc(x.name));

/**
 * What a machine wrote and a person copies or compares, in code, Mono
 * (design section 5): an address, a MAC, an image tag, an identifier, a path.
 * The one place the page sets such text apart; a name stays Geist.
 */
export const code = (s) => (s ? `<code>${esc(s)}</code>` : "");

/** YAML as code, each name in it apart from what it holds. */
export const yamlCode = (s) =>
  `<code>${esc(s).replace(/^(\s*(?:- )?)([\w-]+:)/gm, '$1<span class="k">$2</span>')}</code>`;

/** A snapshot's text where its name is machine text, such as an image: a message stays words. */
export const sayCode = (x) => (x.key ? t(x.key, x.args) : code(x.name));

/**
 * Whether the letters typed are in the words, in order but not always side
 * by side, as ⌘K finds "Proxmox VE" for "pxv". Case and accents don't count,
 * nothing typed matches every word, and a word missing is left out. The
 * words are as written, never escaped, so the markup a page draws them in
 * can't match.
 */
export function matches(typed, ...words) {
  const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const want = [...plain(typed.trim())];
  let i = 0;
  for (const ch of plain(words.filter(Boolean).join(" "))) if (ch === want[i]) i++;
  return i === want.length;
}

/** Fills each element with a data-t attribute with that message. */
export function translate(root) {
  for (const el of root.querySelectorAll("[data-t]")) el.innerHTML = t(el.dataset.t);
}

/** A number, the viewer's way. */
export const number = (n) => numbers.format(n);

/** A number in few characters, the viewer's way: "250K". */
export const compact = (n) => new Intl.NumberFormat(locale, { notation: "compact" }).format(n);

/** Items as one phrase, the viewer's way: "a, b and c". */
export const list = (items) => new Intl.ListFormat(locale).format(items);

/** Counts side by side, with no "and": "1 problem, 3 failing". */
export const sideBySide = (items) => new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(items);

/** A time of day: "14:05", or "2:05 PM". */
export const clock = (d) => new Date(d).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

/** A time of day to the second, as a reading's: "14:05:31". */
const second = (d) => new Date(d).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** A day of the week, short: "Tue". */
export const weekday = (d) => new Date(d).toLocaleDateString(locale, { weekday: "short" });

// Today and now as the viewer's language says them by themselves.
const said = (unit) => new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(0, unit);

/** Today, beside the days of the week: "Today". */
export const today = () => said("day").replace(/^./u, (c) => c.toLocaleUpperCase(locale));

/** The end of a span that runs to this moment: "now". */
export const rightNow = () => said("second");

/** A day: "Tue 28 Oct", or "Tue, Oct 28". */
export const day = (d) => new Date(d).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });

/** A span of milliseconds: "37 min", "5 h", "3 days". */
export function span(ms) {
  const m = Math.max(0, Math.round(ms / 60e3));
  if (m < 60) return t("span.minutes", { n: m });
  const h = Math.round(m / 60);
  if (h < 48) return t("span.hours", { n: h });
  return t("span.days", { n: Math.round(h / 24) });
}

/** How old a reading is, for the freshness: "12 s" under a minute, then as a span. */
export const age = (ms) => (ms < 60e3 ? t("span.seconds", { n: Math.max(0, Math.floor(ms / 1000)) }) : span(ms));

/** How long ago a moment was, from now: "just now", "5 h ago". */
export const ago = (d, now) => (now - d < 60e3 ? t("ago.now") : t("ago", { ms: now - d }));

/** A moment, from now: today's or yesterday's time, or the day when longer ago. */
export function when(d, now) {
  const at = new Date(d);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  if (at >= today) return t("when.today", { at });
  if (at >= today - 864e5) return t("when.yesterday", { at });
  return day(at);
}

/**
 * An event's time: the clock today, the weekday and clock within the last
 * week, and the day before that: "14:02", "Tue 08:15", "3 Dec".
 */
export function stamp(d, now) {
  const at = new Date(d);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  if (at >= today) return clock(at);
  if (at >= today - 6 * 864e5) return `${weekday(at)} ${clock(at)}`;
  return at.toLocaleDateString(locale, { day: "numeric", month: "short" });
}

/** A link's speed, given in Mbit/s, in Gbit/s from a thousand of them, as the port's label has it. */
export const speed = (mbit) => (mbit < 1000 ? t("front.mbit", { n: mbit }) : t("front.gbit", { n: mbit / 1000 }));

/**
 * Bytes in the units disks are sold in, as the viewer's language writes
 * them: "785 MB", "8.4 TB", or "8,4 To" in French. Under a kilobyte it says
 * "B" in every language, where the browser's English would say "512 byte".
 */
export function bytes(n) {
  const units = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"];
  let i = 0;
  let v = n;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  if (i === 0) return `${numbers.format(Math.round(v))} B`;
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: units[i],
    maximumFractionDigits: v >= 100 ? 0 : 1,
  }).format(v);
}

/** A response time: "42 ms", "<1 ms", or nothing without one. */
export const ms = (v) => (v === null || v === undefined ? "" : v < 1 ? t("ms.under") : t("ms", { n: Math.round(v) }));

// The formats a message's {name:format} can ask for.
// A list is of names as written, areas of the page's areas, a choice of links;
// an adapter is its key, named as the setup page names it.
const FORMAT = {
  span,
  age,
  when: (d) => when(d, moment),
  day,
  clock,
  second,
  stamp: (d) => stamp(d, moment),
  deadline: (d) =>
    d.toDateString() === new Date(moment).toDateString()
      ? clock(d)
      : d.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }),
  bytes,
  speed,
  ms,
  area: (a) => t(`area.${a}`),
  adapter: (key) => t(`setup.adapter.${key}`),
  areas: (areas) => list(areas.map((a) => t(`area.${a}`))),
  list: (names) => list(names.map(esc)),
  // A choice of links, each a text and its address: "a, b or c".
  choice: (links) =>
    new Intl.ListFormat(locale, { type: "disjunction" }).format(
      links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${say(l)}</a>`),
    ),
};

/**
 * The tab's title: how many problems there are, then Overlook, so that a tab
 * among many says something is wrong without being opened. An area's page
 * puts its name before Overlook's.
 */
export function tabTitle(problems, name = "") {
  const overlook = [name, t("title")].filter(Boolean).join(" · ");
  return problems ? `(${number(problems)}) ${overlook}` : overlook;
}
