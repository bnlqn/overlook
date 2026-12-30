// The page, visited: the overview and each area's page, and the close-ups, of
// the demo's three homelabs at desktop and phone width, light and dark, in a
// headless Chromium already on the machine. Each visit checks that the page
// is no wider than its window, that no request failed (the fonts and the
// logos too), that nothing was logged as an error or thrown, and that the page
// drew its heading and its place in the navigation, that the screen shows the
// pieces screens.js declares of it, in their order, and that it keeps the
// design's rules on ember, the tokens, Mono and icons (look.js). Each also leaves its
// screenshot in _shots/, to look at; nothing is compared with an earlier
// picture. With no browser it says so and skips.
//
// The browser is driven over its DevTools protocol with Node's own WebSocket
// and fetch, so it adds no dependency (ADR 0003, ADR 0007).

import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { availableParallelism, tmpdir } from "node:os";
import { delimiter, extname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { inspect, LATER, PROBLEMS } from "./look.js";
import { TimedOut, visitWithOneRetry } from "./retry.js";
import { SCREENS } from "./screens.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
// Every visit's screenshot, left for a person, or a pull request, to look at.
const SHOTS = join(ROOT, "_shots");

const HOMELABS = { demo: "/", small: "/small/", large: "/large/" };
// The overview, the Chores screen, each area's page, the checks and the timeline, which every homelab has.
const PAGES = {
  "": "",
  chores: "chores",
  servers: "servers",
  network: "network",
  storage: "storage",
  apps: "apps",
  security: "security",
  checks: "checks",
  timeline: "timeline",
  // The people the owner named, with none to show in the small homelab, and
  // the ties the owner confirms.
  people: "people",
  "settings-ties": "settings/ties",
  // Sources, and the parts of Settings that are read.
  sources: "sources",
  settings: "settings",
  "settings-gaps": "settings/gaps",
  "settings-lookups": "settings/lookups",
  "settings-controls": "settings/controls",
  "settings-access": "settings/access",
  "settings-record": "settings/record",
  "settings-about": "settings/about",
  // Each area's lists are pages beneath it, two folders deep from the root in the
  // address, so that their sidebar, fonts and logos are found by going up.
  "servers-hosts": "servers/hosts",
  "servers-guests": "servers/guests",
  "servers-stacks": "servers/stacks",
  "network-map": "network/map",
  "network-ports": "network/ports",
  "network-clients": "network/clients",
  "network-devices": "network/devices",
  "network-wifi": "network/wifi",
  "network-segments": "network/segments",
  "network-dns": "network/dns",
  "storage-stores": "storage/stores",
  "storage-backups": "storage/backups",
  "storage-runs": "storage/runs",
  "storage-sync": "storage/sync",
  "security-certificates": "security/certificates",
  "security-ways-in": "security/ways-in",
  "checks-unwatched": "checks/unwatched",
  "checks-findings": "checks/findings",
};
const WIDTHS = { desktop: [1280, 800], phone: [390, 844] };
const THEMES = ["light", "dark"];
// A host's, guest's, stack's, resolver's, route's or thing's close-up, over its area's list, and the
// Network's other lists, of the homelabs that read them: a host's, a resolver's, a route's, a wireless client's with its Wi-Fi
// and a wired one's with its port, a Wi-Fi network's and a segment's with the
// clients on them, a device list, and an app's, of two with a failing one. A
// close-up is a panel over the window, so it is shot as the window shows it.
const CLOSEUPS = {
  // A problem's and a failing check's, over the overview; the large homelab's watches a host.
  "demo-problem": "#problem/Gatus/network_standby-dns",
  "demo-check": "#check/Gatus/apps_films",
  "large-problem": "large/#problem/Gatus/servers_damson",
  "demo-host": "servers#host/Proxmox/pve",
  "large-host": "large/servers#host/Cluster/alder",
  "demo-guest": "servers#guest/Docker/bazarr",
  "large-guest": "large/servers/guests#guest/Cluster/101",
  "demo-stack": "servers/stacks#stack/Docker/media",
  "large-stack": "large/servers/stacks#stack/Docker/tools",
  "demo-client": "network#client/UniFi/00:00:5e:00:53:52",
  "demo-wired": "network#client/UniFi/00:00:5e:00:53:43",
  "demo-wifi": "network#wifi/UniFi/Home",
  "demo-segment": "network#segment/UniFi/IoT",
  "demo-switch": "network/map#device/UniFi/00:00:5e:00:53:24",
  // A client first seen two days ago, the clients new this week, and a client
  // in a homelab whose folder Overlook can't write in, so with no memory.
  "demo-new-client": "network#client/UniFi/00:00:5e:00:53:55",
  "nomemory-client": "nomemory/network#client/UniFi/00:00:5e:00:53:55",
  // Its Gaps, with the memory's, and About's note on the memory, which leads there.
  "nomemory-settings-gaps": "nomemory/settings/gaps",
  "nomemory-settings-about": "nomemory/settings/about",
  // A config that lacks nothing: Settings opens on its parts, and Gaps says there are none.
  "nogaps-settings": "nogaps/settings",
  "nogaps-settings-gaps": "nogaps/settings/gaps",
  // A client and a resolver with lookups on (the demo's own) and with them off, which shows no lookup at all.
  "nolookups-client": "nolookups/network#client/UniFi/00:00:5e:00:53:52",
  "nolookups-resolver": "nolookups/network#resolver/AdGuard%20Home/Primary%20DNS",
  "demo-lookups-resolver": "network#resolver/AdGuard%20Home/Primary%20DNS",
  "demo-devices": "network/devices",
  "large-resolver": "large/network#resolver/Pi-hole/Secondary%20DNS",
  "demo-route": "security#route/Nginx%20Proxy%20Manager/photos.example.com",
  "large-route": "large/security#route/Nginx%20Proxy%20Manager/books.example.com",
  // Storage's: a store, the unwell one of the large homelab, a backup, a backup run and a sync folder.
  // Security's: a certificate, and the large homelab's expired one.
  "demo-certificate": "security#certificate/Traefik/nas.example.com",
  "large-certificate": "large/security#certificate/Nginx%20Proxy%20Manager/Old%20VPN",
  "demo-store": "storage#store/Proxmox/tank",
  "large-store": "large/storage#store/Vault/tank",
  // A store's room by the hour from the memory: 30 days of it, and a week, which says when its history began.
  "demo-store-week": "storage#store/Proxmox/rpool",
  "demo-backup": "storage#backup/Backup%20Server/backups%2Fvm%2F100",
  "demo-run": "storage#backuprun/Backup%20Server/UPID:last:1A2B01:vzdump::root%40pam:",
  "demo-folder": "storage#folder/Syncthing/Documents",
  "demo-app": "apps#app/Films",
  // What the owner says of things: a client named and given to a person, a guest watched by a failing check
  // and the same machine as a host, and a person's close-up.
  "demo-named": "network#client/UniFi/00:00:5e:00:53:53",
  "demo-watched": "servers#guest/Proxmox/110",
  "demo-person": "people#person/Kim",
  "large-person": "large/people#person/Alex",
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
  const listeners = new Map();
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) {
      const asked = waiting.get(m.id);
      waiting.delete(m.id);
      // One answered after its minute has nobody waiting for it.
      if (m.error) asked?.reject(new Error(m.error.message));
      else asked?.resolve(m.result);
    } else {
      events.push(m);
      listeners.get(m.sessionId)?.(m);
    }
  };
  // A browser that went away answers nothing more, so nothing waits for it.
  socket.onclose = () => {
    for (const { reject } of waiting.values()) reject(new Error("the browser closed its DevTools"));
    waiting.clear();
  };
  return {
    send: (method, params = {}, sessionId) =>
      new Promise((resolve, reject) => {
        const mine = ++id;
        // A minute: a tab that answers nothing fails its visit by name, and never holds up the run.
        const late = setTimeout(() => {
          waiting.delete(mine);
          reject(new TimedOut(`no answer to ${method}`));
        }, 60e3);
        const done = (end) => (said) => {
          clearTimeout(late);
          end(said);
        };
        waiting.set(mine, { resolve: done(resolve), reject: done(reject) });
        socket.send(JSON.stringify({ id: mine, method, params, sessionId }));
      }),
    // Waits for an event, among those that came already too.
    event: async (name, sessionId) => {
      // A minute: a busy machine can leave a tab waiting for its load event.
      for (let i = 0; i < 2400; i++) {
        const at = events.findIndex((e) => e.method === name && e.sessionId === sessionId);
        if (at >= 0) return events.splice(at, 1)[0].params;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new TimedOut(`no ${name}`);
    },
    // Calls fn with each event of the session that comes from now on.
    listen: (sessionId, fn) => listeners.set(sessionId, fn),
    close: () => socket.close(),
  };
}

