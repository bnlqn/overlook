// The page's look, as pictures: the overview and each area's page of the
// demo's three homelabs at desktop and phone width, light and dark, shot by a headless Chromium already on the
// machine and compared with the images recorded in web/test/shots/. A change
// to the look fails this until the images are recorded again, on purpose,
// with `make shots` (CONTRIBUTING.md). With no browser it says so and skips.
//
// The browser is driven over its DevTools protocol with Node's own WebSocket
// and fetch, so it adds no dependency (ADR 0003, ADR 0007).

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { delimiter, extname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
// ponytail: the images are kept in the repository, about 20 MB for all
// sixty, and the history grows by what a change to the look re-records.
// When it passes about 100 MB, keep them on a branch of their own and fetch
// them here.
const RECORDED = join(ROOT, "web/test/shots");
// What a failing run leaves for a person to look at, or to record from.
const ACTUAL = join(ROOT, "_shots");
const RECORD = process.env.RECORD_SHOTS === "1";

const HOMELABS = { demo: "/", small: "/small/", large: "/large/" };
// The overview, the Chores screen, each area's page, the checks and the timeline, which every homelab has.
const PAGES = {
  "": "",
  chores: "chores",
  servers: "servers",
  network: "network",
  storage: "storage",
  apps: "apps",
  checks: "checks",
  unwatched: "unwatched",
  timeline: "timeline",
};
const WIDTHS = { desktop: [1280, 800], phone: [390, 844] };
const THEMES = ["light", "dark"];
// A thing's close-up, over its area's list, and the Network's other lists,
// of the homelabs that read them: a host's, a wireless client's with its Wi-Fi
// and a wired one's with its port, a Wi-Fi network's and a segment's with the
// clients on them, a device list, and an app's, of two with a failing one. A
// close-up is a panel over the window, so it is shot as the window shows it.
const CLOSEUPS = {
  "demo-host": "servers#host/Proxmox/pve",
  "large-host": "large/servers#host/Cluster/alder",
  "demo-client": "network#client/UniFi/00:00:5e:00:53:52",
  "demo-wired": "network#client/UniFi/00:00:5e:00:53:43",
  "demo-wifi": "network#wifi/UniFi/5f00000000000000000000a1",
  "demo-segment": "network#segment/UniFi/5f0000000000000000000002",
  "demo-devices": "network?list=device",
  "demo-app": "apps#app/Films",
  "large-app": "large/apps#app/Books",
};

// The clock the page is drawn at, so that no shot depends on the day.
const NOW = Date.parse("2026-10-28T10:00:00Z");

// Chromium, or a browser built on it, where a person or CI keeps one.
const findBrowser = () => {
  if (process.env.OVERLOOK_BROWSER) return process.env.OVERLOOK_BROWSER;
  const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome", "microsoft-edge"];
  const apps = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ];
  const onPath = (process.env.PATH || "").split(delimiter).flatMap((dir) => names.map((name) => join(dir, name)));
  return [...onPath, ...apps].find((file) => existsSync(file));
};

// ── PNG, enough to compare two screenshots ──────────────────────────────

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

// Decodes an 8-bit, non-interlaced RGB or RGBA PNG, which is what Chromium
// writes, into { width, height, rgba }.
function decode(png) {
  let at = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const data = [];
  while (at < png.length) {
    const length = png.readUInt32BE(at);
    const type = png.toString("latin1", at + 4, at + 8);
    const body = png.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      assert.equal(body[8], 8, "a PNG of 8 bits a channel");
      assert.equal(body[12], 0, "a PNG that isn't interlaced");
      channels = { 2: 3, 6: 4 }[body[9]];
      assert.ok(channels, "a PNG of RGB or RGBA");
    }
    if (type === "IDAT") data.push(body);
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * channels;
  const rgba = Buffer.alloc(width * height * 4, 255);
  let above = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const line = Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? line[x - channels] : 0;
      const b = above[x];
      const c = x >= channels ? above[x - channels] : 0;
      const guess = [0, a, b, (a + b) >> 1, paeth(a, b, c)][filter];
      line[x] = (row[x] + guess) & 255;
    }
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < channels; k++) rgba[(y * width + x) * 4 + k] = line[x * channels + k];
    }
    above = line;
  }
  return { width, height, rgba };
}

