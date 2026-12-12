// The design's tokens (docs/design/tokens.css) are the look's one source. The
// page serves a copy, since the binary embeds only web/ (ADR 0003), and this
// test is what keeps the copy the same and the stylesheet to the properties
// the tokens and the page define.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { stateIcon, svg } from "../js/draw.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const designTokens = read("../../docs/design/tokens.css");
const servedTokens = read("../tokens.css");
const stylesheet = read("../style.css");

/** The stylesheet with its comments cut out, so a property named in one is not a use. */
const code = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

test("the served tokens are the design's", () => {
  assert.equal(servedTokens, designTokens, "copy docs/design/tokens.css to web/tokens.css");
});

test("every page loads the tokens, then its stylesheet, then custom.css", () => {
  for (const name of readdirSync(new URL("..", import.meta.url)).filter((n) => n.endsWith(".html"))) {
    const links = [...read(`../${name}`).matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(links.slice(0, 2), ["tokens.css", "style.css"], name);
    if (links.length > 2) assert.deepEqual(links.slice(2), ["custom.css"], name);
  }
});

test("the stylesheet uses only properties the tokens or the page define", () => {
  // The page defines a property in the stylesheet, or in a script that sets it on an element.
  const scripts = readdirSync(new URL("../js/", import.meta.url)).map((name) => read(`../js/${name}`));
  const defined = new Set(
    [
      ...code(designTokens + stylesheet).matchAll(/(--[\w-]+)\s*:/g),
      ...scripts.join("\n").matchAll(/(--[a-z][\w-]*)/g),
    ].map((m) => m[1]),
  );
  const unknown = [...code(stylesheet).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]).filter((p) => !defined.has(p));
  assert.deepEqual([...new Set(unknown)], []);
});

test("no --m- property is left in the stylesheet, the scripts, the pages or the docs", () => {
  const scripts = readdirSync(new URL("../js/", import.meta.url)).map((name) => read(`../js/${name}`));
  const pages = readdirSync(new URL("..", import.meta.url))
    .filter((name) => name.endsWith(".html"))
    .map((name) => read(`../${name}`));
  const docs = [];
  const walk = (dir) => {
    for (const entry of readdirSync(new URL(dir, import.meta.url), { withFileTypes: true })) {
      if (entry.isDirectory()) walk(`${dir}${entry.name}/`);
      else if (/\.(md|html|css)$/.test(entry.name)) docs.push(`${dir}${entry.name}`);
    }
  };
  walk("../../docs/");
  // The root README is left out on purpose: its table of old properties names them, for an owner's custom.css to change.
  const sources = [code(stylesheet), ...scripts, ...pages, ...docs.map(read)];
  for (const source of sources) assert.deepEqual([...new Set(source.match(/--m-[\w-]+/g) ?? [])], []);
});

test("no area has a colour of its own", () => {
  assert.equal(/--(tint|servers|network|storage|apps)\b/.test(code(stylesheet)), false);
});

