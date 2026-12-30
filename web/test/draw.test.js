import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  appCloseup,
  appsTable,
  areaTabs,
  areaTile,
  badge,
  bars,
  busiest,
  busiestHours,
  chart,
  checkRows,
  checksTable,
  choreName,
  closeup,
  figureMeter,
  fold,
  frontTiles,
  gauge,
  guestsTable,
  judgedCloseup,
  lastDay,
  lineColours,
  lines,
  listBar,
  MARK,
  meter,
  needRows,
  networkTree,
  presence,
  rangeSwitch,
  resolversTable,
  responses,
  rise,
  section,
  seriesColours,
  shares,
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
import { cells } from "../js/lanes.js";
import { guestCloseup, hostCloseup, page, RECENT, stackCloseup, thingCloseup } from "../js/page.js";
import { setWords } from "../js/text.js";

setWords(
  {
    "response.range": "{low:ms} to {high:ms}, middle {mid:ms}",
    "response.fastest": "Fastest",
    "response.middle": "Middle",
    "response.slowest": "Slowest",
    "response.window": "The last passing results, up to {n}",
    "shares.others": { one: "{n} other", other: "{n} others" },
    "chore.certificate": "Renew {name}, {n} days left",
    "chore.expired": "Renew {name}, expired",
    "chore.update": "Update {name}",
    "chart.day": "24 hours",
    "chart.all": "{ms:span}",
    "chart.says_busiest": "Busiest {at}, with {n}",
    "chart.says_level": "From {low} to {high}, highest {at}, now {last}",
    "chart.says_highest": "Highest: {name}, {high}, {at}",
    "chart.washed": "Shaded while failing or down: {names:list}",
    "span.days": "{n} days",
    "result.passed": "Passed",
    "result.failed": "Failed",
    ms: "{n} ms",
    up: "Up",
    "closeup.online": "Online",
    "closeup.offline": "Offline",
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
  assert.equal(html.match(/class="bad"/g).length, 1, "a failed one is not yet an alerted one");
  assert.match(strip([{ ok: false, alerted: true, at: new Date(), ms: null }]), /class="bad alerted"/);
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
  assert.match(html, /class="meter tone-orange"/, "and its meter with it");
});

test("a section of a kind of thing leads each row with its icon", () => {
  const rows = [{ title: { name: "pve" } }];
  const hosts = section({ area: "servers", title: { key: "section.hosts" }, source: "Proxmox", rows }, 0);
  assert.match(hosts, /class="lst kinds"/);
  assert.match(hosts, /<div class="row"><span class="kind"><svg/);
  const other = section({ area: "servers", title: { name: "Mine" }, source: "Proxmox", rows }, 0);
  assert.doesNotMatch(other, /class="kind"/);
});

test("a meter stays grey however full, a notice where a source says so, and ember only while a check is down", () => {
  const toned = (tone, state) => meter({ used: 99, total: 100, tone }, 40, state).match(/meter (tone-\w+)/)[1];
  assert.equal(toned(), "tone-ink");
  assert.equal(toned("blue"), "tone-ink");
  assert.equal(toned("green"), "tone-ink");
  assert.equal(toned("orange"), "tone-orange");
  assert.equal(toned("red"), "tone-orange", "a source's red is a notice");
  assert.equal(toned("red", "up"), "tone-orange");
  assert.equal(toned("", "failing"), "tone-orange");
  assert.equal(toned("", "down"), "tone-red");
  const dial = (state) =>
    gauge({ used: 9, total: 10, tone: "red" }, "tank", "9 of 10", state).match(/gauge (tone-\w+)/)[1];
  assert.deepEqual([dial("unknown"), dial("down")], ["tone-orange", "tone-red"]);
});

test("a chart of three counts or more takes greys alone, since a colour says a state", () => {
  assert.deepEqual(seriesColours(4), [
    "var(--o-series-whole)",
    "var(--o-series-part)",
    "var(--o-series-other)",
    "var(--o-series-other)",
  ]);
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
  assert.match(html, /<span>RAM<\/span><b>81%<\/b><span class="meter tone-ink"/);
});

