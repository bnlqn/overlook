import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  appCloseup,
  appsTable,
  areas,
  areaTabs,
  badge,
  bars,
  busiest,
  chart,
  checkRows,
  checksTable,
  closeup,
  figureMeter,
  fold,
  frontTiles,
  guestsTable,
  lastDay,
  lineColours,
  lines,
  listBar,
  MARK,
  meter,
  networkTree,
  resolversTable,
  rise,
  section,
  seriesColours,
  shares,
  sparkline,
  stacksTable,
  stateIcon,
  strip,
  tabIcon,
  table,
  thingsTable,
  thingView,
  tiesDrawing,
  tip,
  unwatchedTable,
  viewsBar,
  word,
} from "../js/draw.js";
import { guestCloseup, hostCloseup, page, RECENT, stackCloseup, thingCloseup } from "../js/page.js";
import { setWords } from "../js/text.js";

setWords(
  {
    "result.passed": "Passed",
    "result.failed": "Failed",
    ms: "{n} ms",
    up: "Up",
    percent: "{n}%",
    "check.failed_n": "Failed {run} of {threshold}",
    "state.up": "Up",
    "state.down": "Down",
    "state.failing": "Failing",
    "state.degraded": "Degraded",
    "state.unknown": "Unknown",
    "state.notice": "Notice",
    "state.chore": "Chore",
    "state.new": "New",
    "col.state": "State",
    "col.host": "Host",
    "col.cpu": "CPU",
    "list.caption": "{list}, sorted by {column}, {way}",
    "list.ascending": "ascending",
    "list.descending": "descending",
    "list.count": "{shown} of {total}",
    "list.any": "Any",
    "list.clear": "Clear",
    "list.search": "Search {list}",
    "list.more": "{n} more",
    "list.filter": "Filter",
    "list.show_all": "Show all",
    "views.label": "Saved views",
    "views.not_running": "Not running",
    "views.restarting": "Restarting",
    "results.last_failed": "{passed} of {n} results passed, and the last failure was at {at:clock}",
  },
  {},
  "en-GB",
);