// How many pixels differ by more than the antialiasing of one run of the
// browser to the next's, or null where the pictures aren't the same size.
function differing(a, b) {
  if (a.width !== b.width || a.height !== b.height) return null;
  let n = 0;
  for (let i = 0; i < a.rgba.length; i += 4) {
    for (let k = 0; k < 3; k++) {
      if (Math.abs(a.rgba[i + k] - b.rgba[i + k]) > 8) {
        n++;
        break;
      }
    }
  }
  return n;
}

// ── The browser, over its DevTools protocol ─────────────────────────────

// A connection that sends commands and waits for their answers and events.
async function connect(url) {
  const socket = new WebSocket(url);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error(`no DevTools at ${url}`));
  });
  let id = 0;
  const waiting = new Map();
  const events = [];
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const { resolve, reject } = waiting.get(m.id);
      waiting.delete(m.id);
      if (m.error) reject(new Error(m.error.message));
      else resolve(m.result);
    } else events.push(m);
  };
  return {
    send: (method, params = {}, sessionId) =>
      new Promise((resolve, reject) => {
        waiting.set(++id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params, sessionId }));
      }),
    // Waits for an event, among those that came already too.
    event: async (name, sessionId) => {
      for (let i = 0; i < 1200; i++) {
        const at = events.findIndex((e) => e.method === name && e.sessionId === sessionId);
        if (at >= 0) return events.splice(at, 1)[0].params;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error(`no ${name}`);
    },
    close: () => socket.close(),
  };
}

// ── The test ────────────────────────────────────────────────────────────

const browser = findBrowser();
let site;
let server;
let chrome;
let cdp;
let scratch;

before(async () => {
  if (!browser) return;
  scratch = mkdtempSync(join(tmpdir(), "overlook-shots-"));
  site = join(scratch, "site");
  execFileSync("go", ["run", "./demo", "-out", site], { cwd: ROOT, stdio: "inherit" });

  // The demo's own server is for looking; this one is on a port of its own,
  // and serves /servers as servers.html, as GitHub Pages does.
  const types = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".woff2": "font/woff2",
  };
  server = createServer((req, res) => {
    asked.push(`${req.method} ${req.url}`);
    let path = new URL(req.url, "http://x").pathname;
    if (path.endsWith("/")) path += "index.html";
    for (const file of [path, `${path}.html`]) {
      const full = join(site, file);
      if (!full.startsWith(site) || !existsSync(full) || extname(full) === "") continue;
      res.writeHead(200, { "content-type": types[extname(full)] || "application/octet-stream" });
      return res.end(readFileSync(full));
    }
    res.writeHead(404).end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

  chrome = spawn(
    browser,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${join(scratch, "profile")}`,
      "--no-sandbox",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-color-profile=srgb",
      "--font-render-hinting=none",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const url = await new Promise((resolve, reject) => {
    let log = "";
    chrome.on("exit", () => reject(new Error(`the browser stopped: ${log}`)));
    chrome.stderr.on("data", (d) => {
      log += d;
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(log);
      if (m) resolve(m[1]);
    });
  });
  cdp = await connect(url);
});

after(async () => {
  cdp?.close();
  if (chrome) {
    const stopped = new Promise((resolve) => chrome.on("exit", resolve));
    chrome.kill();
    await stopped;
  }
  server?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

// One shot of the page at path, in the width and the theme.
async function shoot(path, [width, height], theme, whole = true, before = "") {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  try {
    await to("Page.enable");
    await to("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await to("Emulation.setEmulatedMedia", {
      features: [
        { name: "prefers-color-scheme", value: theme },
        { name: "prefers-reduced-motion", value: "reduce" },
      ],
    });
    // Time stands still, so that what the page says of "now" never changes.
    await to("Page.addScriptToEvaluateOnNewDocument", {
      source: `{ const Real = Date; const now = ${NOW};
        globalThis.Date = class extends Real {
          constructor(...a) { super(...(a.length ? a : [now])); }
          static now() { return now; }
        }; }`,
    });
    if (before) await to("Page.addScriptToEvaluateOnNewDocument", { source: before });
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}${path}` });
    await cdp.event("Page.loadEventFired", sessionId);
    // Drawn once the words, the fonts and the snapshot are in and the first
    // moments' motion is over.
    for (let i = 0; ; i++) {
      const { result } = await to("Runtime.evaluate", {
        expression: `document.fonts.ready.then(() =>
          !document.documentElement.classList.contains("boot") && !document.body.classList.contains("loading"))`,
        awaitPromise: true,
      });
      if (result.value) break;
      assert.ok(i < 200, `${path} never finished drawing`);
      await new Promise((r) => setTimeout(r, 50));
    }
    await new Promise((r) => setTimeout(r, 300));
    // Nothing runs wider than the window, so that a phone never scrolls
    // sideways.
    const { result: wide } = await to("Runtime.evaluate", { expression: "document.documentElement.scrollWidth" });
    assert.ok(wide.value <= width, `${path} is ${wide.value} px wide in a window of ${width}`);
    // The window as tall as the page, so that what sits at the window's foot,
    // such as the phone's bottom bar, is drawn at the page's foot, as it is
    // when the owner has scrolled there.
    const { cssContentSize: all } = await to("Page.getLayoutMetrics");
    await to("Emulation.setDeviceMetricsOverride", {
      width,
      height: whole ? Math.ceil(all.height) : height,
      deviceScaleFactor: 1,
      mobile: width < 500,
    });
    const { cssContentSize: size } = await to("Page.getLayoutMetrics");
    const { data } = await to("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height: whole ? Math.ceil(size.height) : height, scale: 1 },
    });
    return Buffer.from(data, "base64");
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
}