test("a figure's meter names itself and says how full it is", () => {
  const html = figureMeter({ label: { name: "<b>Battery</b>" }, used: 96.6, total: 100, tone: "red" });
  assert.match(
    html,
    /^<span class="figure-meter"><span>&lt;b&gt;Battery&lt;\/b&gt;<\/span><b>97%<\/b><span class="meter tone-orange"/,
  );
});

test("a lane's cell says who was down in it, also while the problem lasts", () => {
  const from = new Date(2026, 9, 28, 14);
  const to = new Date(2026, 9, 28, 15);
  const check = (name, outages) => ({ name, outages });
  const checks = [check("Photos", [{ from, to: null }]), check("Disk", [])];
  const html = cells({ cells: [{ from, to, state: "down", checks, events: [] }] });
  assert.match(html, /class="down"/);
  assert.match(html, /--o-down[^/]*&gt;[^/]*\/i&gt;&lt;span&gt;Photos/);
  assert.match(html, /--o-between[^/]*&gt;[^/]*\/i&gt;&lt;span&gt;Disk/);
});

test("a meter is ticks, filled to the share", () => {
  assert.match(meter({ used: 45, total: 100 }), /--n:40"><span style="--on:18"/);
  assert.match(meter({ used: 45, total: 100 }, 20), /--n:20"><span style="--on:9"/);
  assert.match(meter({ used: 5, total: 4 }), /--on:40"/, "more than full is full");
});

test("a gauge has 48 ticks, those up to its share in ink, and says its share and what it is of", () => {
  const html = gauge({ used: 45, total: 100 }, "Pool tank", "45 of 100");
  assert.equal(html.match(/<line/g).length, 48);
  assert.equal(html.match(/<line class="on"/g).length, 22);
  assert.match(html, /aria-label="Pool tank, 45%, 45 of 100"/);
  assert.match(html, /<b>45<small>%<\/small><\/b>/);
  assert.match(html, /gauge tone-ink/, "grey, however full");
});

test("a check's response times are a bar from its least to its most, with a tick at the middle", () => {
  const times = [310, 42, 88, null].map((ms) => ({ ok: true, ms }));
  const html = responses({ recent: [...times, { ok: false, ms: 5000 }] }, 1000);
  assert.match(html, /aria-label="42 ms to 310 ms, middle 88 ms"/);
  assert.match(html, /<i style="left:20\.5%;width:35\.2%"><\/i><b style="left:29\.7%">/);
  assert.equal(responses({ recent: [{ ok: true, ms: null }] }, 1000), "", "a check with no times has no bar");
});

test("a range bar's number is its middle, and its hover names the fastest, middle, slowest and the window", () => {
  const html = responses({ recent: [310, 42, 88].map((ms) => ({ ok: true, ms })) }, 1000);
  assert.match(html, /<span>88 ms<\/span><\/span>$/, "the number after the bar is the middle");
  const said = html
    .match(/data-tip="([^"]*)"/)?.[1]
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, " ");
  assert.match(said ?? "", /The last passing results, up to 30\s+Fastest\s+42 ms\s+Middle\s+88 ms\s+Slowest\s+310 ms/);
});

// What a screen reader is told of each hour the keyboard reaches, and which of them is its one stop.
const hoursSaid = (html) =>
  [...html.matchAll(/<i [^>]*tabindex="(-?\d)" aria-label="([^"]*)"/g)].map((m) => [m[1], m[2]]);

// What a tooltip says, as words with its markup taken out.
const words = (tip) =>
  tip
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

test("a client's week is squares, an hour online filled, its hours named beneath", () => {
  const html = presence([true, false, true], new Date(2026, 9, 28, 14, 30));
  assert.equal(html.match(/class="hour on"/g).length, 2);
  assert.equal(html.match(/class="hour"/g).length, 1);
  assert.deepEqual(
    [...html.matchAll(/class="at"[^>]*>(\d\d)</g)].map((m) => m[1]),
    ["00", "06", "12", "18"],
  );
  // Each hour says its day, its hour and whether the client was there, under
  // the pointer and to the keys, whose one stop is the newest hour.
  const tips = [...html.matchAll(/class="hour[^"]*"[^>]* data-tip="([^"]*)"/g)].map((m) => words(m[1]));
  assert.deepEqual(tips, ["Wed 12:00 Online", "Wed 13:00 Offline", "Wed 14:00 Online"]);
  assert.deepEqual(hoursSaid(html), [
    ["-1", "Wed 12:00 Online"],
    ["-1", "Wed 13:00 Offline"],
    ["0", "Wed 14:00 Online"],
  ]);
  assert.doesNotMatch(html, /class="week-grid"[^>]*tabindex/, "the grid is no stop of its own");
});

test("each of the busiest hours says its count to the keys, the newest their one stop", () => {
  const html = busiestHours([0, 4, 9], new Date(2026, 9, 28, 14, 30));
  assert.deepEqual(hoursSaid(html), [
    ["-1", "Wed 12:00 0"],
    ["-1", "Wed 13:00 4"],
    ["0", "Wed 14:00 9"],
  ]);
});

const lookups = (n, v = 5) => ({ label: { name: "Lookups" }, hours: Array(n).fill(v) });
const blocked = (n) => ({ label: { name: "<b>Blocked</b>" }, hours: Array(n).fill(1) });
const now = new Date(2026, 9, 28, 14, 30);
// The times under a chart, and what it says under the pointer at each step.
const axis = (html) => [...html.match(/class="axis">(.*?)<\/div>/s)[1].matchAll(/>([^<]+)<\/span>/g)].map((m) => m[1]);
const plain = (html) => html.replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&amp;", "&");
const moments = (html) =>
  JSON.parse(
    plain(
      html
        .match(/data-moments="([^"]*)"/)[1]
        .replaceAll("&lt;", "<")
        .replaceAll("&gt;", ">"),
    ),
  );

test("a day as bars: each hour's whole with its part in front, the scale at round numbers", () => {
  const html = bars([lookups(24, 24), blocked(24)], seriesColours(2), now);
  assert.equal(html.match(/class="hour"/g).length, 24);
  assert.equal(html.match(/<i style="height:[\d.]+%;--c:var\(--o-series-part\)">/g).length, 24);
  assert.match(html, /class="whole" style="height:[\d.]+%;--c:var\(--o-series-whole\)"/, "the whole in the quiet grey");
  assert.equal(axis(html).length, 8, "every third hour");
  assert.match(html, /class="scale" style="bottom:100%">25</, "the scale rounds up the busiest hour");
  assert.doesNotMatch(html, /<b>Blocked/, "a label is escaped in its moment");
  const said = moments(html);
  assert.equal(said.length, 24);
  assert.match(said[0][1], /Blocked.*Lookups/, "the part before the whole");
  assert.equal(bars([lookups(1)], seriesColours(1), now), "");
});

test("the newest bar's number clears the taller bars it reaches over, more of them where they are thin", () => {
  const at = (n, hours) =>
    bars([{ label: { name: "Lookups" }, hours: [...Array(n - hours.length).fill(1), ...hours] }], seriesColours(1), now)
      .match(/--wide:([\d.]+)%;--narrow:([\d.]+)%/)
      .slice(1)
      .map(Number);
  assert.deepEqual(at(24, [9000, 9000, 6000, 2960]), [29.6, 60], "one bar beside it on a phone, none on a wide chart");
  assert.deepEqual(at(48, [9000, 9000, 6000, 2960]), [60, 90], "thinner bars, so more of them");
  assert.deepEqual(at(24, [2960, 8000]), [80, 80], "the tallest clears itself");
});

test("over more than two days a count is by the day, from the first whole day, today last", () => {
  const sources = [
    { name: "Primary", hours: Array(168).fill(3) },
    { name: "<i>Standby</i>", hours: Array(168).fill(2) },
  ];
  const html = bars([lookups(168), blocked(168)], seriesColours(2), now, { sources });
  assert.match(html, /class="hour-chart days"/);
  assert.deepEqual(axis(html), ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Today"]);
  assert.match(html, /class="newest"[^>]*>75</, "today's fifteen hours so far, five each");
  const said = moments(html);
  assert.match(said[0][1], /Primary.*72/);
  assert.match(said[0][1], /&amp;lt;i&amp;gt;Standby|&lt;i&gt;Standby|<i>Standby/);
  assert.doesNotMatch(html, /<i>Standby/, "a source's name is escaped");
});

test("the stretches the check engines remember are washed behind a chart, a line where each starts", () => {
  const at = (h) => new Date(2026, 9, 28, h);
  const stretches = [
    { name: "Photos", state: "down", from: at(12), to: at(13) },
    { name: "Disk", state: "failing", from: new Date(2026, 9, 20), to: null },
    { name: "Old", state: "down", from: new Date(2026, 9, 20), to: new Date(2026, 9, 21) },
  ];
  const one = [{ label: { name: "Memory" }, hours: Array(24).fill(40) }];
  const html = lines(one, lineColours(one), now, { stretches });
  const washed = [...html.matchAll(/class="wash ([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(washed, ["failing cut", "down"], "down over failing; one that began before has no line");
  const said = moments(html).find(([from]) => from === +at(12));
  assert.match(said[1], /Photos.*Down/);
  const drawn = chart(
    { title: { name: "Memory" }, measures: true, sources: [], lacking: [], silent: [], series: one, stretches },
    24,
    now,
  );
  assert.match(drawn, /Shaded while failing or down: Photos and Disk<\/p>/);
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

test("the busiest lines are those with the highest mean, in their order", () => {
  const line = (n) => ({ label: { name: `h${n}` }, hours: [n, n] });
  assert.deepEqual(busiest([line(1), line(2)], 8), [0, 1]);
  assert.deepEqual(busiest([3, 9, 1, 7, 5].map(line), 3), [1, 3, 4]);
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

test("a share is grey, whatever it counts, and coloured only where something is wrong", () => {
  const all = {
    label: { name: "Backups" },
    shares: ["blue", "gray", "orange"].map((tone) => ({ label: { name: tone }, value: 1, tone })),
  };
  const colours = [...shares(all).matchAll(/flex:1;--c:var\((--o-[a-z0-9-]+)\)/g)].map((m) => m[1]);
  assert.deepEqual(colours, ["--o-seq-6", "--o-unknown", "--o-between"], "blue means new, and nothing else");
});

test("levels are lines from 0 to 100%, three coloured and named at their ends, the rest ash", () => {
  const line = (name, v) => ({ label: { name }, hours: [v, v, v] });
  const two = [line("alder", 18), line("<b>birch</b>", 27)];
  const html = lines(two, lineColours(two), new Date(2026, 9, 28, 12));
  assert.match(html, /class="stroke" d="M0,82\.00L1,82\.00L2,82\.00" style="stroke:var\(--o-series-1\)"/);
  assert.match(html, /style="stroke:var\(--o-series-2\)"/);
  assert.doesNotMatch(html, /<b>birch/, "names are escaped");
  assert.match(html, /class="scale" style="bottom:100%">100%<\/span>/);
  const ends = [...html.matchAll(/class="end" style="bottom:([\d.]+)%"/g)].map((m) => +m[1]);
  assert.ok(ends[1] - ends[0] >= 12, "names that would touch stand apart");
  const four = Array.from({ length: 4 }, (_, k) => line(`h${k}`, k));
  assert.deepEqual(
    lineColours(four),
    ["var(--o-series-other)", "var(--o-series-1)", "var(--o-series-2)", "var(--o-series-3)"],
    "a fourth is ash, and none has no colour",
  );
  assert.equal(lines(four, lineColours(four), now).match(/class="end"/g).length, 3);
  assert.deepEqual(lineColours(four.slice(0, 1)), ["var(--o-series-line)"], "one alone is grey");
});

test("a chart's legend is in its colours over the hours picked, those past three named together", () => {
  const cpu = {
    title: { name: "Processor" },
    measures: true,
    sources: [{ name: "Cluster" }],
    lacking: [],
    silent: [],
    series: Array.from({ length: 10 }, (_, k) => ({ label: { name: `h${k}` }, hours: Array(48).fill(k) })),
  };
  const html = chart(cpu, 24, now);
  const legend = [...html.matchAll(/<span><i style="--c:([^"]+)"><\/i>([^<]+)/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(legend, [
    ["var(--o-series-1)", "h7"],
    ["var(--o-series-2)", "h8"],
    ["var(--o-series-3)", "h9"],
    ["var(--o-series-other)", "7 others"],
  ]);
  assert.match(html, /d="M0,[\d.]+(L[\d.]+,[\d.]+){23}"/, "the last day of two");
  assert.match(html, /<p class="says">Highest: h9, 9%, /);
  assert.equal(rangeSwitch([cpu], 24).match(/data-hours="24" aria-pressed="true"/).length, 1);
  const lookups = {
    title: { name: "Lookups" },
    adds: true,
    sources: [{ name: "Primary", hours: Array(24).fill(1) }],
    lacking: ["<i>IoT</i>"],
    silent: ["<b>Standby</b>"],
    series: [{ label: { name: "Lookups" }, hours: [...Array(23).fill(1), 1000] }],
  };
  const added = chart(lookups, Number.POSITIVE_INFINITY, now);
  assert.match(added, /figure\.of_sources/, "it says it's from some of its sources");
  assert.doesNotMatch(added, /<i>IoT/, "and names the others, escaped");
  assert.match(added, /<span class="gone">source\.no_answer<\/span>/, "and that one didn't answer");
  assert.match(added, /<p class="says">Lookups 1,023 · Busiest 14:00, with 1,000<\/p>/);
  assert.doesNotMatch(added, /class="legend"/, "one series needs no legend");
  assert.equal(rangeSwitch([lookups], 24), "", "a day has no other range");
});

test("a chart's values are in a table, the newest first, folded until asked for", () => {
  const two = {
    title: { name: "Processor" },
    measures: true,
    silent: [],
    sources: [],
    series: [
      { label: { name: "alder" }, hours: [10, 20] },
      { label: { name: "<b>birch</b>" }, hours: [30, 40.4] },
    ],
  };
  const html = chart(two, 24, now);
  assert.match(html, /<details class="values"><summary>chart\.values<\/summary>/);
  assert.deepEqual(
    [...html.matchAll(/<td>([^<]*)/g)].map((m) => m[1]),
    ["20%", "40%", "10%", "30%"],
  );
  assert.doesNotMatch(html, /<b>birch/);
});

test("a host past the three colours has the same one in every chart of a screen", () => {
  const of = (...hours) => ({ series: hours.map((v, k) => ({ label: { name: `h${k}` }, hours: [v] })) });
  const cpu = of(1, 5, 6, 7);
  const ram = of(90, 5, 6, 7);
  assert.deepEqual(lineColours(cpu.series, [cpu, ram]), lineColours(ram.series, [cpu, ram]));
  assert.equal(lineColours(cpu.series, [cpu, ram])[1], "var(--o-series-other)", "the lowest over both");
});

test("a chore says what to do, and a certificate's how long is left", () => {
  const renew = { kind: "certificate", name: "nas.example.com", left: 9 };
  assert.equal(choreName(renew), "Renew nas.example.com, 9 days left");
  assert.equal(choreName({ ...renew, left: -1 }), "Renew nas.example.com, expired");
  assert.equal(choreName({ kind: "update", name: "calendar" }), "Update calendar");
  assert.equal(choreName({ kind: "update", name: "Bump astro", pull: true }), "Bump astro");
  assert.equal(choreName({ kind: "battery", name: "Hall motion battery" }), "Hall motion battery");
  assert.equal(choreName({ name: "Dust <it>" }), "Dust &lt;it&gt;", "the owner's own words say it already");
});

// The demo's backups store, at Backup Server: 1.24 TB used of 3.85 TB, and
// full in about 536 days at the rate its room grew over the month.
const ROOM_SAID = "&lt;b&gt;32% used · 2.6 TB free of 3.8 TB&lt;/b&gt;";
const FULL_SAID = "&lt;b&gt;32% used · 2.6 TB free of 3.8 TB · full in about 536 days&lt;/b&gt;";

// The backups store's meter's and gauge's hover words, in the demo, as edit
// leaves it.
function roomTips(edit) {
  const storage = demoArea("storage", edit);
  const { body } = thingsTable(
    storage.lists.find((l) => l.kind === "store"),
    {},
  );
  const row = body.match(/<tr [^>]*data-id="Backup Server\/backups"[\s\S]*?<\/tr>/)[0];
  const gauge = thingView(thingCloseup(storage, "store", "Backup Server", "backups"));
  return [
    row.match(/class="meter tone-ink" data-tip="([^"]*)"/)?.[1],
    gauge.match(/class="gauge[^"]*" [^>]*data-tip="([^"]*)"/)?.[1],
  ];
}

// The demo as if its memory could forecast no store.
const noForecast = (read) => JSON.parse(JSON.stringify(read, (k, v) => (k === "fullIn" ? undefined : v)));

test("a store's Room meter and gauge say how much is used, how much is free and its size, on hover", () => {
  assert.deepEqual(roomTips(noForecast), [ROOM_SAID, ROOM_SAID]);
});

test("a store's Room meter and gauge add when it will be full, only when the memory forecasts it", () => {
  assert.deepEqual(roomTips(), [FULL_SAID, FULL_SAID]);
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
    /cu-charts[\s\S]*class="chart bare"/,
  );
});

test("a wide tile names each figure under its bar, in its part's colour", () => {
  const html = shares({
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
  });
  assert.deepEqual(
    [...html.matchAll(/<span><i style="--c:([^"]+)"><\/i>([^<]*)/g)].map((m) => [m[1], m[2]]),
    [
      ["var(--o-between)", "412 films"],
      ["var(--o-seq-4)", "38 shows"],
      ["var(--o-series-other)", "7 albums"],
    ],
    "a part's tone, its slot's grey, or the last one grey with no part",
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

test("a line alone ends in a dot with its value, and no chart has an area fill", () => {
  const one = [{ label: { name: "CPU" }, hours: Array(168).fill(40) }];
  const html = lines(one, lineColours(one), now);
  assert.doesNotMatch(html, /fill-opacity|<path[^>]*fill:/, "no area colour");
  assert.match(html, /class="dot" style="bottom:40%"><\/i><b class="newest" style="bottom:40%">40%<\/b>/);
  assert.doesNotMatch(html, /class="end"|class="band"/, "one needs no name, and no day is shaded");
  assert.equal(axis(html).at(-1), "Today");
});

test("the newest hour of a count chart says its value above its bar", () => {
  const html = bars([lookups(24, 24), blocked(24)], seriesColours(2), now);
  assert.equal(html.match(/class="newest"/g).length, 1);
});

test("the last 24 hours are a cell an hour, lit only where something went wrong, and said in words", () => {
  setWords(JSON.parse(readFileSync(new URL("../i18n/en/page.json", import.meta.url), "utf8")), {}, "en-GB");
  const states = [null, ...Array(21).fill("up"), "failing", "down"];
  const hours = states.map((state, i) => ({
    at: new Date(2026, 9, 28, i),
    to: new Date(2026, 9, 28, i + 1),
    state,
    checks: [],
  }));
  const html = lastDay({ hours, problems: 1, ms: 18 * 60e3, failing: 1 });
  assert.deepEqual(
    [...html.matchAll(/<i class="(\w+)"/g)].map((m) => m[1]),
    ["unknown", ...Array(21).fill("up"), "failing", "down"],
  );
  assert.match(html, /1 problem · 18 min in all · failing in 1 hour</);
  const quiet = lastDay({ hours, problems: 0, ms: 0, failing: 0 });
  assert.match(quiet, /class="spoken">No problems</);
});

test("each hour of the last 24 hours says when it was and what failed in it, the newest the keys' one stop", () => {
  setWords(JSON.parse(readFileSync(new URL("../i18n/en/page.json", import.meta.url), "utf8")), {}, "en-GB");
  const web = { name: "web", by: "Gatus", outages: [{ from: new Date(2026, 9, 28, 23, 10), to: null }] };
  const db = { name: "db", outages: [] };
  const hours = Array.from({ length: 24 }, (_, i) => ({
    at: new Date(2026, 9, 28, i),
    to: new Date(2026, 9, 28, i + 1),
    state: i === 23 ? "down" : i === 22 ? "failing" : "up",
    checks: i === 23 ? [web, db] : i === 22 ? [db] : [],
  }));
  const html = lastDay({ hours, problems: 1, ms: 18 * 60e3, failing: 1 });
  const said = hoursSaid(html);
  assert.equal(said.length, 24);
  assert.deepEqual(
    said.map(([stop]) => stop),
    [...Array(23).fill("-1"), "0"],
  );
  assert.match(said[22][1], /^Wed 28 Oct, 22:00 – 23:00 db Failing$/);
  assert.match(said[23][1], /^Wed 28 Oct, 23:00 – 00:00 web · Gatus Down db Failing$/);
  assert.match(said[0][1], /^Wed 28 Oct, 00:00 – 01:00 Up$/);
  assert.match(html, /data-tip="[^"]*web/, "the same words under the pointer");
  assert.doesNotMatch(html, /aria-hidden="true">\s*<i/, "what the keys reach isn't hidden from a screen reader");
});

test("each hour of an area tile says its value as a figure's hours do, the newest the keys' one stop", () => {
  setWords(JSON.parse(readFileSync(new URL("../i18n/en/page.json", import.meta.url), "utf8")), {}, "en-GB");
  const ticks = Array.from({ length: 12 }, (_, i) => i * 100);
  const html = areaTile(
    {
      area: "network",
      state: null,
      holds: [],
      figure: { value: "11", label: { key: "tile.checks" } },
      ticks,
      said: ticks.map((n) => ({ key: "percent", args: { n } })),
      foot: { text: [] },
    },
    now,
  );
  const said = hoursSaid(html);
  assert.equal(said.length, 12);
  assert.deepEqual(
    said.map(([stop]) => stop),
    [...Array(11).fill("-1"), "0"],
  );
  assert.match(said[0][1], /^03:00 – 04:00 checks up 0%$/);
  assert.match(said[11][1], /^14:00 – 15:00 checks up 1,100% This hour, so far$/);
  assert.doesNotMatch(html, /<a [^>]*>(?:(?!<\/a>)[\s\S])*tabindex/, "no hour within the tile's link");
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
  // Each bar says its own value under the pointer.
  const bars = [...html.matchAll(/class="tickbar"[^>]* data-tip="([^"]*)"/g)].map((m) => words(m[1]));
  assert.deepEqual(bars, ["time.example.com 200 40%", "cdn.example.com 50 10%"]);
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
  const rows = [
    { name: "Photos", state: "up", source: "Gatus", area: "apps", ms: null, recent: 1, href: "#check/Gatus/p", row: c },
  ];
  const list = checksTable({ rows }, {});
  assert.match(list.body, /<span class="spoken">All 3 results passed<\/span>/);
  assert.match(list.body, /class="[^"]*name[^"]*" href="#check\/Gatus\/p"/);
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
  return demoArea("network", edit);
}

function demoArea(area, edit = (read) => read) {
  const dir = new URL("../i18n/en/", import.meta.url);
  const english = Object.assign({}, ...readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8"))));
  setWords(english, {}, "en-GB");
  const read = edit(JSON.parse(readFileSync(new URL("../../demo/snapshot.json", import.meta.url), "utf8")));
  return page(read, Date.parse(read.at)).areas.find((a) => a.area === area);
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

test("a tie to a port keeps its number apart from its device's name, which is what is cut", () => {
  const view = thingView(thingCloseup(demoNetwork(), "device", "UniFi", "00:00:5e:00:53:24"));
  assert.match(view, /<span class="title"><span>switch-rack<\/span><span> · Port 7<\/span><\/span>/);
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
  const watched = { ...row, row: { ...row.row, check: { recent: [{ ok: true, ms: 40 }], most: 40 } } };
  const list = appsTable({ rows: [watched] }, {});
  assert.match(list.body, /href="#app\/Photos%20%3Cb%3E"/);
  assert.match(list.body, />40 ms</);
});

test("what needs the owner: a row opens its close-up and leads to its moment, and past five the rest are on Checks", () => {
  setWords(
    {
      "state.down": "Down",
      "needs.failing_of": "failing {run} of {threshold}",
      "needs.since": "since {at:clock}",
      "needs.holds": "{n} rely on it",
      "needs.snoozed": "Snoozed until {at:clock}",
      "control.undo": "Undo",
      "timeline.around": "Around {at:clock}",
      "list.more": "{n} more",
      "span.minutes": "{n} min",
    },
    {},
    "en-GB",
  );
  const at = new Date(2026, 9, 28, 9, 4);
  const now = +at + 25 * 60e3;
  const row = (name, more = {}) => ({
    check: { name, source: "Gatus", since: at, run: 1, threshold: 3, problem: true },
    href: `#problem/Gatus/${name}`,
    around: "timeline?at=x",
    holds: 0,
    ...more,
  });
  const one = needRows({ problems: [row("<dns>", { holds: 2 })], failing: [] }, now);
  assert.match(one, /href="#problem\/Gatus\/<dns>"|href="#problem\/Gatus\/&lt;dns&gt;"/);
  assert.match(one, /&lt;dns&gt;/, "a name is escaped");
  assert.match(one, /since 09:04 · 25 min<\/span> · Gatus · 2 rely on it/);
  assert.match(one, /href="timeline\?at=x">Around 09:04/);

  const failing = needRows(
    { problems: [], failing: [row("web", { check: { ...row("web").check, problem: false } })] },
    now,
  );
  assert.match(failing, /failing 1 of 3/);
  assert.doesNotMatch(failing, /Around/, "only a problem leads to the Timeline");

  const many = needRows({ problems: "abcdefg".split("").map((n) => row(n)), failing: [] }, now);
  assert.equal(many.match(/href="#problem/g).length, 5);
  assert.match(many, /href="checks\?state=down"[^>]*>2 more/);
  const problems = [row("<desk>", { stretch: 'a"b' }), ...["b", "c", "d", "e", "f", "g"].map((n) => row(n))];
  const waiting = needRows({ problems, failing: [] }, now, { 'a"b': now + 3600e3 });
  assert.match(waiting, /href="checks\?state=down"[^>]*>1 more/);
  assert.ok(waiting.indexOf("1 more") < waiting.indexOf("&lt;desk&gt;"), "a snooze leaves all five places free");
  assert.match(waiting, /data-snooze="a&quot;b" data-undo/);
  assert.match(waiting, /Snoozed until 10:29/);
});

test("a problem's close-up leads to its check engine, and says why only while it goes on", () => {
  setWords({ "state.up": "Up", "state.down": "Down", "closeup.open": "Open in {source}" }, {}, "en-GB");
  const from = new Date(2026, 9, 28, 9, 4);
  const check = {
    name: "DNS",
    source: "Gatus",
    key: "dns",
    url: "https://status.example.com/dns",
    area: "network",
    state: "down",
    problem: true,
    failing: true,
    why: "timeout",
    recent: [],
    lately: null,
  };
  const c = { check, stretch: { from, to: null }, watches: [], near: [], past: [] };
  const html = judgedCloseup(c, +from + 60e3);
  assert.match(html, /href="https:\/\/status.example.com\/dns"[^>]*>Open in Gatus/);
  assert.match(html, /<code>timeout<\/code>/);
  assert.match(html, /closeup\.near_none/, "that nothing began near it is said");
  assert.doesNotMatch(html, /cu-ties/, "nothing says what it watches");
  const ended = { ...c, check: { ...check, state: "up", problem: false, failing: false } };
  ended.stretch = { from, to: new Date(+from + 60e3) };
  assert.doesNotMatch(judgedCloseup(ended, +from + 120e3), /timeout/);
  assert.doesNotMatch(html, /settings\/gaps/, "no line to Gaps where the model has none");
  setWords(
    { "closeup.gap_controls": "{source} can act on {name} here once you grant its controls.", "gaps.see": "See Gaps." },
    {},
    "en-GB",
  );
  const gap = { key: "closeup.gap_controls", args: { source: "Cluster", name: "<damson>" } };
  assert.match(
    judgedCloseup({ ...c, gap }, +from + 60e3),
    /<\/div>\s*<p class="cu-gap">Cluster can act on &lt;damson&gt; here once you grant its controls\. <a href="settings\/gaps">See Gaps\.<\/a><\/p>\s*<\/header>/,
    "one quiet line in the head, under its controls, that leads to Gaps",
  );
});
