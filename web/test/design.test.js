// The design's tokens (docs/design/tokens.css) are the look's one source. The
// page serves a copy, since the binary embeds only web/ (ADR 0003), and this
// test is what keeps the copy the same and the stylesheet to the properties
// the tokens and the page define.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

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

test("no --m- property is left in the stylesheet or the scripts", () => {
  const scripts = readdirSync(new URL("../js/", import.meta.url)).map((name) => read(`../js/${name}`));
  for (const source of [code(stylesheet), ...scripts])
    assert.deepEqual([...new Set(source.match(/--m-[\w-]+/g) ?? [])], []);
});

test("no area has a colour of its own", () => {
  assert.equal(/--(tint|servers|network|storage|apps)\b/.test(code(stylesheet)), false);
});

// Switched off until the tickets that finish them (#174): no typed symbol
// stands for a state or an arrow once the icons replace them.

test.skip("no state or arrow is typed in the page's code or words", () => {
  const typed = /[■□▪▫●○◐◑◆◇△▲▼▽✦✓✔✕✗←↑→↓↗↘]/u;
  const found = [];
  for (const dir of ["../js", "../i18n/en"])
    for (const name of readdirSync(new URL(`${dir}/`, import.meta.url)))
      if (typed.test(read(`${dir}/${name}`))) found.push(`${dir}/${name}`);
  assert.deepEqual(found, []);
});
