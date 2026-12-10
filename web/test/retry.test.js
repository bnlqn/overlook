// The smoke test's one allowance for a busy machine: a visit that timed out is
// tried once more, in a fresh tab. Nothing else is tried again, so that a real
// defect fails at once.

import assert from "node:assert/strict";
import { test } from "node:test";
import { TimedOut, visitWithOneRetry } from "./retry.js";

test("a visit that times out once, then succeeds, passes", async () => {
  let calls = 0;
  await visitWithOneRetry("overview, desktop, light", async () => {
    if (++calls === 1) throw new TimedOut("no Page.loadEventFired");
  });
  assert.equal(calls, 2);
});

test("a visit that times out twice fails, naming the visit", async () => {
  let calls = 0;
  await assert.rejects(
    visitWithOneRetry("overview, desktop, light", async () => {
      calls++;
      throw new TimedOut("no Page.loadEventFired");
    }),
    /overview, desktop, light.*timed out twice/,
  );
  assert.equal(calls, 2);
});

test("a visit that finds a defect fails at once, without a retry", async () => {
  let calls = 0;
  await assert.rejects(
    visitWithOneRetry("overview, phone, dark", async () => {
      calls++;
      throw new assert.AssertionError({ message: "is 400 px wide in a window of 390" });
    }),
    /400 px wide/,
  );
  assert.equal(calls, 1);
});
