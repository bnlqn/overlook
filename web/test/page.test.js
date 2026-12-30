// What the page says, through page() alone: the demo's three homelabs as
// they are, then small invented snapshots for what none of them shows. Go
// decides each state and tests how (ADR 0017), so these snapshots carry the
// states they're given, and these tests test what the page says of them.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  AREAS,
  asIfNow,
  checkAddress,
  checkCloseup,
  checkList,
  choresOf,
  cutTrail,
  evenColumns,
  followTrail,
  guestCloseup,
  hostCloseup,
  hostList,
  localMinute,
  narrow,
  narrowTimeline,
  nextSort,
  nothingIn,
  page,
  parseChores,
  parseThing,
  parseTimeline,
  parseView,
  readLooked,
  readOpened,
  readPins,
  rememberOpened,
  searchThings,
  since,
  snoozes,
  snoozeUntil,
  stackCloseup,
  thingAddress,
  thingCloseup,
  thingLists,
  timelineQuery,
  togglePin,
  VIEWS,
  viewQuery,
  visit,
} from "../js/page.js";
import { setWords } from "../js/text.js";

// A demo homelab as page() says it, at the moment it was read, after an edit to what was read if any.
const homelab = (name, edit = () => {}) => {
  const read = JSON.parse(readFileSync(new URL(`../../demo/${name}.json`, import.meta.url), "utf8"));
  edit(read);
  return page(read, Date.parse(read.at));
};

const NOW = Date.parse("2026-10-28T10:00:00Z");

// A check of Gatus in state, with facts that fit it: up with its last result
// passing, failing once, down three times in a row, a problem, and unknown
// with no result.
const check = (key, area, state, more = {}) => ({
  key,
  name: key,
  area,
  source: "Gatus",
  run: { failing: 1, down: 3 }[state] || 0,
  problem: state === "down",
  state,
  threshold: 3,
  results: state === "unknown" ? [] : [{ ok: state === "up", at: "2026-10-28T09:59:00Z", ms: 12 }],
  ...more,
});

// The four areas as the snapshot carries them: each in the state states gives
// it, or unknown, and naming the sources names gives it, or the check engine.
const areas = (states = {}, names = {}) =>
  AREAS.map((area) => ({ area, state: states[area] || "unknown", sources: names[area] || ["Gatus"] }));

const snap = (checks, more = {}) => ({
  checks,
  sections: [],
  charts: [],
  figures: [],
  events: [],
  updates: [],
  apps: [],
  tools: [],
  chores: [],
  sources: [{ name: "Gatus", adapter: "gatus", kind: "checkengine", answered: true }],
  areas: areas(),
  homelab: { state: "unknown" },
  ...more,
});

const area = (m, name) => m.areas.find((a) => a.area === name);
const names = (parts) => parts.map((p) => p.name);

// ── The demo's three homelabs ────────────────────────────────────────────

test("the page says when it was read and which sources didn't answer, each with its area, for the bar and its band", () => {
  const m = homelab("snapshot");
  assert.equal(typeof m.read, "number");
  assert.ok(m.read <= m.now);
  assert.deepEqual(m.missing, [{ name: "Standby DNS", area: "network" }]);
  const quiet = page(snap([]), NOW);
  assert.deepEqual(quiet.missing, []);
  assert.equal(quiet.read, null, "a snapshot that doesn't say when it was read has no age");
});

test("the demo: one resolver down makes the network degraded, and it's named as silent", () => {
  const m = homelab("snapshot");
  assert.equal(m.homelab.state, "degraded");
  assert.deepEqual(m.homelab.headline, { key: "status.problems", args: { n: 1 } });
  assert.equal(m.homelab.lit, "down", "a problem lights the headline, though the homelab still works");
  assert.deepEqual(m.homelab.summary, [
    [{ key: "status.down_since", args: { name: "Standby DNS", at: new Date("2026-10-28T09:04:40Z") } }],
  ]);
  assert.deepEqual(m.homelab.facts, [
    { key: "status.fact_failing", args: { n: 3 } },
    { key: "status.fact_notices", args: { n: 23 } },
    { key: "status.fact_chores", args: { n: 17 } },
    { key: "status.fact_clients", args: { n: 40 } },
  ]);
  assert.deepEqual(names(m.problems), ["Standby DNS"]);
  assert.deepEqual(
    m.areas.map((a) => [a.area, a.shown, a.state]),
    [
      ["network", true, "degraded"],
      ["servers", true, "up"],
      ["storage", true, "up"],
      ["apps", true, "up"],
      ["security", true, "unknown"],
    ],
  );
  assert.deepEqual(area(m, "network").silent, ["Standby DNS"]);
  const network = area(m, "network");
  assert.deepEqual(
    [network.up, network.counts],
    [
      4,
      [
        { state: "up", n: 4 },
        { state: "failing", n: 2 },
        { state: "down", n: 1 },
      ],
    ],
    "its two failing checks aren't counted as up",
  );
  assert.deepEqual(
    area(m, "apps").summary,
    [[{ key: "area.checks_up_of", args: { up: 9, n: 10 } }]],
    "nor is Apps' failing one",
  );
  const lookups = m.today.tiles.find((f) => f.label.key === "resolver.dns_lookups");
  assert.deepEqual(lookups.sources, ["Primary DNS", "Kids' DNS"], "an AdGuard Home's and a Pi-hole's add up");
  const plays = m.today.tiles.find((f) => f.label.key === "mediaserver.plays");
  assert.deepEqual(plays.sources, ["Jellyfin", "Emby", "Plex"], "so do Jellyfin's, Emby's and Plex's");
  const { items } = m.timeline;
  assert.ok(
    items.every((e, i) => !i || items[i - 1].at >= e.at),
    "newest first",
  );
  assert.deepEqual(
    m.today.strip.map((f) => f.label.key),
    ["resolver.lookups", "resolver.blocked", "mediaserver.plays", "immich.added"],
    "the overview's strip is the first four",
  );
  const added = m.today.strip[3];
  assert.deepEqual([added.value, added.change], [5, { share: -0.5, of: 1, total: 1 }]);
  assert.deepEqual(
    m.today.chart.map((s) => s.hours.length),
    Array(2).fill(new Date(m.now).getHours() + 1),
    "and its chart the lookups and the blocked ones since midnight",
  );
});

test("the small homelab: two checks up in Apps, quiet since its engine started watching", () => {
  const m = homelab("small");
  assert.equal(m.homelab.state, "up");
  assert.deepEqual(m.homelab, {
    state: "up",
    lit: null,
    headline: {
      key: "status.quiet_for",
      args: { ms: Date.parse("2026-10-28T09:30:00Z") - Date.parse("2026-10-12T16:40:00Z") },
    },
    summary: [],
    facts: [],
    day: null,
  });
  assert.deepEqual(
    m.areas.filter((a) => a.shown).map((a) => a.area),
    ["apps"],
  );
  assert.deepEqual(m.today, { tiles: [], strip: [], chart: null });
  assert.deepEqual(
    m.timeline.lanes["7d"].areas.rows.map((r) => r.area),
    ["apps"],
  );
  assert.deepEqual(
    m.apps.links.map((a) => [a.link.name, a.state]),
    [
      ["Photos", "up"],
      ["Home", "up"],
    ],
  );
});

test("a check failing while its engine hasn't alerted is an early warning, never a problem", () => {
  const m = homelab("large");
  assert.deepEqual(names(m.failing), ["Recipes", "Mail", "Packet loss", "Certificate expiry"]);
  assert.ok(m.failing.every((c) => c.state === "failing" && !c.problem && c.health));
  assert.deepEqual(homelab("small").failing, []);
});