// What a browser that kept two saved views of the Servers area would hold.
const SAVED = JSON.stringify([
  { name: "Busiest", query: "?sort=cpu&desc=1" },
  { name: "By name", query: "?sort=name" },
]);
const KEEP_VIEWS = `localStorage.setItem("overlook.views.servers", ${JSON.stringify(SAVED)});`;

// Every request the page made to the server, to see that none carries what the browser kept.
const asked = [];

// What a browser that last looked a day and two hours ago, and pinned three
// apps, would hold.
const KEEP_LOOKED = `localStorage.setItem("overlook.looked", ${JSON.stringify(JSON.stringify({ from: NOW - 26 * 3600e3, seen: NOW - 26 * 3600e3 }))});
localStorage.setItem("overlook.pinned", ${JSON.stringify(JSON.stringify(["Photos", "Films", "Home"]))});`;

const skip = browser ? false : "no Chromium found: set OVERLOOK_BROWSER to one";

// One test: the page at path in the window's size and the theme, compared
// with the image recorded under name, or recorded as it, on purpose.
function looksAsRecorded(name, path, size, theme, whole, before = "") {
  test(`${name} looks as recorded`, { skip }, async () => {
    const png = await shoot(path, size, theme, whole, before);
    const file = join(RECORDED, `${name}.png`);
    if (RECORD) {
      mkdirSync(RECORDED, { recursive: true });
      writeFileSync(file, png);
      return;
    }
    const hint = "after a change to the look, record the images again with `make shots`";
    assert.ok(existsSync(file), `${name} has no recorded image: ${hint}`);
    const n = differing(decode(readFileSync(file)), decode(png));
    if (n !== 0) {
      mkdirSync(ACTUAL, { recursive: true });
      writeFileSync(join(ACTUAL, `${name}.png`), png);
    }
    assert.notEqual(n, null, `${name} is another size than recorded (now in _shots/): ${hint}`);
    assert.equal(n, 0, `${name} differs from the recorded image in ${n} pixels (now in _shots/): ${hint}`);
  });
}

for (const [lab, home] of Object.entries(HOMELABS)) {
  for (const [page, leaf] of Object.entries(PAGES)) {
    for (const [width, size] of Object.entries(WIDTHS)) {
      for (const theme of THEMES) {
        const name = [lab, page, width, theme].filter(Boolean).join("-");
        looksAsRecorded(name, `${home}${leaf}`, size, theme, true);
      }
    }
  }
}