test("no state, arrow or path separator is typed in the page's code, styles or words", () => {
  // The design draws every state and arrow as an icon (docs/design/README.md,
  // "Arrows are icons"), so none is typed, in any language's words either.
  // ponytail: no exceptions today; a file that must type one goes in `allowed`, with why.
  const allowed = new Set();
  const typed = /[■□▪▫●○◐◑◆◇△▲▼▽✦✓✔✕✗←↑→↓↗↘↵›]/u;
  // A path between pages typed as "Settings &gt; Apps" is an arrow in ASCII.
  const separator = / (?:&gt;|>) /;
  const found = [];
  const files = [];
  for (const dir of ["../js", "../i18n", "../i18n/en", ".."])
    for (const name of readdirSync(new URL(`${dir}/`, import.meta.url)))
      if (/\.(js|json|html)$/.test(name)) files.push(`${dir}/${name}`);
  for (const path of files) {
    if (allowed.has(path)) continue;
    const text = read(path);
    if (typed.test(text) || (path.includes("i18n") && separator.test(text))) found.push(path);
  }
  const contents = [...code(stylesheet).matchAll(/content:\s*("[^"]*"|'[^']*')/g)].map((m) => m[1]);
  if (contents.some((c) => typed.test(c))) found.push("../style.css");
  assert.deepEqual(found, []);
});

// The mark (docs/design/README.md §7) is nine squares. Where it is drawn
// without the page's stylesheet, as an icon, it takes the design's carbon and
// paper, and the colours the installed page names are the canvases'.
test("the installed page is carbon and paper, as the tokens say", () => {
  const canvas = designTokens.match(/--o-canvas: light-dark\((#\w+), (#\w+)\)/);
  const [, paper, carbon] = canvas;
  const manifest = JSON.parse(read("../manifest.json"));
  assert.equal(manifest.theme_color, carbon);
  assert.equal(manifest.background_color, carbon);
  for (const name of ["index", "area", "setup"]) {
    const html = read(`../${name}.html`);
    assert.match(
      html,
      new RegExp(`<meta name="theme-color" content="${paper}" media="\\(prefers-color-scheme: light\\)"`),
    );
    assert.match(html, new RegExp(`<meta name="theme-color" content="${carbon}" data-theme="dark">`));
  }
});

test("the favicon is the mark: nine squares, in both looks", () => {
  const icon = read("../icon.svg");
  assert.equal(icon.match(/<rect/g).length, 1 + 9, "a canvas and nine squares");
  assert.match(icon, /prefers-color-scheme: ?light/);
  assert.doesNotMatch(icon, /Gradient|#7170ff|#b6beff/, "the old O is gone");
});

test("the home-screen icon is a square image, 512 px", () => {
  const png = readFileSync(new URL("../apple-touch-icon.png", import.meta.url));
  assert.equal(png.readUInt32BE(16), 512);
  assert.equal(png.readUInt32BE(20), 512);
  assert.equal(png[25], 2, "colour type 2: RGB, with no alpha to round it by");
});

test("no chart is drawn with a gradient or an area colour", () => {
  const chartRule = /^(\.spark|\.hour-chart|\.strip|\.tl-|\.legend)/;
  const rules = [...code(stylesheet).matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel]) => chartRule.test(sel.trim()));
  assert.ok(rules.length > 10);
  for (const [, sel, body] of rules) assert.doesNotMatch(body, /gradient|fill-opacity/, sel.trim());
});

test("a failed result stands taller than a passed one in forced colours", () => {
  const forced = code(stylesheet).slice(code(stylesheet).indexOf("@media (forced-colors: active)"));
  const tall = Number(forced.match(/\.strip i\.part \{[^}]*?height: (\d+)px/)?.[1]);
  const short = Number(code(stylesheet).match(/\.strip i \{[^}]*?height: (\d+)px/)?.[1]);
  assert.ok(tall > short, `${tall} against ${short}`);
});

test("a screen's head is its words and its buttons, with no box beside them", () => {
  for (const name of ["area", "checks", "chores", "timeline", "setting", "settings"]) {
    const head = read(`../${name}.html`).match(/<header class="screen-head">[\s\S]*?<\/header>/)?.[0];
    assert.ok(head, name);
    assert.doesNotMatch(head, /ibox/, `${name}'s head has a box that would float between its lines`);
    assert.match(head, /<h1/, name);
  }
});

test("a close-up has radius-5 at its corners, and is a phone's under 720 px", () => {
  assert.match(code(stylesheet), /\.closeup \{[^}]*border-radius: var\(--o-radius-5\);/);
  assert.match(stylesheet, /@media \(max-width: 719\.98px\) \{\s*\/\* A phone: the whole screen/);
});

// Motion (design section 8): it explains a change, so nothing loops and every
// time is a token.
test("nothing loops: no animation runs infinitely", () => {
  assert.doesNotMatch(code(stylesheet), /\binfinite\b/);
});

test("every duration is a time token", () => {
  const raw = [...code(stylesheet).matchAll(/\b(?:transition|animation)(?:-duration)?:[^;]*?(\d*\.?\d+m?s)\b/g)]
    .map((m) => m[1])
    .filter((d) => d !== "0s" && d !== "0ms");
  assert.deepEqual(raw, [], "use var(--o-time-1) to var(--o-time-4)");
});

test("no figure counts up and no ring counts down", () => {
  const scripts = readdirSync(new URL("../js/", import.meta.url)).map((n) => read(`../js/${n}`));
  assert.doesNotMatch(scripts.join("\n"), /requestAnimationFrame/);
});

// Icons are 16 px, or 12 beside a word, bar the sizes pieces.md names.
test("an icon is 16 px or 12 px, bar the box's and the bottom bar's 20", () => {
  const off = [...code(stylesheet).matchAll(/([^{}]*\.(?:ic|si)\b[^{}]*)\{([^{}]*)\}/g)]
    .map(([, sel, body]) => [sel.trim(), body.match(/(?:^|[\s;])width: (\d+)px/)?.[1]])
    .filter(([, w]) => w && !["12", "16", "20"].includes(w));
  assert.deepEqual(off, []);
});

// Type comes from the scale (design section 5), never a raw size.
test("no font is set in raw pixels or off the weight scale", () => {
  const raw = [...code(stylesheet).matchAll(/\bfont(?:-size)?:\s*([^;]*\d+px[^;]*);/g)]
    .map((m) => m[1])
    .filter((v) => v !== "16px"); // 16 px keeps a phone from zooming in on a field
  assert.deepEqual(raw, []);
  assert.deepEqual(code(stylesheet).match(/font-weight:\s*[5-9]\d[1-9]\b/g) ?? [], []);
});

test("machine text is set apart in one place: the code helper", () => {
  const scripts = readdirSync(new URL("../js/", import.meta.url)).filter((n) => n !== "text.js");
  for (const name of scripts) assert.doesNotMatch(read(`../js/${name}`), /class="mono"|<code>\$\{/, name);
});

// Icons (design section 7): one sprite, a 24 px grid, a 1.6 px stroke.
const designSprite = read("../../docs/design/sprite.svg");
const symbols = (text) =>
  new Map([...text.matchAll(/<symbol id="([^"]+)"[^>]*>[\s\S]*?<\/symbol>/g)].map((m) => [m[1], m[0]]));
const sprite = symbols(read("../sprite.svg"));

/** The text of every file under a directory whose name ends as given. */
const sources = (dir, ending) =>
  readdirSync(new URL(dir, import.meta.url), { recursive: true })
    .filter((name) => name.endsWith(ending))
    .map((name) => read(`${dir}${name}`));

test("the served sprite is the design's, and holds every symbol of the specimen's", () => {
  assert.equal(read("../sprite.svg"), designSprite, "copy docs/design/sprite.svg to web/sprite.svg");
  for (const [id, drawing] of symbols(read("../../docs/design/specimen.html")))
    assert.equal(sprite.get(id), drawing, `${id} differs in the specimen`);
});

test("the sprite's icons are on a 24 px grid, its state icons on a 16 px one, in one line", () => {
  for (const [id, drawing] of sprite) {
    const grid = id.startsWith("s-") ? 16 : 24;
    assert.match(drawing, new RegExp(`viewBox="0 0 ${grid} ${grid}"`), id);
    for (const [, w] of drawing.matchAll(/stroke-width="([\d.]+)"/g))
      assert.ok(["1.5", "2.6"].includes(w), `${id} is stroked ${w}`);
  }
  assert.match(code(stylesheet), /\.ic,\s*\.si \{[^}]*stroke-width: 1\.6;/);
});

test("every icon the page or an adapter names is in the sprite, drawn by its own symbol", () => {
  const names = new Set();
  for (const js of sources("../js/", ".js")) {
    for (const m of js.matchAll(/\bsvg\("(\w+)"/g)) names.add(m[1]);
    for (const m of js.matchAll(/\bicon: "(\w+)"/g)) names.add(m[1]);
    // A key's name, as Enter, is written out; an icon's is in lower case.
    for (const m of js.matchAll(/\bkey\(([^)]*)\)/g)) for (const n of m[1].matchAll(/"([a-z]\w+)"/g)) names.add(n[1]);
  }
  // What an adapter reports as an icon is the page's name for it too.
  for (const go of sources("../../internal/", ".go")) for (const m of go.matchAll(/\bIcon: +"(\w+)"/g)) names.add(m[1]);
  names.delete("new"); // a view's state, drawn by stateIcon
  assert.ok(names.size > 25, `found ${names.size} names`);
  for (const name of names) {
    const id = svg(name).match(/#(i-[\w-]+)"/)[1];
    assert.ok(sprite.has(id), `${name} draws ${id}, which the sprite lacks`);
    if (name !== "pulse") assert.notEqual(svg(name), svg("no such icon"), `${name} falls back to the overview's`);
  }
  for (const state of ["up", "failing", "degraded", "down", "unknown", "notice", "chore", "new"])
    assert.ok(sprite.has(stateIcon(state).match(/#(s-\w+)"/)[1]), state);
});

test("no icon is drawn inline: the scripts hold no path but a chart's and a tie's", () => {
  for (const js of sources("../js/", ".js")) {
    assert.deepEqual(js.match(/<path(?! class=")/g) ?? [], [], "an icon is a use of the sprite");
    assert.doesNotMatch(js, /stroke-width="/, "a stroke comes from the stylesheet or the sprite");
  }
});