// ── The controls' frame ─────────────────────────────────────────────────
// The demo has no server, so the page is shown what the server would say of a
// Docker source that grants restart, which has its real words. Stop and pause
// are not Docker's: they stand in to show a stopping and a gentle control, and
// their words belong to this test and to no real source.
const CONTROL_WORDS = {
  "docker.control.stop.pill": "Stop",
  "docker.control.stop.signin": "Sign in to stop",
  "docker.control.stop.title": "Stop {name}?",
  "docker.control.stop.about": "Docker stops the container. It stays stopped until someone starts it again.",
  "docker.control.stop.verb": "Stop {name}",
  "docker.control.stop.running": "Stopping {name}…",
  "docker.control.pause.pill": "Pause",
  "docker.control.pause.signin": "Sign in to pause",
  "docker.control.pause.title": "Pause {name}?",
  "docker.control.pause.about": "Docker pauses the container.",
  "docker.control.pause.verb": "Pause {name}",
  "docker.control.pause.running": "Pausing {name}…",
};
const OFFERS = [
  { source: "Docker", adapter: "docker", id: "restart", level: "disruptive", kind: "guest" },
  { source: "Docker", adapter: "docker", id: "stop", level: "stopping", kind: "guest" },
  { source: "Docker", adapter: "docker", id: "pause", level: "gentle", kind: "guest" },
  // What UniFi grants of a client, and what a resolver grants of its blocking.
  { source: "UniFi", adapter: "unifi", id: "block", level: "stopping", kind: "client", undo: "unblock" },
  { source: "UniFi", adapter: "unifi", id: "unblock", level: "gentle", kind: "client" },
  { source: "UniFi", adapter: "unifi", id: "reconnect", level: "disruptive", kind: "client" },
  { source: "Primary DNS", adapter: "adguard", id: "pause", level: "gentle", kind: "resolver", undo: "resume" },
  { source: "Primary DNS", adapter: "adguard", id: "resume", level: "gentle", kind: "resolver" },
  // The demo's Seerr offers its one control on the requests waiting as chores.
  { source: "Seerr", adapter: "seerr", id: "approve", level: "gentle", kind: "request" },
];
const SIGNED = { password: true, signed: true, token: "t", offers: OFFERS };
const APPROVING = {
  ...SIGNED,
  running: [
    {
      id: 2,
      source: "Seerr",
      adapter: "seerr",
      control: "approve",
      thing: "11",
      name: "The General (1926)",
      since: new Date(NOW - 1e3).toISOString(),
      timeout: 30e9,
    },
  ],
};
// Leaves only the requests waiting on the screen, so that the shot shows their controls and not the
// long list above them: the rest of the demo's chores are the same rows as before.
const TO_REQUEST = `document.querySelectorAll(".chore:not([data-kind])").forEach((r) => r.remove());
  document.querySelectorAll(".lst, .more").forEach((l) => { if (!l.querySelector(".chore")) l.remove(); });
  document.querySelectorAll("details.more").forEach((d) => d.setAttribute("open", ""));`;
// Proxmox VE's own two, with their real words: start, gentle with an Undo, and
// shutting down, which asks for the name typed.
const PVE = {
  ...SIGNED,
  offers: [
    ...OFFERS,
    { source: "Proxmox", adapter: "proxmox", id: "start", level: "gentle", kind: "guest", undo: "shutdown" },
    { source: "Proxmox", adapter: "proxmox", id: "shutdown", level: "stopping", kind: "guest", undo: "start" },
  ],
};
const NOPASSWORD = { ...SIGNED, password: false, signed: false, token: "" };
const RUNNING = {
  ...SIGNED,
  running: [
    {
      id: 1,
      source: "Docker",
      adapter: "docker",
      control: "restart",
      thing: "bazarr",
      name: "bazarr",
      since: new Date(NOW - 14e3).toISOString(),
      timeout: 30e9,
    },
  ],
};
// What the owner does with the page: gives it words and state, then acts.
const controlsAct = (state, then = "") => `(async () => {
  const text = await import("/js/text.js");
  const controls = await import("/js/controls.js");
  const en = await (await fetch("/i18n/en.json")).json();
  text.setWords({ ...en, ...${JSON.stringify(CONTROL_WORDS)} });
  controls.use(${JSON.stringify(state)});
  ${then}
})()`;

// ── The test ────────────────────────────────────────────────────────────

const browser = findBrowser();
let site;
let server;
let chrome;
let cdp;
let scratch;
// Overlook itself with no config, serving its setup page, which the static
// demo can't: the page asks the server for what each adapter wants. The code
// is the one in its log.
let setupAt;
let setupCode;
let setupServer;