// The Servers page with two saved views, one of them in force.
for (const [width, size] of Object.entries(WIDTHS)) {
  for (const theme of THEMES) {
    const name = ["demo", "servers", "views", width, theme].join("-");
    test(`${name} looks as recorded`, { skip }, async () => {
      const png = await shoot("/servers?sort=cpu&desc=1", size, theme, true, KEEP_VIEWS);
      const file = join(RECORDED, `${name}.png`);
      if (RECORD) {
        mkdirSync(RECORDED, { recursive: true });
        writeFileSync(file, png);
        return;
      }
      assert.ok(existsSync(file), `${name} has no recorded image: record the images again with \`make shots\``);
      assert.equal(differing(decode(readFileSync(file)), decode(png)), 0, `${name} differs from the recorded image`);
    });
  }
}

// The overview of a browser that looked before and pinned three apps.
for (const [width, size] of Object.entries(WIDTHS)) {
  for (const theme of THEMES)
    looksAsRecorded(["demo", "kept", width, theme].join("-"), "/", size, theme, true, KEEP_LOOKED);
}

test("an app is pinned, kept across a reload, and nothing kept is sent to the server", { skip }, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  const drawn = async () => {
    for (let i = 0; i < 200; i++) {
      if (await run(`!!document.querySelector("#apps [data-pin]")`)) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.fail("the apps never drew");
  };
  const url = `http://127.0.0.1:${server.address().port}/`;
  try {
    await to("Page.enable");
    await to("Page.navigate", { url });
    await cdp.event("Page.loadEventFired", sessionId);
    await run(`localStorage.clear()`);
    await to("Page.reload");
    await cdp.event("Page.loadEventFired", sessionId);
    await drawn();
    // With no earlier visit, nothing is said to have changed.
    assert.ok(
      await run(
        `document.querySelector("#since .empty") !== null && document.querySelectorAll("#since li").length === 1`,
      ),
    );
    assert.equal(await run(`document.getElementById("pinned-block").hidden`), true);
    await run(`document.querySelector('#apps [data-pin="Photos"]').click()`);
    assert.equal(await run(`document.getElementById("pinned-block").hidden`), false);
    assert.equal(await run(`document.querySelector("#pinned .title").textContent`), "Photos");
    await to("Page.reload");
    await cdp.event("Page.loadEventFired", sessionId);
    await drawn();
    assert.equal(await run(`document.querySelector("#pinned .title")?.textContent`), "Photos");
    await run(`document.querySelector('#apps [data-pin="Photos"]').click()`);
    assert.equal(await run(`document.getElementById("pinned-block").hidden`), true);
    // The page only reads: no request is anything but a GET, or names what the browser kept.
    assert.ok(
      asked.every((r) => r.startsWith("GET ")),
      asked.join("\n"),
    );
    assert.ok(!asked.some((r) => /looked|pinned/.test(r)), asked.join("\n"));
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("a saved view survives a reload, and is deleted when asked", { skip }, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => {
    const { result } = await to("Runtime.evaluate", { expression, awaitPromise: true });
    return result.value;
  };
  const drawn = async () => {
    for (let i = 0; i < 200; i++) {
      if (await run(`!!document.querySelector("#hosts-body tr")`)) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.fail("the hosts never drew");
  };
  try {
    await to("Page.enable");
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/servers?sort=up` });
    await cdp.event("Page.loadEventFired", sessionId);
    await run(`localStorage.clear()`);
    await to("Page.reload");
    await cdp.event("Page.loadEventFired", sessionId);
    await drawn();
    await run(`document.querySelector("[data-view-save]").click()`);
    await run(`document.querySelector("[data-view-name]").value = "Mine"`);
    await run(`document.querySelector("[data-view-form]").requestSubmit()`);
    assert.equal(await run(`document.querySelector("[data-view='Mine']")?.getAttribute("aria-pressed")`), "true");

    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/servers` });
    await cdp.event("Page.loadEventFired", sessionId);
    await drawn();
    assert.equal(await run(`document.querySelector("[data-view='Mine']")?.getAttribute("aria-pressed")`), "false");
    await run(`document.querySelector("[data-view='Mine']").click()`);
    assert.match(await run(`location.search`), /sort=up/);

    // Asked first; keeping it leaves it, deleting removes it.
    await run(`document.querySelector("[data-view-delete='Mine']").click()`);
    await run(`document.querySelector("[data-view-keep]").click()`);
    assert.ok(await run(`!!document.querySelector("[data-view='Mine']")`));
    await run(`document.querySelector("[data-view-delete='Mine']").click()`);
    await run(`document.querySelector("[data-view-drop-do]").click()`);
    assert.ok(!(await run(`!!document.querySelector("[data-view='Mine']")`)));
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/servers` });
    await cdp.event("Page.loadEventFired", sessionId);
    await drawn();
    assert.ok(!(await run(`!!document.querySelector("[data-view='Mine']")`)));
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});
test("a host's close-up opens with Return, follows j and k, and closes with Escape", { skip }, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  const press = async (key) => {
    const code = key.length === 1 ? { key, text: key } : { key, windowsVirtualKeyCode: { Enter: 13, Escape: 27 }[key] };
    await to("Input.dispatchKeyEvent", { type: code.text ? "keyDown" : "rawKeyDown", ...code });
    await to("Input.dispatchKeyEvent", { type: "keyUp", key });
    await new Promise((r) => setTimeout(r, 150));
  };
  const open = () => run(`location.hash`);
  try {
    await to("Page.enable");
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/servers` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; !(await run(`!!document.querySelector("#hosts tbody tr")`)); i++) {
      assert.ok(i < 200, "the hosts never drew");
      await new Promise((r) => setTimeout(r, 50));
    }
    await run(`document.querySelector("#hosts tbody tr").focus()`);
    await press("Enter");
    const first = await open();
    assert.match(first, /^#host\//);
    assert.equal(await run(`document.getElementById("closeup").hidden`), false);
    await press("j");
    const second = await open();
    assert.match(second, /^#host\//);
    assert.notEqual(second, first);
    await press("k");
    assert.equal(await open(), first);
    await press("Escape");
    assert.equal(await open(), "");
    assert.equal(await run(`document.getElementById("closeup").hidden`), true);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("an app's close-up opens from its row and says its state", { skip }, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  try {
    await to("Page.enable");
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/apps` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; !(await run(`!!document.querySelector("#hosts tbody tr")`)); i++) {
      assert.ok(i < 200, "the apps never drew");
      await new Promise((r) => setTimeout(r, 50));
    }
    // The worst app comes first, and its row opens its close-up.
    await run(`document.querySelector("#hosts tbody tr a.name").click()`);
    assert.match(await run(`location.hash`), /^#app\//);
    assert.equal(await run(`document.getElementById("closeup").hidden`), false);
    assert.match(await run(`document.querySelector("#closeup .facts").textContent`), /Failing/);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("the Network's tabs show a list each, and a client's close-up opens with Return and closes with Escape", {
  skip,
}, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  const press = async (key) => {
    const code = { key, windowsVirtualKeyCode: { Enter: 13, Escape: 27 }[key] };
    await to("Input.dispatchKeyEvent", { type: "rawKeyDown", ...code });
    await to("Input.dispatchKeyEvent", { type: "keyUp", key });
    await new Promise((r) => setTimeout(r, 150));
  };
  const rows = () => run(`document.querySelectorAll("#hosts tbody tr").length`);
  try {
    await to("Page.enable");
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/network` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; !(await rows()); i++) {
      assert.ok(i < 200, "the list never drew");
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.equal(await rows(), 40, "the clients first");
    await run(`document.querySelector('[data-kind="segment"]').click()`);
    assert.equal(await rows(), 3);
    assert.equal(await run(`location.search`), "?list=segment");
    await run(`document.querySelector('[data-kind="client"]').click()`);
    await run(`document.querySelector("#hosts tbody tr").focus()`);
    await press("Enter");
    assert.match(await run(`location.hash`), /^#client\/UniFi\//);
    assert.equal(await run(`document.getElementById("closeup").hidden`), false);
    assert.match(await run(`document.querySelector("#closeup .tied").textContent`), /Wi-Fi|Port/);
    await press("Escape");
    assert.equal(await run(`location.hash`), "");
    assert.equal(await run(`document.getElementById("closeup").hidden`), true);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

for (const [name, path] of Object.entries(CLOSEUPS)) {
  for (const [width, size] of Object.entries(WIDTHS)) {
    for (const theme of THEMES) looksAsRecorded(`${name}-${width}-${theme}`, `/${path}`, size, theme, false);
  }
}

if (!browser) console.log("shots: no Chromium found, so the page's look is not checked; set OVERLOOK_BROWSER to one");