test("a tooltip is safe inside an attribute", () => {
  const attr = tip("<b>x</b>", [["#fff", "Label", "1"]], "a note");
  assert.doesNotMatch(attr, /[<>"]/);
});

test("a strip always shows RECENT ticks, empty where there's no result yet", () => {
  const html = strip([{ ok: false, at: new Date(2026, 9, 28, 10, 0), ms: null, why: "timeout" }]);
  assert.equal(html.match(/<i[ >]/g).length, RECENT);
  assert.equal(html.match(/class="bad"/g).length, 1);
  assert.doesNotMatch(html, /spoken/, "with nothing to say, nothing spoken");
});

test("a strip speaks what it says in words, before its ticks", () => {
  const recent = [
    { ok: false, at: new Date(2026, 9, 28, 9, 58), ms: null },
    { ok: true, at: new Date(2026, 9, 28, 9, 59), ms: 1 },
  ];
  const lately = { key: "results.last_failed", args: { n: 2, passed: 1, at: recent[0].at } };
  assert.match(
    strip(recent, lately),
    /^<span class="strip"><span class="spoken">1 of 2 results passed, and the last failure was at 09:58<\/span><i>/,
  );
});

test("a check's state is spoken where its glyph alone shows it", () => {
  const row = (c) =>
    checkRows([{ name: "DNS", url: "https://status.example.com/", recent: [], ms: null, lately: null, ...c }]);
  assert.match(row({ state: "down", failing: true, why: "timeout" }), /<\/svg><span class="spoken">Down<\/span>/);
  assert.match(row({ state: "up", failing: false }), /<span class="spoken">Up<\/span>/);
  assert.doesNotMatch(stateIcon("up"), /spoken/, "beside its word, the glyph says nothing");
});

test("a logo is a file in icons/ or a URL, its colour and address escaped", () => {
  assert.match(badge({ icon: "gatus.svg" }), /src="icons\/gatus\.svg"/);
  assert.match(badge({ icon: "https://cdn.example.com/x.svg" }), /src="https:\/\/cdn\.example\.com\/x\.svg"/);
  assert.doesNotMatch(badge({ icon: 'x" onerror="go()', color: '"><script>' }), /onerror="|<script>/);
});

test("a check's name and failure are escaped", () => {
  const html = checkRows([
    {
      name: "<script>go()</script>",
      url: 'https://status.example.com/" onclick="go()',
      problem: true,
      failing: true,
      state: "down",
      why: "<img>",
      recent: [],
      ms: null,
    },
  ]);
  assert.doesNotMatch(html, /<script>|<img>|" onclick=/);
});

test("a check's row says what its state doesn't, then why while it fails", () => {
  const row = (c) => checkRows([{ name: "DNS", url: "https://status.example.com/", recent: [], ms: null, ...c }]);
  const run = { key: "check.failed_n", args: { run: 2, threshold: 3 } };
  assert.match(row({ state: "failing", failing: true, health: run, why: "timeout" }), /Failed 2 of 3 · timeout/);
  assert.match(
    row({ state: "failing", failing: true, health: run, why: "" }),
    /Failed 2 of 3<\/span>/,
    "no why, no dot",
  );
  assert.match(row({ state: "down", failing: true, health: null, why: "timeout" }), /class="detail">timeout</);
  assert.doesNotMatch(row({ state: "up", failing: false, health: null, why: "old" }), /class="detail"/);
});

test("a section draws its place, each row, its value in its tone and its meter", () => {
  const html = section(
    {
      area: "storage",
      title: { name: "Space" },
      source: "Backup Server",
      icon: "proxmox-backup-server.svg",
      rows: [
        { title: { name: "NAS" }, value: { name: "Full" }, tone: "red", meter: { used: 95, total: 100, tone: "red" } },
      ],
    },
    3,
  );
  assert.match(html, /<section class="lst" style="--i:3"><header class="lst-head">/);
  assert.doesNotMatch(html, /<img|ibox/, "a head is its title and a line, with no box");
  assert.match(html, /<h2>Space<\/h2><p>Backup Server<\/p>/, "its title, and whose it is under it");
  assert.match(
    html,
    /class="state tone-orange"><svg class="si s12 tone-orange"[^>]*><use href="[^"]*#s-notice"\/><\/svg>Full/,
    "what a source says is wrong of its own things is a notice, never a problem",
  );
  assert.match(html, /class="meter tone-red"/);
});

test("a section of a kind of thing leads each row with its icon", () => {
  const rows = [{ title: { name: "pve" } }];
  const hosts = section({ area: "servers", title: { key: "section.hosts" }, source: "Proxmox", rows }, 0);
  assert.match(hosts, /class="lst kinds"/);
  assert.match(hosts, /<div class="row"><span class="kind"><svg/);
  const other = section({ area: "servers", title: { name: "Mine" }, source: "Proxmox", rows }, 0);
  assert.doesNotMatch(other, /class="kind"/);
});

test("a meter stays grey however full, unless a source says it is a problem", () => {
  const grey = (tone) => meter(99, 100, tone);
  assert.match(grey(), /class="meter tone-ink"/);
  assert.match(grey("blue"), /class="meter tone-ink"/);
  assert.match(grey("green"), /class="meter tone-ink"/);
  assert.match(grey("orange"), /class="meter tone-orange"/);
  assert.match(grey("red"), /class="meter tone-red"/);
});

test("a long section keeps a row with a problem in sight", () => {
  const row = (name, more) => ({ title: { name }, ...more });
  const rows = Array.from({ length: 13 }, (_, i) => row(`guest ${i}`));
  rows.push(
    row("/mnt/films", { meter: { used: 95, total: 100, tone: "red" } }),
    row("/mnt/music", { meter: { used: 40, total: 100 } }),
  );
  const html = section({ area: "apps", title: { name: "Media" }, rows });
  const [shown] = html.split('<details class="more">');
  assert.match(shown, /\/mnt\/films/);
  assert.doesNotMatch(shown, /\/mnt\/music/);
  assert.doesNotMatch(shown, /guest 11/, "the first rows make up the rest of the twelve");
});

test("a row's meters sit side by side under it, each with its label", () => {
  const html = section({
    area: "servers",
    title: { name: "Hosts" },
    rows: [
      {
        title: { name: "alder" },
        meters: [
          { label: { name: "CPU" }, used: 3, total: 12 },
          { label: { name: "RAM" }, used: 52, total: 64, tone: "blue" },
        ],
      },
    ],
  });
  assert.match(html, /<span class="meters under"><span class="figure-meter"><span>CPU<\/span>.*25%/);
  assert.match(html, /<span>RAM<\/span><span class="meter tone-ink".*81%<\/span><\/span><\/span><\/div>/);
});

test("a figure's meter names itself and says how full it is", () => {
  const html = figureMeter({ label: { name: "<b>Battery</b>" }, used: 96.6, total: 100, tone: "red" });
  assert.match(
    html,
    /^<span class="figure-meter"><span>&lt;b&gt;Battery&lt;\/b&gt;<\/span><span class="meter tone-red">/,
  );
  assert.match(html, /<span>97%<\/span><\/span>$/);
});

const lookups = (n, v = 5) => ({ label: { name: "Lookups" }, hours: Array(n).fill(v) });
const blocked = (n) => ({ label: { name: "<b>Blocked</b>" }, hours: Array(n).fill(1) });
const now = new Date(2026, 9, 28, 14, 30);
const axis = (html) => html.match(/class="axis">(.*?)<\/div>/s)[1].match(/<span/g)?.length ?? 0;

test("a day as bars: each hour's whole with its part inside, every sixth hour named", () => {
  const html = bars([lookups(24, 24), blocked(24)], seriesColours(2), now);
  assert.equal(html.match(/class="hour"/g).length, 24);
  assert.equal(
    html.match(/<i style="height:[\d.]+%;--c:var\(--o-series-part\)">/g).length,
    24,
    "each hour's part, inside it",
  );
  assert.equal(axis(html), 4, "00:00, 06:00, 12:00 and 18:00");
  assert.match(html, /class="scale" style="bottom:100.00%">25</, "the scale rounds up the busiest hour");
  assert.doesNotMatch(html, /<b>Blocked/, "a label is escaped in its tooltip");
  assert.match(html, /class="whole" style="height:[\d.]+%;--c:var\(--o-series-whole\)"/, "the whole in the quiet grey");
  assert.equal(bars([lookups(1)], seriesColours(1), now), "");
});

test("a week as areas: the days named and shaded, each source in the tooltip when several add up", () => {
  const sources = [
    { name: "Primary", hours: Array(168).fill(3) },
    { name: "<i>Standby</i>", hours: Array(168).fill(2) },
  ];
  const html = areas([lookups(168), blocked(168)], seriesColours(2), sources, now);
  assert.match(html, /class="hour-chart areas long"/);
  assert.equal(axis(html), 7, "a day each, its first part too short to name");
  assert.ok(html.match(/class="band"/g).length >= 3, "every other day shaded");
  assert.equal(html.match(/class="stroke"/g).length, 2, "a line for the whole and one for its part");
  assert.match(html, /Primary/);
  assert.doesNotMatch(html, /<i>Standby/, "a source's name is escaped");
  const alone = areas([lookups(24)], seriesColours(1), [sources[0]], now);
  assert.doesNotMatch(alone, /Primary/, "one source needs no naming");
  assert.equal(axis(alone), 4, "a day names its hours instead");
});

test("past eight shares, the smallest fold into one; toned ones never fold", () => {
  const person = (name, value) => ({ label: { name }, value });
  const nine = ["A", "B", "C", "D", "E", "F", "G", "H", "I"].map((n, i) => person(n, i === 2 ? 1 : 10 + i));
  const out = fold(nine);
  assert.equal(out.length, 8);
  assert.deepEqual(
    out.slice(0, 7).map((s) => s.label.name),
    ["B", "D", "E", "F", "G", "H", "I"],
    "the seven largest keep their order",
  );
  const others = out[7];
  assert.equal(others.others, true);
  assert.deepEqual(others.label, { key: "shares.others", args: { n: 2 } });
  assert.equal(others.value, 10 + 1);
  assert.deepEqual(
    others.rows.map((r) => r.title.name),
    ["A", "C"],
  );
  assert.equal(fold(nine.slice(0, 8)).length, 8, "eight fit");
  const guests = Array.from({ length: 47 }, (_, i) => ({ ...person(`g${i}`, 1), tone: "blue" }));
  assert.equal(fold(guests).length, 47, "each guest backed up or not means something");
});

test("past most lines, the highest keep their places and the rest give way", () => {
  const line = (n) => ({ label: { name: `h${n}` }, hours: [n, n] });
  assert.deepEqual(busiest([line(1), line(2)], 8), [0, 1]);
  const ten = [3, 9, 1, 7, 5, 8, 2, 6, 4, 0].map(line);
  assert.deepEqual(busiest(ten, 8), [0, 1, 3, 4, 5, 7, 8], "the seven highest, in their order");
});

test("shares are as wide as their values, in their tone or the next colour, their names escaped", () => {
  const html = shares({
    label: { name: "Photos" },
    shares: [
      { label: { name: "<i>Kim</i>" }, value: 1 },
      { label: { name: "Noor" }, value: 3 },
      {
        label: { name: "Old" },
        value: 1,
        tone: "gray",
        rows: [{ title: { name: "Last" }, value: { name: "a while ago" } }],
      },
    ],
  });
  assert.match(html, /^<span class="shares"><i class="" style="flex:1;--c:var\(--o-seq-6\)"/);
  assert.match(html, /<i class="" style="flex:3;--c:var\(--o-seq-4\)"/);
  assert.match(html, /<i class="tone-gray" style="flex:1;--c:var\(--o-unknown\)"/);
  assert.match(html, /60%/, "Noor's share of all five, with no rows of her own");
  assert.match(html, /a while ago/, "rows stand for the value and share");
  assert.doesNotMatch(html, /<i>Kim/);
  const many = {
    label: { name: "Backups" },
    shares: Array.from({ length: 13 }, (_, i) => ({ label: { name: `${i}` }, value: 1, tone: "blue" })),
  };
  assert.match(shares(many), /class="shares many"/, "many guests, each backed up or not, sit closer");
});

test("a tile's shares may start further on in the colours, and go round", () => {
  const two = {
    label: { name: "Library" },
    shares: [
      { label: { name: "Films" }, value: 1 },
      { label: { name: "Shows" }, value: 1 },
    ],
  };
  assert.match(shares(two, 2), /--c:var\(--o-seq-2\).*--c:var\(--o-series-other\)/);
  assert.match(shares(two, 7), /--c:var\(--o-series-other\).*--c:var\(--o-series-other\)/, "after the third, grey");
});

test("levels are lines from 0 to 100%, past three the highest coloured and the rest grey", () => {
  const line = (name, v) => ({ label: { name }, hours: [v, v, v] });
  const two = [line("alder", 18), line("<b>birch</b>", 27)];
  const html = lines(two, lineColours(two), new Date(2026, 9, 28, 12));
  assert.match(html, /class="stroke" d="M0\.5,82\.00L1\.5,82\.00L2\.5,82\.00" style="stroke:var\(--o-series-1\)"/);
  assert.match(html, /style="stroke:var\(--o-series-2\)"/);
  assert.doesNotMatch(html, /<b>birch/, "names are escaped");
  assert.match(html, /<span class="scale" style="bottom:100.00%">100%<\/span>/);
  const ten = Array.from({ length: 10 }, (_, k) => line(`h${k}`, k));
  const colours = lineColours(ten);
  assert.equal(colours.filter((c) => c === "var(--o-ink-ash)").length, 7, "seven give way");
  assert.equal(colours[9], "var(--o-series-3)", "the highest keeps a colour, the third of them");
  assert.equal(colours[0], "var(--o-ink-ash)", "the lowest is grey");
});

test("a chart's legend is in the colours it's drawn in, over the hours picked", () => {
  const cpu = {
    title: { name: "Processor" },
    measures: true,
    sources: [{ name: "Cluster" }],
    lacking: [],
    series: Array.from({ length: 10 }, (_, k) => ({ label: { name: `h${k}` }, hours: Array(48).fill(k) })),
  };
  const html = chart(cpu, 24, now);
  const strokes = [...html.matchAll(/class="stroke[^"]*" d="[^"]*" style="stroke:([^"]+)"/g)].map((m) => m[1]);
  const legend = [...html.matchAll(/<span><i style="--c:([^"]+)"><\/i>/g)].map((m) => m[1]);
  assert.equal(legend.length, 10);
  assert.deepEqual(legend.toSorted(), strokes.toSorted(), "each line's colour is its name's, the grey ones too");
  assert.match(html, /d="M0\.5,[\d.]+L1\.5,[\d.]+(L[\d.]+,[\d.]+){22}"/, "the last day of two");
  assert.match(html, /data-hours="24" aria-pressed="true"/);
  const lookups = {
    title: { name: "Lookups" },
    adds: true,
    sources: [{ name: "Primary", hours: Array(24).fill(1) }],
    lacking: ["<i>IoT</i>"],
    series: [{ label: { name: "Lookups" }, hours: Array(24).fill(1) }],
  };
  const added = chart(lookups, Number.POSITIVE_INFINITY, now);
  assert.match(added, /figure\.of_sources/, "it says it's from some of its sources");
  assert.doesNotMatch(added, /<i>IoT/, "and names the others, escaped");
  assert.doesNotMatch(added, /class="pills"/, "a day has no other range");
});

test("a chart says when its history began, whatever range it shows", () => {
  const room = {
    title: { name: "Room used" },
    measures: true,
    sources: [{ name: "Proxmox" }],
    lacking: [],
    series: [{ label: { name: "Room used" }, hours: Array(72).fill(41) }],
  };
  for (const range of [24, Number.POSITIVE_INFINITY]) {
    const html = chart(room, range, now);
    // 72 hours, this one the last: it began 71 hours before this hour, three days earlier.
    assert.match(html, /chart\.began/, `at ${range}`);
  }
});

test("a store's close-up draws the room the memory kept, under Charts", () => {
  const store = { kind: "store", source: "Proxmox", facts: [], row: {}, charts: [] };
  const base = { thing: store, ties: [], held: [], memory: { kept: true } };
  assert.doesNotMatch(thingView(base, undefined, now), /cu-charts/, "nothing kept, no Charts");
  const kept = {
    title: { name: "Room used" },
    measures: true,
    series: [{ label: { name: "Room used" }, hours: Array(48).fill(40) }],
  };
  assert.match(
    thingView({ ...base, thing: { ...store, charts: [kept] } }, undefined, now),
    /cu-charts[\s\S]*class="tile chart"/,
  );
});

test("a wide tile names each figure under its bar, in its part's colour", () => {
  const html = shares(
    {
      label: { name: "Library" },
      wide: true,
      value: 412,
      unit: { name: "films" },
      also: [
        { value: 38, unit: { name: "shows" } },
        { value: 7, unit: { name: "albums" } },
      ],
      shares: [
        { label: { name: "Films" }, value: 2, tone: "orange", slot: 0 },
        { label: { name: "Shows" }, value: 1, slot: 1 },
      ],
    },
    1,
  );
  assert.deepEqual(
    [...html.matchAll(/<span><i style="--c:([^"]+)"><\/i>([^<]*)/g)].map((m) => [m[1], m[2]]),
    [
      ["var(--o-between)", "412 films"],
      ["var(--o-seq-2)", "38 shows"],
      ["var(--o-series-other)", "7 albums"],
    ],
    "a part's tone, its slot's colour from where the tile starts, or grey with no part",
  );
});

test("the mark is nine squares, its far corner lit by the homelab's state", () => {
  assert.equal(MARK("up").match(/<rect/g).length, 9);
  assert.doesNotMatch(MARK("up"), /var\(--o-(down|between)\)/);
  assert.match(MARK("down"), /fill="var\(--o-down\)"/);
  assert.match(MARK("degraded"), /fill="var\(--o-between\)"/);
  assert.match(MARK("unknown"), /<svg[^>]*aria-hidden="true"/);
});

test("the tab's icon is the mark, its far corner lit by the homelab's state", () => {
  const icon = (state) => decodeURIComponent(tabIcon(state).replace("data:image/svg+xml,", ""));
  assert.equal(icon("up").match(/<rect/g).length, 1 + 9);
  assert.doesNotMatch(icon("up"), /#fa681d|#f2c03c/);
  assert.match(icon("down"), /#fa681d/);
  assert.match(icon("degraded"), /#f2c03c/);
});

const STATES = ["up", "failing", "degraded", "down", "unknown", "notice", "chore", "new"];

test("every state is drawn as an icon that says its word, or is hidden beside it", () => {
  for (const state of STATES) {
    const alone = stateIcon(state, true);
    assert.match(alone, /^<svg class="si [^"]*" [^>]*aria-hidden="true"/, state);
    assert.match(alone, new RegExp(`<span class="spoken">${word(state)}</span>$`), state);
    assert.doesNotMatch(stateIcon(state), /spoken/, state);
  }
});

test("the seven icons differ in shape, and down alone is filled, the only octagon", () => {
  const shapes = ["up", "failing", "down", "unknown", "notice", "chore", "new"].map((s) => stateIcon(s));
  assert.equal(new Set(shapes).size, 7);
  assert.equal(stateIcon("failing"), stateIcon("degraded"), "failing and degraded share one");
  const sprite = readFileSync(new URL("../sprite.svg", import.meta.url), "utf8");
  for (const state of STATES) {
    const id = stateIcon(state).match(/#(s-\w+)"/)[1];
    const filled = /fill-rule="evenodd"/.test(sprite.match(new RegExp(`<symbol id="${id}".*`))[0]);
    assert.equal(filled, state === "down", `${state} filled`);
  }
});

test("an icon is 16 px where it leads a row and 12 beside a word, never smaller", () => {
  assert.match(stateIcon("up"), /class="si [^"]*"/);
  assert.doesNotMatch(stateIcon("up"), /\bs12\b/);
  assert.match(stateIcon("up", false, 12), /class="si s12 /);
});

test("a chart is thin marks: no area fill, and a line's end is a dot with its value beside it", () => {
  const html = areas([lookups(168)], seriesColours(1), [], now);
  assert.doesNotMatch(html, /fill-opacity|<path[^>]*fill:/, "no area colour");
  assert.match(
    html,
    /class="end" style="bottom:[\d.]+%;--x:[\d.]+%"><i><\/i><b>5<\/b>/,
    "the newest value, at the line's end",
  );
  assert.match(
    lines([{ label: { name: "CPU" }, hours: Array(24).fill(40) }], ["var(--o-series-1)"], now),
    /class="end"/,
  );
  assert.doesNotMatch(
    lines(
      [0, 1].map(() => ({ label: { name: "CPU" }, hours: Array(24).fill(40) })),
      lineColours([0, 1]),
      now,
    ),
    /class="end"/,
    "several lines are named by the legend, not at an end",
  );
});

test("the newest hour of a count chart says its value above its bar", () => {
  const html = bars([lookups(24, 24), blocked(24)], seriesColours(2), now);
  assert.equal(html.match(/class="top"/g).length, 1);
});

test("the last 24 hours are a cell an hour, lit only where something went wrong, and said in words", () => {
  setWords(JSON.parse(readFileSync(new URL("../i18n/en/page.json", import.meta.url), "utf8")), {}, "en-GB");
  const states = [null, ...Array(21).fill("up"), "failing", "down"];
  const hours = states.map((state, i) => ({ at: new Date(2026, 9, 28, i), state }));
  const html = lastDay({ hours, problems: 1, ms: 18 * 60e3, failing: 1 });
  assert.deepEqual(
    [...html.matchAll(/<i class="(\w+)">/g)].map((m) => m[1]),
    ["unknown", ...Array(21).fill("up"), "failing", "down"],
  );
  assert.match(html, /1 problem · 18 min in all · failing in 1 hour</);
  const quiet = lastDay({ hours, problems: 0, ms: 0, failing: 0 });
  assert.match(quiet, /class="spoken">No problems</);
});

test("a sparkline ends in a dot, and only a failing stretch is drawn apart", () => {
  const plain = sparkline([1, 2, 3], "var(--o-ink-3)");
  assert.match(plain, /class="dot"/);
  assert.doesNotMatch(plain, /class="line down"/);
  const failed = sparkline([1, 2, 3, 4], "var(--o-ink-3)", [], [false, true, true, false]);
  assert.equal(failed.match(/class="line down"/g).length, 1, "one failing stretch, joined to its neighbours");
});

const COLUMNS = [
  { id: "state", label: "col.state" },
  { id: "name", label: "col.host" },
  { id: "cpu", label: "col.cpu", num: true },
];
const rowsOf = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: `r${i}`, cells: { state: "s", name: `h${i}`, cpu: "1%" } }));

test("a table names its sorted column to a screen reader and puts it in its caption", () => {
  const html = table(COLUMNS, rowsOf(2), { sort: "cpu", desc: true }, "Hosts, 2 of 3");
  assert.match(html, /<caption class="spoken">Hosts, 2 of 3, sorted by CPU, descending<\/caption>/);
  assert.equal(html.match(/aria-sort/g).length, 1);
  assert.match(html, /<th[^>]*aria-sort="descending"[^>]*><button[^>]*data-sort="cpu"/);
  assert.equal(html.match(/<tr[ >]/g).length, 3, "its head and two rows");
  // With nothing chosen, the list is in the order it opens in: by state.
  assert.match(table(COLUMNS, [], {}, "Hosts"), /Hosts, sorted by State, ascending/);
  assert.doesNotMatch(table(COLUMNS, [], {}, "Hosts"), /aria-sort/, "which is an icon and no column");
});

test("a long list shows its first 200 rows, then how many more, until all are asked for", () => {
  const long = table(COLUMNS, rowsOf(250), {}, "Hosts");
  assert.equal(long.match(/<tr[ >]/g).length, 201);
  assert.match(long, /50 more/);
  assert.match(long, /data-all/);
  assert.equal(table(COLUMNS, rowsOf(250), { all: true }, "Hosts").match(/<tr[ >]/g).length, 251);
  assert.doesNotMatch(table(COLUMNS, rowsOf(200), {}, "Hosts"), /data-all/);
});

test("a resolver's top list is a bar list, each bar beside the greatest, that leads to the resolver", () => {
  const row = (name, n, share) => ({ title: { name }, value: { key: "resolver.share", args: { n, share } } });
  const s = {
    area: "network",
    title: { key: "resolver.top_domains" },
    source: "Primary DNS",
    rows: [row("time.example.com", 200, 40), row("cdn.example.com", 50, 10)],
  };
  const html = section(s, 0, "AdGuard Home");
  assert.equal(html.match(/class="on"/g).length, 25, "twenty ticks for the greatest, and a quarter of them");
  assert.match(html, /40%/);
  assert.match(html, /#resolver\/AdGuard%20Home\/Primary%20DNS/);
});

test("a list bar says how many rows are shown, and offers Clear only when something is set", () => {
  const chips = [{ id: "state", label: "col.state", options: [["up", "Up", 3]] }];
  const bar = (view) => listBar({ label: "Hosts", chips, view, shown: 3, total: 4 });
  assert.match(bar({}), /3 of 4/);
  assert.doesNotMatch(bar({}), /data-clear/);
  assert.match(bar({ state: "up" }), /data-clear/);
  assert.match(bar({ q: "pv" }), /value="pv"/);
  assert.match(bar({ state: "up" }), /<option value="up" selected>Up \(3\)<\/option>/);
  // A chip says its value, and one that is set can let it go.
  assert.match(bar({}), /<span class="k">State<\/span><span class="v">Any<\/span>/);
  assert.doesNotMatch(bar({}), /data-unset/);
  assert.match(bar({ state: "up" }), /<span class="v">Up<\/span>.*data-unset aria-label="Clear: State"/);
  assert.match(bar({}), /placeholder="Search hosts"/);
  assert.match(bar({}), /data-chips aria-expanded="false"/, "a phone's chips wait behind one");
});

test("a rise is an arrow and its number, the words beside it left as they are", () => {
  const html = rise("+1,204 this week · 5 blocked");
  assert.match(html, /<span class="change"><svg[^>]*>.*<\/svg>1,204<\/span> this week · 5 blocked/);
  assert.equal(rise("5 of 6 up"), "5 of 6 up");
});

test("saved views are a switch above a list, each with its count, the one in force pressed", () => {
  const views = [
    { id: "not_running", words: "views.not_running", is: (r) => r.n < 2 },
    { id: "restarting", words: "views.restarting", is: (r) => r.n === 9 },
  ];
  const rows = [{ n: 1 }, { n: 5 }, { n: 0 }];
  const bar = (view) => viewsBar({ views, rows, view });
  const all = bar({});
  assert.match(all, /data-view="not_running" aria-pressed="false"[^>]*>Not running<span class="count">2<\/span>/);
  assert.doesNotMatch(all, /restarting/, "a view with nothing in it is left out");
  assert.match(bar({ view: "restarting" }), /data-view="restarting" aria-pressed="true"/, "unless it is in force");
  assert.match(bar({ view: "not_running" }), /data-view="not_running" aria-pressed="true"/);
  // The owner never makes one: nothing offers to save, name or delete.
  assert.doesNotMatch(all, /data-view-(save|delete|form|name)|<input|<form/);
  assert.equal(viewsBar({ views: [], rows, view: {} }), "");
});

test("past four, saved views are a filter chip, as the design says", () => {
  const views = ["a", "b", "c", "d", "e"].map((id) => ({ id, words: "views.not_running", is: () => true }));
  const html = viewsBar({ views, rows: [{}], view: { view: "c" } });
  assert.match(html, /<select data-filter="view"/);
  assert.match(html, /<option value="c" selected>/);
  assert.doesNotMatch(html, /data-view=/);
});

test("the checks list says each check's results in words beside its ticks, and the unwatched list its kinds", () => {
  setWords(
    {
      "results.all": "All {n} results passed",
      "col.check": "Check",
      "col.kind": "Kind",
      "kind.tool": "Tool",
      "page.checks": "Checks",
      "page.unwatched": "Unwatched",
      "area.apps": "Apps",
    },
    {},
    "en-GB",
  );
  const c = {
    name: "Photos",
    url: "https://gatus.example.com/p",
    source: "Gatus",
    state: "up",
    area: "apps",
    recent: [],
    lately: { key: "results.all", args: { n: 3 } },
  };
  const rows = [{ name: "Photos", state: "up", source: "Gatus", area: "apps", ms: null, recent: 1, row: c }];
  const list = checksTable({ rows }, {});
  assert.match(list.body, /<span class="spoken">All 3 results passed<\/span>/);
  assert.match(list.body, /href="https:\/\/gatus.example.com\/p"/);
  const wiki = { name: "Wiki", url: "https://wiki.example.com" };
  const lone = unwatchedTable({ rows: [{ name: "Wiki", state: "unknown", source: "tool", row: wiki }] }, {});
  assert.match(lone.body, />Tool</);
  assert.doesNotMatch(lone.bar, /data-filter/, "one kind has nothing to filter");
});

test("the Network's lists are tabbed by kind, and each client opens a close-up with its port, Wi-Fi and segment", () => {
  const dir = new URL("../i18n/en/", import.meta.url);
  const english = Object.assign({}, ...readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8"))));
  setWords(english, {}, "en-GB");
  const read = JSON.parse(readFileSync(new URL("../../demo/snapshot.json", import.meta.url), "utf8"));
  const network = page(read, Date.parse(read.at)).areas.find((a) => a.area === "network");

  const tabs = areaTabs(network, "network/devices");
  assert.match(tabs, /href="network">Overview<\/a>/);
  assert.match(tabs, /href="network\/clients">Clients<span class="count">40<\/span>/);
  assert.match(tabs, /href="network\/devices" aria-current="page">Devices/);
  assert.match(
    tabs,
    /href="network\/dns">DNS<span class="count">3<\/span>/,
    "the resolvers are a list of the area too",
  );
  assert.match(tabs, /href="network\/map">Map<\/a>/, "the map is a tab with no count");
  assert.doesNotMatch(areaTabs({ ...network, map: null }, "network/devices"), /Map/, "no map, no tab for one");

  const clients = thingsTable(network.lists[0], {});
  for (const head of ["Person", "Address", "Joins through", "Seen"]) assert.match(clients.body, new RegExp(head));
  assert.match(clients.body, /href="#client\/UniFi\/00:00:5e:00:53:52"[^>]*>phone-kim/);
  assert.match(clients.body, /<span class="nm"><svg class="si s12[^>]*>.*?#i-phone/, "its state, its kind, its name");
  assert.match(clients.body, /<code>192\.0\.2\.50<\/code>/);
  assert.doesNotMatch(clients.body, /00:00:5e:00:53:52<\/(code|span)>/, "a row is one line, its MAC in its close-up");
  assert.match(clients.bar, /data-filter="segment".*data-filter="wifi"/);
  assert.equal(clients.holds, "40 clients · 3 segments · 3 new this week");
  assert.match(clients.head, /Clients/);
  assert.doesNotMatch(clients.body, /c-cpu/, "a client has no processor to show");
  assert.match(thingsTable(network.lists[1], {}).body, /c-cpu/, "a device does");
  assert.equal(thingsTable(network.lists[0], { q: "nas" }).body.match(/<tr tabindex/g).length, 1);

  const one = (kind, name) => network.lists.find((l) => l.kind === kind).rows.find((r) => r.name === name);
  const view = thingView(thingCloseup(network, "client", "UniFi", one("client", "phone-kim").id));
  assert.match(view, /<h2 id="cu-name" tabindex="-1">phone-kim/);
  assert.match(view, /<dt>Address<\/dt><dd><code>[\d.]+<\/code><\/dd>/);
  for (const [role, name] of [
    ["Access point", "ap-hall"],
    ["Wi-Fi", "Home"],
    ["Segment", "LAN"],
  ])
    assert.match(
      view,
      new RegExp(`<a class="tn" href="[^"]*#[a-z]+/UniFi/[^"]+"><svg.*?</svg><span class="title">${name}</span>`),
      role,
    );
  const guest = thingView(thingCloseup(network, "segment", "UniFi", one("segment", "Guest").id));
  assert.match(guest, /<h4 class="eyebrow">Serves<\/h4>/);
  assert.match(guest, /href="[^"]*#client\/UniFi/);
  assert.match(guest, /href="[^"]*#wifi\/UniFi/);
});

function demoNetwork(edit = (read) => read) {
  const dir = new URL("../i18n/en/", import.meta.url);
  const english = Object.assign({}, ...readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8"))));
  setWords(english, {}, "en-GB");
  const read = edit(JSON.parse(readFileSync(new URL("../../demo/snapshot.json", import.meta.url), "utf8")));
  return page(read, Date.parse(read.at)).areas.find((a) => a.area === "network");
}

test("the map folds clients into counts, says a fault in words, and dashes only what a check says is down", () => {
  const { map } = demoNetwork();
  const pills = (html) =>
    [...html.matchAll(/<a class="(tn[^"]*)"[^>]*>.*?<span class="title">(.*?)<\/span>/g)].map((m) => `${m[2]} ${m[1]}`);
  const whole = networkTree(map);
  assert.deepEqual(pills(whole), [
    "gateway · 2 by cable tn",
    "switch-rack · 6 by cable tn",
    "ap-hall · 12 on Wi-Fi tn",
    "ap-garden · Connection interrupted tn",
    "switch-study · 7 by cable tn",
    "ap-loft · 11 on Wi-Fi tn",
    "pi-garage · port 6 tn dn",
    "nas · port 9 tn",
  ]);
  assert.match(whole, /i-gateway".*i-switch".*i-wifi"/s);
  assert.match(whole, /ap-garden · Connection interrupted<\/span><svg[^>]*>.*?#s-notice"/);
  // On the Network's own page a client that is well goes back into the count.
  const small = pills(networkTree(map, false));
  assert.ok(small.includes("switch-rack · 7 by cable tn") && small.includes("pi-garage · port 6 tn dn"));
  assert.ok(!small.some((x) => x.startsWith("nas")));
  assert.doesNotMatch(whole, /class="detail"/);
  assert.match(networkTree({ ...map, joined: false, roots: [...map.roots, ...map.roots] }), /isn't known from UniFi\./);
});

test("a switch's front has its odd ports over its even ones, and says each in words", () => {
  const { fronts } = demoNetwork();
  const html = frontTiles([fronts[1]]);
  assert.match(html, /switch-rack · 26 ports/);
  assert.deepEqual(
    [...html.matchAll(/<b aria-hidden="true">(\d+)<\/b>/g)].map((m) => +m[1]).slice(10, 16),
    [21, 23, 25, 2, 4, 6],
  );
  assert.match(html, /href="#port\/UniFi\/switch-rack%2F7" aria-label="Port 7, 2.5 Gbit\/s, media"/);
  assert.match(html, /aria-label="Port 6, 1 Gbit\/s, PoE, nothing answers, pi-garage"/);
  assert.match(html, /Port 20, empty/);
  assert.match(html, /nothing answers on 6/);
  // A few ports are one row, in their order.
  assert.match(frontTiles([fronts[0]]), /--ports:5/);
  assert.doesNotMatch(frontTiles([fronts[0]]), /nothing answers|PoE/);
});

test("a segment's address map links each address held to its client, and names only the squares it has", () => {
  const network = demoNetwork();
  const html = thingView(thingCloseup(network, "segment", "UniFi", "IoT"));
  assert.match(html, /IoT · 198\.51\.100\.0\/24/);
  assert.match(html, /aria-label="19 of 256 addresses held"/);
  assert.match(html, /<a class="new" href="#client\/UniFi\/[^"]+" aria-label="198\.51\.100\.68, bulb-loft, new"/);
  assert.match(html, /DHCP range<\/span>/);
  const guest = thingView(thingCloseup(network, "segment", "UniFi", "Guest"));
  assert.doesNotMatch(guest, /<i class="new">/, "no new client is on Guest");
});

test("a client's close-up says when it was first and last seen, whether it is new, and its week online", () => {
  const network = demoNetwork();
  const clients = network.lists.find((l) => l.kind === "client").rows;
  const fresh = clients.find((r) => r.seen?.new);
  const known = clients.find((r) => r.seen && !r.seen.new);
  const html = (r) => thingView(thingCloseup(network, "client", r.source, r.id));

  const view = html(fresh);
  assert.match(view, /<dt>First seen<\/dt><dd>[^<]+<\/dd>/);
  assert.match(view, /<dt>Last seen<\/dt><dd>[^<]+<\/dd>/);
  assert.match(view, /<\/h2><span class="new">/, "the new mark follows its name");
  assert.doesNotMatch(html(known), /class="new"/);

  // The design's order: Now, Charts, Ties, and the jump row says the same.
  const heads = [...view.matchAll(/<h3 class="eyebrow" id="cu-(\w+)">/g)].map((m) => m[1]);
  assert.deepEqual(heads, ["now", "charts", "ties"]);
  assert.deepEqual(
    [...view.matchAll(/data-jump="cu-(\w+)"/g)].map((m) => m[1]),
    heads,
  );

  // A cell for each hour of the week, the hours it was online filled.
  assert.equal(view.match(/<i class="hour[ "]/g).length, 168);
  assert.equal(view.match(/<i class="hour on"/g).length, fresh.seen.hours.filter(Boolean).length);
  assert.match(view, /Online in \d+ of the last 168 hours/);
  assert.doesNotMatch(view, /Memory/);
});

test("a client's close-up and its resolver's tie each other by lookups, only while lookups are on", () => {
  const on = demoNetwork();
  const kim = on.lists.find((l) => l.kind === "client").rows.find((r) => r.name === "phone-kim");
  const view = thingView(thingCloseup(on, "client", kim.source, kim.id));
  assert.match(view, /<dt>Looked up through<\/dt><dd>Primary DNS · 71,904 lookups over the last 24 h/);
  assert.match(view, /<a class="tn" href="[^"]*#resolver\/AdGuard%20Home\/Primary%20DNS">/);
  assert.match(view, /Tied by the address the client holds now/);

  const resolver = closeup("resolver", thingCloseup(on, "resolver", "Primary DNS", "Primary DNS"));
  assert.match(resolver, /<h4 class="eyebrow">Lookups by client<\/h4>/);
  for (const name of ["desk-pc", "media", "phone-kim", "Kim&#39;s laptop"])
    assert.match(resolver, new RegExp(`href="[^"]*#client/UniFi/[^"]+">${name}</a>`));
  assert.doesNotMatch(
    closeup("resolver", thingCloseup(on, "resolver", "Kids' DNS", "Kids' DNS")),
    /Lookups by client/,
    "no client's lookups came through it",
  );

  // Off, the snapshot carries none, and the page shows none even if it did.
  const off = demoNetwork((read) => {
    read.lookups = false;
    return read;
  });
  const quiet = thingView(thingCloseup(off, "client", kim.source, kim.id));
  assert.doesNotMatch(quiet, /Looked up through|lookups over/);
  assert.doesNotMatch(
    closeup("resolver", thingCloseup(off, "resolver", "Primary DNS", "Primary DNS")),
    /Lookups by client/,
  );
});

test("a client's close-up says why there is no memory, and shows nothing it would have kept", () => {
  const network = demoNetwork((read) => {
    read.memory = { kept: false, why: { key: "memory.why.folder", args: { path: "/etc/overlook" } } };
    for (const s of read.sections) for (const r of s.rows) if (r.thing) delete r.thing.seen;
    return read;
  });
  const row = network.lists.find((l) => l.kind === "client").rows[0];
  const view = thingView(thingCloseup(network, "client", row.source, row.id));
  assert.match(view, /<dt>Memory<\/dt><dd>[^<]*no folder[^<]*<\/dd>/i);
  assert.match(view, /<dt>Folder<\/dt><dd><code>\/etc\/overlook<\/code><\/dd>/);
  assert.doesNotMatch(view, /First seen|id="cu-charts"/);
  const list = thingsTable(
    network.lists.find((l) => l.kind === "client"),
    {},
  );
  assert.doesNotMatch(list.bar, /New this week/, "no view of what the memory can't say");
});

test("the Clients list marks a new client after its name and has a New this week view", () => {
  const network = demoNetwork();
  const all = network.lists.find((l) => l.kind === "client");
  const list = thingsTable(all, {});
  assert.equal(list.body.match(/class="new"/g).length, all.rows.filter((r) => r.seen?.new).length);
  assert.match(list.bar, /New this week<span class="count">3<\/span>/);
  const only = thingsTable(all, { view: "new" });
  assert.equal(only.body.match(/<tr tabindex/g).length, 3);
});

test("a guest's close-up links its host and its stack, each to the page that lists it", () => {
  const read = JSON.parse(readFileSync(new URL("../../demo/snapshot.json", import.meta.url), "utf8"));
  const area = page(read, Date.parse(read.at)).areas.find((a) => a.area === "servers");
  const all = Number.POSITIVE_INFINITY;
  const vm = closeup("guest", guestCloseup(area, "Proxmox", "110"), null, 0, all);
  assert.match(vm, /href="servers#host\/Proxmox\/pve"/);
  const box = closeup("guest", guestCloseup(area, "Docker", "bazarr"), null, 0, all);
  assert.match(box, /href="servers#stack\/Docker\/media"/);
  assert.doesNotMatch(box, /false|undefined/, "a fact a kind lacks leaves no trace");
  const stack = closeup("stack", stackCloseup(area, "Docker", "media"), null, 0, all);
  assert.match(stack, /href="servers#guest\/Docker\/bazarr"/);
  assert.match(guestsTable(area.guests, {}, area.hosts.rows).body, /href="servers#host\/Proxmox\/pve"/);
  assert.match(stacksTable(area.stacks, {}).body, /href="#stack\/Docker\/media"/);
});

test("a close-up's sections come in the design's order, Now, Charts, Ties, and the jump row says the same", () => {
  const read = JSON.parse(readFileSync(new URL("../../demo/snapshot.json", import.meta.url), "utf8"));
  const now = Date.parse(read.at);
  const area = page(read, now).areas.find((a) => a.area === "servers");
  const html = closeup("host", hostCloseup(area, "Proxmox", "pve"), null, now, Number.POSITIVE_INFINITY);
  const heads = [...html.matchAll(/<h3 class="eyebrow" id="cu-(\w+)">/g)].map((m) => m[1]);
  assert.deepEqual(heads, ["now", "charts", "ties"]);
  const jumps = [...html.matchAll(/data-jump="cu-(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual(jumps, heads);
});

test("a close-up says what it is in its head, the rest in Now, and where it was read at its foot", () => {
  const network = demoNetwork();
  const one = (name) => network.lists.find((l) => l.kind === "client").rows.find((r) => r.name === name);
  const c = thingCloseup(network, "client", "UniFi", one("phone-kim").id);
  c.read = Date.parse("2026-10-28T10:02:31Z");
  const view = thingView(c);
  const [head, body] = view.split('<nav class="cu-jump"');
  const names = (html) => [...html.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]);
  assert.deepEqual(names(head), ["Belongs to", "Wi-Fi", "Address"]);
  assert.deepEqual(names(body).slice(0, 5), ["First seen", "Last seen", "Joins through", "Segment", "MAC"]);
  assert.doesNotMatch(view, /<dt>(State|Source|Watched by|Up for|More)<\/dt><dd>(Unknown|UniFi|No check)/);
  assert.match(head, /is-unknown.*Unknown<\/span><span><a href="[^"]*checks\/unwatched">No check watches it<\/a>/s);
  assert.match(
    view,
    /<footer class="cu-foot">Read from UniFi and Primary DNS at \d\d:02:31 · <code>#client\/UniFi\/00:/,
  );
});

test("a close-up keeps a fact for Now where Now would hold nothing else", () => {
  const read = JSON.parse(readFileSync(new URL("../../demo/snapshot.json", import.meta.url), "utf8"));
  const area = page(read, Date.parse(read.at)).areas.find((a) => a.area === "security");
  const row = area.lists.find((l) => l.kind === "certificate").rows[0];
  const [head, body] = thingView(thingCloseup(area, "certificate", row.source, row.id)).split('<nav class="cu-jump"');
  assert.equal(head.match(/<dt>/g).length, 2);
  assert.equal(body.match(/<dt>/g).length, 1);
});

test("the ties group what a thing is tied to round it, and are nothing with none", () => {
  const me = { kind: "guest", name: "immich-server", state: "down" };
  assert.equal(tiesDrawing(me, { left: [{ head: "tie.runs_on", items: [] }] }), "");
  const html = tiesDrawing(me, {
    left: [{ head: "tie.runs_on", items: [{ kind: "host", name: "pve <1>", state: "up", href: "#host/a/b" }] }],
    right: [{ head: "tie.serves", items: [{ kind: "app", name: "Photos" }], rest: ["3 more"] }],
  });
  assert.match(html, /tie-side.*Runs on.*pve &lt;1&gt;.*class="tn me".*immich-server.*Serves.*Photos.*3 more/s);
  assert.match(html, /class="spoken">Down</, "each state is said, not only drawn");
});

test("a source's word for its own thing is plain in a close-up, and its Docker guest's says it", () => {
  const read = JSON.parse(readFileSync(new URL("../../demo/snapshot.json", import.meta.url), "utf8"));
  const area = page(read, Date.parse(read.at)).areas.find((a) => a.area === "servers");
  const html = closeup("guest", guestCloseup(area, "Docker", "bazarr"), null, 0, 24);
  assert.match(html, /<dd>Exited \(1\)<\/dd>/);
  assert.doesNotMatch(html, /tone-red/);
});

test("a route's close-up says where it sends traffic, and a resolver's list links to its close-up", () => {
  setWords(
    {
      "col.state": "State",
      "col.route": "Route",
      "col.sends_to": "Sends to",
      "col.source": "Source",
      "col.kind": "Kind",
      "col.resolver": "Resolver",
      "col.lookups": "Lookups",
      "col.blocked": "Blocked",
      "section.routes": "Routes",
      "section.resolvers": "Resolvers",
      "area.network": "Network",
      "closeup.now": "Now",
      "closeup.details": "Details",
      "closeup.jump": "Parts",
      "closeup.close": "Close",
      "closeup.ties": "Ties",
      "npm.proxy": "Proxy",
      "state.up": "Up",
      percent: "{n}%",
      "list.caption": "{list}, sorted by {column}, {way}",
      "list.ascending": "ascending",
      "list.count": "{shown} of {total}",
      "list.search": "Search {list}",
      "list.any": "Any",
    },
    {},
    "en-GB",
  );
  const row = (name, to) => ({
    name,
    title: { name },
    source: "Nginx Proxy Manager",
    state: "up",
    detail: null,
    kind: { key: "npm.proxy" },
    to,
    row: {},
  });
  const photos = row("photos.example.com", "http://10.0.20.11:2283");
  const html = closeup("route", { route: photos, charts: [] }, null, 0, 24);
  assert.match(html, /<dt>Sends to<\/dt><dd><code>http:\/\/10.0.20.11:2283<\/code><\/dd>/);
  assert.doesNotMatch(html, /cu-ties/, "nothing is tied to it, so it has no Ties");
  const lone = closeup("route", { route: row("x", null), charts: [] }, null, 0, 24);
  assert.doesNotMatch(lone, /Sends to/);
  const list = resolversTable(
    {
      rows: [
        {
          name: "Primary DNS",
          source: "Primary DNS",
          product: "AdGuard Home",
          state: "up",
          blocking: null,
          detail: null,
          lookups: 1200,
          blocked: 31.4,
        },
      ],
    },
    {},
  );
  assert.match(list.body, /href="[^"]*#resolver\/AdGuard%20Home\/Primary%20DNS"/);
  assert.match(list.body, /31.4%/);
});

// Last, since it sets the words it needs as the one before it does.
test("an app's close-up draws its facts and a way out, escaped, and its list a row for each", () => {
  setWords(
    {
      "state.up": "Up",
      "state.failing": "Failing",
      "col.state": "State",
      "col.check": "Check",
      "col.response": "Response",
      "col.name": "Name",
      "closeup.now": "Now",
      "closeup.details": "Details",
      "closeup.address": "Address",
      "closeup.close": "Close",
      "closeup.open": "Open in {source}",
      "closeup.jump": "Parts of this close-up",
      "side.apps": "Apps",
      "apps.no_check": "No check",
      "apps.list_hint": "Each app",
      "list.count": "{shown} of {total}",
      ms: "{n} ms",
    },
    {},
    "en-GB",
  );
  const link = { name: "Photos <b>", url: "https://photos.example.com", description: "Our photos" };
  const row = { name: link.name, state: "failing", source: "app", ms: 40, row: { link, state: "failing" } };
  const html = appCloseup(thingCloseup({ apps: { rows: [row] } }, "app", link.name, link.name));
  assert.match(html, /Failing/);
  assert.match(html, /No check/);
  assert.match(html, /<code>https:\/\/photos.example.com<\/code>/);
  assert.doesNotMatch(html, /<b>/, "a name is escaped");
  assert.match(html, /Open in Photos &lt;b&gt;/);
  assert.doesNotMatch(html, /class="trail"><span>/, "the trail is only the list, which is the area's name");
  assert.equal(thingCloseup({ apps: { rows: [row] } }, "app", "x", "Nowhere"), null);
  const list = appsTable({ rows: [row] }, {});
  assert.match(list.body, /href="#app\/Photos%20%3Cb%3E"/);
  assert.match(list.body, />40 ms</);
});