test("what needs the owner: the problems, then the checks failing, each with the oldest first and its close-up's address", () => {
  const { needs } = homelab("large");
  assert.deepEqual(
    needs.problems.map((n) => n.check.name),
    ["Offsite copy", "Damson", "Wi-Fi garden", "Books"],
  );
  assert.deepEqual(
    needs.failing.map((n) => n.check.name),
    ["Certificate expiry", "Packet loss", "Mail", "Recipes"],
  );
  assert.match(needs.problems[3].href, /^#problem\/Gatus\/apps_books\/2026-10-28T\d\d:01$/);
  assert.equal(needs.failing[0].href, "#check/Prometheus/blackbox%2FCertificate%20expiry");
  assert.equal(needs.problems[1].holds, 3, "Damson watches a host, which its three guests run on");
  assert.equal(needs.problems[0].holds, 0, "nothing says what the offsite copy's check watches");
});

test("a snooze lasts until its chosen time, Undo or the end of its stretch", () => {
  const at = "2026-10-28T09:58:00Z";
  const problem = check("desk", "network", "down", { since: at });
  const needs = (...checks) => page(snap(checks), NOW).needs;
  const both = needs(problem, { ...problem, source: "Outside" });
  const [{ stretch }, other] = both.problems;
  assert.ok(stretch);
  assert.notEqual(stretch, other.stretch);
  const one = snoozes(both, "", NOW, { stretch, until: NOW + 3600e3 });
  assert.deepEqual(one, { [stretch]: NOW + 3600e3 });
  const text = JSON.stringify(one);
  assert.deepEqual(snoozes(both, text, NOW + 3599999), one);
  assert.deepEqual(snoozes(both, text, NOW + 3600e3), {});
  assert.deepEqual(snoozes(both, text, NOW, { stretch, until: null }), {});
  assert.deepEqual(snoozes(needs(check("desk", "network", "up")), text, NOW), {});
  assert.deepEqual(snoozes(null, text, NOW), {});
  // A pass can come and go between readings, even in that same minute.
  assert.deepEqual(snoozes(needs({ ...problem, since: "2026-10-28T09:58:40Z" }), text, NOW), {});
  assert.equal(both.problems.length, 2);
  assert.equal(both.problems[0].check.state, "down");
});

test("a custom time is a future local minute and can be beyond a browser timer", () => {
  const later = NOW + 40 * 864e5;
  assert.equal(snoozeUntil(localMinute(later), NOW), later);
  for (const value of ["", "bad", "2027-02-30T10:00", localMinute(NOW), localMinute(NOW - 60e3)])
    assert.equal(snoozeUntil(value, NOW), null);
  const needs = { problems: [{ stretch: "desk" }] };
  const text = JSON.stringify(snoozes(needs, "", NOW, { stretch: "desk", until: later }));
  assert.deepEqual(snoozes(needs, text, later - 1), { desk: later });
  assert.deepEqual(snoozes(needs, text, later), {});
});

test("no snooze for a missing start, a shared key or a broken record", () => {
  const problem = check("desk", "network", "down", { since: "2026-10-28T09:58:00Z" });
  const first = (...checks) => page(snap(checks), NOW).needs.problems[0].stretch;
  for (const since of [null, new Date(NOW + 1)]) assert.equal(first({ ...problem, since }), null);
  assert.equal(first(problem, check("desk", "network", "up")), null);
  const needs = page(snap([problem]), NOW).needs;
  const stretch = first(problem);
  const saved = (until) => JSON.stringify({ [stretch]: until });
  for (const text of ["{", "null", "[]", saved("later"), saved(NOW + 0.5), saved(Number.MAX_SAFE_INTEGER)])
    assert.deepEqual(snoozes(needs, text, NOW), {});
});

test("the demo's stretch stays the same as the demo moves with the clock", () => {
  const read = JSON.parse(readFileSync(new URL("../../demo/large.json", import.meta.url), "utf8"));
  const stretch = (now) => page(asIfNow(read, now), now).needs.problems[0].stretch;
  assert.ok(stretch(NOW));
  assert.equal(stretch(NOW), stretch(NOW + 60e3));
});

test("with nothing down or failing it needs nothing, and with no check nothing can say so", () => {
  assert.deepEqual(homelab("small").needs, { problems: [], failing: [] });
  assert.equal(page(snap([]), NOW).needs, null);
});

test("a problem leads to the Timeline at its start, as far back as the Timeline goes", () => {
  const since = (at) => page(snap([check("dns", "network", "down", { since: at })]), NOW).needs.problems[0].around;
  assert.match(since("2026-10-28T09:04:40Z"), /^timeline\?at=2026-10-28T\d\d:04$/);
  assert.equal(since("2026-10-01T09:04:40Z"), null, "the Timeline holds a week");
  assert.equal(since(undefined), null, "the check engine doesn't remember");
});

test("a problem's close-up: its stretch, what its check watches, what began near it, and the problems before it", () => {
  const read = snap(
    [
      check("dns", "network", "down", {
        since: "2026-10-28T09:04:40Z",
        outages: [
          { from: "2026-10-27T08:00:00Z", to: "2026-10-27T08:06:00Z" },
          { from: "2026-10-28T09:04:40Z", to: null },
        ],
      }),
      check("web", "apps", "down", { outages: [{ from: "2026-10-28T09:06:00Z", to: null }] }),
      check("late", "apps", "down", { outages: [{ from: "2026-10-28T09:30:00Z", to: null }] }),
    ],
    { apps: [{ name: "Resolver", url: "https://dns.example.com", check: "dns", engine: "Gatus", state: "down" }] },
  );
  const m = page(read, NOW);
  const c = checkCloseup(m, parseThing(m.needs.problems[0].href));
  assert.equal(c.check.name, "dns");
  assert.equal(+c.stretch.from, Date.parse("2026-10-28T09:04:40Z"));
  assert.deepEqual(
    c.watches.map((x) => [x.kind, x.name, x.state]),
    [["app", "Resolver", "down"]],
  );
  assert.deepEqual(
    c.near.map((i) => i.text.args.name),
    ["web"],
    "not the problem itself, nor one that began later",
  );
  assert.deepEqual(
    c.past.map((o) => +o.to),
    [Date.parse("2026-10-27T08:06:00Z")],
  );

  const ended = checkCloseup(m, { kind: "problem", source: "Gatus", name: "dns", at: c.past[0].from });
  assert.equal(+ended.stretch.to, Date.parse("2026-10-27T08:06:00Z"), "its address still opens it once it has ended");
  assert.equal(
    +checkCloseup(m, parseThing("#problem/Gatus/dns")).stretch.from,
    +c.stretch.from,
    "an alert's link says no moment, and opens the problem now",
  );
  const own = checkCloseup(m, parseThing("#check/Gatus/dns"));
  assert.equal(own.stretch, null);
  assert.equal(own.past.length, 2, "a check's own close-up has every problem it had");
  assert.equal(checkCloseup(m, parseThing("#check/Gatus/gone")), null);
  assert.equal(checkCloseup(m, parseThing("#host/Gatus/dns")), null);
});

test("a problem's close-up may act on the one thing its check watches, never on several, an app or nothing", () => {
  const acts = (lab, key) => {
    const m = homelab(lab);
    const c = m.checks.find((x) => x.key === key);
    return checkCloseup(m, { kind: "problem", source: c.source, name: c.key }).acts;
  };
  const damson = acts("large", "servers_damson");
  assert.deepEqual(
    [damson.kind, damson.source, damson.id, damson.name],
    ["host", "Cluster", "damson", "damson"],
    "Damson's check watches one host",
  );
  assert.deepEqual(damson.reach, [{ kind: "guest", n: 3, state: "unknown" }], "what it holds up, for the confirmation");
  assert.equal(acts("snapshot", "apps_films").kind, "guest", "an app beside the one thing has no controls to offer");
  assert.equal(acts("snapshot", "storage_nas"), null, "several things: the Watches list leads to each");
  assert.equal(acts("large", "apps_books"), null, "only an app");
  assert.equal(acts("large", "apps_photos-search"), null, "nothing watched");
});

test("a problem's close-up leads to Gaps where the one thing it watches has controls the owner can't take yet", () => {
  const gap = (lab, key, settings, kind = "problem") => {
    const m = homelab(lab);
    const c = m.checks.find((x) => x.key === key);
    return checkCloseup(m, { kind, source: c.source, name: c.key }, settings).gap;
  };
  // What /settings.json would say: the controls the Cluster source declares, granted or not.
  const declared = (granted) => [
    { source: "Cluster", adapter: "proxmox", id: "reboot", level: "disruptive", kind: "host", granted, write: true },
    { source: "Cluster", adapter: "proxmox", id: "start", level: "gentle", kind: "guest", granted, write: true },
  ];
  const ungranted = { password: true, controls: declared(false) };
  assert.deepEqual(
    gap("large", "servers_damson", ungranted),
    { key: "closeup.gap_controls", args: { source: "Cluster", name: "damson" } },
    "its source declares controls for a host, none granted",
  );
  assert.deepEqual(
    gap("large", "servers_damson", { password: false, controls: declared(false) }),
    { key: "closeup.gap_password", args: { source: "Cluster", name: "damson" } },
    "no password: a control needs one first",
  );
  assert.equal(gap("large", "servers_damson", { password: true, controls: declared(true) }), null, "granted");
  assert.deepEqual(
    gap("large", "servers_damson", {
      password: true,
      controls: declared(false).map((d) => ({ ...d, granted: d.kind === "guest" })),
    }),
    { key: "closeup.gap_controls", args: { source: "Cluster", name: "damson" } },
    "a guest's control granted takes no control of a host",
  );
  assert.deepEqual(
    gap("large", "servers_damson", { password: true, controls: declared(true).map((d) => ({ ...d, write: false })) }),
    { key: "closeup.gap_key", args: { source: "Cluster", name: "damson" } },
    "granted behind a key that can only read: the key comes first",
  );
  assert.equal(
    gap("large", "servers_damson", { password: false, controls: declared(false).filter((d) => d.kind !== "host") }),
    null,
    "nothing declared for its kind: nothing to promise, even with no password",
  );
  assert.equal(gap("snapshot", "storage_nas", ungranted), null, "several things watched");
  assert.equal(gap("large", "apps_photos-search", ungranted), null, "nothing watched");
  assert.equal(gap("large", "apps_books", ungranted), null, "only an app");
  assert.equal(gap("large", "servers_damson", null), null, "Settings not read");
  assert.equal(gap("large", "servers_damson", ungranted, "check"), null, "a check's own close-up isn't a problem's");
});

test("the large homelab: a problem in every area makes every area degraded", () => {
  const m = homelab("large");
  assert.equal(m.homelab.state, "degraded");
  assert.deepEqual(m.homelab.headline, { key: "status.problems", args: { n: 4 } });
  assert.deepEqual(m.homelab.summary, [
    [{ key: "status.checks_are_down", args: { n: 4, names: ["Damson", "Wi-Fi garden", "Offsite copy", "Books"] } }],
  ]);
  assert.deepEqual(
    m.problems.map((c) => [c.name, c.area]),
    [
      ["Damson", "servers"],
      ["Wi-Fi garden", "network"],
      ["Offsite copy", "storage"],
      ["Books", "apps"],
    ],
  );
  assert.deepEqual(area(m, "servers").silent, ["Office UPS"], "a UPS is silent on its own area's page");
  assert.deepEqual(area(m, "network").silent, []);
  assert.deepEqual(
    area(m, "storage").counts,
    [
      { state: "up", n: 16 },
      { state: "down", n: 1 },
      { state: "unknown", n: 1 },
    ],
    "a check with no result yet isn't counted as up",
  );
  const lookups = m.today.tiles.find((f) => f.label.key === "resolver.dns_lookups");
  assert.deepEqual(lookups.lacking, ["IoT DNS"], "a resolver that answered but gave no lookups");
  assert.deepEqual(area(m, "network").charts[0].lacking, ["IoT DNS"], "on its chart too");
  assert.deepEqual(area(m, "network").charts[0].silent, [], "and all of them answered");
  assert.equal(m.apps.links.length, 25);
  const kids = m.apps.links.find((a) => a.link.name === "Kids' corner");
  assert.deepEqual([kids.check, kids.state], [undefined, "unknown"], "an app with no check");
  assert.equal(m.chores.next.name, "Check the rack's fans");
  assert.equal(m.timeline.lanes["7d"].areas.rows.length, 5);
});

test("the demo's snapshots are left as they were read", () => {
  const read = JSON.parse(readFileSync(new URL("../../demo/large.json", import.meta.url), "utf8"));
  const before = JSON.stringify(read);
  page(read, Date.parse(read.at));
  assert.equal(JSON.stringify(read), before);
});

// ── The homelab and its areas ────────────────────────────────────────────

test("each check, area and the homelab is in the state the snapshot carries", () => {
  const m = page(
    snap([check("dns1", "network", "up"), check("dns2", "network", "down"), check("nas", "storage", "down")], {
      areas: areas({ network: "degraded", storage: "down" }),
      homelab: { state: "down" },
    }),
    NOW,
  );
  assert.deepEqual(
    m.checks.map((c) => c.state),
    ["up", "down", "down"],
  );
  assert.deepEqual(
    m.areas.map((a) => a.state),
    ["degraded", "unknown", "down", "unknown", "unknown"],
  );
  assert.equal(m.homelab.state, "down");
  assert.deepEqual(names(area(m, "network").problems), ["dns2"]);
});

test("a failing check keeps when it started failing and its time, and isn't a problem", () => {
  const m = page(snap([check("films", "apps", "failing", { since: "2026-10-28T09:59:00Z" })]), NOW);
  const [films] = m.checks;
  assert.ok(films.failing);
  assert.deepEqual(films.since, new Date("2026-10-28T09:59:00Z"));
  assert.equal(films.ms, 12);
  assert.deepEqual(m.problems, []);
});

test("a check with no result yet has no time", () => {
  const m = page(snap([check("new", "apps", "unknown")]), NOW);
  assert.equal(area(m, "apps").ms, null);
});

test("a check says what its state doesn't: its run while failing, its threshold only where its engine gives one", () => {
  const m = page(
    snap([
      check("photos", "apps", "up"),
      check("films", "apps", "failing", { run: 2 }),
      check("music", "apps", "failing", { run: 2, threshold: 0 }),
      check("books", "apps", "down", { run: 4 }),
      check("notes", "apps", "unknown"),
    ]),
    NOW,
  );
  assert.deepEqual(
    m.checks.map((c) => [c.name, c.state, c.health]),
    [
      ["photos", "up", null],
      ["films", "failing", { key: "check.failed_n", args: { run: 2, threshold: 3 } }],
      ["music", "failing", { key: "check.failed_run", args: { n: 2 } }],
      ["books", "down", null],
      ["notes", "unknown", { key: "check.no_results" }],
    ],
  );
});

test("a check's strip says how many of its results passed, and when the last failed", () => {
  // Results a minute apart up to 09:59, failing at the minutes given.
  const results = (n, failedAt = []) =>
    Array.from({ length: n }, (_, i) => ({
      ok: !failedAt.includes(59 - (n - 1 - i)),
      at: `2026-10-28T09:${String(59 - (n - 1 - i)).padStart(2, "0")}:00Z`,
      ms: 1,
    }));
  const m = page(
    snap([
      check("photos", "apps", "up", { results: results(30) }),
      check("films", "apps", "up", { results: results(30, [40, 41]) }),
      check("music", "apps", "down", { results: results(30, [57, 58, 59]) }),
      check("books", "apps", "up", { results: results(1) }),
      check("notes", "apps", "failing", { results: results(1, [59]) }),
      check("new", "apps", "unknown"),
    ]),
    NOW,
  );
  const at = (minute) => new Date(`2026-10-28T09:${minute}:00Z`);
  assert.deepEqual(
    m.checks.map((c) => [c.name, c.lately]),
    [
      ["photos", { key: "results.all", args: { n: 30 } }],
      ["films", { key: "results.last_failed", args: { n: 30, passed: 28, at: at(41) } }],
      ["music", { key: "results.newest_failed", args: { n: 30, passed: 27, at: at(59) } }],
      ["books", { key: "results.all", args: { n: 1 } }],
      ["notes", { key: "results.newest_failed", args: { n: 1, passed: 0, at: at(59) } }],
      ["new", null],
    ],
  );
});

test("an area's strip says how often all its checks passed, and which failed last and when", () => {
  const at = (minute) => `2026-10-28T09:${minute}:00Z`;
  const two = (key, failedAt) =>
    check(key, "network", "up", {
      results: [58, 59].map((minute) => ({ ok: minute !== failedAt, at: at(minute), ms: 1 })),
    });
  const lately = (...checks) => area(page(snap(checks), NOW), "network").lately;
  assert.deepEqual(lately(two("dns1"), two("dns2")), { key: "results.area_all", args: { n: 2 } });
  assert.deepEqual(lately(two("dns1", 58), two("dns2", 58)), {
    key: "results.area_last_failed",
    args: { n: 2, passed: 1, at: new Date(at(58)), names: ["dns1", "dns2"] },
  });
  assert.deepEqual(lately(two("dns1"), two("dns2", 59)), {
    key: "results.area_newest_failed",
    args: { n: 2, passed: 1, at: new Date(at(59)), names: ["dns2"] },
  });
  assert.equal(lately(check("new", "network", "unknown")), null, "with no result, nothing");
});

test("an area counts its checks by state, and its page says its problems or how many are up", () => {
  const m = page(
    snap(
      [
        check("dns1", "network", "up"),
        check("dns2", "network", "down"),
        check("nas", "storage", "up"),
        check("films", "apps", "up"),
        check("music", "apps", "failing"),
        check("books", "apps", "unknown"),
      ],
      { sections: [{ area: "servers", source: "Proxmox", title: { key: "proxmox.guests" }, rows: [] }] },
    ),
    NOW,
  );
  const apps = area(m, "apps");
  assert.deepEqual(
    [apps.up, apps.counts],
    [
      1,
      [
        { state: "up", n: 1 },
        { state: "failing", n: 1 },
        { state: "unknown", n: 1 },
      ],
    ],
  );
  assert.deepEqual(apps.summary, [[{ key: "area.checks_up_of", args: { up: 1, n: 3 } }]]);
  assert.deepEqual(area(m, "storage").summary, [[{ key: "area.checks_up", args: { n: 1 } }]], "all up");
  assert.deepEqual(area(m, "network").summary, [[{ key: "status.checks_down", args: { names: ["dns2"] } }]]);
  assert.deepEqual(area(m, "servers").summary, [[{ key: "area.no_checks" }]], "shown, with no checks");
  assert.deepEqual(
    m.areas.filter((a) => a.judged).map((a) => a.area),
    ["network", "storage", "apps"],
    "only the areas with checks are judged by them, as on the overview",
  );
});

test("an empty area's summary leaves that to its tile, and names the check engines and the silent sources", () => {
  const pihole = { name: "Pi-hole", adapter: "pihole", kind: "resolver", area: "network", answered: false };
  const m = page(snap([], { sources: [pihole], areas: areas({}, { network: ["Pi-hole"] }) }), NOW);
  assert.deepEqual(
    area(m, "network").summary.map((part) => part.map((s) => s.key)),
    [["status.no_engine"], ["source.no_answer"]],
  );
});

test("past four problems, the headline names the first three and counts the rest", () => {
  setWords(JSON.parse(readFileSync(new URL("../i18n/en/page.json", import.meta.url), "utf8")));
  const down = (n) =>
    page(
      snap(
        Array.from({ length: n }, (_, i) => check(`c${i}`, "apps", "down")),
        { homelab: { state: "down" } },
      ),
      NOW,
    ).homelab.summary[0][0].args.names;
  assert.deepEqual(down(4), ["c0", "c1", "c2", "c3"]);
  assert.deepEqual(down(6), ["c0", "c1", "c2", "3 more"]);
});

test("with a check failing and none down, the headline says nothing is down and what fails", () => {
  const up = { homelab: { state: "up" }, chores: [{ name: "Dust", source: "Chores" }] };
  const of = (...checks) => page(snap(checks, up), NOW).homelab;
  const one = of(check("web", "apps", "failing"), check("db", "apps", "up"));
  assert.equal(one.lit, "failing");
  assert.deepEqual(one.headline, { key: "status.nothing_down" });
  assert.deepEqual(one.summary, [[{ key: "status.failing_of", args: { name: "web", run: 1, threshold: 3 } }]]);
  assert.deepEqual(one.facts, [{ key: "status.fact_chores", args: { n: 1 } }], "its line already counts what fails");
  const unsaid = of(check("web", "apps", "failing", { threshold: 0 }));
  assert.deepEqual(unsaid.summary, [[{ key: "status.checks_failing", args: { n: 1, names: ["web"] } }]]);
  const two = of(check("web", "apps", "failing"), check("db", "apps", "failing"));
  assert.deepEqual(two.summary, [[{ key: "status.checks_failing", args: { n: 2, names: ["web", "db"] } }]]);
});

test("the last 24 hours: an hour a problem touched is down, one a check failed in is failing, one nobody watched is unknown", () => {
  const hour = (h) => new Date(NOW - h * 3600e3).toISOString();
  const { day } = page(
    snap(
      [
        check("web", "apps", "down", {
          watched: hour(20),
          since: hour(1.5),
          outages: [
            { from: hour(30), to: hour(26) },
            { from: hour(10), to: hour(9.5) },
            { from: hour(1.5), to: null },
          ],
        }),
        check("db", "apps", "failing", { since: hour(4) }),
        check("nas", "storage", "up", {
          results: [
            { ok: false, at: hour(6), ms: 1 },
            { ok: true, at: hour(5.9), ms: 1 },
          ],
        }),
      ],
      { homelab: { state: "degraded" } },
    ),
    NOW,
  ).homelab;
  assert.equal(day.hours.length, 24);
  assert.equal(+day.hours[23].at, NOW, "the last is this hour so far");
  // The engine says it has watched for 20 hours, so it knows nothing of the three before.
  assert.equal(
    day.hours.map((h) => h.state?.[0] ?? "-").join(""),
    "---uuuuuuuuuuduuufuffddd",
    "the problems 10 and 1.5 hours ago over the failures 6 and 4 hours ago",
  );
  assert.deepEqual([day.problems, day.ms, day.failing], [2, 2 * 3600e3, 3]);
  assert.deepEqual(
    [13, 17, 20, 22].map((i) => day.hours[i].checks.map((c) => c.name)),
    [["web"], ["nas"], ["db"], ["web", "db"]],
    "each hour names what failed in it, the problems first",
  );
  assert.equal(+day.hours[22].to, +day.hours[23].at);
});

test("with no check watched, there is no strip of the last 24 hours", () => {
  const m = page(
    snap([], { sources: [{ name: "Gatus", kind: "checkengine", answered: false }], homelab: { state: "down" } }),
    NOW,
  );
  assert.equal(m.homelab.lit, "down");
  assert.equal(m.homelab.day, null);
});

test("an area's strip lines its checks up by time, at the pace of the most frequent", () => {
  // A check every minute and one every ten, each with its last thirty
  // results, the slow one failing once two hours ago and once ten minutes ago.
  const every = (key, minutes, failedAt = []) =>
    check(key, "storage", "up", {
      results: Array.from({ length: 30 }, (_, i) => {
        const ago = (29 - i) * minutes;
        return { ok: !failedAt.includes(ago), at: new Date(NOW - ago * 60e3).toISOString(), ms: 1, why: "slow" };
      }),
    });
  const { strip } = area(page(snap([every("disk", 1), every("copy", 10, [120, 10])]), NOW), "storage");
  assert.equal(strip.length, 30);
  assert.ok(
    strip.every((r) => r.n === 2),
    "half an hour, the slow check in every tick, by its result then",
  );
  assert.deepEqual(
    strip.map((r, k) => (r.ok ? -1 : k)).filter((k) => k >= 0),
    [19, 20, 21, 22, 23, 24, 25, 26, 27, 28],
    "failing from ten minutes ago until its next result passed, and not two hours ago",
  );
  assert.deepEqual(
    [strip[19].at.getTime(), strip[19].ok, strip[19].failed.map((f) => f.check.name)],
    [NOW - 10 * 60e3, false, ["copy"]],
  );
  const fresh = every("new", 1);
  fresh.results = fresh.results.slice(-1);
  const alone = area(page(snap([fresh]), NOW), "storage").strip;
  assert.equal(alone.filter(Boolean).length, 1);
  assert.equal(alone[29].n, 1, "one result, its pace unknown, is the last tick");
});

test("the middle response time is of the checks answering", () => {
  const timed = (key, ms, state = "up") =>
    check(key, "apps", state, { results: [{ ok: state === "up", at: "2026-10-28T09:59:00Z", ms }] });
  const m = page(snap([timed("a", 30), timed("b", 10), timed("c", 20), timed("d", 5000, "failing")]), NOW);
  assert.equal(area(m, "apps").ms, 20, "a failing check's time isn't an answer");
});

test("checks with no result yet say nothing works, so neither the homelab nor its area is quiet", () => {
  const watched = "2026-10-20T08:00:00Z";
  const m = page(snap([check("a", "servers", "unknown", { watched }), check("b", "servers", "unknown")]), NOW);
  assert.deepEqual(m.homelab.headline, { key: "check.no_results" });
  assert.deepEqual(area(m, "servers").summary[0], [{ key: "check.no_results" }]);
  assert.deepEqual(tileOf(m, "servers").foot, { mark: null, text: [{ key: "check.no_results" }] });
  const one = page(snap([check("a", "servers", "unknown", { watched }), check("b", "servers", "up")]), NOW);
  assert.deepEqual(area(one, "servers").summary[0], [{ key: "area.checks_up_of", args: { up: 1, n: 2 } }]);
});

test("the quiet runs from the last problem's end, or from when the engine started watching", () => {
  const watched = "2026-10-20T08:00:00Z";
  const ended = "2026-10-27T14:20:00Z";
  const up = { areas: areas({ servers: "up" }), homelab: { state: "up" } };
  const calm = page(snap([check("a", "servers", "up", { watched })], up), NOW);
  assert.deepEqual(calm.homelab.headline, { key: "status.quiet_for", args: { ms: NOW - Date.parse(watched) } });
  const once = page(
    snap([check("a", "servers", "up", { watched, outages: [{ from: "2026-10-27T14:00:00Z", to: ended }] })], up),
    NOW,
  );
  assert.deepEqual(once.homelab.headline, { key: "status.quiet_for", args: { ms: NOW - Date.parse(ended) } });
  const unsaid = page(snap([check("a", "servers", "up")], up), NOW);
  assert.deepEqual(unsaid.homelab.headline, { key: "status.up" }, "with neither known, only that it is up");
  const chores = page(
    snap([check("a", "servers", "up")], { ...up, chores: [{ name: "Dust", source: "Chores" }] }),
    NOW,
  );
  assert.deepEqual(chores.homelab.summary, [[{ key: "status.chores", args: { n: 1 } }]]);
});

test("an area's page names the silent sources of those it names", () => {
  const every = ["Gatus", "Uptime Kuma"];
  const m = page(
    snap([check("a", "servers", "up")], {
      sources: [
        { name: "Gatus", kind: "checkengine", answered: true },
        { name: "Uptime Kuma", kind: "checkengine", answered: false, error: "timeout" },
        { name: "Office UPS", area: "servers", answered: false },
        { name: "IoT DNS", area: "network", kind: "resolver", answered: true },
      ],
      areas: areas(
        { servers: "up" },
        { servers: [...every, "Office UPS"], network: [...every, "IoT DNS"], storage: every, apps: every },
      ),
      homelab: { state: "up" },
    }),
    NOW,
  );
  assert.deepEqual(area(m, "servers").silent, ["Uptime Kuma", "Office UPS"]);
  assert.deepEqual(area(m, "network").silent, ["Uptime Kuma"]);
});

test("a silent source two areas name is named on each one's page", () => {
  const m = page(
    snap([check("a", "servers", "up")], {
      sources: [
        { name: "Gatus", kind: "checkengine", answered: true },
        { name: "Proxmox", area: "servers", storage: true, answered: false, error: "timeout" },
        { name: "Backup Server", area: "storage", storage: true, answered: false },
        { name: "Office UPS", area: "servers", answered: false },
      ],
      areas: areas(
        { servers: "up" },
        { servers: ["Gatus", "Proxmox", "Office UPS"], storage: ["Gatus", "Proxmox", "Backup Server"] },
      ),
      homelab: { state: "up" },
    }),
    NOW,
  );
  assert.deepEqual(area(m, "servers").silent, ["Proxmox", "Office UPS"]);
  assert.deepEqual(area(m, "storage").silent, ["Proxmox", "Backup Server"]);
});

test("down with no checks, the homelab says that no check engine answered, and why", () => {
  const m = page(
    snap([], {
      sources: [
        { name: "Primary DNS", area: "network", kind: "resolver", answered: false, error: "timeout" },
        { name: "Gatus", kind: "checkengine", answered: false, error: "connection refused" },
      ],
      homelab: { state: "down" },
    }),
    NOW,
  );
  assert.deepEqual(m.homelab.headline, { key: "source.no_answer", args: { names: ["Primary DNS", "Gatus"] } });
  assert.deepEqual(
    m.homelab.summary,
    [[{ key: "source.no_answer_why", args: { error: "connection refused" } }]],
    "the check engine's error, not the first silent source's",
  );
});

test("unknown with no check engine, the homelab names those Overlook reads, then the silent sources", () => {
  const m = page(
    snap([], {
      sources: [{ name: "Primary DNS", area: "network", kind: "resolver", answered: false, error: "timeout" }],
    }),
    NOW,
  );
  assert.deepEqual(m.homelab, {
    state: "unknown",
    lit: null,
    headline: { key: "status.no_checks" },
    summary: [
      [{ key: "status.no_engine", args: { engines: m.checkEngines } }],
      [{ key: "source.no_answer", args: { names: ["Primary DNS"] } }],
    ],
    facts: [],
    day: null,
  });
});

test("unknown with nothing silent, the homelab says it has no checks, and with a check engine no more", () => {
  const m = page(snap([]), NOW);
  assert.deepEqual(m.homelab, {
    state: "unknown",
    lit: null,
    headline: { key: "status.no_checks" },
    summary: [],
    facts: [],
    day: null,
  });
  assert.deepEqual(m.checkEngines, [], "its check engine has none yet: it needs no other");
});

test("with no check engine, the page names those Overlook reads, each linking its README section", () => {
  setWords(JSON.parse(readFileSync(new URL("../i18n/en/page.json", import.meta.url), "utf8")));
  const m = page(
    snap([], { sources: [{ name: "Primary DNS", area: "network", kind: "resolver", answered: true }] }),
    NOW,
  );
  const readme = "https://github.com/bnlqn/overlook";
  assert.deepEqual(m.checkEngines, [
    { key: "setup.adapter.gatus", url: `${readme}#gatus` },
    { key: "setup.adapter.uptimekuma", url: `${readme}#uptime-kuma` },
    { key: "setup.adapter.grafana", url: `${readme}#grafana` },
    { key: "setup.adapter.prometheus", url: `${readme}#prometheus-and-alertmanager` },
    { key: "setup.adapter.checkmate", url: `${readme}#checkmate` },
  ]);
  assert.deepEqual(m.homelab, {
    state: "unknown",
    lit: null,
    headline: { key: "status.no_checks" },
    summary: [[{ key: "status.no_engine", args: { engines: m.checkEngines } }]],
    facts: [],
    day: null,
  });
  const released = page(snap([], { sources: [], version: "0.5.0" }), NOW);
  assert.equal(released.checkEngines[0].url, `${readme}/blob/v0.5.0/README.md#gatus`, "a release's, at its tag");
  for (const name of ["snapshot", "small", "large"]) assert.deepEqual(homelab(name).checkEngines, [], name);
});

test("an area shown with no checks isn't counted among those its checks judge", () => {
  const m = page(
    snap([check("web", "servers", "up")], {
      sections: [{ area: "storage", title: { key: "x" }, rows: [] }],
      areas: areas({ servers: "up" }),
      homelab: { state: "up" },
    }),
    NOW,
  );
  const storage = area(m, "storage");
  assert.deepEqual([storage.shown, storage.judged], [true, false]);
});

test("an area with nothing in it isn't shown", () => {
  const m = page(
    snap([check("a", "servers", "up"), check("b", "", "up")], {
      sections: [{ area: "storage", title: { key: "x" }, rows: [] }],
    }),
    NOW,
  );
  assert.deepEqual(
    m.areas.filter((a) => a.shown).map((a) => a.area),
    ["servers", "storage"],
  );
});

// ── Parts named by their source ──────────────────────────────────────────

test("a section carries the logo of the source it came from", () => {
  const read = snap([], {
    sources: [{ name: "Proxmox", adapter: "proxmox", icon: "proxmox.svg", answered: true }],
    sections: [{ area: "servers", title: { key: "proxmox.guests" }, source: "Proxmox", rows: [] }],
  });
  assert.equal(area(page(read, NOW), "servers").sections[0].icon, "proxmox.svg");
});

test("two sources of one adapter name their parts; one alone doesn't", () => {
  const at = "2026-10-28T08:00:00Z";
  const read = snap(
    [
      { ...check("Photos", "apps", "up"), source: "Gatus" },
      { ...check("Photos", "apps", "up"), source: "Gatus Outside" },
      { ...check("Films", "apps", "up"), source: "Gatus" },
    ],
    {
      sources: [
        { name: "Primary DNS", adapter: "adguard", answered: true },
        { name: "Standby DNS", adapter: "adguard", answered: false },
        { name: "Proxmox", adapter: "proxmox", answered: true },
        { name: "Old", answered: true },
        { name: "Older", answered: true },
      ],
      sections: [
        { area: "network", title: { key: "adguard.resolver" }, source: "Primary DNS", rows: [] },
        {
          area: "servers",
          title: { key: "section.hosts" },
          source: "Proxmox",
          rows: [{ title: { name: "pve" }, thing: { kind: "host", id: "pve" } }],
        },
        {
          area: "servers",
          title: { key: "section.hosts" },
          source: "Beszel",
          rows: [{ title: { name: "nas" }, thing: { kind: "host", id: "nas" } }],
        },
        { area: "servers", title: { key: "proxmox.guests" }, source: "Proxmox", rows: [] },
      ],
      charts: [
        { area: "network", title: { key: "adguard.per_hour" }, source: "Primary DNS", series: [{ hours: [1, 2] }] },
      ],
      figures: [{ area: "network", label: { key: "adguard.today" }, source: "Primary DNS", value: 1 }],
      events: [
        { at, area: "storage", text: { key: "backuprun.event_ran_in" }, source: "Proxmox" },
        { at, area: "servers", text: { key: "x" }, source: "Old" },
      ],
      chores: [{ name: "Dust", from: "2026-11-01", source: "Primary DNS" }],
    },
  );
  const m = page(read, NOW);
  assert.equal(area(m, "network").sections[0].by, "Primary DNS", "even with the other one silent");
  assert.deepEqual(
    m.checks.map((c) => c.by),
    ["Gatus", "Gatus Outside", undefined],
    "a check is named where another engine has one of its name",
  );
  assert.deepEqual(
    area(m, "servers").hosts.rows.map((r) => r.by),
    ["Proxmox", "Beszel"],
    "a host of a section where another source's shares its title",
  );
  assert.equal(area(m, "servers").sections[0].by, undefined);
  assert.equal(area(m, "network").charts[0].by, "Primary DNS");
  assert.equal(m.today.tiles[0].by, "Primary DNS");
  assert.equal(m.chores.week[0].by, "Primary DNS");
  assert.deepEqual(
    m.timeline.items.map((e) => [e.area, e.by]),
    [
      ["storage", undefined],
      ["servers", undefined],
    ],
    "sources that don't say their adapter aren't of one adapter, and Proxmox is alone",
  );
  assert.equal(read.sections[0].by, undefined, "the snapshot's own parts are left as they were");
  const alone = page({ ...read, chores: [{ name: "Dust", source: "Proxmox" }] }, NOW);
  assert.equal(alone.chores.due[0].by, undefined, "a chore no other source's shares the list with");
  const mixed = page(
    {
      ...read,
      chores: [
        { name: "Dust", source: "Chores" },
        { name: "Nosferatu", source: "Seerr" },
      ],
    },
    NOW,
  );
  assert.deepEqual(
    mixed.chores.due.map((c) => c.by),
    ["Chores", "Seerr"],
    "chores from two sources each say where they wait",
  );
});

// ── Today ────────────────────────────────────────────────────────────────

test("figures that add up and share a label key are one tile, hour by hour, their details' numbers too", () => {
  const hours = (n) => Array(24).fill(n);
  const dns = (source, value, blocked, more = {}) => ({
    area: "network",
    icon: "shield",
    label: { key: "adguard.today" },
    adds: true,
    source,
    value,
    hours: hours(value / 24),
    within: { label: { key: "adguard.blocked" }, hours: hours(1) },
    detail: { key: "adguard.today_blocked", args: { blocked } },
    ...more,
  });
  const photos = { area: "apps", icon: "photos", label: { key: "immich.photos" }, value: 9 };
  const figures = [dns("Primary", 240, 12), photos, dns("Secondary", 48, 2)];
  const sources = [
    { name: "Primary", adapter: "adguard", answered: true },
    { name: "Secondary", adapter: "adguard", answered: true },
  ];
  const [both, alone] = page(snap([], { figures, sources }), NOW).today.tiles;
  assert.equal(both.value, 288);
  assert.deepEqual(both.hours, hours(12));
  assert.deepEqual(both.within, { label: { key: "adguard.blocked" }, hours: hours(2) });
  assert.deepEqual(both.detail.args, { blocked: 14 });
  assert.deepEqual(both.shares, [
    { label: { name: "Primary" }, value: 240 },
    { label: { name: "Secondary" }, value: 48 },
  ]);
  assert.equal(both.by, undefined, "the tile is both sources', so it names neither");
  assert.equal(alone.value, 9);
  assert.equal(figures[0].value, 240, "the snapshot's own figures are left as they were");
  assert.deepEqual(figures[0].detail.args, { blocked: 12 });
  assert.deepEqual(figures[0].within.hours, hours(1));
  const [lone] = page(
    snap([], { figures: [dns("Primary", 240, 12), dns("Secondary", 48, 2, { hours: undefined })], sources }),
    NOW,
  ).today.tiles;
  assert.deepEqual(lone.hours, [], "hours only one resolver has would mislead");
  assert.equal(lone.within, undefined, "and so would the part within them");
  const day = (n) => Array.from({ length: n }, (_, i) => i);
  const [short] = page(
    snap([], {
      figures: [
        dns("Primary", 240, 12, { hours: day(24), within: { hours: day(24) } }),
        dns("Secondary", 48, 2, { hours: day(6), within: { hours: day(6) } }),
      ],
      sources,
    }),
    NOW,
  ).today.tiles;
  assert.deepEqual(
    short.hours,
    [18, 20, 22, 24, 26, 28],
    "over the six hours both keep, the latest last, as charts are",
  );
  assert.deepEqual(short.within.hours, short.hours);
  const ups = (value) => ({ area: "servers", icon: "plug", label: { key: "nut.ups" }, value });
  assert.equal(
    page(snap([], { figures: [ups(80), ups(120)] }), NOW).today.tiles.length,
    2,
    "two UPSes' draws stay apart unless they say they add up",
  );
});

test("two hosts' guests are one tile: their units, details and meters added, split by source", () => {
  const guests = (source, up, of, cpu, tone) => ({
    area: "servers",
    label: { key: "proxmox.guests" },
    adds: true,
    source,
    value: up,
    unit: { key: "proxmox.of_up", args: { n: of } },
    detail: { key: "proxmox.hosts_online", args: { online: 1, n: 1 } },
    meters: [{ label: { key: "proxmox.cpu_meter" }, used: cpu, total: 8 }],
    tone,
  });
  const tiles = (...figures) => page(snap([], { figures }), NOW).today.tiles;
  const [tile] = tiles(guests("pve1", 7, 8, 2, "orange"), guests("pve2", 5, 5, 4));
  assert.equal(tile.value, 12);
  assert.deepEqual(tile.unit.args, { n: 13 });
  assert.deepEqual(tile.detail.args, { online: 2, n: 2 });
  assert.deepEqual(tile.meters, [{ label: { key: "proxmox.cpu_meter" }, used: 6, total: 16 }]);
  assert.equal(tile.tone, "orange", "a guest down on either host shows");
  const [one] = tiles(guests("pve1", 7, 8, 2));
  assert.equal(one.shares, undefined, "one source alone isn't split");
  const [lost] = tiles(guests("pve1", 7, 8, 2), { ...guests("pve2", 5, 5, 4), meters: undefined });
  assert.equal(lost.meters, undefined, "meters only one host has would mislead");
});

test("a figure added up from some sources of its kind names those that answered but gave none", () => {
  const dns = (name, adapter, answered = true) => ({ name, adapter, kind: "resolver", answered });
  const lookups = (source) => ({
    area: "network",
    label: { key: "resolver.dns_lookups" },
    adds: true,
    source,
    value: 1,
  });
  const sources = [
    { name: "Gatus", adapter: "gatus", kind: "checkengine", answered: true },
    dns("Primary", "adguard"),
    dns("Secondary", "adguard"),
    dns("Kids", "pihole"),
    dns("Old", "adguard", false),
    { name: "Proxmox", adapter: "proxmox", answered: true },
    { name: "Immich", adapter: "immich", answered: true },
  ];
  const tile = (...figures) => page(snap([], { sources, figures }), NOW).today.tiles[0];
  assert.deepEqual(
    tile(lookups("Primary"), lookups("Secondary")).lacking,
    ["Kids"],
    "a Pi-hole beside AdGuard Homes; one that didn't answer is said elsewhere",
  );
  assert.deepEqual(tile(lookups("Kids"), lookups("Primary")).lacking, ["Secondary"]);
  assert.deepEqual(tile(lookups("Primary"), lookups("Secondary"), lookups("Kids")).lacking, []);
  const guests = { area: "servers", label: { key: "proxmox.guests" }, adds: true, source: "Proxmox", value: 3 };
  assert.deepEqual(tile(guests).lacking, [], "a source with no kind lacks none");
});

test("figures that share a join key are one tile, the first's number first; alone, each stays", () => {
  const library = { key: "servarr.library" };
  const films = {
    area: "apps",
    label: { key: "radarr.films" },
    value: 412,
    unit: { key: "radarr.unit", args: { n: 412 } },
    detail: { key: "radarr.this_week", args: { n: 3 } },
    join: library,
    part: { label: { key: "radarr.films" }, value: 2600, tone: "orange" },
  };
  const shows = {
    ...films,
    label: { key: "sonarr.shows" },
    value: 38,
    part: { label: { key: "sonarr.shows" }, value: 1300 },
  };
  const photos = { area: "apps", label: { key: "immich.photos" }, value: 9 };
  const tiles = (...figures) => page(snap([], { figures }), NOW).today.tiles;
  const [tile, other] = tiles(films, photos, shows);
  assert.equal(tile.label, library);
  assert.equal(tile.value, 412, "the films' number leads");
  assert.equal(tile.detail, undefined, "each one's line moves to its part");
  assert.deepEqual(names(tile.also), [undefined], "the shows follow, as they are");
  assert.equal(tile.also[0].value, 38);
  assert.deepEqual(
    tile.shares.map((s) => s.value),
    [2600, 1300],
  );
  assert.equal(tile.wide, false, "two figures fit one tile");
  assert.equal(other.label.key, "immich.photos");
  assert.deepEqual(
    tiles(films, photos).map((f) => f.label.key),
    ["radarr.films", "immich.photos"],
    "films alone keep their own tile",
  );
  const [twin] = tiles({ ...films, by: "Radarr" }, { ...films, by: "Radarr 4K" });
  assert.deepEqual(
    twin.shares.map((s) => s.by),
    ["Radarr", "Radarr 4K"],
    "two Radarrs' parts say whose they are",
  );
  const [wide] = tiles(films, shows, { ...shows, value: 7 });
  assert.equal(wide.wide, true, "three figures make a tile two columns wide");
});

test("figures take as many columns as make their rows even", () => {
  assert.equal(evenColumns(8, 6), 4, "8 in rows of 4, not 6 and 2");
  assert.equal(evenColumns(6, 6), 6);
  assert.equal(evenColumns(7, 6), 4);
  assert.equal(evenColumns(25, 6), 5);
  assert.equal(evenColumns(0, 6), 1);
});

// ── The areas' charts ────────────────────────────────────────────────────

test("charts that add up and share a title key are one, over the hours they all have", () => {
  const chart = (source, n, v, more = {}) => ({
    area: "network",
    title: { key: "adguard.per_hour" },
    adds: true,
    source,
    series: [
      { label: { key: "adguard.lookups" }, hours: Array(n).fill(v) },
      { label: { key: "adguard.blocked" }, hours: Array(n).fill(1) },
    ],
    ...more,
  });
  const charts = [chart("Primary", 168, 10), chart("Standby", 24, 4), chart("Other", 24, 9, { adds: false })];
  const [both, apart] = area(page(snap([], { charts }), NOW), "network").charts;
  assert.equal(both.series[0].hours.length, 24, "a week and a day make a day");
  assert.deepEqual(both.series[0].hours, Array(24).fill(14));
  assert.deepEqual(both.series[1].hours, Array(24).fill(2));
  assert.deepEqual(
    both.sources.map((s) => [s.name, s.hours.length, s.hours[0]]),
    [
      ["Primary", 24, 10],
      ["Standby", 24, 4],
    ],
  );
  assert.equal(apart.source, "Other", "one that doesn't add up stays apart");
  assert.equal(charts[0].series[0].hours.length, 168, "the snapshot's own charts are left as they were");
  const [alone] = area(page(snap([], { charts: [chart("Primary", 168, 10)] }), NOW), "network").charts;
  assert.equal(alone.series[0].hours.length, 168);
  assert.deepEqual(names(alone.sources), ["Primary"]);
});

test("levels from several sources are one chart, their lines side by side over the hours they all have", () => {
  const cpu = (source, lines, n) => ({
    area: "servers",
    title: { key: "chart.processor" },
    measures: true,
    source,
    series: lines.map((name, k) => ({ label: { name }, hours: Array.from({ length: n }, () => 10 * (k + 1)) })),
  });
  const [one] = area(
    page(snap([], { charts: [cpu("Cluster", ["alder", "birch"], 5), cpu("Vault", ["vault"], 3)] }), NOW),
    "servers",
  ).charts;
  assert.deepEqual(
    one.series.map((s) => [s.label.name, s.hours.length]),
    [
      ["alder", 3],
      ["birch", 3],
      ["vault", 3],
    ],
  );
  assert.equal(one.series[1].hours[0], 20, "never added up");
  assert.deepEqual(names(one.sources), ["Cluster", "Vault"]);
  assert.equal(one.by, undefined);
});

test("today's lookups stand to the same whole hours of yesterday, from the resolvers that keep them", () => {
  const now = +new Date(2026, 9, 28, 3, 30);
  const dns = (source, hours) => ({
    figure: {
      area: "network",
      label: { key: "resolver.dns_lookups" },
      source,
      value: 100,
      adds: true,
      hours: hours.slice(-24),
      detail: { key: "resolver.blocked_percent", args: { blocked: 25 } },
    },
    chart: { area: "network", title: { key: "resolver.lookups_per_hour" }, source, adds: true, series: [{ hours }] },
  });
  // Three whole hours of 12 today against three of 10 yesterday, and the hour now is in left out of both.
  const kept = dns("One", [...Array(24).fill(10), 12, 12, 12, 1]);
  const day = dns("Two", Array(24).fill(50));
  const said = (...all) =>
    page(snap([], { figures: all.map((d) => d.figure), charts: all.map((d) => d.chart) }), now).today.strip[0].change;
  const { share, of, total } = said(kept, day);
  assert.deepEqual([Math.round(share * 100), of, total], [20, 1, 2]);
  assert.equal(said(day), null, "none keeps yesterday");
});

// ── The week ─────────────────────────────────────────────────────────────

test("the week is cells of four hours from midnight six days ago to now, each in its worst state", () => {
  const now = new Date(2026, 9, 28, 12, 0);
  const at = (d, h) => new Date(2026, 9, d, h).toISOString();
  const read = snap(
    [
      check("nas", "storage", "down", {
        watched: at(10, 0),
        outages: [{ from: at(20, 0), to: at(23, 0) }, { from: at(28, 11) }],
      }),
      check("copy", "storage", "failing", { since: at(28, 5), watched: at(24, 9) }),
      check("web", "servers", "up", { watched: at(24, 9), outages: [{ from: at(10, 0), to: at(11, 0) }] }),
    ],
    {
      events: [{ at: at(27, 2), area: "storage", text: { key: "backuprun.event_made" }, tone: "red" }],
    },
  );
  const { days, rows, start, end } = page(read, +now).timeline.lanes["7d"].areas;
  assert.equal(days.length, 7);
  assert.deepEqual(days[0], { at: new Date(2026, 9, 22), left: 0 });
  assert.ok(days.every((d, i) => !i || d.left > days[i - 1].left) && days[6].left < 1);
  const [servers, storage] = rows;
  assert.equal(storage.cells.length, 6 * 6 + 4, "six whole days, and today up to the cell now is in");
  assert.deepEqual([start, end], [+new Date(2026, 9, 22), +new Date(2026, 9, 28, 16)], "cell after cell by the clock");
  assert.equal(servers.problems, 0, "an outage before the week isn't on it");
  assert.equal(servers.cells[0].state, "unknown", "nothing watched it yet");
  assert.equal(servers.cells.at(-1).state, "up");
  const states = storage.cells.map((c) => c.state);
  assert.deepEqual(states.slice(0, 6), Array(6).fill("down"), "one that began before the week starts with it");
  assert.equal(states[6], "up", "and ends where it ended");
  assert.deepEqual(states.slice(-4), ["up", "failing", "down", "down"], "a problem over a failing check");
  assert.deepEqual(
    storage.cells.at(-1).checks.map((c) => c.name),
    ["nas", "copy"],
    "the worst named first",
  );
  assert.equal(storage.down, 864e5 + 3600e3, "down in all, within the week");
  assert.equal(storage.cells.flatMap((c) => c.events).length, 1);
});

test("the lanes are the areas, or the checks, those that need the owner first", () => {
  const checks = [check("b", "apps", "up"), check("a", "apps", "up"), check("z", "apps", "failing")];
  const { lanes } = page(snap(checks), NOW).timeline;
  assert.equal(lanes["24h"].areas.rows[0].cells.length, 24, "an hour each over a day");
  assert.deepEqual(
    lanes["24h"].checks.rows.map((r) => r.check.name),
    ["z", "a", "b"],
  );
});

test("a failed result alerted from the threshold on, and only in a stretch that did", () => {
  const at = (m) => new Date(NOW - (10 - m) * 60e3).toISOString();
  const results = [1, 0, 1, 0, 0, 0, 0].map((ok, m) => ({ ok: !!ok, at: at(m), ms: 1 }));
  const read = snap([
    { ...check("dns", "network", "down"), results, threshold: 3, run: 4, outages: [{ from: at(3), to: null }] },
  ]);
  const m = page(read, NOW);
  const alerted = [false, false, false, false, false, true, true];
  assert.deepEqual(
    m.checks[0].recent.map((r) => r.alerted),
    alerted,
  );
  assert.deepEqual(
    area(m, "network")
      .strip.filter(Boolean)
      .map((r) => r.alerted),
    alerted,
    "an area's moment as its worst check's",
  );
});

test("notices are the worst first, and each knows the thing it is about where that has a close-up", () => {
  const { notices } = homelab("snapshot");
  const tones = notices.map((n) => n.row.tone);
  assert.deepEqual(
    tones,
    tones.toSorted((a, b) => (a === b ? 0 : a === "red" ? -1 : 1)),
  );
  const guest = notices.find((n) => n.row.thing?.kind === "guest");
  assert.deepEqual(guest.open, { kind: "guest", source: guest.source, id: guest.row.thing.id });
  assert.ok(
    notices.some((n) => n.open === null),
    "and one with none opens its area",
  );
});

test("a problem on the timeline opens that problem, and a check in its list the problem it is, or itself", () => {
  const from = NOW - 3600e3;
  const outages = [{ from: new Date(from).toISOString() }];
  const m = page(snap([check("dns", "network", "down", { outages, since: outages[0].from }), check("web")]), NOW);
  const [dns, web] = m.checks;
  assert.equal(m.timeline.items[0].href, checkAddress(dns, dns.outages[0].from));
  assert.deepEqual(Object.fromEntries(checkList(m.checks).rows.map((r) => [r.name, r.href])), {
    dns: checkAddress(dns, dns.since),
    web: checkAddress(web),
  });
});

test("an event that went wrong is a notice at most, never a problem's colour", () => {
  const e = { at: new Date(NOW - 3600e3).toISOString(), area: "apps", icon: "pr", tone: "red", text: { name: "x" } };
  const m = page(snap([], { events: [e] }), NOW);
  assert.equal(m.timeline.items[0].mark.tone, "orange");
});

test("a chart has the stretches of its area's checks, the ones that alerted and the one failing now", () => {
  const at = (h) => new Date(NOW - h * 3600e3).toISOString();
  const chart = { area: "network", title: { key: "x" }, source: "DNS", adds: true, series: [{ hours: [1, 2] }] };
  const read = snap(
    [
      check("dns", "network", "up", { outages: [{ from: at(5), to: at(4) }] }),
      check("loss", "network", "failing", { since: at(2) }),
      check("web", "apps", "up", { outages: [{ from: at(5), to: at(4) }] }),
    ],
    { charts: [chart] },
  );
  assert.deepEqual(
    area(page(read, NOW), "network").charts[0].stretches.map((s) => [s.name, s.state, s.to && +s.to]),
    [
      ["dns", "down", NOW - 4 * 3600e3],
      ["loss", "failing", null],
    ],
  );
});

// ── The apps, the tools and the chores ───────────────────────────────────

test("a link's check is the one of its name in the check engine the snapshot names, in its state", () => {
  const photos = (source, state) => ({ ...check("Photos", "apps", state), source });
  const read = snap([photos("Gatus", "up"), photos("Gatus Outside", "down")], {
    apps: [
      { name: "Photos", check: "Photos", engine: "Gatus Outside", state: "down" },
      { name: "Films", check: "Films", state: "unknown" },
      { name: "Notes", state: "unknown" },
    ],
    tools: [{ name: "Gatus", check: "Photos", engine: "Gatus", state: "up" }],
  });
  const m = page(read, NOW);
  const [outside, unknown, none] = m.apps.links;
  assert.deepEqual([outside.check.source, outside.state], ["Gatus Outside", "down"]);
  assert.deepEqual([m.tools[0].check.source, m.tools[0].state], ["Gatus", "up"]);
  assert.deepEqual([unknown.check, unknown.state], [undefined, "unknown"], "a check no check engine has");
  assert.deepEqual([none.check, none.state], [undefined, "unknown"], "a link with no check");
});

test("chores group by the viewer's today: due, with no day too, this week, and the next after it", () => {
  const chores = [
    { name: "later", from: "2026-11-20" },
    { name: "tomorrow", from: "2026-10-29" },
    { name: "today", from: "2026-10-28" },
    { name: "in six days", from: "2026-11-03" },
    { name: "in a week", from: "2026-11-04" },
    { name: "overdue", from: "2026-10-01" },
    { name: "whenever" },
  ];
  const by = page(snap([], { chores }), +new Date(2026, 9, 28, 23, 59)).chores;
  assert.deepEqual(names(by.due), ["overdue", "today", "whenever"]);
  assert.deepEqual(names(by.week), ["tomorrow", "in six days"]);
  assert.equal(by.next.name, "in a week");
  assert.equal(+by.next.from, +new Date(2026, 10, 4), "a day is midnight where the page is viewed");
  assert.equal(page(snap([]), NOW).chores.next, null);
  assert.equal(by.waiting, 3, "what waits now: those due, and the updates, of which there are none");
  const merge = [
    { name: "Bump", url: "https://github.com/example/homelab/pull/1", at: "2026-10-28T06:00:00Z", source: "GitHub" },
  ];
  assert.equal(page({ ...snap([], { chores }), updates: merge }, NOW).chores.waiting, 4, "an update waits too");
});

test("the chores are grouped by kind, in the plan's order, the oldest first, with how many wait now", () => {
  const m = homelab("snapshot");
  const said = (chores) => chores.groups.map((g) => [g.id, g.rows.length, g.waiting]);
  assert.deepEqual(said(m.chores), [
    ["updates", 7, 7],
    ["requests", 2, 2],
    ["adopt", 3, 3],
    ["certificates", 2, 2],
    ["batteries", 1, 1],
    ["list", 3, 2],
  ]);
  const [updates, , , certificates, , list] = m.chores.groups;
  assert.ok(
    ["Zigbee2MQTT", "calendar", "ap-hall", "Update dependency astro to v7.2.1"].every((name) =>
      names(updates.rows).includes(name),
    ),
    "a pull request, an app's own, a device's and Home Assistant's are all updates",
  );
  assert.equal(updates.rows[0].name, "Update dependency astro to v7.2.1");
  assert.deepEqual(
    certificates.rows.map((c) => [c.name, c.left]),
    [
      ["nas.example.com", 9],
      ["*.example.com, example.com", 18],
    ],
  );
  assert.deepEqual([list.rows.at(-1).name, list.rows.at(-1).later], ["Swap the offsite backup disk", true]);
  assert.equal(m.chores.first.length, 5);

  assert.equal(choresOf(m.chores, "").waiting, m.chores.waiting);
  assert.deepEqual(said(choresOf(m.chores, "list")), [["list", 3, 2]]);
  assert.equal(choresOf(m.chores, "list").waiting, 2, "the line counts what the chip keeps to");
  assert.equal(parseChores("?kind=updates"), "updates");
  assert.equal(parseChores("?kind=nonsense"), "");
  assert.equal(parseChores(""), "");
});

// ── The demo ─────────────────────────────────────────────────────────────

test("the demo's snapshot moves to now, every time in it, a text's too, and nothing else", () => {
  const read = {
    at: "2026-10-28T09:30:00Z",
    checks: [
      { name: "2026", since: "2026-10-28T09:04:40.5+01:00", results: [{ at: "2026-10-28T09:29:40Z", ms: 1.2 }] },
    ],
    events: [
      {
        at: "2026-10-28T00:30:00Z",
        text: { key: "backuprun.event_ran_in", args: { at: "2026-10-28T00:30:00Z", ms: 512000 } },
      },
    ],
  };
  const now = Date.parse("2026-11-02T15:00:00Z");
  const moved = asIfNow(read, now);
  assert.equal(moved.at, "2026-11-02T15:00:00.000Z");
  assert.equal(moved.checks[0].since, "2026-11-02T13:34:40.500Z");
  assert.equal(moved.checks[0].results[0].at, "2026-11-02T14:59:40.000Z");
  assert.equal(moved.events[0].text.args.at, "2026-11-02T06:00:00.000Z");
  assert.equal(moved.events[0].text.args.ms, 512000);
  assert.equal(moved.checks[0].name, "2026");
  assert.equal(
    asIfNow({ ...read, chores: [{ from: "2026-10-27" }] }, now).chores[0].from,
    "2026-11-01",
    "a day, by whole days",
  );
  assert.equal(read.at, "2026-10-28T09:30:00Z", "the snapshot read stays as it was");
});

test("the demo's figures since midnight add up to the hours drawn under them, whatever the viewer's hour", () => {
  const read = JSON.parse(readFileSync(new URL("../../demo/snapshot.json", import.meta.url), "utf8"));
  for (const hour of [1, 9, 23]) {
    const now = +new Date(2026, 9, 28, hour, 30);
    const { strip, chart } = page(asIfNow(read, now), now).today;
    const [lookups, blocked] = chart.map((s) => s.hours.reduce((a, v) => a + v, 0));
    assert.equal(chart[0].hours.length, hour + 1);
    assert.equal(strip[0].value, lookups);
    assert.equal(strip[1].detail.args.n, blocked);
  }
});

// The hosts list: every source's hosts in one list, each unknown, since no
// check watches one, and with the tone its source gave it, sorted, narrowed
// and kept in the address.
const hosts = (source, rows) => ({
  area: "servers",
  source,
  title: { key: "section.hosts" },
  rows: rows.map(([name, tone, cpu, ms]) => ({
    title: { name },
    tone,
    thing: { kind: "host", id: name, uptime: ms },
    value: ms ? { key: "x.up_for", args: { ms } } : { key: "x.offline" },
    meters: cpu === undefined ? undefined : [{ label: { key: "x.cpu_meter" }, used: cpu, total: 10 }],
  })),
});

test("hostList joins every source's hosts, each unknown, with what its source says kept apart", () => {
  const list = hostList([
    hosts("Proxmox", [["pve", undefined, 5, 1000]]),
    hosts("Beszel", [
      ["nas", "red"],
      ["vps", "gray"],
    ]),
  ]);
  assert.deepEqual(
    list.rows.map((r) => [r.name, r.source, r.state, r.tone, r.cpu, r.up]),
    [
      ["pve", "Proxmox", "unknown", null, 0.5, 1000],
      ["nas", "Beszel", "unknown", "red", null, null],
      ["vps", "Beszel", "unknown", "gray", null, null],
    ],
  );
  assert.equal(hostList([]), null);
});

test("narrow sorts by state, then by name, and searches, searches and filters", () => {
  const { rows } = hostList([
    hosts("Proxmox", [
      ["pve", undefined, 5, 1000],
      ["alder", undefined, 9, 2000],
    ]),
    hosts("Beszel", [["nas", "red"]]),
  ]);
  const names = (view) => narrow(rows, view).map((r) => r.name);
  assert.deepEqual(names({}), ["alder", "nas", "pve"]);
  assert.deepEqual(names({ sort: "cpu", desc: true }), ["alder", "pve", "nas"]);
  assert.deepEqual(names({ sort: "cpu" }), ["pve", "alder", "nas"], "a host with no reading is last either way");
  assert.deepEqual(names({ q: " PV" }), ["pve"]);
  assert.deepEqual(names({ state: "unknown" }), ["alder", "nas", "pve"]);
  assert.deepEqual(names({ source: "Beszel" }), ["nas"]);
});

test("a view round-trips through the address, and a head sorts then reverses", () => {
  const view = { q: "pv e", state: "down", sort: "cpu", desc: true };
  assert.deepEqual(parseView(viewQuery(view)), view);
  assert.equal(viewQuery({}), "");
  assert.deepEqual(parseView("?sort=bogus&state=nonsense"), {});
  assert.deepEqual(nextSort({}, "cpu"), { sort: "cpu", desc: true });
  assert.deepEqual(nextSort({ sort: "cpu", desc: true }, "cpu"), { sort: "cpu" });
  assert.deepEqual(nextSort({}, "name"), { sort: "name" });
  assert.deepEqual(nextSort({ sort: "name" }, "name"), { sort: "name", desc: true });
});

test("a client's list narrows by its segment and its Wi-Fi, says whose it is and when it was last seen", () => {
  const client = (name, joins, segment, more = {}) => ({
    title: { name },
    ...more,
    thing: {
      kind: "client",
      id: name,
      facts: [
        { label: { key: "unifi.fact.joins" }, value: joins },
        { label: { key: "unifi.fact.segment" }, value: { name: segment } },
      ],
      ...more.thing,
    },
  });
  const on = (wifi) => ({ key: "unifi.joins_wifi", args: { device: "ap-hall", wifi } });
  const rows = thingLists(
    [
      {
        source: "UniFi",
        title: { key: "unifi.clients" },
        rows: [
          client("tablet", on("Home"), "Kids", { value: { key: "unifi.up_for", args: { ms: 5000 } } }),
          client("plug", on("IoT"), "IoT", {
            thing: { seen: { first: "2026-10-01T00:00:00Z", last: "2026-10-02T00:00:00Z", new: false } },
          }),
          client("nas", { key: "unifi.joins_port", args: { device: "switch", port: 1 } }, "LAN"),
        ],
      },
    ],
    new Map([["client/UniFi/tablet", { state: "up", person: "Noor" }]]),
  )[0].rows;
  const names = (view) => narrow(rows, view).map((r) => r.name);
  assert.deepEqual(names({ segment: "Kids" }), ["tablet"]);
  assert.deepEqual(names({ wifi: "IoT" }), ["plug"]);
  assert.deepEqual(names({ sort: "person" }), ["tablet", "nas", "plug"], "nobody's come last");
  // Here now comes before any moment, and what no memory says comes last.
  assert.deepEqual(names({ sort: "last", desc: true }), ["tablet", "plug", "nas"]);
  const view = { segment: "Kids", wifi: "Home", sort: "last", desc: true };
  assert.deepEqual(parseView(viewQuery(view)), view);
  assert.deepEqual(nextSort({ wifi: "Home", all: true }, "name"), { wifi: "Home", sort: "name" });
});

test("two lists of a page keep their views apart in one address, each under its prefix", () => {
  const routes = { q: "dash", sort: "to", desc: true };
  const query = `?${[viewQuery({ state: "down" }).slice(1), viewQuery(routes, "routes.").slice(1)].join("&")}`;
  assert.deepEqual(parseView(query), { state: "down" });
  assert.deepEqual(parseView(query, "routes."), routes);
  assert.deepEqual(parseView(query, "resolvers."), {});
});

test("a host's close-up holds its row, its guests and its own lines", () => {
  const area = homelab("snapshot").areas.find((a) => a.area === "servers");
  const c = hostCloseup(area, "Proxmox", "pve");
  assert.equal(c.host.name, "pve");
  assert.equal(c.guests.length, 8);
  assert.ok(c.charts.length && c.charts.every((x) => x.series.length === 1 && x.series[0].label.name === "pve"));
  // No guest says it runs on one of Beszel's hosts.
  assert.deepEqual(hostCloseup(area, "Beszel", "nas").guests, []);
  assert.equal(hostCloseup(area, "Proxmox", "nowhere"), null);
  // A cluster's guests are each its node's.
  const lab = homelab("large").areas.find((a) => a.area === "servers");
  assert.deepEqual([...new Set(hostCloseup(lab, "Cluster", "alder").guests.map((g) => g.host))], ["alder"]);
});

test("the network's things are lists by kind, and leave the sections", () => {
  const network = area(homelab("snapshot"), "network");
  assert.deepEqual(
    network.lists.map((l) => [l.kind, l.rows.length]),
    [
      ["client", 40],
      ["device", 6],
      ["port", 23],
      ["wifi", 3],
      ["segment", 3],
    ],
  );
  assert.ok(
    network.sections.every((s) => !s.rows.some((r) => r.thing)),
    "a section of things is a list, not a section",
  );
  const devices = network.lists[1].rows;
  const garden = devices.find((d) => d.name === "ap-garden");
  assert.deepEqual(
    [garden.state, garden.tone],
    ["unknown", "orange"],
    "what its source says is its tone, not its state",
  );
  assert.ok(devices.find((d) => d.name === "gateway").cpu > 0, "a device keeps its meters as columns");
  assert.equal(area(homelab("large"), "network").lists, null);
});

test("the map hangs each device from the one it joins through, its clients counted and the watched ones drawn", () => {
  const { map } = area(homelab("snapshot"), "network");
  const tree = (n) => [
    [n.row.name, n.port, n.wifi, n.cable, n.row.state].join(" "),
    ...(n.children.length ? [n.children.map(tree)] : []),
  ];
  assert.equal(map.joined, true);
  assert.deepEqual(map.roots.map(tree), [
    [
      "gateway 0 0 2 up",
      [
        [
          "switch-rack 1 0 6 unknown",
          [
            ["ap-hall 2 12 0 unknown", [["ap-garden 0 0 0 unknown"]]],
            ["switch-study 11 0 7 unknown"],
            ["ap-loft 12 11 0 unknown"],
            ["pi-garage 6 0 0 down"],
            ["nas 9 0 0 up"],
          ],
        ],
      ],
    ],
  ]);
  assert.equal(area(homelab("large"), "network").map, null, "no source gives devices");
});

// The rows of one of UniFi's sections in what was read, by their things' names.
const rowsIn = (read, key) => {
  const { rows } = read.sections.find((s) => s.title.key === key);
  return Object.fromEntries(rows.map((r) => [r.title.name, r.thing]));
};

test("a map whose source says no uplink says so, and one that goes round in a ring still draws every device", () => {
  const count = (n) => 1 + n.children.filter((c) => c.row.kind === "device").reduce((sum, c) => sum + count(c), 0);
  const ring = homelab("snapshot", (read) => {
    rowsIn(read, "unifi.devices").gateway.uplink = { device: "00:00:5e:00:53:24", port: 3 };
  });
  const { roots } = area(ring, "network").map;
  assert.deepEqual([roots.length, count(roots[0])], [1, 6]);
  const apart = homelab("snapshot", (read) => {
    for (const d of Object.values(rowsIn(read, "unifi.devices"))) delete d.uplink;
  });
  const { map } = area(apart, "network");
  assert.deepEqual([map.joined, map.roots.length], [false, 6]);
});

test("a switch's front says what each port holds, and which should answer and doesn't", () => {
  const network = area(homelab("snapshot"), "network");
  assert.deepEqual(
    network.fronts.map((f) => [f.row.name, f.ports.length]),
    [
      ["gateway", 5],
      ["switch-rack", 26],
      ["switch-study", 8],
    ],
  );
  const { ports } = network.fronts[1];
  const said = (n) => {
    const p = ports[n - 1];
    return [p.n, p.speed, p.poe, p.down, p.on.map((r) => r.name).join()];
  };
  assert.deepEqual(said(2), [2, 1000, true, false, "ap-hall"]);
  assert.deepEqual(said(6), [6, 1000, true, true, "pi-garage"], "its check is down");
  assert.deepEqual(said(20), [20, 0, false, false, ""]);
  assert.equal(thingCloseup(network, "device", "UniFi", "00:00:5e:00:53:24").front.ports.length, 26);
  assert.equal(thingCloseup(network, "device", "UniFi", "00:00:5e:00:53:21").front, null, "an access point lists none");
});

test("a device that went keeps its place on the port it was last on, where nothing answers now", () => {
  const m = homelab("snapshot", (read) => {
    const ports = rowsIn(read, "unifi.devices")["switch-rack"].ports;
    ports[11] = { n: 12 };
    read.told.push({ thing: "device/UniFi/00:00:5e:00:53:22", check: "Standby DNS", state: "down", from: {} });
  });
  const p = area(m, "network").fronts[1].ports[11];
  assert.deepEqual([p.n, p.id, p.down, p.on[0].name], [12, null, true, "ap-loft"]);
});

test("a segment's addresses are held, kept, in the DHCP range, new or free", () => {
  const network = area(homelab("snapshot"), "network");
  const { addresses } = thingCloseup(network, "segment", "UniFi", "IoT");
  assert.deepEqual([addresses.net, addresses.cells.length], ["198.51.100.0/24", 256]);
  const at = (n) => [addresses.cells[n].ip, addresses.cells[n].as, addresses.cells[n].row?.name ?? null];
  assert.deepEqual(at(1), ["198.51.100.1", "kept", null], "the gateway's own");
  assert.deepEqual(at(40), ["198.51.100.40", "kept", "printer"]);
  assert.deepEqual(at(41), ["198.51.100.41", "held", "pi-garage"]);
  assert.deepEqual(at(68), ["198.51.100.68", "new", "bulb-loft"]);
  assert.deepEqual(at(49), ["198.51.100.49", "free", null]);
  assert.deepEqual(at(50), ["198.51.100.50", "range", null]);
  assert.deepEqual(at(199), ["198.51.100.199", "range", null]);
  assert.deepEqual(at(200), ["198.51.100.200", "free", null]);

  const other = area(
    homelab("snapshot", (read) => {
      const { LAN, IoT } = rowsIn(read, "unifi.segments");
      LAN.range.net = "192.0.0.0/16";
      delete IoT.range;
    }),
    "network",
  );
  assert.equal(thingCloseup(other, "segment", "UniFi", "LAN").addresses, null, "more than a map can show");
  assert.equal(thingCloseup(other, "segment", "UniFi", "IoT").addresses, null, "none its source says");
});

test("a client's close-up holds its port, its Wi-Fi and its segment, and a segment's what is on it", () => {
  const network = area(homelab("snapshot"), "network");
  const client = network.lists[0].rows.find((r) => r.name === "phone-kim");
  const c = thingCloseup(network, "client", "UniFi", client.id);
  assert.deepEqual(
    c.ties.map((t) => [t.row.kind, t.row.name]),
    [
      ["device", "ap-hall"],
      ["wifi", "Home"],
      ["segment", "LAN"],
    ],
  );
  const wired = network.lists[0].rows.find((r) => r.name === "desk-pc");
  assert.deepEqual(
    thingCloseup(network, "client", "UniFi", wired.id).ties.map((t) => [t.row.kind, t.row.name]),
    [
      ["port", "switch-rack · Port 3"],
      ["segment", "LAN"],
    ],
  );
  const segment = network.lists[4].rows.find((r) => r.name === "Guest");
  const held = thingCloseup(network, "segment", "UniFi", segment.id).held;
  assert.deepEqual(
    held.map((h) => [h.kind, h.rows.length]),
    [
      ["client", 4],
      ["wifi", 1],
    ],
  );
  assert.equal(thingCloseup(network, "client", "UniFi", "nowhere"), null);
  assert.equal(thingCloseup(network, "client", "Omada", client.id), null);
});

test("a close-up's trail is the last five things come through by links, cut where the owner goes back", () => {
  const at = (n) => ({ name: `n${n}`, href: `/network/clients#client/UniFi/${n}` });
  let items = [];
  for (let n = 1; n <= 6; n++) ({ items } = followTrail(items, at(n), `#client/UniFi/${n + 1}`));
  assert.deepEqual(
    items.map((x) => x.name),
    ["n2", "n3", "n4", "n5", "n6"],
  );
  const kept = { to: "#client/UniFi/7", items };
  assert.deepEqual(cutTrail(kept, "#client/UniFi/7"), items, "where the link led");
  assert.deepEqual(cutTrail(kept, "#client/UniFi/4"), [at(2), at(3)], "back to one of them");
  assert.deepEqual(cutTrail(kept, "#client/UniFi/99"), [], "opened from its row");
  assert.deepEqual(cutTrail(undefined, "#client/UniFi/1"), []);
});

test("a thing's address keeps its colons, round-trips, and a view names its list", () => {
  const address = thingAddress("client", "UniFi", "00:00:5e:00:53:41");
  assert.equal(address, "#client/UniFi/00:00:5e:00:53:41");
  assert.deepEqual(parseThing(address), { kind: "client", source: "UniFi", name: "00:00:5e:00:53:41" });
  assert.deepEqual(parseThing(thingAddress("port", "UniFi", "00:00:5e:00:53:20/3")), {
    kind: "port",
    source: "UniFi",
    name: "00:00:5e:00:53:20/3",
  });
  for (const bad of ["", "#thing/a/b", "#client/a", "#client/a/b/c"]) assert.equal(parseThing(bad), null);
  assert.deepEqual(parseView(viewQuery({ sort: "bands" })), { sort: "bands" });
  // The list is the page's address now, never a query.
  assert.deepEqual(parseView("?list=wifi"), {});
});

test("Storage lists its stores, backups, backup runs and sync folders, each a close-up of its own", () => {
  const area = homelab("snapshot").areas.find((a) => a.area === "storage");
  assert.deepEqual(
    area.lists.map((l) => l.kind),
    ["store", "backup", "backuprun", "folder"],
  );
  for (const key of ["store.section", "pbs.backups", "backuprun.section", "syncthing.folders"])
    assert.ok(!area.sections.some((s) => s.title.key === key), `${key} is a list, not a section`);
  const stores = area.lists[0].rows;
  const tank = stores.find((r) => r.id === "tank");
  assert.deepEqual([tank.state, tank.tone], ["unknown", null], "no check watches a store");
  assert.equal(tank.health, undefined);
  assert.deepEqual(
    tank.facts.map((f) => [f.label.key, f.value.args.n]),
    [
      ["store.fact.room", 55],
      ["store.fact.size", 7696581394432],
    ],
  );
  assert.ok(
    stores.some((r) => r.id === "tank#2"),
    "two stores of one name keep an address each",
  );
  assert.deepEqual(narrow(stores, { sort: "room", desc: true })[0].id, "tank#2");
  const folder = thingCloseup(area, "folder", "Syncthing", "Documents");
  assert.deepEqual(
    [folder.thing.state, folder.thing.tone],
    ["unknown", "red"],
    "a folder out of sync is what its source says",
  );
  assert.ok(
    area.lists.every((l) => l.rows.every((r) => r.name)),
    "no row is nameless",
  );
  assert.equal(thingCloseup(area, "backup", "Backup Server", "backups/vm/100").thing.name, "home");
  assert.equal(parseThing("#store/Proxmox/rpool").kind, "store");
  assert.equal(
    parseThing("#backuprun/Proxmox/UPID:nova:001A2B00:01C00000:6AE14208:vzdump::root@pam:").kind,
    "backuprun",
  );
  assert.equal(homelab("small").areas.find((a) => a.area === "storage").lists, null);
});

test("an address round-trips, and one that isn't names nothing", () => {
  assert.deepEqual(parseThing(thingAddress("host", "Kids' DNS", "a/b c")), {
    kind: "host",
    source: "Kids' DNS",
    name: "a/b c",
  });
  assert.equal(parseThing(thingAddress("guest", "Proxmox", "105")).kind, "guest");
  assert.equal(parseThing(thingAddress("stack", "Docker", "media")).kind, "stack");
  for (const bad of ["", "#host/x", "#vm/a/b", "#host/a/b/c", "#host/%E0%A4/b"]) assert.equal(parseThing(bad), null);
});

test("guests are every source's VMs, containers and Docker containers, each tied to its host and stack", () => {
  const area = homelab("snapshot").areas.find((a) => a.area === "servers");
  const { rows } = area.guests;
  assert.equal(rows.length, 17);
  const by = (what) => rows.filter((g) => g.what === what).length;
  assert.deepEqual([by("vm"), by("lxc"), by("docker")], [5, 3, 9]);
  const bazarr = rows.find((g) => g.name === "bazarr");
  assert.deepEqual([bazarr.state, bazarr.tone, bazarr.stack, bazarr.host], ["unknown", "red", "media", null]);
  const media = rows.find((g) => g.source === "Proxmox" && g.name === "media");
  assert.deepEqual([media.ref, media.host, media.stack], ["110", "pve", null]);
  // A stopped guest is not well, but only a check says it is down.
  assert.deepEqual(
    ["state", "tone"].map((k) => rows.find((g) => g.name === "dns-standby")[k]),
    ["unknown", "gray"],
  );
  assert.equal(guestCloseup(area, "Proxmox", "999"), null);
});

test("a guest's close-up links its host and its stack where they are listed", () => {
  const area = homelab("snapshot").areas.find((a) => a.area === "servers");
  assert.equal(guestCloseup(area, "Proxmox", "110").host.name, "pve");
  assert.equal(guestCloseup(area, "Proxmox", "110").stack, null);
  const c = guestCloseup(area, "Docker", "bazarr");
  assert.equal(c.stack.name, "media");
  assert.equal(c.host, null);
  // A host a guest names but no row lists is not a link.
  const lone = { ...area, hosts: { rows: [] } };
  assert.equal(guestCloseup(lone, "Proxmox", "110").host, null);
});

test("a stack is the guests one source started together, unknown while no check watches it", () => {
  const area = homelab("snapshot").areas.find((a) => a.area === "servers");
  assert.equal(area.stacks.rows.length, 1);
  const c = stackCloseup(area, "Docker", "media");
  assert.deepEqual([c.stack.total, c.stack.running, c.stack.state], [8, 6, "unknown"]);
  assert.equal(c.stack.guests.length, 8);
  assert.equal(stackCloseup(area, "Docker", "nowhere"), null);
  assert.equal(homelab("small").areas.find((a) => a.area === "servers").stacks, null);
});

test("guests narrow by what they are, and the address keeps it", () => {
  const { rows } = homelab("snapshot").areas.find((a) => a.area === "servers").guests;
  assert.equal(narrow(rows, { what: "lxc" }).length, 3);
  assert.equal(narrow(rows, { what: "docker", q: "bazarr" })[0].name, "bazarr");
  assert.deepEqual(parseView(viewQuery({ what: "vm" })), { what: "vm" });
  assert.deepEqual(parseView("?what=boat"), {});
  assert.deepEqual(nextSort({ what: "vm", q: "x" }, "name"), { what: "vm", q: "x", sort: "name" });
});

test("an area lists its resolvers, each unknown without a check, and Security its routes, where each sends traffic", () => {
  const lab = homelab("snapshot").areas.find((a) => a.area === "network");
  const net = homelab("snapshot").areas.find((a) => a.area === "security");
  assert.equal(lab.routes, null, "the ways in moved to Security (ADR 0024)");
  assert.equal(net.resolvers, null);
  const resolvers = lab.resolvers.rows;
  assert.deepEqual(
    resolvers.map((r) => [r.name, r.state, r.tone]),
    [
      ["Primary DNS", "unknown", null],
      ["Standby DNS", "unknown", null],
      ["Kids' DNS", "unknown", "orange"],
    ],
  );
  assert.equal(resolvers[0].lookups, 642318);
  assert.equal(resolvers[1].lookups, null);
  assert.ok(resolvers.every((r) => r.source === r.name));
  const routes = net.routes.rows;
  const cloud = routes.find((r) => r.name === "cloud.example.com");
  assert.deepEqual([cloud.source, cloud.state, cloud.to], ["Nginx Proxy Manager", "unknown", "http://10.0.20.14:80"]);
  assert.deepEqual(
    ["state", "tone"].map((k) => routes.find((r) => r.name === "dash.example.com")[k]),
    ["unknown", "red"],
    "refused, as its source says, and still says where it sends",
  );
  assert.ok(routes.find((r) => r.name === "dash.example.com").to);
  assert.equal(routes.find((r) => r.name === "notes@docker").tone, "red", "Traefik's router in error");
  assert.equal(routes.find((r) => r.name === "notes@docker").to, null);
  // What the lists hold is not drawn twice as sections.
  const titles = [...lab.sections, ...net.sections].map((s) => s.title.key);
  assert.ok(!titles.includes("resolver.section") && !titles.includes("npm.streams"));
  assert.ok(!net.sections.some((s) => s.rows.some((r) => r.title.name === "notes@docker")));
});

test("a resolver's and a route's close-ups hold their facts, their ties and where they send", () => {
  const lab = homelab("snapshot").areas.find((a) => a.area === "network");
  const net = homelab("snapshot").areas.find((a) => a.area === "security");
  const r = thingCloseup(lab, "resolver", "Primary DNS", "Primary DNS");
  assert.equal(r.resolver.name, "Primary DNS");
  assert.ok(r.facts.length >= 5 && r.busiest.length === 3);
  assert.ok(r.charts.length && r.charts.every((c) => c.source === "Primary DNS" && c.sources.length === 1));
  const route = thingCloseup(net, "route", "Nginx Proxy Manager", "photos.example.com");
  assert.equal(route.route.to, "http://10.0.20.11:2283");
  assert.equal(thingCloseup(net, "route", "Nginx Proxy Manager", "nowhere"), null);
  assert.equal(thingCloseup(net, "route", "Traefik", "photos.example.com"), null);
});

test("Security lists its certificates, every proxy's in one, with their facts", () => {
  const sec = homelab("snapshot").areas.find((a) => a.area === "security");
  assert.deepEqual(
    sec.lists.map((l) => l.kind),
    ["certificate"],
  );
  assert.deepEqual(
    sec.lists[0].rows.map((r) => [r.name, r.source, r.tone]).sort((a, b) => a[0].localeCompare(b[0])),
    [
      ["*.example.com", "Traefik", null],
      ["*.example.com, example.com", "Nginx Proxy Manager", "orange"],
      ["Films", "Nginx Proxy Manager", null],
      ["nas.example.com", "Traefik", "orange"],
      ["printer.example.com", "Traefik", null],
    ],
  );
  assert.ok(
    sec.lists[0].rows.every((r) => r.up === null),
    "a certificate has no uptime",
  );
  const c = thingCloseup(sec, "certificate", "Traefik", "nas.example.com");
  assert.deepEqual(
    c.thing.facts.map((f) => f.label.key),
    ["certificate.fact.issuer", "certificate.fact.left", "certificate.fact.until"],
  );
  assert.equal(
    homelab("snapshot")
      .areas.find((a) => a.area === "network")
      .lists?.some((l) => l.kind === "certificate") ?? false,
    false,
  );
});

test("an area with nothing in it isn't shown: a homelab with no proxy sees four", () => {
  const shown = (name) =>
    homelab(name)
      .areas.filter((a) => a.shown)
      .map((a) => a.area);
  assert.ok(!shown("small").includes("security"));
  assert.ok(shown("snapshot").includes("security"));
});

test("a close-up's address round-trips for each kind, and one that isn't names nothing", () => {
  for (const [kind, source, name] of [
    ["host", "Proxmox", "pve"],
    ["guest", "Proxmox", "110"],
    ["stack", "Docker", "media"],
    ["client", "UniFi", "00:00:5e:00:53:41"],
    ["route", "Nginx Proxy Manager", "a/b c"],
    ["certificate", "Traefik", "*.example.com"],
  ])
    assert.deepEqual(parseThing(thingAddress(kind, source, name)), { kind, source, name });
  // A resolver says its product, as the plan writes it, and then its name.
  assert.equal(thingAddress("resolver", "Kids' DNS", "Kids' DNS", "Pi-hole"), "#resolver/Pi-hole/Kids'%20DNS");
  assert.deepEqual(parseThing("#resolver/Pi-hole/Kids'%20DNS"), {
    kind: "resolver",
    source: "Kids' DNS",
    name: "Kids' DNS",
  });
  for (const bad of ["", "#resolver", "#resolver/a", "#route/x", "#thing/a/b", "#route/%E0%A4/b"])
    assert.equal(parseThing(bad), null);
});

// ── Apps ───────────────────────────────────────────────────────────────

test("the Apps area lists its apps, and no other area lists any", () => {
  const m = homelab("snapshot");
  const rows = area(m, "apps").apps.rows;
  assert.equal(rows.length, 10);
  assert.deepEqual(
    narrow(rows, {})
      .slice(0, 1)
      .map((r) => [r.name, r.state]),
    [["Films", "failing"]],
    "the worst first",
  );
  assert.equal(area(m, "servers").apps, null);
  assert.equal(area(page(snap([]), NOW), "apps").apps, null, "no apps, no list");
});

test("an app's close-up holds its row, and none is held for an app that isn't listed", () => {
  const apps = area(homelab("snapshot"), "apps").apps;
  const c = thingCloseup({ apps }, "app", "Films", "Films");
  assert.equal(c.app.name, "Films");
  assert.equal(c.app.state, "failing");
  assert.equal(thingCloseup({ apps }, "app", "Nowhere", "Nowhere"), null);
  assert.equal(thingCloseup({ apps: null }, "app", "Films", "Films"), null);
});

test("an app's address round-trips as its own source, and an address that isn't one names no app", () => {
  const name = "Films 4K / more";
  assert.deepEqual(parseThing(thingAddress("app", "app", name)), { kind: "app", source: name, name });
  for (const bad of ["#app/", "#app/a/b", "#app/%E0%A4"]) assert.equal(parseThing(bad), null);
});

// ── Checks and Unwatched ─────────────────────────────────────────────────

test("the checks list has every check, its results as a share, and filters by area", () => {
  const read = snap([
    check("Photos", "apps", "up", {
      results: [
        { ok: true, at: "2026-10-28T09:58:00Z", ms: 9 },
        { ok: false, at: "2026-10-28T09:59:00Z", ms: 3 },
      ],
    }),
    check("Router", undefined, "down"),
    check("Films", "apps", "up"),
  ]);
  const list = checkList(page(read, NOW).checks);
  assert.deepEqual(
    list.rows.map((r) => [r.name, r.area, r.recent]),
    [
      ["Photos", "apps", 0.5],
      ["Router", null, 0],
      ["Films", "apps", 1],
    ],
  );
  assert.deepEqual(
    narrow(list.rows, { area: "apps" }).map((r) => r.name),
    ["Films", "Photos"],
  );
  assert.deepEqual(
    narrow(list.rows, { sort: "area" }).map((r) => r.name),
    ["Films", "Photos", "Router"],
  );
  assert.equal(checkList([]), null);
  assert.deepEqual(parseView(viewQuery({ area: "apps", sort: "recent" })), { area: "apps", sort: "recent" });
});

test("the unwatched are the apps and tools no check engine has a check for", () => {
  const read = snap([check("Photos", "apps", "up")], {
    apps: [
      { name: "Photos", check: "Photos", engine: "Gatus", state: "up" },
      { name: "Books", check: "Books", state: "unknown" },
      { name: "Notes", state: "unknown" },
    ],
    tools: [{ name: "Wiki", state: "unknown" }],
  });
  const { unwatched } = page(read, NOW);
  assert.deepEqual(
    unwatched.rows.map((r) => [r.name, r.source, r.state]),
    [
      ["Books", "app", "unknown"],
      ["Notes", "app", "unknown"],
      ["Wiki", "tool", "unknown"],
    ],
  );
  assert.equal(page(snap([]), NOW).unwatched, null);
});

test("the findings are rows with the state each answers with: up while it passes, a notice while it fails, unknown when it can't say", () => {
  const says = (key) => ({ key, args: {} });
  const read = snap([]);
  read.findings = [
    { kind: "sources", address: "checks/sources", fails: false, says: says("finding.sources.ok") },
    { kind: "new-clients", address: "checks/new-clients", fails: true, says: says("finding.new_clients.fails") },
    { kind: "room", address: "checks/room?days=14", fails: true, unavailable: true, says: says("finding.nomemory") },
  ];
  const { findings } = page(read, NOW);
  assert.deepEqual(
    findings.rows.map((r) => [r.name, r.state]),
    [
      ["checks/sources", "up"],
      ["checks/new-clients", "notice"],
      ["checks/room?days=14", "unknown"],
    ],
  );
  assert.equal(page(snap([]), NOW).findings, null);
});

// ── Saved views ──────────────────────────────────────────────────────────

const guestRow = (name, says) => ({
  title: { name },
  value: says && { key: says },
  thing: { kind: "guest", id: name, is: "docker" },
});
const guests = (...rows) =>
  page(
    snap([], { sections: [{ area: "servers", source: "Proxmox", title: { key: "proxmox.guests" }, rows }] }),
    NOW,
  ).areas.find((a) => a.area === "servers").guests;

test("a list's fixed views are the same for every homelab, each a test of its rows", () => {
  const list = guests(
    guestRow("a", "proxmox.up_for"),
    guestRow("b", "proxmox.stopped"),
    guestRow("c", "docker.unhealthy"),
    guestRow("d", "docker.restarting"),
    guestRow("e", "docker.exited"),
  );
  const names = (id) => narrow(list.rows, { view: id, sort: "name" }, VIEWS.guest).map((r) => r.name);
  assert.deepEqual(names("not_running"), ["b", "e"]);
  assert.deepEqual(names("unhealthy"), ["c"]);
  assert.deepEqual(names("restarting"), ["d"]);
  assert.deepEqual(names(undefined), ["a", "b", "c", "d", "e"]);
  assert.deepEqual(names("one-nobody-made"), ["a", "b", "c", "d", "e"]);
});

test("a client nothing names is Unknown, and one a source names is not", () => {
  const unknown = VIEWS.client.find((v) => v.id === "unknown");
  assert.ok(unknown.is({ kind: "client", detail: null }));
  assert.ok(!unknown.is({ kind: "client", detail: { name: "00:00:5e:00:53:91" } }));
});

test("the view in force is in the address and survives sorting, and Clear's view is none", () => {
  assert.equal(viewQuery({ view: "not_running", sort: "name" }), "?view=not_running&sort=name");
  assert.deepEqual(parseView("?view=not_running"), { view: "not_running" });
  assert.deepEqual(parseView("?view=Not%20a%20word"), {});
  assert.deepEqual(nextSort({ view: "unhealthy" }, "name"), { view: "unhealthy", sort: "name" });
  assert.equal(viewQuery({ view: "x" }, "routes."), "?routes.view=x");
});

// ── The timeline ─────────────────────────────────────────────────────────

const hoursAgo = (h) => new Date(NOW - h * 3600e3).toISOString();
const remembered = () =>
  page(
    snap([check("dns", "network", "up", { outages: [{ from: hoursAgo(30), to: hoursAgo(29) }] })], {
      events: [
        { at: hoursAgo(2), area: "storage", icon: "archive", text: { key: "backuprun.event_made" }, source: "PBS" },
        { at: hoursAgo(100), area: "servers", icon: "archive", text: { key: "backuprun.event_made" }, source: "PBS" },
      ],
      updates: [{ at: hoursAgo(1), name: "Photos 3.4" }],
    }),
    NOW,
  ).timeline;

test("the timeline holds what the sources remember of the week, newest first, and no waiting update", () => {
  const { items } = remembered();
  assert.deepEqual(
    items.map((i) => [i.kind, i.area, i.source]),
    [
      ["event", "storage", "PBS"],
      ["problem", "network", "Gatus"],
      ["problem", "network", "Gatus"],
      ["event", "servers", "PBS"],
    ],
  );
  assert.equal(items[1].text.key, "events.back");
});

test("a timeline is narrowed by its range, kind, area, source and words", () => {
  const { items } = remembered();
  const keep = (view) => narrowTimeline(items, view, NOW).length;
  assert.equal(keep({}), 4, "the week, by default");
  assert.equal(keep({ range: "24h" }), 1);
  assert.equal(keep({ kind: "problem" }), 2);
  assert.equal(keep({ area: "network" }), 2);
  assert.equal(keep({ source: "PBS" }), 2);
  assert.equal(keep({ q: "dns" }), 2);
});

test("a timeline's view is kept in the address, and what it has wrong is left out", () => {
  const at = new Date(2026, 11, 8, 13, 31).getTime();
  const view = { range: "24h", kind: "event", area: "storage", q: "backup", at };
  assert.deepEqual(parseTimeline(timelineQuery(view)), view);
  assert.deepEqual(parseTimeline("?range=3y&kind=x&area=moon&at=soon"), {});
  assert.equal(timelineQuery({}), "");
});

test("a moment in the address is the owner's own time as the plan writes it, to the minute", () => {
  const at = new Date(2026, 11, 8, 13, 31, 42).getTime();
  assert.equal(timelineQuery({ at }), "?at=2026-12-08T13:31");
  assert.equal(parseTimeline("?at=2026-12-08T13:31").at, new Date(2026, 11, 8, 13, 31).getTime());
  // Epoch milliseconds, seconds, a zone and a day that isn't are no moment.
  for (const bad of ["1796736660000", "2026-12-08T13:31:42", "2026-12-08T13:31Z", "2026-02-31T10:00", "2026-12-08"])
    assert.deepEqual(parseTimeline(`?at=${bad}`), {}, bad);
});

// ── Since the browser last looked, and the apps it pinned ────────────────

test("a first visit says nothing changed, and a visit within the half hour keeps what it began with", () => {
  assert.deepEqual(visit(null, NOW), { from: null, kept: { from: null, seen: NOW } });
  const first = visit(null, NOW).kept;
  assert.equal(visit(first, NOW + 20 * 60e3).from, null);
  // Back after longer, the last look is what changed is counted from.
  assert.deepEqual(visit(first, NOW + 2 * 3600e3), {
    from: NOW,
    kept: { from: NOW, seen: NOW + 2 * 3600e3 },
  });
  // Reloading soon after keeps counting from the same moment.
  const back = visit(first, NOW + 2 * 3600e3).kept;
  assert.equal(visit(back, NOW + 2 * 3600e3 + 60e3).from, NOW);
});

test("what the browser kept of its looks is read back, and anything else is no earlier visit", () => {
  assert.deepEqual(readLooked('{"from":5,"seen":9}'), { from: 5, seen: 9 });
  assert.deepEqual(readLooked('{"from":null,"seen":9}'), { from: null, seen: 9 });
  for (const bad of ["", "nope", "[]", "null", '{"seen":"x"}', '{"from":"x","seen":1}'])
    assert.equal(readLooked(bad), null);
});

test("since lists what happened after the moment, newest first, six at most, and says how many more", () => {
  const items = Array.from({ length: 9 }, (_, i) => ({ at: new Date(NOW - i * 3600e3), text: { name: `e${i}` } }));
  const said = since(items, NOW - 100 * 3600e3);
  assert.equal(said.items.length, 6);
  assert.equal(said.more, 3);
  assert.equal(said.items[0].text.name, "e0");
  const few = since(items, NOW - 2.5 * 3600e3);
  assert.deepEqual([few.items.length, few.more], [3, 0]);
  assert.deepEqual(since(items, NOW), { items: [], more: 0 });
  assert.equal(since(items, null), null);
});

test("an app is pinned and unpinned by its name, eight at most, and the browser's own text is read safely", () => {
  assert.deepEqual(togglePin([], "Photos"), ["Photos"]);
  assert.deepEqual(togglePin(["Photos", "Films"], "Photos"), ["Films"]);
  const eight = "abcdefgh".split("");
  assert.deepEqual(togglePin(eight, "i"), eight);
  assert.deepEqual(readPins('["a","b"]'), ["a", "b"]);
  assert.deepEqual(readPins('["a",2,"a"]'), ["a"]);
  for (const bad of ["", "nope", "{}", "null"]) assert.deepEqual(readPins(bad), []);
});

test("an address or a MAC typed finds the client that holds it, then what names it", () => {
  const areas = homelab("snapshot").areas;
  const client = areas.find((a) => a.area === "network").lists.find((l) => l.kind === "client").rows[0];
  const address = client.facts.find((f) => f.label.key === "unifi.fact.address").value.name;
  const found = searchThings(areas, address);
  assert.equal(found[0].kind, "client");
  assert.equal(found[0].ref, client.id);
  assert.equal(found[0].matched, address);
  // A MAC, in any case, finds the same client.
  assert.equal(searchThings(areas, client.id.toUpperCase())[0].ref, client.id);
  assert.deepEqual(searchThings(areas, "no such thing 9z"), []);
});

test("a domain typed finds the route that answers it and the certificate that proves it", () => {
  const areas = homelab("snapshot").areas;
  const kinds = searchThings(areas, "cloud.example.com").map((f) => f.kind);
  assert.ok(kinds.includes("route"));
  assert.ok(kinds.includes("certificate"));
});

test("a name finds a thing of every kind, by its letters, and a kind and a colon narrows to it", () => {
  const areas = homelab("snapshot").areas;
  assert.ok(searchThings(areas, "pve").some((f) => f.kind === "host"));
  assert.ok(searchThings(areas, "photos").some((f) => f.kind === "app"));
  const clients = searchThings(areas, "client:");
  assert.ok(clients.length > 1 && clients.every((f) => f.kind === "client"));
  assert.ok(searchThings(areas, "host:pve").every((f) => f.kind === "host"));
});

test("the last five things opened are kept, newest first, once each", () => {
  let kept = [];
  for (const n of "abcdefa") kept = rememberOpened(kept, { kind: "host", source: "S", name: n });
  assert.deepEqual(
    kept.map((k) => k.name),
    ["a", "f", "e", "d", "c"],
  );
  assert.deepEqual(readOpened("nonsense"), []);
  assert.deepEqual(readOpened(JSON.stringify([...kept, { kind: 1 }])), kept);
});

// ── The area tiles ───────────────────────────────────────────────────────

const tileOf = (m, area) => m.tiles.find((x) => x.area === area);

test("the busy homelab has a tile an area, each with what it holds, its one figure and what waits at its foot", () => {
  const m = homelab("snapshot");
  assert.deepEqual(
    m.tiles.map((x) => [x.area, x.state]),
    [
      ["network", "degraded"],
      ["servers", null],
      ["storage", null],
      ["apps", null],
      ["security", null],
    ],
    "in the page's order, with a state only where one isn't up",
  );
  assert.deepEqual(
    m.tiles.map((x) => x.figure),
    [
      { value: { key: "percent", args: { n: 31 } }, label: { key: "tile.blocked" } },
      { value: { key: "percent", args: { n: 5 } }, label: { key: "tile.processor" } },
      { value: { key: "percent", args: { n: 77 } }, label: { key: "tile.room", args: { name: "tank" } } },
      { value: { key: "number", args: { n: 4 } }, label: { key: "tile.playing" } },
      { value: { key: "span.days", args: { n: 9 } }, label: { key: "tile.expiry" } },
    ],
  );
  assert.deepEqual(tileOf(m, "network").holds, [
    { key: "holds.clients", args: { n: 40 } },
    { key: "holds.segments", args: { n: 3 } },
  ]);
  assert.deepEqual(
    m.tiles.map((x) => x.foot.mark),
    ["down", "notice", "notice", "failing", "notice"],
  );
  const well = homelab("snapshot", (read) => {
    read.sections = read.sections.filter((s) => s.area !== "servers" || s.title.key === "proxmox.guests");
    const { rows } = read.sections.find((s) => s.title.key === "proxmox.guests");
    for (const [i, r] of rows.entries()) r.tone = i ? "green" : "gray";
    read.checks = read.checks.map((c) => (c.area === "servers" ? { ...c, state: "up", problem: false } : c));
  });
  assert.deepEqual(tileOf(well, "servers").foot, {
    mark: null,
    text: [{ key: "tile.guests", args: { running: 7, n: 8 } }],
  });
  assert.deepEqual(
    m.tiles.map((x) => x.ticks?.length ?? null),
    [12, 12, 12, 12, null],
    "no reading says how a certificate's days went",
  );
  assert.deepEqual(
    m.tiles.map((x) => x.said?.map((v) => v.key)[0] ?? null),
    ["percent", "percent", "percent", "number", null],
    "each hour said as the figure is",
  );
});

test("photos added with none yesterday have no share of it, and say the week instead", () => {
  const strip = (days) =>
    homelab("snapshot", (read) => {
      read.figures.find((f) => f.added).added.days = days;
    }).today.strip[3];
  assert.deepEqual(strip([1, 0, 4]).change, undefined);
  assert.deepEqual(strip([1, 0, 4]).detail, { key: "immich.this_week", args: { n: 5 } });
  assert.deepEqual(strip([1, 4, 4]).change, { share: 0, of: 1, total: 1 });
});

test("a screen with nothing to list says which adapters would fill it, and one with a row nothing", () => {
  const m = homelab("small");
  const bare = nothingIn(m, "storage", undefined, false);
  assert.equal(bare.some, false);
  assert.deepEqual([{ area: "storage" }, { area: "servers", storage: true }, { area: "network" }].map(bare.fills), [
    true,
    true,
    false,
  ]);
  assert.equal(nothingIn(m, "apps", undefined, false), null);
  assert.equal(nothingIn(m, "network", "resolvers", true), null);
  const dns = nothingIn(m, "network", "resolvers", false);
  assert.deepEqual([{ area: "network", kind: "resolver" }, { area: "network" }].map(dns.fills), [true, false]);
  const map = nothingIn(m, "network", "map", false);
  assert.deepEqual([{ area: "network", kind: "resolver" }, { area: "network" }].map(map.fills), [false, true]);
});

test("an area whose sources are resolvers alone holds them in a count, short enough for its tile", () => {
  assert.deepEqual(tileOf(homelab("large"), "network").holds, [{ key: "holds.resolvers", args: { n: 3 } }]);
});

test("a small homelab has the one tile of the one area it has, and its checks are the figure", () => {
  const m = homelab("small");
  assert.deepEqual(m.tiles, [
    {
      area: "apps",
      state: null,
      holds: [{ key: "holds.apps", args: { n: 2 } }],
      figure: {
        value: { key: "number", args: { n: 2 } },
        unit: { key: "tile.of", args: { n: 2 } },
        label: { key: "tile.checks" },
      },
      ticks: null,
      said: null,
      foot: { mark: null, text: [m.homelab.headline] },
    },
  ]);
});

test("a tile's foot says the worst there is: a problem, a failing check, a silent source, a notice, a new client, its checks", () => {
  const since = new Date("2026-10-28T09:00:00Z");
  const bad = check("dns", "network", "down", { since });
  const slow = check("wan", "network", "failing");
  const rows = [
    { title: { name: "ap" }, value: { name: "Slow" }, tone: "orange" },
    { title: { name: "gateway" }, value: { name: "Offline" }, tone: "red" },
  ];
  const devices = { area: "network", source: "UniFi", title: { key: "unifi.devices" }, rows };
  const client = { title: { name: "tv" }, thing: { kind: "client", id: "a", seen: { new: true, last: since } } };
  const clients = { area: "network", source: "UniFi", title: { key: "unifi.clients" }, rows: [client] };
  const quiet = { source: "UniFi", name: "UniFi", adapter: "unifi", kind: null, area: "network", answered: false };
  const foot = (checks, sections = [], sources = []) =>
    page(snap(checks, { sections, sources, areas: areas({}, { network: ["UniFi", "Gatus"] }) }), NOW).tiles.find(
      (x) => x.area === "network",
    ).foot;
  assert.deepEqual(foot([slow, bad], [devices]), {
    mark: "down",
    text: [
      { key: "status.checks_down", args: { names: ["dns"] } },
      { key: "needs.since", args: { at: since } },
    ],
  });
  assert.deepEqual(foot([slow], [devices]).mark, "failing");
  assert.deepEqual(foot([slow], [devices]).text, [
    { name: "wan" },
    { key: "needs.failing_of", args: { run: 1, threshold: 3 } },
  ]);
  const up = check("dns", "network", "up");
  assert.deepEqual(foot([up], [devices], [quiet]).text, [{ key: "source.no_answer", args: { names: ["UniFi"] } }]);
  assert.deepEqual(foot([up], [devices, clients]), {
    mark: "notice",
    text: [{ name: "gateway" }, { name: "Offline" }],
  });
  assert.deepEqual(foot([up], [clients]), { mark: "new", text: [{ key: "tile.new_clients", args: { n: 1 } }] });
  assert.deepEqual(
    foot([up, slow].slice(0, 1), [{ ...clients, rows: [{ ...client, thing: { kind: "client", id: "a" } }] }]),
    {
      mark: null,
      text: [{ key: "area.checks_up", args: { n: 1 } }],
    },
  );
});

test("an area without the reading its figure is made of says the first figure its sources give", () => {
  const containers = {
    area: "servers",
    source: "Docker",
    label: { key: "docker.containers" },
    value: 7,
    unit: { key: "docker.of_running", args: { n: 9 } },
    adds: true,
  };
  const [tile] = page(snap([], { figures: [containers] }), NOW).tiles;
  assert.deepEqual(tile.figure, {
    value: { key: "number", args: { n: 7 } },
    unit: { key: "docker.of_running", args: { n: 9 } },
    label: { key: "docker.containers" },
  });
  assert.equal(tile.ticks, null);
  assert.deepEqual(tile.foot, { mark: null, text: [{ key: "area.no_checks" }] });
  const lookups = {
    area: "network",
    source: "DNS",
    label: { key: "resolver.dns_lookups" },
    value: 200,
    detail: { key: "resolver.lookups_blocked", args: { blocked: 50 } },
    hours: Array.from({ length: 24 }, () => 10),
    within: { label: { key: "resolver.blocked" }, hours: Array.from({ length: 24 }, (_, i) => (i === 23 ? 5 : 0)) },
    adds: true,
  };
  const [dns] = page(snap([], { figures: [lookups] }), NOW).tiles;
  assert.deepEqual(dns.figure.value, { key: "percent", args: { n: 25 } });
  assert.deepEqual(dns.ticks, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5], "each hour's share blocked, the newest last");
  assert.deepEqual(dns.said.at(-1), { key: "percent", args: { n: 50 } });
  const none = page(snap([], { figures: [{ ...lookups, value: 0 }] }), NOW).tiles[0];
  assert.equal(none.figure.label.key, "resolver.dns_lookups", "no share of no lookups");
});

test("every figure a source gives is on its area's page", () => {
  for (const name of ["snapshot", "small", "large"]) {
    const m = homelab(name);
    const shown = m.areas.filter((a) => a.shown).flatMap((a) => m.today.tiles.filter((f) => f.area === a.area));
    assert.equal(shown.length, m.today.tiles.length, name);
  }
});
