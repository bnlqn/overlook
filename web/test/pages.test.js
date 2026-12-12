// The page's own addresses (ADR 0019 (Home Assistant)): wherever the root is served, a page at
// any depth finds it, and the pages' table is the plan's.

import assert from "node:assert/strict";
import { test } from "node:test";
import { PAGES, pathOf, upFrom } from "../js/pages.js";
import { tables } from "./translated.mjs";

test("a page goes up one folder for each step of its address, under any path", () => {
  for (const root of ["/", "/large/", "/api/hassio_ingress/0a1b2c3d/"]) {
    assert.equal(upFrom(root, root), "");
    assert.equal(upFrom(root, `${root}servers`), "");
    assert.equal(upFrom(root, `${root}servers/guests`), "../");
    // GitHub Pages serves the area at servers/, a folder's index.html.
    assert.equal(upFrom(root, `${root}servers/`), "../");
    assert.equal(upFrom(root, `${root}servers/index.html`), "../");
    assert.equal(upFrom(root, `${root}checks/unwatched`), "../");
  }
  assert.equal(upFrom("/a/", "/elsewhere"), "");
});

test("a page's address is read without the .html a static server may give it", () => {
  assert.equal(pathOf("/large/", "/large/servers/guests"), "servers/guests");
  assert.equal(pathOf("/large/", "/large/servers/guests.html"), "servers/guests");
  assert.equal(pathOf("/large/", "/large/"), "");
  assert.equal(pathOf("/large/", "/large/index.html"), "");
  assert.equal(pathOf("/large/", "/large/servers/"), "servers");
  assert.equal(pathOf("/large/", "/large/servers/index.html"), "servers");
});

test("every list of an area is a page beneath the area, as the plan has it", () => {
  const hrefs = PAGES.map((p) => p.href);
  for (const href of [
    "servers/hosts",
    "servers/guests",
    "servers/stacks",
    "network/clients",
    "network/dns",
    "storage/stores",
    "security/certificates",
    "security/ways-in",
    "checks/unwatched",
    "timeline",
    "chores",
  ])
    assert.ok(hrefs.includes(href), href);
  for (const p of PAGES.filter((p) => p.of && p.kind)) assert.ok(p.href.startsWith(`${p.of}/`), p.href);
  assert.equal(new Set(hrefs).size, hrefs.length);
});

test("each page is named as the plan names it (docs/screens/README.md, section 6)", () => {
  const { english } = tables();
  const plan = {
    chores: "Chores",
    timeline: "Timeline",
    "servers/hosts": "Hosts",
    "servers/guests": "Guests",
    "servers/stacks": "Stacks",
    "network/map": "Map",
    "network/clients": "Clients",
    "network/devices": "Devices",
    "network/ports": "Ports",
    "network/wifi": "Wi-Fi",
    "network/segments": "Segments",
    "network/dns": "DNS",
    "storage/stores": "Stores",
    "storage/backups": "Backups",
    "storage/runs": "Backup runs",
    "storage/sync": "Sync folders",
    "security/ways-in": "Ways in",
    "security/certificates": "Certificates",
    checks: "Checks",
    "checks/unwatched": "Unwatched",
  };
  const name = (p) => english[p.words ?? (p.area ? `area.${p.area}` : `page.${p.page}`)];
  for (const [href, words] of Object.entries(plan)) assert.equal(name(PAGES.find((p) => p.href === href)), words, href);
});
