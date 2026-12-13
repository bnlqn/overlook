// The design's rules, checked on the page as it is drawn. inspect() runs in
// the page: it is sent to the browser as its own source, so it uses nothing
// from outside itself but what it is given.

/**
 * Where ember marks a problem with no down icon beside it in the same row
 * (docs/design/README.md, rule 2). Anywhere else ember needs that icon.
 */
export const PROBLEMS = [
  ["the headline, while something is down", ".status.down"],
  ["the mark's far corner, while a problem is open", ".ws-mark"],
  ["a count of problems", "#problem-count, #bar-count"],
  ["the cells of a problem in a lane", ".lane .down"],
  ["the results a check engine had alerted on", ".strip .alerted"],
  ["the stretch of a problem behind a chart", ".wash.down"],
  ["a port that should answer and doesn't", ".front .port .dn"],
  ["the line to a thing that is down, on the map", ".tree li.dn"],
];

/**
 * What breaks a rule today and is redrawn by a later ticket, which takes its
 * line out of here. The test fails on a line that nothing on the page needs.
 */
export const LATER = [];

/**
 * What is wrong with the page as it stands: each piece of the screens that is
 * missing, out of order or should have gone, and each use of ember, of a raw
 * colour, of Mono and of an icon's size that the design doesn't have. `later`
 * gives the places in LATER that were needed. Under a finger, each thing to
 * press that is smaller than 44 px is wrong too.
 */