before(async () => {
  if (!browser) return;
  rmSync(SHOTS, { recursive: true, force: true });
  mkdirSync(SHOTS, { recursive: true });
  scratch = mkdtempSync(join(tmpdir(), "overlook-shots-"));
  site = join(scratch, "site");
  execFileSync("go", ["run", "./demo", "-out", site], { cwd: ROOT, stdio: "inherit" });
  // The demo again as a homelab with no folder to write in: its snapshot says
  // why there is no memory, and none of its clients has what a memory gives.
  // (Copied aside first, since a folder can't be copied into itself.)
  cpSync(site, join(scratch, "bare"), { recursive: true, filter: (from) => !/\/(small|large)$/.test(from) });
  cpSync(join(scratch, "bare"), join(site, "nomemory"), { recursive: true });
  // The page as the server gives it, with no mark of the demo on it, over the
  // same snapshot, at the address the server answers with it.
  cpSync(join(scratch, "bare"), join(site, "real"), { recursive: true });
  const real = join(site, "real", "index.html");
  writeFileSync(real, readFileSync(real, "utf8").replace("<html data-demo ", "<html "));
  cpSync(join(site, "snapshot.json"), join(site, "real", "snapshot.html"));
  // The demo again with the record's lines among its events, as Overlook gives
  // them once a control has been taken, so that the Timeline's Controls can be
  // looked at: one done, one that didn't show, one refused, one still asked for.
  cpSync(join(scratch, "bare"), join(site, "controls"), { recursive: true });
  const taken = JSON.parse(readFileSync(join(site, "snapshot.json"), "utf8"));
  const line = (hours, key, args = {}) => ({
    at: new Date(Date.parse(taken.at) - hours * 3600e3).toISOString(),
    area: "servers",
    source: "Docker",
    icon: "bolt",
    text: { key, args: { name: "jellyfin", ...args } },
    control: true,
    who: "owner",
  });
  taken.events.unshift(
    line(0.2, "control.asked"),
    line(1, "control.failed.unseen"),
    line(3, "control.refused.not_offered"),
    line(5, "control.event.done"),
  );
  writeFileSync(join(site, "controls", "snapshot.json"), JSON.stringify(taken));
  const bare = JSON.parse(readFileSync(join(site, "snapshot.json"), "utf8"));
  bare.memory = { kept: false, why: { key: "memory.why.folder", args: { path: "/etc/overlook" } } };
  for (const s of bare.sections) for (const r of s.rows) if (r.thing) delete r.thing.seen;
  writeFileSync(join(site, "nomemory", "snapshot.json"), JSON.stringify(bare));
  // The demo with lookups off, as the server gives it: no flag and no client with a lookup.
  cpSync(join(scratch, "bare"), join(site, "nolookups"), { recursive: true });
  const quiet = JSON.parse(readFileSync(join(scratch, "bare", "snapshot.json"), "utf8"));
  delete quiet.lookups;
  for (const s of quiet.sections) for (const r of s.rows) if (r.thing) delete r.thing.lookups;
  writeFileSync(join(site, "nolookups", "snapshot.json"), JSON.stringify(quiet));
  const quietSettings = JSON.parse(readFileSync(join(scratch, "bare", "settings.json"), "utf8"));
  quietSettings.lookups = false;
  writeFileSync(join(site, "nolookups", "settings.json"), JSON.stringify(quietSettings));
  cpSync(join(scratch, "bare"), join(site, "nogaps"), { recursive: true });
  writeFileSync(
    join(site, "nogaps", "settings.json"),
    JSON.stringify({ ...quietSettings, password: true, mcp: true, gaps: [] }),
  );
  // The settings of the homelab with no folder: no memory, and its gap before the MCP's, as the server orders them.
  const unkept = JSON.parse(readFileSync(join(scratch, "bare", "settings.json"), "utf8"));
  unkept.memory = { kept: false, clients: 90, readings: 30 };
  unkept.record = [];
  unkept.gaps.splice(-1, 0, {
    kind: "memory",
    say: { key: "gaps.memory" },
    how: { key: "gaps.memory_how", args: { path: "/etc/overlook" } },
    lines: "memory:\n  path: /etc/overlook\n",
  });
  writeFileSync(join(site, "nomemory", "settings.json"), JSON.stringify(unkept));

  const binary = join(scratch, "overlook");
  execFileSync("go", ["build", "-o", binary, "./cmd/overlook"], { cwd: ROOT, stdio: "inherit" });
  const free = createServer();
  await new Promise((resolve) => free.listen(0, "127.0.0.1", resolve));
  const port = free.address().port;
  await new Promise((resolve) => free.close(resolve));
  setupAt = `http://127.0.0.1:${port}`;
  setupServer = spawn(binary, ["-config", join(scratch, "none", "overlook.yaml"), "-listen", `127.0.0.1:${port}`], {
    stdio: ["ignore", "ignore", "pipe"],
  });
  let log = "";
  setupServer.stderr.on("data", (d) => {
    log += d;
    setupCode ??= /code=(\S+)\s/.exec(log)?.[1];
  });
  for (let i = 0; ; i++) {
    assert.ok(i < 200, "the setup page never came up");
    if (
      setupCode &&
      (await fetch(`${setupAt}/setup`).then(
        (r) => r.ok,
        () => false,
      ))
    )
      break;
    await new Promise((r) => setTimeout(r, 50));
  }

  // The demo's own server is for looking; this one is on a port of its own,
  // and serves the pages as a static host such as Pages does: /servers is the
  // folder servers/, and /checks/unwatched is checks/unwatched.html.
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
    // What a Gatus would answer, for setup to try: one check, passing.
    if (path === "/api/v1/endpoints/statuses") {
      const results = [{ success: true, duration: 42e6, timestamp: new Date(NOW).toISOString() }];
      return res.end(JSON.stringify([{ name: "Photos", group: "apps", key: "apps_photos", results }]));
    }
    // A folder's address with no slash is sent to the one with, as Pages does,
    // and takes the name before a .html of it does.
    if (!path.endsWith("/") && !extname(path) && existsSync(join(site, path, "index.html"))) {
      res.writeHead(301, { location: `${path}/` }).end();
      return;
    }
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
  setupServer?.kill();
  server?.close();
  if (scratch) rmSync(scratch, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

// Every request the page made to the server, to see that none carries what the browser kept.
const asked = [];

// What a browser that last looked a day and two hours ago, and pinned three
// apps, would hold.
const KEEP_LOOKED = `localStorage.setItem("overlook.looked", ${JSON.stringify(JSON.stringify({ from: NOW - 26 * 3600e3, seen: NOW - 26 * 3600e3 }))});
localStorage.setItem("overlook.pinned", ${JSON.stringify(JSON.stringify(["Photos", "Films", "Home"]))});`;

const skip = browser ? false : "no Chromium found: set OVERLOOK_BROWSER to one";

// What went wrong in a visit, from the browser's events: a request that
// failed or was answered with an error, an error logged, an exception thrown.
// A canceled request is the page's own doing, and not a failure.
function trouble(m) {
  const p = m.params;
  switch (m.method) {
    case "Network.loadingFailed":
      return p.canceled ? null : `request failed: ${p.errorText} (${p.requestId})`;
    case "Network.responseReceived":
      return p.response.status >= 400 ? `${p.response.status} for ${p.response.url}` : null;
    case "Runtime.exceptionThrown":
      return `uncaught: ${p.exceptionDetails.exception?.description ?? p.exceptionDetails.text}`;
    case "Runtime.consoleAPICalled":
      return p.type === "error" ? `console.error: ${p.args.map((a) => a.value ?? a.description).join(" ")}` : null;
    case "Log.entryAdded":
      return p.entry.level === "error" ? `logged: ${p.entry.text} ${p.entry.url ?? ""}` : null;
    default:
      return null;
  }
}

// The screens declared of a visit, by its name.
const screensOf = (name) =>
  Object.entries(SCREENS)
    .filter(([, screen]) => screen.visits.test(name))
    .map(([screen, { shows, without }]) => ({ name: screen, shows, without }));

// inspect(), as the browser runs it over the screens given.
const inspecting = (screens) => `(${inspect})(${JSON.stringify({ screens, problems: PROBLEMS, later: LATER })})`;

// The visits looked at, and the lines of LATER they needed.
let inspected = 0;
const needed = new Set();

// One visit to the page at path, in the width and the theme: the screenshot
// goes to _shots/ under name, and whatever is wrong with the page fails it.
async function visit(name, path, [width, height], theme, whole = true, before = "", act = "", scale = 1) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const troubles = [];
  cdp.listen(sessionId, (m) => {
    const t = trouble(m);
    if (t) troubles.push(t);
  });
  try {
    await Promise.all([to("Page.enable"), to("Network.enable"), to("Runtime.enable"), to("Log.enable")]);
    await to("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    // A phone is pressed with a finger, and so is a tablet, which shows the rail, so their targets are a finger's.
    if (width < 500 || name.startsWith("rail-")) await to("Emulation.setTouchEmulationEnabled", { enabled: true });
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
    await to("Page.navigate", {
      url: path.startsWith("http") ? path : `http://127.0.0.1:${server.address().port}${path}`,
    });
    await cdp.event("Page.loadEventFired", sessionId);
    // Drawn once the words, the fonts, the images and the snapshot are in, the
    // heading and the navigation's entry for the page are there, and the first
    // moments' motion is over. A page that never gets there fails by what is
    // missing.
    const probe = `document.fonts.ready.then(() => ({
      drawn: ${name.startsWith("waiting-")} ? !!document.querySelector(".wait-on")?.textContent : !document.documentElement.classList.contains("boot") && !document.body.classList.contains("loading"),
      images: [...document.images].every((img) => img.complete && img.naturalWidth > 0),
      heading: (document.querySelector("h1")?.textContent ?? "").trim() !== "",
      nav: ${path === "/signin" || path.startsWith("http")} || document.querySelector('.nav[aria-current="page"]') !== null,
      opened: !!document.querySelector("#closeup:not([hidden]) h2"),
      wide: document.documentElement.scrollWidth,
    }))`;
    const look = async () =>
      (await to("Runtime.evaluate", { expression: probe, awaitPromise: true, returnByValue: true })).result.value;
    let seen = await look();
    for (let i = 0; !(seen.drawn && seen.images && seen.heading && seen.nav); i++) {
      if (i >= 400)
        throw new TimedOut(`${name} (${path}) never finished drawing: ${JSON.stringify(seen)}; ${troubles.join("; ")}`);
      await new Promise((r) => setTimeout(r, 50));
      seen = await look();
    }
    await new Promise((r) => setTimeout(r, 300));
    // What the owner does before the page is looked at, such as opening the palette.
    if (act) {
      await to("Runtime.evaluate", { expression: typeof act === "function" ? act() : act, awaitPromise: true });
      await new Promise((r) => setTimeout(r, 300));
    }
    seen = await look();
    // The window as tall as the page, so that what sits at the window's foot,
    // such as the phone's bottom bar, is drawn at the page's foot, as it is
    // when the owner has scrolled there.
    const { cssContentSize: all } = await to("Page.getLayoutMetrics");
    const tall = whole ? Math.ceil(all.height) : height;
    await to("Emulation.setDeviceMetricsOverride", {
      width,
      height: tall,
      deviceScaleFactor: scale,
      mobile: width < 500,
    });
    const { data } = await to("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height: tall, scale: 1 },
    });
    writeFileSync(join(SHOTS, `${name}.png`), Buffer.from(data, "base64"));
    const why = `${name} (${path})`;
    assert.deepEqual(troubles, [], `${why} went wrong`);
    // An address that names nothing opens nothing, and a shot of nothing says nothing.
    if (path.includes("#")) assert.ok(seen.opened, `${why} opened no close-up`);
    const { result, exceptionDetails } = await to("Runtime.evaluate", {
      expression: inspecting(screensOf(name)),
      returnByValue: true,
    });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description);
    assert.deepEqual(result.value.wrong, [], `${why} is not drawn as the design has it`);
    for (const i of result.value.later) needed.add(i);
    inspected++;
    // Nothing runs wider than the window, so that a phone never scrolls sideways.
    assert.ok(seen.wide <= width, `${why} is ${seen.wide} px wide in a window of ${width}`);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
}

// What is visited: each page of each homelab, the guests with a fixed
// view set, the overview of a browser that looked before, and the close-ups.
const list = [];
for (const [lab, home] of Object.entries(HOMELABS)) {
  for (const [page, leaf] of Object.entries(PAGES)) {
    for (const [width, size] of Object.entries(WIDTHS)) {
      for (const theme of THEMES) {
        list.push([[lab, page, width, theme].filter(Boolean).join("-"), `${home}${leaf}`, size, theme, true]);
      }
    }
  }
}
for (const [width, size] of Object.entries(WIDTHS)) {
  for (const theme of THEMES) {
    const views = ["demo", "guests", "views", width, theme].join("-");
    list.push([views, "/servers/guests?view=not_running", size, theme, true]);
    // The clients first seen this week, each with the new icon after its name.
    list.push([["demo", "clients", "new", width, theme].join("-"), "/network/clients?view=new", size, theme, true]);
    list.push([["demo", "kept", width, theme].join("-"), "/", size, theme, true, KEEP_LOOKED]);
  }
}
// The sign-in page has no sidebar, so it has no place in it to find.
for (const [width, size] of Object.entries(WIDTHS)) {
  for (const theme of THEMES) {
    list.push([`signin-${width}-${theme}`, "/signin", size, theme, true]);
    // A password the server refuses, which is played here.
    list.push([
      `signin-refused-${width}-${theme}`,
      "/signin",
      size,
      theme,
      true,
      "",
      `globalThis.fetch = async () => new Response("", { status: 401 });
       const form = document.getElementById("signin-form");
       form.elements.password.value = "wrong"; form.requestSubmit();`,
    ]);
  }
}
// The palette open, with its key hints, over the overview and a list; the
// setup page; the rail the sidebar folds to at 900 px; and the phone's bottom
// bar at three times the size, to judge its icons by.
const PALETTE = `document.querySelector("[data-palette]").click()`;
const click = (selector) => `document.querySelector(${JSON.stringify(selector)}).click()`;
const keyed = (key, on) =>
  `${on}.dispatchEvent(new KeyboardEvent("keydown", { key: ${JSON.stringify(key)}, bubbles: true, cancelable: true }))`;
// Space held on a name, with its row in view, as the peek goes when the page scrolls.
const PEEK = keyed(" ", `document.querySelector("tbody a.name")`);
// A read that never ends, with one source still waited on.
const SLOW = `{ const ask = globalThis.fetch;
  globalThis.fetch = (url, how) => String(url).endsWith("snapshot.json") ? new Promise(() => {})
    : String(url).endsWith("sources.json") ? Promise.resolve(Response.json({ waiting: ["UniFi"], adapters: [] }))
    : ask(url, how); }`;
// A read the page can't draw, after one it drew: the bar says so and the page
// keeps what it drew. The error it logs is the point, so it is kept from the
// visit's check of the console.
const UNDRAWN = `{ const ask = globalThis.fetch; let reads = 0;
  globalThis.fetch = (url, how) => String(url).endsWith("snapshot.json") && reads++ ? Promise.resolve(Response.json({}))
    : ask(url, how);
  console.error = () => {}; }`;
const REREAD = `(async () => {
  document.dispatchEvent(new Event("overlook:read"));
  for (let i = 0; i < 100 && !document.querySelector("#fresh.missing"); i++) await new Promise((r) => setTimeout(r, 50));
})()`;
// Setup past its first step: the log's code given, then two sources tried, one
// that answers, with its checks, and one where nothing listens.
const tried = () => `(async () => {
  const until = async (done) => { for (let i = 0; i < 100 && !done(); i++) await new Promise((r) => setTimeout(r, 50)); };
  const send = (form, fields) => {
    for (const [name, value] of Object.entries(fields)) form.elements[name].value = value;
    form.requestSubmit();
  };
  send(document.getElementById("code-form"), { code: ${JSON.stringify(setupCode)} });
  await until(() => !document.getElementById("read").hidden);
  for (const [key, fields] of ${JSON.stringify([
    ["gatus", { url: `http://127.0.0.1:${server.address().port}` }],
    ["uptimekuma", { url: "http://127.0.0.1:1", page: "homelab" }],
  ])}) {
    const adapter = document.getElementById("adapter-" + key);
    adapter.open = true;
    send(adapter.querySelector("form"), fields);
    await until(() => adapter.querySelector(".answer .pill"));
  }
})()`;
// The demo with no chore but the requests its sources would let the owner approve.
const REQUESTS = `{ const ask = globalThis.fetch;
  globalThis.fetch = async (url, how) => {
    const answer = await ask(url, how);
    if (!String(url).endsWith("snapshot.json")) return answer;
    const taken = await answer.json();
    return Response.json({ ...taken, updates: [], chores: taken.chores.filter((c) => c.thing) });
  }; }`;
const typed = (words, scope = "") =>
  `${PALETTE}; ${scope ? `document.querySelector('[data-scope="${scope}"]').click();` : ""}
  const q = document.getElementById("palette-q"); q.value = ${JSON.stringify(words)}; q.dispatchEvent(new Event("input"))`;
for (const [width, size] of Object.entries(WIDTHS)) {
  for (const theme of THEMES) {
    list.push([`palette-${width}-${theme}`, "/", size, theme, false, "", PALETTE]);
    list.push([`palette-servers-${width}-${theme}`, "/servers", size, theme, false, "", PALETTE]);
    // An address typed finds the client that holds it and what names it; a
    // name finds things of several kinds; the scope of things alone; and, with
    // a close-up opened first, the recent things before any typing.
    list.push([`palette-address-${width}-${theme}`, "/", size, theme, false, "", typed("198.51.100.70")]);
    list.push([`palette-domain-${width}-${theme}`, "/", size, theme, false, "", typed("cloud.example.com")]);
    list.push([`palette-name-${width}-${theme}`, "/", size, theme, false, "", typed("pve")]);
    list.push([`palette-things-${width}-${theme}`, "/", size, theme, false, "", typed("client:", "things")]);
    list.push([
      `palette-recent-${width}-${theme}`,
      "/network#client/UniFi/00:00:5e:00:53:52",
      size,
      theme,
      false,
      "",
      PALETTE,
    ]);
    // What else opens over the page: a peek, a thing's menu and every key.
    list.push([`peek-${width}-${theme}`, "/network/clients", size, theme, false, "", PEEK]);
    list.push([`menu-${width}-${theme}`, "/apps#app/Films", size, theme, false, "", click("[data-more]")]);
    list.push([`keys-${width}-${theme}`, "/", size, theme, false, "", keyed("?", "document.body")]);
    list.push([
      `palette-controls-${width}-${theme}`,
      "/",
      size,
      theme,
      false,
      "",
      controlsAct(SIGNED, typed(">re ba")),
    ]);
    list.push([`setup-${width}-${theme}`, () => `${setupAt}/`, size, theme, true]);
    list.push([`setup-tried-${width}-${theme}`, () => `${setupAt}/`, size, theme, true, "", tried]);
    list.push([`waiting-${width}-${theme}`, "/chores", size, theme, true, SLOW]);
    list.push([`undrawn-${width}-${theme}`, "/", size, theme, false, UNDRAWN, REREAD]);
  }
}
for (const theme of THEMES) {
  list.push([`rail-${theme}`, "/network", [900, 800], theme, false]);
  for (const [lab, home] of Object.entries(HOMELABS))
    list.push([`rail-overview-${lab}-${theme}`, home || "/", [900, 800], theme, true]);
  list.push([`bottom-bar-${theme}`, "/network", [390, 844], theme, false, "", "", 3]);
}
// The controls' frame: a guest's close-up with its controls, signed in and not;
// the confirmation of a disruptive control and of a stopping one, which asks
// for the name typed; the band while a control runs, over the list; the toast
// that answers; rows selected, with the bar that works on them; and the
// Timeline's Controls.
const GUEST = "/servers#guest/Docker/bazarr";
for (const [width, size] of Object.entries(WIDTHS)) {
  for (const theme of THEMES) {
    const at = (name) => `controls-${name}-${width}-${theme}`;
    list.push([at("closeup"), GUEST, size, theme, false, "", controlsAct(SIGNED)]);
    list.push([at("signedout"), GUEST, size, theme, false, "", controlsAct({ ...SIGNED, signed: false })]);
    list.push([at("confirm"), GUEST, size, theme, false, "", controlsAct(SIGNED, click('[data-control="restart"]'))]);
    list.push([at("stopping"), GUEST, size, theme, false, "", controlsAct(SIGNED, click('[data-control="stop"]'))]);
    // Proxmox VE's start and shutdown, on a guest of its own.
    const VM = "/servers#guest/Proxmox/110";
    list.push([at("pve-closeup"), VM, size, theme, false, "", controlsAct(PVE)]);
    list.push([at("pve-shutdown"), VM, size, theme, false, "", controlsAct(PVE, click('[data-control="shutdown"]'))]);
    list.push([
      at("pve-running"),
      VM,
      size,
      theme,
      false,
      "",
      controlsAct({
        ...PVE,
        running: [
          {
            id: 2,
            source: "Proxmox",
            adapter: "proxmox",
            control: "shutdown",
            thing: "105",
            name: "media",
            since: new Date(NOW - 40e3).toISOString(),
            timeout: 120e9,
          },
        ],
      }),
    ]);
    list.push([
      at("pve-toast"),
      VM,
      size,
      theme,
      false,
      "",
      controlsAct(
        PVE,
        `controls.show({ adapter: "proxmox", control: "start", source: "Proxmox", thing: "110", done: true, said: "proxmox.control.start.done", name: "media", args: {}, took: 21e9 }, () => {})`,
      ),
    ]);
    list.push([at("band"), "/servers/guests", size, theme, false, "", controlsAct(RUNNING)]);
    list.push([at("running"), GUEST, size, theme, false, "", controlsAct(RUNNING)]);
    list.push([
      at("toast"),
      "/servers/guests",
      size,
      theme,
      false,
      "",
      controlsAct(
        SIGNED,
        `controls.show({ adapter: "docker", control: "restart", source: "Docker", thing: "jellyfin", done: true, said: "docker.control.restart.done", name: "jellyfin", args: {}, took: 14e9 }, () => {})`,
      ),
    ]);
    list.push([
      at("selected"),
      "/servers/guests",
      size,
      theme,
      false,
      "",
      controlsAct(
        SIGNED,
        `for (const box of [...document.querySelectorAll("[data-select]")].slice(0, 3)) box.click();`,
      ),
    ]);
    // A restart that failed is said plainly, and several containers are confirmed together.
    list.push([
      at("failed"),
      "/servers/guests",
      size,
      theme,
      false,
      "",
      controlsAct(
        SIGNED,
        `controls.show({ adapter: "docker", control: "restart", source: "Docker", thing: "bazarr", done: false, said: "docker.control.restart.exited", name: "bazarr", args: { code: 1 }, took: 30e9 })`,
      ),
    ]);
    list.push([
      at("confirm-many"),
      "/servers/guests",
      size,
      theme,
      false,
      "",
      controlsAct(
        SIGNED,
        `for (const box of [...document.querySelectorAll("[data-select]")].slice(0, 3)) box.click();
         document.querySelector('[data-many="restart"]').click();`,
      ),
    ]);
    // A client's close-up with its controls: the confirmation of reconnecting, which asks once, and of
    // blocking, which asks for the name typed; and a resolver's, with its pause done at once and its toast's Undo.
    const CLIENT = "/network#client/UniFi/00:00:5e:00:53:52";
    const RESOLVER = "/network#resolver/AdGuard%20Home/Primary%20DNS";
    list.push([at("client"), CLIENT, size, theme, false, "", controlsAct(SIGNED)]);
    list.push([
      at("client-reconnect"),
      CLIENT,
      size,
      theme,
      false,
      "",
      controlsAct(SIGNED, click('[data-control="reconnect"]')),
    ]);
    list.push([
      at("client-block"),
      CLIENT,
      size,
      theme,
      false,
      "",
      controlsAct(SIGNED, click('[data-control="block"]')),
    ]);
    list.push([at("resolver"), RESOLVER, size, theme, false, "", controlsAct(SIGNED)]);
    // A problem's close-up, whose check watches one client, with that client's controls: signed in, folded after
    // two with the rest behind ⋯, signed out, and blocking, which asks for the client's own name typed.
    const PROBLEM = "/#problem/Gatus/network_standby-dns";
    list.push([at("problem"), PROBLEM, size, theme, false, "", controlsAct(SIGNED)]);
    list.push([at("problem-more"), PROBLEM, size, theme, false, "", controlsAct(SIGNED, click("[data-more]"))]);
    list.push([at("problem-signedout"), PROBLEM, size, theme, false, "", controlsAct({ ...SIGNED, signed: false })]);
    list.push([
      at("problem-block"),
      PROBLEM,
      size,
      theme,
      false,
      "",
      controlsAct(SIGNED, click('[data-control="block"]')),
    ]);
    list.push([
      at("resolver-paused"),
      RESOLVER,
      size,
      theme,
      false,
      "",
      controlsAct(
        SIGNED,
        `controls.show({ adapter: "adguard", control: "pause", source: "Primary DNS", thing: "Primary DNS", done: true, said: "adguard.control.pause.done", name: "Primary DNS", args: {}, took: 1e9 }, () => {})`,
      ),
    ]);
    // The overview where a chore that waits has a control, which the demo's first five haven't.
    list.push([at("overview"), "/", size, theme, true, REQUESTS, controlsAct(SIGNED)]);
    list.push([at("overview-signedout"), "/", size, theme, true, REQUESTS, controlsAct({ ...SIGNED, signed: false })]);
    // A request approved from the Chores screen: offered, signed out, running, done and not.
    list.push([at("chores"), "/chores", size, theme, false, "", controlsAct(SIGNED, TO_REQUEST)]);
    list.push([
      at("chores-signedout"),
      "/chores",
      size,
      theme,
      false,
      "",
      controlsAct({ ...SIGNED, signed: false }, TO_REQUEST),
    ]);
    list.push([at("chores-running"), "/chores", size, theme, false, "", controlsAct(APPROVING, TO_REQUEST)]);
    list.push([
      at("chores-done"),
      "/chores",
      size,
      theme,
      false,
      "",
      controlsAct(
        SIGNED,
        `${TO_REQUEST}
         controls.show({ adapter: "seerr", control: "approve", source: "Seerr", thing: "11", done: true, said: "seerr.control.approve.done", name: "The General (1926)", took: 2e9 })`,
      ),
    ]);
    list.push([
      at("chores-declined"),
      "/chores",
      size,
      theme,
      false,
      "",
      controlsAct(
        SIGNED,
        `${TO_REQUEST}
         controls.show({ adapter: "seerr", control: "approve", source: "Seerr", thing: "11", done: false, said: "seerr.control.approve.declined", name: "The General (1926)", took: 30e9 })`,
      ),
    ]);
    list.push([at("timeline"), "/controls/timeline", size, theme, true]);
    // What the owner may say of a thing, signed in: its buttons on a new client, the question one asks, a guest's,
    // and the screens that add a person and confirm a suggestion.
    const yours = (name, path, state, then) =>
      list.push([`yours-${name}-${width}-${theme}`, path, size, theme, false, "", controlsAct(state, then)]);
    yours("closeup", "/network#client/UniFi/00:00:5e:00:53:55", SIGNED);
    yours("person", "/network#client/UniFi/00:00:5e:00:53:55", SIGNED, click('[data-yours="person"]'));
    yours("same", "/servers#guest/Proxmox/120", SIGNED, click('[data-yours="same"]'));
    yours("people", "/people", SIGNED);
    yours("ties", "/settings/ties", SIGNED);
    // With no password nothing is kept: the line that says why, and the YAML to put in the config.
    yours("nopassword", "/network#client/UniFi/00:00:5e:00:53:55", NOPASSWORD);
    yours("ties-nopassword", "/settings/ties", NOPASSWORD);
    // The switch for lookups, where the owner can turn it, where they must sign in and where no password is set.
    yours("lookups", "/settings/lookups", SIGNED);
    yours("lookups-signedout", "/settings/lookups", { ...SIGNED, signed: false });
    yours("lookups-nopassword", "/settings/lookups", NOPASSWORD);
    yours("access-signed", "/settings/access", SIGNED);
  }
}
for (const [name, path] of Object.entries(CLOSEUPS)) {
  for (const [width, size] of Object.entries(WIDTHS)) {
    for (const theme of THEMES) list.push([`${name}-${width}-${theme}`, `/${path}`, size, theme, false]);
  }
}

// The same close-ups scrolled to their Ties, where lookups are tied by address (ADR 0025): on in the demo, off beside it.
for (const name of ["demo-client", "demo-lookups-resolver", "nolookups-client", "nolookups-resolver"]) {
  for (const [width, size] of Object.entries(WIDTHS)) {
    for (const theme of THEMES)
      list.push([
        `${name}-ties-${width}-${theme}`,
        `/${CLOSEUPS[name]}`,
        size,
        theme,
        false,
        "",
        `document.querySelector("#cu-ties").scrollIntoView()`,
      ]);
  }
}

// A visit is a test of its own; a few run at once, each in a tab of its own,
// as many as the machine has cores to draw them, so that a small one is not
// swamped into timeouts.
describe("the page's visits", { concurrency: Math.min(8, availableParallelism()), timeout: 45 * 60e3 }, () => {
  for (const [name, path, size, theme, whole, before, act, scale] of list)
    test(`${name} draws without trouble`, { skip }, () =>
      visitWithOneRetry(`${name} (${theme}, ${size[0]} px)`, () =>
        visit(name, typeof path === "function" ? path() : path, size, theme, whole, before, act, scale),
      ),
    );
});

test("every screen declared is visited", () => {
  for (const [name, { visits }] of Object.entries(SCREENS))
    assert.ok(
      list.some(([visited]) => visits.test(visited)),
      `no visit is named as ${name}'s ${visits}`,
    );
});

