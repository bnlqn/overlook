// The page's own addresses (ADR 0019): wherever the root is served, a page at
// any depth finds it, and the pages' table is the plan's.

import assert from "node:assert/strict";
import { test } from "node:test";
import { PAGES, pathOf, upFrom } from "../js/pages.js";

test("a page goes up one folder for each step of its address, under any path", () => {
  for (const root of ["/", "/large/", "/api/hassio_ingress/0a1b2c3d/"]) {
    assert.equal(upFrom(root, root), "");
    assert.equal(upFrom(root, `${root}servers`), "");
    assert.equal(upFrom(root, `${root}servers/guests`), "../");
    assert.equal(upFrom(root, `${root}checks/unwatched`), "../");
  }
  assert.equal(upFrom("/a/", "/elsewhere"), "");
});

test("a page's address is read without the .html a static server may give it", () => {
  assert.equal(pathOf("/large/", "/large/servers/guests"), "servers/guests");
  assert.equal(pathOf("/large/", "/large/servers/guests.html"), "servers/guests");
  assert.equal(pathOf("/large/", "/large/"), "");
  assert.equal(pathOf("/large/", "/large/index.html"), "");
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
