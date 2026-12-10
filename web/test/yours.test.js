// What the page says of the owner's own facts (ADR 0028): a name, a person, a
// check that watches a thing, and the pairs Overlook only suggests. Go decides
// each state and tests how (ADR 0017), so these snapshots carry them.

import assert from "node:assert/strict";
import { test } from "node:test";
import { AREAS, guestList, hostList, page, parseThing, thingAddress, thingLists } from "../js/page.js";

const row = (kind, id, name, more = {}) => ({ title: { name }, thing: { kind, id, ...more } });
const section = (source, area, key, rows) => ({ source, area, title: { key }, rows });

const sections = [
  section("Proxmox", "servers", "proxmox.guests", [row("guest", "105", "media", { is: "vm" })]),
  section("Beszel", "servers", "section.hosts", [row("host", "pve", "pve")]),
  section("UniFi", "network", "unifi.clients", [
    row("client", "00:00:5e:00:53:01", "iPhone 14"),
    row("client", "00:00:5e:00:53:02", "nas-tv"),
  ]),
];

const told = [
  { thing: "guest/Proxmox/105", check: "Gatus/media", engine: "Gatus", state: "down", from: { check: "config" } },
  {
    thing: "client/UniFi/00:00:5e:00:53:01",
    name: "Noor's phone",
    person: "Noor",
    state: "unknown",
    from: { name: "memory", person: "memory" },
  },
];

const snap = (more = {}) => ({
  checks: [],
  sections,
  charts: [],
  figures: [],
  events: [],
  updates: [],
  apps: [],
  tools: [],
  chores: [],
  sources: [{ name: "Gatus", adapter: "gatus", kind: "checkengine", answered: true }],
  areas: AREAS.map((area) => ({ area, state: "unknown", sources: ["Gatus"] })),
  homelab: { state: "unknown" },
  told,
  people: [
    { name: "Kim", from: "memory" },
    { name: "Noor", from: "memory" },
  ],
  suggestions: [{ a: "guest/Proxmox/105", b: "client/UniFi/00:00:5e:00:53:02", why: "name" }],
  ...more,
});

const byKey = new Map(told.map((x) => [x.thing, x]));

test("a thing watched by a check has that check's state, and what is not watched is unknown", () => {
  assert.equal(guestList(sections, byKey).rows[0].state, "down");
  assert.equal(guestList(sections).rows[0].state, "unknown");
  assert.equal(hostList(sections, byKey).rows[0].state, "unknown");
});

test("a thing the owner named is listed by that name, and keeps the name its source gave", () => {
  const rows = thingLists(sections, byKey).find((l) => l.kind === "client").rows;
  assert.deepEqual(
    rows.map((r) => [r.name, r.called]),
    [
      ["Noor's phone", "iPhone 14"],
      ["nas-tv", "nas-tv"],
    ],
  );
  assert.equal(rows[0].told.person, "Noor");
  assert.equal(rows[1].told, null);
});

test("the page lists the people with the things that belong to them, and ties that name no thing are left out", () => {
  const m = page(snap(), Date.parse("2026-12-10T10:00:00Z"));
  assert.deepEqual(
    m.people.map((p) => [p.name, p.clients.map((c) => c.name)]),
    [
      ["Kim", []],
      ["Noor", ["Noor's phone"]],
    ],
  );
  assert.deepEqual(page(snap({ people: [], told: [] }), 0).people, []);
});

test("a suggestion names both its things, as rows, and why", () => {
  const [s] = page(snap(), 0).suggestions;
  assert.deepEqual([s.a.name, s.a.kind, s.b.name, s.b.kind, s.why], ["media", "guest", "nas-tv", "client", "name"]);
  const gone = page(snap({ suggestions: [{ a: "guest/Proxmox/999", b: "client/UniFi/x", why: "name" }] }), 0);
  assert.deepEqual(gone.suggestions, [], "a thing no source gives can't be shown");
});

test("the ties the owner made are listed by kind, with where each is kept", () => {
  const made = page(snap(), 0).made;
  assert.deepEqual(
    made.map((x) => [x.kind, x.thing.name, x.from]),
    [
      ["watched", "media", "config"],
      ["person", "Noor's phone", "memory"],
    ],
  );
});

test("a person has an address, with no source", () => {
  assert.deepEqual(parseThing("#person/Noor"), { kind: "person", source: "", name: "Noor" });
  assert.equal(thingAddress("person", "", "Noor Kim"), "#person/Noor%20Kim");
  assert.deepEqual(parseThing("#person/Noor%20Kim"), { kind: "person", source: "", name: "Noor Kim" });
});