// Asked only of a full run, since a part of one needs only some of them.
test("every line of LATER is still needed", { skip }, (t) => {
  if (inspected < list.length) return t.skip("not every visit was made");
  assert.deepEqual(
    LATER.filter((_, i) => !needed.has(i)),
    [],
    "the page no longer breaks these rules here, so take the lines out of look.js",
  );
});

test("a screen that loses a piece, or breaks a rule of the design, is found out", { skip }, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => {
    const { result, exceptionDetails } = await to("Runtime.evaluate", { expression, returnByValue: true });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description);
    return result.value;
  };
  const wrong = async () => (await run(inspecting(screensOf("demo-timeline-desktop-light")))).wrong;
  // Breaks the page, says what is found, and puts it back as it was.
  const broken = async (breaking) => {
    await run(`globalThis.whole ??= document.querySelector("main").innerHTML; ${breaking}; 0`);
    const found = await wrong();
    await run(`document.querySelector("main").innerHTML = whole; 0`);
    return found;
  };
  const put = (html) => `document.querySelector("main").insertAdjacentHTML("beforeend", ${JSON.stringify(html)})`;
  const only = (found, said) => {
    assert.equal(found.length, 1, found.join("\n"));
    assert.match(found[0], said);
  };
  try {
    await to("Page.enable");
    const [width, height] = WIDTHS.desktop;
    await to("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/timeline` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; !(await run(`!!document.querySelector("#record .feed li")`)); i++) {
      assert.ok(i < 200, "the timeline never drew");
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.deepEqual(await wrong(), []);
    // The pieces: one taken out, hidden, one too few, out of order, and one that should have gone.
    only(await broken(`document.querySelector("#lanes").remove()`), /^timeline lacks the lanes/);
    only(await broken(`document.querySelector("#lanes").hidden = true`), /^timeline lacks the lanes/);
    only(await broken(`document.querySelector("#range button").remove()`), /has 1 of the range's choices, not 2/);
    only(
      await broken(`document.querySelector("#record").after(document.querySelector("#lanes"))`),
      /the list bar before the lanes/,
    );
    only(await broken(put(`<div class="hour-chart">1</div>`)), /^timeline still has a count chart/);
    // The rules: ember on a word, on a button, and beside a down icon but on a
    // button still; a raw colour; Mono on a word, and on a time; an icon's size.
    const down = `<svg class="si"><use href="sprite.svg#s-down"/></svg>`;
    only(await broken(put(`<p style="color: var(--o-down-text)">New</p>`)), /^ember: the colour .* main > p$/);
    only(
      await broken(
        put(`<div class="row">${down}<button style="border: 0; background: var(--o-ember)"></button></div>`),
      ),
      /^ember: .* button$/,
    );
    assert.deepEqual(
      await broken(put(`<div class="row">${down}<b style="color: var(--o-down-text)">down</b></div>`)),
      [],
    );
    only(await broken(put(`<p style="color: #123456">New</p>`)), /^token: the colour rgb\(18, 52, 86\)/);
    only(await broken(put(`<p style="font: var(--o-type-code)">Photos</p>`)), /^mono: "Photos"/);
    only(await broken(put(`<p class="detail"><code>14:02</code></p>`)), /^mono: "14:02"/);
    assert.deepEqual(
      await broken(put(`<p class="detail"><code>192.0.2.21</code> <code>00:00:50:00:53:52</code></p>`)),
      [],
    );
    only(
      await broken(put(`<code style="font-family: monospace">192.0.2.21</code>`)),
      /^mono: the browser's own monospace/,
    );
    only(
      await broken(put(`<svg style="width: 14px; height: 14px"><use href="sprite.svg#i-pin"/></svg>`)),
      /^icon: i-pin at 14px by 14px/,
    );
    // A chart that leaves the line the others in its stack keep, as the Room
    // meters did beside shares of different widths.
    only(
      await broken(`document.querySelectorAll(".lane-row .lane")[1].style.translate = "7px"`),
      /^aligned: \.lane .* at .*lane-row > span\.lane$/,
    );
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("a row of Checks and of the Timeline opens its close-up, whose trail names the page", { skip }, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  try {
    await to("Page.enable");
    for (const [path, row, list] of [
      ["checks", '#list tbody a.name[href^="#check/"]', "Checks"],
      ["timeline", '.feed a[href^="#problem/"]', "Timeline"],
    ]) {
      await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/${path}` });
      await cdp.event("Page.loadEventFired", sessionId);
      for (let i = 0; i < 200 && !(await run(`!!document.querySelector('${row}')`)); i++)
        await new Promise((r) => setTimeout(r, 50));
      await run(`document.querySelector('${row}').click()`);
      for (let i = 0; i < 200 && !(await run(`!document.getElementById("closeup").hidden`)); i++)
        await new Promise((r) => setTimeout(r, 50));
      const trail = await run(`document.querySelector("#closeup .trail")?.textContent`);
      assert.match(trail ?? "nothing opened", new RegExp(list), path);
    }
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("snoozing a problem leaves it counted, last and still down until undone, even across a reload", {
  skip,
}, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression })).result.value;
  const open = async () => {
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/large/` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; i < 200; i++) {
      if (await run(`!!document.querySelector("[data-snooze]")`)) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.fail("the problems never drew");
  };
  try {
    await to("Page.enable");
    await open();
    const count = `document.getElementById("needs-n").textContent`;
    const first = `document.querySelector("[data-snooze]")`;
    const last = `document.querySelector("#needs-list > :last-child [data-undo]")`;
    const before = await run(count);
    const stretch = await run(`${first}.dataset.snooze`);
    const choose = `${first}.focus(); ${first}.click()`;
    await run(choose);
    assert.equal(await run(`document.querySelectorAll("dialog[open] [data-hours]").length`), 3);
    await run(`document.querySelector("dialog[open] [data-cancel]").click()`);
    assert.equal(await run(`!!document.querySelector("[data-undo]")`), false);
    await run(choose);
    await run(`document.querySelector('[data-hours="4"]').click()`);
    assert.equal(await run(`document.activeElement.dataset.snooze`), stretch);
    assert.equal(await run("location.hash"), "");
    await open();
    assert.equal(await run(count), before);
    assert.equal(await run(`${last}.dataset.snooze`), stretch);
    assert.match(await run(`${last}.closest("li").textContent`), /down.*Snoozed until/i);
    await run(`${last}.click()`);
    assert.equal(await run(`${first}.dataset.snooze`), stretch);
    assert.equal(await run(`!!document.querySelector("[data-undo]")`), false);
    await run(choose);
    const input = `document.querySelector('dialog[open] input[type="datetime-local"]')`;
    const go = `document.querySelector("dialog[open] [data-go]").click()`;
    await run(`${input}.value="2000-01-01T10:00"; ${go}`);
    assert.equal(await run(`${input}.validity.valid`), false);
    const year = new Date().getFullYear() + 1;
    await run(`${input}.value="${year}-03-05T14:30"; ${go}`);
    assert.ok(await run(`${last}.closest("li").textContent.includes("${year}")`));
    await run(`${last}.click()`);
    assert.ok(!asked.some((r) => /snooz/i.test(r)));
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("an app is pinned, kept across a reload, and nothing kept is sent to the server", { skip }, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  const url = `http://127.0.0.1:${server.address().port}/`;
  // Opens a page of the demo and waits for what shows it is drawn.
  const open = async (path, sel) => {
    await to("Page.navigate", { url: url + path });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; i < 200; i++) {
      if (await run(`!!document.querySelector(${JSON.stringify(sel)})`)) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.fail(`${sel} never drew on /${path}`);
  };
  const pin = (name) => `document.querySelector('#hosts [data-pin="${name}"]')`;
  try {
    await to("Page.enable");
    await open("", "#since li");
    await run(`localStorage.clear()`);
    await open("", "#since li");
    // With no earlier visit, nothing is said to have changed.
    assert.ok(
      await run(
        `document.querySelector("#since .empty") !== null && document.querySelectorAll("#since li").length === 1`,
      ),
    );
    assert.equal(await run(`document.getElementById("pinned").hidden`), true);
    // Pinned on the Apps screen, whose button says so, and the sidebar follows.
    await open("apps", "#hosts [data-pin]");
    await run(`${pin("Photos")}.click()`);
    assert.equal(await run(`${pin("Photos")}.getAttribute("aria-pressed")`), "true");
    assert.equal(await run(`location.hash`), "", "and the row it is on opens nothing");
    assert.equal(await run(`document.querySelector("#side-pinned .nm")?.textContent`), "Photos");
    await open("", "#pinned .title");
    assert.equal(await run(`document.querySelector("#pinned .title").textContent`), "Photos");
    await open("apps", "#hosts [data-pin]");
    await run(`${pin("Photos")}.click()`);
    assert.equal(await run(`document.getElementById("side-pinned").hidden`), true);
    await open("", "#since li");
    assert.equal(await run(`document.getElementById("pinned").hidden`), true);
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

test("a fixed view is chosen above a list, kept in the address, and left by pressing it again", { skip }, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => {
    const { result } = await to("Runtime.evaluate", { expression, awaitPromise: true });
    return result.value;
  };
  const rows = () => run(`document.querySelectorAll("#hosts-body tbody tr").length`);
  const pressed = () => run(`document.querySelector("#hosts [data-view][aria-pressed=true]")?.dataset.view`);
  try {
    await to("Page.enable");
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/servers/guests` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; i < 200 && !(await rows()); i++) await new Promise((r) => setTimeout(r, 50));
    const all = await rows();
    assert.equal(await pressed(), undefined);
    // Nothing offers to make a view of the owner's own.
    assert.ok(!(await run(`!!document.querySelector(".views input, [data-view-save]")`)));
    await run(`document.querySelector("[data-view=not_running]").click()`);
    assert.match(await run(`location.search`), /view=not_running/);
    assert.equal(await pressed(), "not_running");
    assert.ok((await rows()) < all);
    await run(`document.querySelector("[data-view=not_running]").click()`);
    assert.equal(await run(`location.search`), "");
    assert.equal(await rows(), all);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});
// The widest share a Room meter can be followed by, "100%", as each language writes it.
const FULL_SHARES = [
  ...new Set(
    ["en/page.json", ...readdirSync(join(ROOT, "web/i18n")).filter((f) => f.endsWith(".json"))].map((f) =>
      JSON.parse(readFileSync(join(ROOT, "web/i18n", f), "utf8")).percent.replace("{n}", "100"),
    ),
  ),
];

test("every Room meter on Storage starts at the same place, in each homelab, at desktop and phone width, whatever the language", {
  skip,
}, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  const lefts = () =>
    run(
      `JSON.stringify([...document.querySelectorAll("#hosts .c-room .meter")].map((m) => m.getBoundingClientRect().left))`,
    ).then(JSON.parse);
  try {
    await to("Page.enable");
    for (const [width, [w, h]] of Object.entries({ desktop: [1440, 900], phone: WIDTHS.phone })) {
      await to("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      // The small homelab has no stores.
      for (const [lab, at] of Object.entries(HOMELABS).filter(([lab]) => lab !== "small")) {
        await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}${at}storage/stores` });
        await cdp.event("Page.loadEventFired", sessionId);
        for (let i = 0; !(await run(`!!document.querySelector("#hosts tbody tr")`)); i++) {
          assert.ok(i < 200, `${lab}'s stores never drew`);
          await new Promise((r) => setTimeout(r, 50));
        }
        const x = await lefts();
        assert.ok(x.length > 1, `${lab} at ${width} width has meters to line up`);
        assert.equal(new Set(x).size, 1, `${lab} at ${width} width: the meters start at ${x.join(", ")}`);
        // A full store, in each language's words, keeps its meter where the others are.
        for (const full of FULL_SHARES) {
          await run(
            `document.querySelector("#hosts .c-room .room > span:last-child").textContent = ${JSON.stringify(full)}`,
          );
          const y = await lefts();
          assert.equal(
            new Set(y).size,
            1,
            `${lab} at ${width} width, with "${full}": the meters start at ${y.join(", ")}`,
          );
          const share = `document.querySelector("#hosts .c-room .room > span:last-child")`;
          assert.ok(
            await run(`${share}.scrollWidth <= ${share}.clientWidth`),
            `"${full}" fits its slot at ${width} width`,
          );
        }
      }
    }
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("a list's chips, its search and its walk: / , a chip set and let go, j with the close-up after it, a phone's Filter", {
  skip,
}, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  const key = async (k) => {
    await run(
      `(document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "${k}", bubbles: true }))`,
    );
    await new Promise((r) => setTimeout(r, 50));
  };
  const rows = () => run(`document.querySelectorAll("#hosts tbody tr").length`);
  try {
    await to("Page.enable");
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/network/clients` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; !(await rows()); i++) {
      assert.ok(i < 200, "the list never drew");
      await new Promise((r) => setTimeout(r, 50));
    }
    const all = await rows();
    await run(
      `const s = document.querySelector("[data-filter=wifi]"); s.value = "Guest"; s.dispatchEvent(new Event("change", { bubbles: true }))`,
    );
    assert.equal(await run(`location.search`), "?wifi=Guest");
    assert.ok((await rows()) < all);
    assert.equal(await run(`document.querySelector(".chip.kept .v").textContent`), "Guest");
    await run(`document.querySelector("[data-unset]").click()`);
    assert.equal(await run(`location.search`), "");
    assert.equal(await rows(), all);
    await run(`document.activeElement.blur()`);
    await key("/");
    assert.ok(await run(`document.activeElement.matches("[data-search]")`), "/ reaches the list's search");
    await run(`document.activeElement.blur()`);
    await key("j");
    await key("Enter");
    const first = await run(`location.hash`);
    assert.match(first, /^#client\//);
    await key("j");
    assert.notEqual(await run(`location.hash`), first, "the close-up follows the walk");
    await key("Escape");
    // On a phone the chips wait behind one.
    await to("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    const seen = () => run(`document.querySelector("[data-filter=state]").closest(".chip").checkVisibility()`);
    assert.equal(await seen(), false);
    await run(`document.querySelector("[data-chips]").click()`);
    assert.equal(await seen(), true);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("the frame is the design's: its groups, its trail, its freshness and band, five entries on a phone", {
  skip,
}, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => {
    const { result } = await to("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    return result.value;
  };
  const open = async (path, size) => {
    await to("Emulation.setDeviceMetricsOverride", {
      width: size[0],
      height: size[1],
      deviceScaleFactor: 1,
      mobile: false,
    });
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}${path}` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; i < 200 && !(await run(`!!document.querySelector("#fresh .long")?.textContent`)); i++)
      await new Promise((r) => setTimeout(r, 50));
  };
  try {
    await to("Page.enable");
    await open("/servers/guests", WIDTHS.desktop);
    // Another visit may have pinned apps in this browser.
    await run(`localStorage.removeItem("overlook.pinned")`);
    await open("/servers/guests", WIDTHS.desktop);
    // The groups, in the design's order: no eyebrow, then Areas and Watching, then the pinned apps and,
    // at the foot with no eyebrow, Settings; no launcher of apps and tools.
    assert.deepEqual(
      await run(
        `[...document.querySelectorAll(".side .grp")].map((g) => g.querySelector(".eyebrow")?.textContent ?? "")`,
      ),
      ["", "Areas", "Watching", "Pinned", ""],
    );
    assert.deepEqual(
      await run(`[...document.querySelectorAll(".side .grp:first-child .nm")].map((n) => n.textContent)`),
      ["Overview", "Chores", "Timeline"],
    );
    assert.ok(!(await run(`!!document.querySelector("#side-apps, #side-tools")`)));
    // The trail names the area, then the screen; the freshness is written and the band names the silent source.
    assert.equal(
      await run(`document.querySelector(".crumbs").textContent.replace(/\\s+/g, " ").trim()`),
      "ServersGuests",
    );
    assert.match(await run(`document.querySelector("#fresh").textContent`), /source missing/);
    assert.match(await run(`document.querySelector("#band").textContent`), /Standby DNS didn't answer/);
    assert.match(await run(`document.querySelector("#fresh").href`), /\/sources$/);
    assert.match(await run(`document.querySelector("#band a").href`), /\/sources$/);
    // The head names the homelab, never its state, and the mark is lit in ember while a problem is open.
    assert.equal(await run(`document.querySelector(".ws small").textContent`), "Home lab");
    assert.equal(await run(`document.querySelectorAll('.ws-mark [fill="var(--o-down)"]').length`), 1);
    // The areas, in the design's order, each with one mark at most, and none where no check judges it.
    const marked = (path) =>
      run(
        `[...document.querySelectorAll("${path}")].map((a) => a.querySelector(".nm").textContent + (a.querySelector(".slot svg") ? " *" : ""))`,
      );
    assert.deepEqual(await marked(".side [data-area]"), ["Network *", "Servers", "Storage", "Apps", "Security"]);
    // Sources counts those it read, in no colour, and sits with Settings at the sidebar's foot.
    const shows = (id) => run(`document.querySelector("#${id} [aria-hidden]").textContent`);
    assert.equal(await shows("source-count"), "35");
    assert.equal(
      await run(`(() => { const side = document.querySelector(".side").getBoundingClientRect();
        return Math.round(side.bottom - document.querySelector(".side .grp:last-child").getBoundingClientRect().bottom); })()`),
      16,
    );
    // A pinned app is listed with its state's mark; with none pinned the group is absent.
    assert.equal(await run(`document.getElementById("side-pinned").checkVisibility()`), false);
    await run(`localStorage.setItem("overlook.pinned", '["Photos"]')`);
    await open("/servers/guests", WIDTHS.desktop);
    assert.deepEqual(await marked("#side-pinned .nav"), ["Photos *"]);
    await run(`localStorage.removeItem("overlook.pinned")`);
    // The sidebar folds to its rail with its button, and unfolds.
    await run(`document.querySelector("[data-fold]").click()`);
    assert.equal(await run(`document.querySelector(".side").getBoundingClientRect().width`), 64);
    await run(`document.querySelector("[data-fold]").click()`);
    assert.equal(await run(`document.querySelector(".side").getBoundingClientRect().width`), 248);
    // G then U goes nowhere: Unwatched is a tab of Checks, with no key of its own.
    await run(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "g" }))`);
    await run(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "u" }))`);
    assert.equal(await run(`location.pathname`), "/servers/guests");
    // The overview narrows with its window: how many area tiles, and how many of today's figures, stand in the first row.
    const across = (path) =>
      run(
        `[...document.querySelectorAll("${path}")].map((e) => Math.round(e.getBoundingClientRect().top)).filter((y, _, all) => y === all[0]).length`,
      );
    for (const [size, tiles, figures] of [
      [WIDTHS.desktop, 3, 4],
      [[900, 800], 2, 2],
      [WIDTHS.phone, 1, 2],
    ]) {
      await open("/", size);
      for (let i = 0; i < 200 && !(await across("#today .fig")); i++) await new Promise((r) => setTimeout(r, 50));
      assert.deepEqual([await across(".area-tile"), await across("#today .fig")], [tiles, figures], `${size[0]} px`);
    }
    // A phone: five entries along the bottom, in the design's order.
    await open("/", WIDTHS.phone);
    assert.deepEqual(
      await run(
        `[...document.querySelectorAll(".bbar .bb")].map((b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim())`,
      ),
      ["Overview", "Areas", "Search", "Chores", "Timeline"],
    );
    // The freshness is the reading's age, though a source is missing, and the ⋯ menu holds what the bar has no room for.
    assert.match(await run(`document.querySelector("#fresh .short").textContent`), /^\d+ s$/);
    assert.deepEqual(await run(`[...document.querySelectorAll("#more-sheet .nm")].map((n) => n.textContent)`), [
      "Checks",
      "People",
      "Sources",
      "Settings",
    ]);
    await run(`document.querySelector('[data-sheet="more-sheet"]').click()`);
    assert.ok((await run(`document.querySelector("#more-sheet .nm").getBoundingClientRect().width`)) > 40);
    await run(`document.querySelector(".scrim").click()`);
    // The band is one line, and its ⋯ opens the rest of it.
    const band = () => run(`document.getElementById("band").getBoundingClientRect().height`);
    assert.ok((await band()) <= 41);
    await run(`document.querySelector("#band button").click()`);
    assert.ok((await band()) > 41);
    assert.equal(await run(`document.querySelector("#band a").checkVisibility()`), true);
    // A list's bar holds its own name, after the way back to its area.
    await open("/servers/guests", WIDTHS.phone);
    assert.equal(await run(`document.querySelector(".bar .crumbs").innerText.trim()`), "Guests");
    assert.equal(await run(`document.querySelector(".bar .back").getAttribute("aria-label")`), "Servers");
    // The demo says so in a band of its own, over the page; the page a server gives says nothing of it.
    assert.equal(await run(`document.querySelectorAll(".demo-band").length`), 1);
    assert.equal(await run(`document.querySelectorAll(".bar .demo-band, .bar [data-refresh]").length`), 0);
    await open("/real/", WIDTHS.desktop);
    assert.equal(await run(`document.querySelectorAll(".demo-band, [data-refresh]").length`), 0);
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
    const code =
      key.length === 1
        ? { key, text: key }
        : { key, windowsVirtualKeyCode: { Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40 }[key] };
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
    await press("ArrowDown");
    assert.equal(await open(), second, "the arrow keys walk the list as j and k do");
    await press("ArrowUp");
    assert.equal(await open(), first);
    await press("Escape");
    assert.equal(await open(), "");
    assert.equal(await run(`document.getElementById("closeup").hidden`), true);

    // On the overview, a row of Needs you opens its problem's, wherever it is pressed.
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; !(await run(`!!document.querySelector(".need")`)); i++) {
      assert.ok(i < 200, "Needs you never drew");
      await new Promise((r) => setTimeout(r, 50));
    }
    const pressRow = `(() => { const row = document.querySelector(".need"); row.scrollIntoView({ block: "center" });
      const r = row.getBoundingClientRect();
      document.elementFromPoint(r.right - 8, r.top + r.height / 2).click(); })()`;
    await run(pressRow);
    await new Promise((r) => setTimeout(r, 150));
    assert.match(await open(), /^#problem\/Gatus\//);
    assert.equal(await run(`document.getElementById("closeup").hidden`), false);
    await press("Escape");
    assert.equal(await run(`document.getElementById("closeup").hidden`), true);
    assert.equal(await run(`document.activeElement === document.querySelector(".need a")`), true, "and its row has it");
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("controls: none shown until offered; then pills, a band while one runs, a toast, and the lists' selection", {
  skip,
}, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => {
    const { result, exceptionDetails } = await to("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description);
    return result.value;
  };
  const wait = async (expression, why) => {
    for (let i = 0; !(await run(expression)); i++) {
      assert.ok(i < 200, why);
      await new Promise((r) => setTimeout(r, 50));
    }
  };
  try {
    await to("Page.enable");
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}${GUEST}` });
    await cdp.event("Page.loadEventFired", sessionId);
    await wait(`!!document.querySelector("#closeup .cu-title")`, "the close-up never drew");
    // Nothing offered, so nothing: no pill, no checkbox, and no request for them.
    assert.equal(await run(`document.querySelector(".cu-controls .action, [data-select], .sel-bar") === null`), true);
    await run(controlsAct(SIGNED));
    // Each control as a pill in the head, the stopping one asking for the name typed.
    assert.deepEqual(
      await run(`[...document.querySelectorAll(".cu-controls [data-control]")].map((b) => b.textContent.trim())`),
      ["Restart", "Stop", "Pause"],
    );
    // And what the owner may say of the guest, beside them: which machine it is and which check watches it.
    assert.deepEqual(
      await run(`[...document.querySelectorAll(".cu-controls [data-yours]")].map((b) => b.textContent.trim())`),
      ["Same machine as", "Watched by"],
    );
    // Two stand in the head and the rest open from its three dots.
    assert.equal(await run(`document.querySelectorAll(".cu-controls > .action:not([hidden])").length`), 2);
    await run(click("[data-more]"));
    assert.deepEqual(
      await run(
        `[...document.querySelectorAll(".thing-menu:popover-open [role=menuitem] > span")].map((x) => x.textContent)`,
      ),
      ["Restart", "Stop", "Pause", "Same machine as", "Watched by", "Copy its address"],
    );
    // What the close-up has no room for is pressed from the menu, which closes.
    await run(`[...document.querySelectorAll(".thing-menu [role=menuitem]")][4].click()`);
    assert.equal(await run(`document.querySelector(".thing-menu:popover-open") === null`), true);
    assert.match(await run(`document.querySelector("dialog[open]").textContent`), /watch/i);
    await run(click("dialog[open] [data-cancel]"));
    await run(click('[data-control="stop"]'));
    assert.equal(await run(`document.querySelector("dialog.ctl[open]") !== null`), true);
    assert.equal(await run(`document.activeElement.matches("[data-cancel]")`), true, "focus starts on Cancel");
    assert.equal(await run(`document.querySelector("[data-go]").disabled`), true);
    await run(
      `const f = document.querySelector("[data-typed]"); f.value = "bazarr"; f.dispatchEvent(new Event("input"))`,
    );
    assert.equal(await run(`document.querySelector("[data-go]").disabled`), false);
    await run(click("[data-cancel]"));
    assert.equal(await run(`document.querySelector("dialog.ctl") === null`), true);
    // Signed out, a pill leads to the sign-in and nothing can be asked for.
    await run(controlsAct({ ...SIGNED, signed: false }));
    assert.equal(await run(`document.querySelectorAll(".cu-controls a[href$='signin']").length`), 1);
    assert.equal(await run(`document.querySelectorAll(".cu-controls .action:not(a)").length`), 0);
    // With no password no control is shown: Settings says why.
    await run(controlsAct(NOPASSWORD));
    assert.equal(await run(`document.querySelectorAll(".cu-controls .action").length`), 0);
    // A control running is in the band, above the source that didn't answer, and greys the thing's own controls.
    await run(controlsAct(RUNNING));
    assert.match(await run(`document.querySelector("#band .run").textContent`), /Restarting bazarr/);
    assert.match(await run(`document.querySelector("#band .silent").textContent`), /didn't answer/);
    assert.equal(
      await run(`document.querySelectorAll(".cu-controls [aria-disabled]").length`),
      3,
      "greyed while one runs on it",
    );
    // On a list, the rows selected put their own bar in the list bar's place; the head selects them all.
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/servers/guests` });
    await cdp.event("Page.loadEventFired", sessionId);
    await wait(`!!document.querySelector("#hosts tbody tr")`, "the list never drew");
    await run(controlsAct(SIGNED));
    await run(`document.querySelector("[data-select]").click()`);
    assert.match(await run(`document.querySelector(".sel-bar b").textContent`), /^1 /);
    assert.equal(await run(`document.querySelector("#hosts .list-bar").checkVisibility()`), false);
    assert.equal(await run(`document.querySelectorAll("tr.chosen").length`), 1);
    await run(`document.querySelector("[data-select-all]").click()`);
    assert.equal(await run(`document.querySelectorAll("tbody tr:not(.chosen)").length`), 0);
    await run(`document.querySelector("[data-sel-clear]").click()`);
    assert.equal(await run(`document.querySelectorAll(".sel-bar, tr.chosen").length`), 0);
    assert.equal(await run(`document.querySelector("#hosts .list-bar").checkVisibility()`), true);
    // The page only reads until the owner asks: nothing it did was a write.
    assert.ok(
      asked.every((r) => r.startsWith("GET ")),
      asked.join("\n"),
    );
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
    assert.match(await run(`document.querySelector("#closeup .cu-status").textContent`), /Failing/);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("on Checks and Apps, every Response number ends in one line, in each homelab, at desktop and phone width", {
  skip,
}, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  try {
    await to("Page.enable");
    for (const [width, [w, h]] of Object.entries({ desktop: [1440, 900], phone: WIDTHS.phone })) {
      await to("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      for (const home of Object.values(HOMELABS))
        for (const path of ["checks", "apps"]) {
          await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}${home}${path}` });
          await cdp.event("Page.loadEventFired", sessionId);
          for (let i = 0; !(await run(`!!document.querySelector(".responses")`)); i++) {
            assert.ok(i < 200, `${home}${path} drew no range bar`);
            await new Promise((r) => setTimeout(r, 50));
          }
          // Those the width shows: a phone may leave the column out.
          const ends = JSON.parse(
            await run(
              `JSON.stringify([...new Set([...document.querySelectorAll(".responses > span")].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().right)))])`,
            ),
          );
          assert.ok(ends.length <= 1, `${home}${path} at ${width} width: the numbers end at ${ends.join(", ")}`);
        }
    }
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
    await run(`document.querySelector('#tabs [href$="network/segments"]').click()`);
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; i < 200 && (await rows()) !== 3; i++) await new Promise((r) => setTimeout(r, 50));
    assert.equal(await rows(), 3);
    // A tab is a link to its list's page, which the browser goes to.
    assert.equal(await run(`location.pathname`), "/network/segments");
    await run(`document.querySelector('#tabs [href$="network/clients"]').click()`);
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; i < 200 && (await rows()) !== 40; i++) await new Promise((r) => setTimeout(r, 50));
    assert.equal(await run(`location.pathname`), "/network/clients");
    await run(`document.querySelector("#hosts tbody tr").focus()`);
    await press("Enter");
    assert.match(await run(`location.hash`), /^#client\/UniFi\//);
    assert.equal(await run(`document.getElementById("closeup").hidden`), false);
    // It fills the screen and goes back, and the trail names what a link in it came from, until the owner goes back to it.
    const wide = `document.getElementById("closeup").offsetWidth`;
    const before = await run(wide);
    await run(`document.querySelector("[data-fill]").click()`);
    assert.ok((await run(wide)) > before);
    await run(`document.querySelector("[data-fill]").click()`);
    assert.equal(await run(wide), before);
    const name = await run(`document.querySelector("#cu-name").textContent`);
    const trail = `[...document.querySelectorAll("#closeup [data-trail]")].map((a) => a.textContent).join()`;
    assert.equal(await run(trail), "");
    await run(`document.querySelector('#closeup .tie a[href*="#device/"], #closeup .tie a[href*="#port/"]').click()`);
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; i < 200 && (await run(trail)) !== name; i++) await new Promise((r) => setTimeout(r, 50));
    assert.equal(await run(trail), name);
    await run(`document.querySelector("#closeup [data-trail]").click()`);
    await cdp.event("Page.loadEventFired", sessionId);
    const back = `document.querySelector("#cu-name")?.textContent`;
    for (let i = 0; i < 200 && (await run(back)) !== name; i++) await new Promise((r) => setTimeout(r, 50));
    assert.equal(await run(back), name);
    assert.equal(await run(trail), "");
    assert.match(await run(`document.querySelector("#closeup .tie").textContent`), /Connects through/);
    await press("Escape");
    assert.equal(await run(`location.hash`), "");
    assert.equal(await run(`document.getElementById("closeup").hidden`), true);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

test("a client's week is one stop for Tab, and the arrow keys, Home and End move along its hours, saying each", {
  skip,
}, async () => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const to = (method, params) => cdp.send(method, params, sessionId);
  const run = async (expression) => (await to("Runtime.evaluate", { expression, awaitPromise: true })).result.value;
  const press = async (key) => {
    const code = { key, code: key, windowsVirtualKeyCode: { ArrowLeft: 37, ArrowRight: 39, Home: 36, End: 35 }[key] };
    await to("Input.dispatchKeyEvent", { type: "rawKeyDown", ...code });
    await to("Input.dispatchKeyEvent", { type: "keyUp", ...code });
    await new Promise((r) => setTimeout(r, 100));
  };
  const grid = `document.querySelector("#closeup .week-grid")`;
  // Where the focus is among the grid's hours, how many of them are a stop,
  // and what the hover box says.
  const at = () =>
    run(`JSON.stringify((() => {
      const hours = [...${grid}.querySelectorAll('i[role="img"][tabindex]')];
      const pop = document.querySelector(".tip-pop");
      return [hours.indexOf(document.activeElement), hours.length, hours.filter((h) => h.tabIndex === 0).length, pop.hidden ? "" : pop.textContent];
    })())`).then(JSON.parse);
  try {
    await to("Page.enable");
    await to("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/network/clients` });
    await cdp.event("Page.loadEventFired", sessionId);
    for (let i = 0; !(await run(`!!document.querySelector("#hosts tbody tr")`)); i++) {
      assert.ok(i < 200, "the clients never drew");
      await new Promise((r) => setTimeout(r, 50));
    }
    await run(`document.querySelector("#hosts tbody tr").click()`);
    for (let i = 0; !(await run(`!!${grid}`)); i++) {
      assert.ok(i < 200, "the client's week never drew");
      await new Promise((r) => setTimeout(r, 50));
    }
    await run(`${grid}.querySelector('[tabindex="0"]').focus()`);
    const [newest, all] = await at();
    assert.equal(newest, all - 1, "the one stop is the newest hour");
    await press("Home");
    let [i, , stops, said] = await at();
    assert.deepEqual([i, stops], [0, 1], "Home goes to the oldest hour, which becomes the one stop");
    assert.match(said, /^\w+ .+(Online|Offline)$/, "and the hover box says it");
    await press("ArrowLeft");
    assert.equal((await at())[0], 0, "nothing comes before the oldest hour");
    await press("ArrowRight");
    [i, , stops] = await at();
    assert.deepEqual([i, stops], [1, 1]);
    await press("End");
    assert.equal((await at())[0], all - 1);
  } finally {
    await cdp.send("Target.closeTarget", { targetId });
  }
});

if (!browser) console.log("shots: no Chromium found, so the page is not visited; set OVERLOOK_BROWSER to one");