export function inspect({ screens, problems, later }) {
  const wrong = new Set();
  const needed = new Set();
  const seen = (el) => el.checkVisibility({ visibilityProperty: true }) && el.getClientRects().length > 0;

  // ── The pieces ──
  for (const { name, shows, without } of screens) {
    const find = (selector) => [...document.querySelectorAll(selector)].filter(seen);
    let before = null;
    for (const [piece, selector, n] of shows) {
      const found = find(selector);
      if (!found.length) {
        wrong.add(`${name} lacks ${piece} (${selector})`);
        continue;
      }
      if (n !== undefined && found.length !== n) wrong.add(`${name} has ${found.length} of ${piece}, not ${n}`);
      if (before && !(before.el.compareDocumentPosition(found[0]) & Node.DOCUMENT_POSITION_FOLLOWING))
        wrong.add(`${name} has ${piece} before ${before.piece}`);
      before = { piece, el: found[0] };
    }
    for (const [piece, selector] of without)
      if (find(selector).length) wrong.add(`${name} still has ${piece} (${selector})`);
  }

  // ── The tokens, as this look draws them ──
  const names = new Set();
  const collect = (rules) => {
    for (const rule of rules) {
      for (const p of rule.style ?? []) if (p.startsWith("--o-")) names.add(p);
      if (rule.cssRules) collect(rule.cssRules);
    }
  };
  for (const sheet of document.styleSheets) if (sheet.href?.endsWith("/tokens.css")) collect(sheet.cssRules);
  // A token that is no colour leaves the colour the probe inherits, one no token has.
  const NONE = "rgb(1, 2, 3)";
  const probe = document.createElement("i");
  probe.style.color = NONE;
  const ink = probe.appendChild(document.createElement("i"));
  document.body.append(probe);
  const tokens = new Map();
  for (const name of names) {
    ink.style.color = `var(${name})`;
    const value = getComputedStyle(ink).color;
    if (value !== NONE) tokens.set(value, [...(tokens.get(value) ?? []), name]);
  }
  probe.remove();
  if (!tokens.size) wrong.add("no token was read from tokens.css");

  // ── What each element is drawn with ──
  const where = (el) => {
    const at = [];
    for (let e = el; e && e !== document.body && at.length < 4; e = e.parentElement)
      at.unshift(e.localName + (e.id ? `#${e.id}` : "") + [...e.classList].map((c) => `.${c}`).join(""));
    return at.join(" > ");
  };
  const fault = (rule, el, said) => {
    const i = later.findIndex((x) => x.rule === rule && el.closest(x.at));
    if (i < 0) wrong.add(`${rule}: ${said} at ${where(el)}`);
    else needed.add(i);
  };
  const DOWN = 'use[href$="#s-down"]';
  const isProblem = (el) => {
    // A field is ember only where its value was refused.
    if (el.closest("button, input, select, textarea")) return el.ariaInvalid === "true";
    if (problems.some(([, at]) => el.closest(at))) return true;
    return (
      !!(el.closest("svg") ?? el).querySelector(DOWN) ||
      !!el.closest("li, tr, dd, a, .row, .pill, .refused")?.querySelector(DOWN)
    );
  };
  const SHAPES = "path, line, rect, circle, ellipse, polyline, polygon, text, tspan";
  const MACHINE = "code, pre, input, textarea";
  // What a machine wrote is never just a number, a time or a name under a domain.
  // ponytail: a name of one word can't be told from a command; the homelab's names would tell them apart.
  // A YAML file's name reads as a domain's, but is a path.
  const PLAIN = /^(?!.*\.yaml$)([+−-]?\d+([.,]\d+)?\s?(%|[a-z]{1,3})?|\d{1,2}:\d{2}(:\d{2})?|([\w-]+\.)+[a-z]{2,})$/i;
  for (const el of document.querySelectorAll("body, body *")) {
    if (!seen(el)) continue;
    for (const pseudo of [null, "::before", "::after", "::placeholder"]) {
      const s = getComputedStyle(el, pseudo);
      if (pseudo === "::placeholder" ? !el.placeholder : pseudo && /^(none|normal)$/.test(s.content)) continue;
      const colour = (what, value) => {
        for (const c of value.match(/[a-z]+\([^()]*\d[^()]*\)/g) ?? []) {
          if (/[,/] 0\)$/.test(c) && /^(rgba|color)/.test(c)) continue;
          const of = tokens.get(c);
          if (!of) fault("token", el, `${what} ${c}, which no token is,`);
          else if (of.some((n) => /ember|down/.test(n)) && !isProblem(el)) fault("ember", el, `${what} ${of.at(-1)}`);
        }
      };
      const typed = el.matches("select, textarea, input:not([type=checkbox], [type=radio])") && el.value;
      const said = pseudo === "::placeholder" || (pseudo && /"[^"]/.test(s.content));
      const text =
        said || typed || (!pseudo && [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.data.trim()));
      if (text || el.localName === "svg") colour("the colour", s.color);
      colour("the background", s.backgroundColor);
      if (s.backgroundImage.includes("gradient")) colour("the gradient", s.backgroundImage);
      colour("the shadow", s.boxShadow);
      for (const side of ["Top", "Right", "Bottom", "Left"])
        if (Number.parseFloat(s[`border${side}Width`]) > 0) colour("the border", s[`border${side}Color`]);
      if (s.outlineStyle !== "none" && Number.parseFloat(s.outlineWidth) > 0) colour("the outline", s.outlineColor);
      if (s.textDecorationLine !== "none") colour("the underline", s.textDecorationColor);
      if (el.matches(SHAPES)) {
        if (el.localName !== "line") colour("the fill", s.fill);
        colour("the stroke", s.stroke);
      }
      const [family] = s.fontFamily.split(",");
      if (!pseudo && text && /mono/i.test(family)) {
        if (family !== '"Geist Mono"') fault("mono", el, `the browser's own ${family}`);
        const machine = el.closest(MACHINE);
        const words = (typed || (machine ?? el).textContent).trim();
        if (!machine || PLAIN.test(words)) fault("mono", el, `"${words.slice(0, 40)}"`);
      }
    }
    const icon = el.localName === "svg" && el.querySelector("use")?.getAttribute("href");
    if (icon) {
      const { width, height } = getComputedStyle(el);
      const sizes = icon.includes("#s-") ? ["12px", "16px"] : ["12px", "16px", "20px"];
      if (width !== height || !sizes.includes(width))
        fault("icon", el, `${icon.split("#")[1]} at ${width} by ${height}`);
    }
  }

  // ── Charts in a stack line up ──
  // Rows of one width stacked in one list, such as a table's or the Timeline
  // lanes', keep each kind of chart, and the words beside it, on one line: all
  // start at one x, or all end at one. One that does neither moved with the
  // width of the words beside it (docs/design/README.md, section 6).
  const CHARTS = ".meter, .strip, .responses, .responses > span, .tk, .tickbar, .shares, .week-grid, .lane";
  const ROWS = ".lane-row, tr, li, .row, .check, .fig, .area-tile, .figure-meter";
  const stacks = new Map();
  const stack = (key, el) => {
    const r = el.getBoundingClientRect();
    if (!stacks.has(key)) stacks.set(key, []);
    stacks.get(key).push({ el, x: [Math.round(r.left), Math.round(r.right)] });
  };
  const lists = new Map();
  for (const el of document.querySelectorAll(CHARTS)) {
    const row = el.closest(ROWS);
    if (!row || !seen(el)) continue;
    const r = row.getBoundingClientRect();
    if (!lists.has(row.parentElement)) lists.set(row.parentElement, lists.size);
    const kind = el.matches(".responses > span") ? ".responses > span" : `.${el.classList[0]}`;
    const key = [lists.get(row.parentElement), Math.round(r.left), Math.round(r.width), kind].join(" ");
    stack(key, el);
    for (const [side, by] of [
      ["before", el.previousElementSibling],
      ["after", el.nextElementSibling],
    ])
      if (by && !by.matches(CHARTS) && by.textContent.trim() && seen(by)) stack(`${key} ${side}`, by);
  }
  for (const [key, all] of stacks) {
    const at = (i) => new Set(all.map(({ x }) => x[i])).size;
    if (all.length > 1 && at(0) > 1 && at(1) > 1) {
      const kind = key.split(" ").slice(3).join(" ");
      const odd = all.find(({ x }) => x[0] !== all[0].x[0]);
      wrong.add(`aligned: ${kind} starts and ends at different places at ${where(odd.el)}`);
    }
  }

  // ── What a finger presses ──
  if (matchMedia("(pointer: coarse)").matches)
    for (const el of document.querySelectorAll("a[href], button, input, select, summary")) {
      // A link in a line of words is as tall as its line.
      if (!seen(el) || getComputedStyle(el).display === "inline") continue;
      el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const r = el.getBoundingClientRect();
      const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
      // It answers where it is, or its label is, whatever is drawn over it.
      const at = (dx, dy) =>
        document.elementsFromPoint(x + dx, y + dy).some((e) => el.contains(e) || e === el.closest("label"));
      // Behind a dialog nothing can be pressed.
      if (!at(0, 0)) continue;
      const tall = at(0, -21) && at(0, 21);
      const wide = !el.matches("button, a") || el.textContent.trim() || (at(-21, 0) && at(21, 0));
      if (!tall || !wide) wrong.add(`target: less than 44 px ${tall ? "wide" : "tall"} at ${where(el)}`);
    }
  return { wrong: [...wrong], later: [...needed] };
}
