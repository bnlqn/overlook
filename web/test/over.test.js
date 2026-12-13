// What opens over the page beside a name: what the peek, the menu and the
// sheet of keys draw, from the demo's homelab as page() says it.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { keysHtml, menuHtml, menuItems, peekHtml } from "../js/over.js";
import { aboutThing, page, parseThing } from "../js/page.js";
import { PAGES } from "../js/pages.js";
import { setWords } from "../js/text.js";

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
setWords({ ...json("../i18n/en/page.json"), ...json("../i18n/en/unifi.json"), ...json("../i18n/en/docker.json") });

const read = json("../../demo/snapshot.json");
const m = page(read, Date.parse(read.at));
const rows = (html) => [...html.matchAll(/<dt>(.*?)<\/dt><dd>(.*?)<\/dd>/g)].map((x) => [x[1], x[2]]);
const client = m.areas.flatMap((a) => a.lists ?? []).find((l) => l.kind === "client").rows[0];

test("a peek says a thing's state, its kind, and two more facts, what it is tied to first", () => {
  const a = aboutThing(m, { kind: "guest", source: "Docker", name: "bazarr" });
  const html = peekHtml(a, "servers#guest/Docker/bazarr");
  assert.match(html, /bazarr.*Unknown/);
  assert.deepEqual(rows(html)[0], ["Kind", "Guest"]);
  assert.equal(rows(html).length, 3);
  assert.match(html, /<a class="peek-open" href="servers#guest\/Docker\/bazarr"/);
  const tied = peekHtml(aboutThing(m, { kind: "client", source: client.source, name: client.id }), "#");
  assert.ok(["Access point", "Port"].includes(rows(tied)[1][0]), rows(tied)[1][0]);
});

test("a peek of what fails says since when, and which check engine saw it, before anything else", () => {
  const row = m.areas.find((a) => a.apps).apps.rows.find((r) => r.row.check?.failing);
  const a = aboutThing(m, { kind: "app", source: row.name, name: row.name });
  const facts = rows(peekHtml(a, "#"));
  assert.equal(facts[0][0], "Since");
  assert.match(facts[0][1], / · Gatus$/);
  assert.ok(!facts.some(([k]) => k === "Kind"));
});

test("a thing the owner says a check watches has that check's since and engine, however its name is written", () => {
  const peeked = (check) => {
    const told = read.told.map((x) => (x.thing === "guest/Proxmox/110" ? { ...x, check } : x));
    return aboutThing(page({ ...read, told }, Date.parse(read.at)), { kind: "guest", source: "Proxmox", name: "110" });
  };
  for (const check of ["Films", "Gatus/Films"]) {
    const a = peeked(check);
    assert.equal(a.state, "failing");
    assert.equal(a.by, "Gatus");
    assert.deepEqual(a.since, m.checks.find((c) => c.name === "Films").since);
    assert.ok(a.since);
  }
});

test("a problem and a check have a peek, and a menu that opens their check engine", () => {
  for (const row of [...m.needs.problems, ...m.needs.failing]) {
    const a = aboutThing(m, parseThing(row.href));
    assert.equal(a.name, row.check.name);
    assert.doesNotMatch(peekHtml(a, row.href), /undefined|null|NaN|>kind\.|>col\./);
    // Where its engine doesn't say since when, its kind comes first.
    assert.deepEqual(rows(peekHtml({ ...a, since: null }, row.href))[0], ["Kind", "Check"]);
    const items = menuItems(a, { signed: false, offers: [], running: [] }).flat();
    assert.ok(items.some((i) => i.href === row.check.url && i.out));
  }
  assert.equal(aboutThing(m, parseThing("#check/Gatus/nowhere")), null);
});

test("a thing no source reads has nothing to peek at", () => {
  assert.equal(aboutThing(m, { kind: "guest", source: "Docker", name: "nowhere" }), null);
});

test("every thing the page reads can be peeked at, with no hole in what it says", () => {
  for (const a of m.areas)
    for (const [kind, all] of [
      ["host", a.hosts?.rows],
      ["guest", a.guests?.rows],
      ["stack", a.stacks?.rows],
      ["resolver", a.resolvers?.rows],
      ["route", a.routes?.rows],
      ["app", a.apps?.rows],
      ...(a.lists ?? []).map((l) => [l.kind, l.rows]),
    ])
      for (const r of all ?? []) {
        const name = ["host", "guest"].includes(kind) ? r.ref : (r.id ?? r.name);
        const html = peekHtml(aboutThing(m, { kind, source: r.source, name }), "#");
        assert.doesNotMatch(html, /undefined|null|NaN|>kind\.|>col\./, `${kind} ${r.name}: ${html}`);
      }
});

const restart = { source: "Docker", adapter: "docker", id: "restart", level: "disruptive", kind: "guest" };
const guest = aboutThing(m, { kind: "guest", source: "Docker", name: "bazarr" });
const signed = { signed: true, offers: [restart], running: [] };

test("a menu holds the controls offered, the address to copy, and the source, in two groups", () => {
  const html = menuHtml(menuItems({ ...guest, url: "https://docker.example.com" }, signed));
  assert.match(html, /^<button[^>]*role="menuitem"[^>]*>.*?#i-restart.*?Restart<\/span><kbd>r<\/kbd>/);
  assert.match(html, /Copy its address<\/span><kbd>c<\/kbd><\/button><hr><a[^>]*href="https:\/\/docker\.example\.com"/);
  const out = menuHtml(menuItems(guest, { ...signed, signed: false }));
  assert.doesNotMatch(out, /Restart/, "nothing can be asked for signed out");
});

test("a control can't be picked while one runs on the thing", () => {
  const running = [{ source: "Docker", thing: "bazarr" }];
  assert.match(menuHtml(menuItems(guest, { ...signed, running })), /aria-disabled="true" title="[^"]+">.*Restart/);
});

test("the sheet of keys groups them, with each screen's own after g", () => {
  const pages = PAGES.filter((p) => p.key);
  const html = keysHtml(pages, (p) => p.href || "overview");
  assert.deepEqual(
    [...html.matchAll(/<h3 class="eyebrow">(.*?)<\/h3>/g)].map((x) => x[1]),
    ["Go to", "Lists", "A close-up", "Anywhere"],
  );
  assert.deepEqual(rows(html)[0], ["overview", "<kbd>g</kbd><kbd>o</kbd>"]);
  assert.match(html, /Every key<\/dt><dd><kbd>\?<\/kbd>/);
});

test("a problem's menu holds the controls of the one thing its check watches, and the busy that thing's", () => {
  const a = aboutThing(m, { kind: "problem", source: "Gatus", name: "network_standby-dns" });
  const reconnect = { source: "UniFi", adapter: "unifi", id: "reconnect", level: "gentle", kind: "client" };
  const items = menuItems(a, { signed: true, offers: [reconnect], running: [] }).flat();
  assert.equal(items[0].offer, reconnect);
  const busy = menuItems(a, { signed: true, offers: [reconnect], running: [{ source: "UniFi", thing: a.c.acts.id }] });
  assert.equal(busy.flat()[0].busy, true);
  const several = aboutThing(m, { kind: "problem", source: "Gatus", name: "storage_nas" });
  assert.ok(!menuItems(several, { signed: true, offers: [reconnect], running: [] }).flat()[0].offer);
});
