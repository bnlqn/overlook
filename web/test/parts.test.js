// What Sources and Settings draw from: what a source gives, the controls
// granted it, and the list of Settings' parts.

import assert from "node:assert/strict";
import { test } from "node:test";
import { gives, grants, PARTS, partsNav } from "../js/parts.js";

const m = {
  things: [
    { kind: "host", source: "Proxmox", id: "pve", name: "pve" },
    { kind: "guest", source: "Proxmox", id: "100", name: "media" },
    { kind: "guest", source: "Proxmox", id: "101", name: "files" },
    { kind: "client", source: "UniFi", id: "00:00:5e:00:53:01", name: "tablet" },
  ],
  checks: [{ source: "Proxmox", name: "pve up" }],
};

test("a source gives its things by kind, then its checks", () => {
  assert.deepEqual(gives(m, "Proxmox"), [
    { words: "section.hosts", n: 1 },
    { words: "page.guests", n: 2 },
    { words: "page.checks", n: 1 },
  ]);
  assert.deepEqual(gives(m, "UniFi"), [{ words: "things.client", n: 1 }]);
  assert.deepEqual(gives(m, "Nobody"), []);
});

test("a control is granted only where its key can write", () => {
  const controls = [
    { source: "Docker", id: "restart", granted: true, write: true },
    { source: "Docker", id: "stop", granted: false, write: true },
    { source: "Proxmox", id: "restart", granted: true, write: false },
  ];
  assert.deepEqual(grants(controls, "Docker"), { declared: 2, granted: 1 });
  assert.deepEqual(grants(controls, "Proxmox"), { declared: 1, granted: 0 });
  assert.deepEqual(grants(controls, "UniFi"), { declared: 0, granted: 0 });
});

test("the list of parts marks the one in view, and Ties is one of them", () => {
  const ties = PARTS.find((p) => p.page === "ties");
  assert.ok(ties);
  assert.deepEqual(
    PARTS.map((p) => p.page),
    ["gaps", "ties", "lookups", "controls", "access", "record", "about"],
  );
  const nav = partsNav(ties);
  assert.equal(nav.match(/aria-current="page"/g).length, 1);
  assert.match(nav, /href="settings\/ties"[^>]*aria-current/);
});
