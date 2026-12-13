// Controls (ADR 0021): what the page draws for them, from what the server
// offers, and nothing it decides. The words are a control's adapter's, here
// invented for a source called fixture.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  bandRows,
  choreControls,
  decorate,
  dialog,
  headControls,
  offersFor,
  problem,
  reachRows,
  runningOn,
  selectionBar,
  signOut,
  toast,
  use,
  wording,
} from "../js/controls.js";
import { checkCloseup, page, reachOf } from "../js/page.js";
import { setWords } from "../js/text.js";

setWords({
  "fixture.control.restart.pill": "Restart",
  "fixture.control.restart.signin": "Sign in to restart",
  "fixture.control.restart.title": "Restart {name}?",
  "fixture.control.restart.about": "Fixture restarts it. It is usually back in 20 seconds.",
  "fixture.control.restart.verb": "Restart {name}",
  "fixture.control.restart.running": "Restarting {name}…",
  "fixture.control.restart.busy": "Restarting…",
  "fixture.control.stop.title": "Stop {name}?",
  "fixture.control.stop.about": "It stays stopped until it is started.",
  "fixture.control.stop.verb": "Stop {name}",
  "fixture.control.restart.done": "{name} is running again",
  "control.busy": "Something is running on this already.",
  "control.reach_unknown": "Overlook doesn't know what else depends on this.",
  "control.reach": "{kind}: {n}",
  "page.guests": "Guests",
  "control.source": "Goes through {source}.",
  "control.type": "Type {name} to confirm.",
  "control.cancel": "Cancel",
  "control.undo": "Undo",
  "control.answered": "{source} answered in {took:age}",
  "control.event.failed": "{name}: failed.",
  "state.degraded": "Degraded",
  "control.selected": "{n} selected",
  "control.error.other": "Overlook couldn't ask for that.",
  "list.clear": "Clear",
  "closeup.close": "Close",
  "span.seconds": "{n} s",
});

const restart = { source: "Fixture", adapter: "fixture", id: "restart", level: "disruptive", kind: "guest" };
const stop = { ...restart, id: "stop", level: "stopping" };

test("a control's words are its adapter's, for its id", () => {
  assert.equal(wording(restart, "pill"), "fixture.control.restart.pill");
  assert.equal(wording({ adapter: "fixture", control: "restart" }, "verb"), "fixture.control.restart.verb");
});

test("a control is shown for the kind and source it acts on, and for none other", () => {
  assert.deepEqual(offersFor([restart, stop], "guest", "Fixture").length, 2);
  assert.deepEqual(offersFor([restart], "guest", "Other"), []);
  assert.deepEqual(offersFor([restart], "host", "Fixture"), []);
});

test("nothing is offered, nothing is drawn; signed out it is a way to sign in; signed in it is a pill", () => {
  assert.equal(headControls([], { signed: true, password: true }), "");
  const out = headControls([restart], { signed: false, password: true });
  assert.match(out, /<a class="action" href="[^"]*signin">Sign in to restart<\/a>/);
  assert.doesNotMatch(out, /data-control/);
  assert.equal(headControls([restart], { signed: false, password: false }), "", "with no way to sign in, no pill");
  const several = headControls([stop, restart], { signed: false, password: true });
  assert.equal(several.match(/Sign in to/g).length, 1, "one pill stands for them all");
  assert.match(several, /Sign in to restart/);
  const on = headControls([restart], { signed: true, password: true });
  assert.match(on, /<button type="button" class="action" data-control="restart" data-source="Fixture"/);
  assert.match(on, /#i-restart"\/><\/svg>Restart<\/button>/, "a control with a well-known icon has it");
  assert.doesNotMatch(
    headControls([{ ...stop, id: "other" }], { signed: true, password: true }),
    /<svg/,
    "any other is its word alone",
  );
  assert.doesNotMatch(on, /aria-disabled/);
});

test("a control on a thing that has one running is greyed, with its reason, and still there to focus", () => {
  const busy = headControls([restart], { signed: true, password: true }, "stop");
  assert.match(busy, /aria-disabled="true" title="Something is running on this already\."/);
});

test("the control that runs says so in its own pill, and can't be pressed", () => {
  const running = [{ source: "Fixture", control: "restart", thing: "jellyfin" }];
  assert.equal(runningOn({ running }, "Fixture", "jellyfin"), "restart");
  assert.equal(runningOn({ running }, "Fixture", "sonarr"), "");
  const pill = headControls([restart], { signed: true, password: true }, "restart");
  assert.match(pill, /aria-disabled="true" aria-busy="true">Restarting…<\/button>/);
});

test("the reach says what it knows, and says plainly when it knows nothing", () => {
  assert.match(reachRows([]), /Overlook doesn't know what else depends on this\./);
  const rows = reachRows([{ kind: "guest", n: 4, state: "failing" }]);
  assert.match(rows, /Guests: 4/);
  assert.match(rows, /#s-failing/, "with how they are now");
  assert.doesNotMatch(rows, /doesn't know/);
});

test("a host and a stack hold up their guests, a thing what its close-up says is held, and no ties say nothing", () => {
  const up = { state: "up" };
  assert.deepEqual(
    reachOf({ host: {}, guests: [up, { state: "down" }] }),
    [{ kind: "guest", n: 2, state: "down" }],
    "the worst of them",
  );
  assert.deepEqual(reachOf({ host: {}, guests: [] }), []);
  assert.deepEqual(reachOf({ stack: { guests: [up] } }), [{ kind: "guest", n: 1, state: "up" }]);
  assert.deepEqual(reachOf({ thing: {}, held: [{ kind: "client", rows: [up, up, up] }] }), [
    { kind: "client", n: 3, state: "up" },
  ]);
  assert.deepEqual(
    reachOf({ guest: {}, host: {}, stack: { guests: [{}] } }),
    [],
    "a guest runs on its host and holds up nothing",
  );
  assert.deepEqual(reachOf({ guest: {} }), []);
});

test("the confirmation names what it will do and touch, and the source it goes through", () => {
  const html = dialog(restart, [{ name: "jellyfin" }], [{ kind: "guest", n: 1, state: "up" }]);
  assert.match(html, /<h2 id="ctl-title">Restart jellyfin\?<\/h2>/);
  assert.match(html, /It is usually back in 20 seconds\./);
  assert.match(html, /#i-restart/, "the control's own icon");
  assert.match(html, /<ul class="reach"><li>.*Guests: 1/);
  assert.match(html, /Goes through Fixture\./);
  assert.match(html, /data-cancel>Cancel<\/button>/);
  assert.match(html, /data-go><svg[^>]*><use href="[^"]*#i-restart"\/><\/svg>Restart jellyfin<\/button>/);
  assert.doesNotMatch(html, /data-typed/, "a disruptive control asks one confirmation");
});

test("a stopping control asks for the name typed, and its button waits for it", () => {
  const html = dialog(stop, [{ name: "dns-standby" }], []);
  assert.match(html, /Type dns-standby to confirm\./);
  assert.match(html, /data-typed/);
  assert.match(html, /data-go disabled><svg.*<\/svg>Stop dns-standby<\/button>/);
});

test("a name from a source is escaped wherever it is drawn", () => {
  const html = dialog(restart, [{ name: "<img src=x onerror=alert(1)>" }], []);
  assert.doesNotMatch(html, /<img/);
  assert.doesNotMatch(
    toast({
      ...restart,
      control: "restart",
      done: true,
      said: "fixture.control.restart.done",
      name: "<b>x</b>",
      args: {},
      took: 1e9,
    }),
    /<b>x<\/b>/,
  );
});

test("the band says what runs, with a still bar as full as the time given has run", () => {
  const since = "2026-12-10T12:00:00Z";
  const [row] = bandRows(
    [{ adapter: "fixture", control: "restart", name: "jellyfin", since, timeout: 30e9 }],
    Date.parse(since) + 15e3,
  );
  assert.match(row, /class="run"/);
  assert.match(row, /Restarting jellyfin…/);
  assert.match(row, /--run: 50%/);
  assert.match(
    bandRows(
      [{ adapter: "fixture", control: "restart", name: "x", since, timeout: 30e9 }],
      Date.parse(since) + 90e3,
    )[0],
    /--run: 100%/,
  );
});

test("a toast says what came of it and how long its source took; a failure says what was asked and stays", () => {
  const done = {
    source: "Fixture",
    adapter: "fixture",
    control: "restart",
    done: true,
    said: "fixture.control.restart.done",
    name: "jellyfin",
    args: {},
    took: 14e9,
  };
  const html = toast(done, true);
  assert.match(html, /role="status"/);
  assert.match(html, /<b>jellyfin is running again<\/b>/);
  assert.match(html, /Fixture answered in 14 s/);
  assert.match(html, /data-undo/);
  assert.doesNotMatch(html, /data-toast-close/, "it goes by itself");
  assert.doesNotMatch(toast(done, false), /data-undo/);
  const failed = toast({ ...done, done: false, said: "control.error.other", name: "a<b" }, true);
  assert.match(failed, /role="alert"/);
  assert.match(failed, /<b>Restart a&lt;b: failed\.<\/b>/, "escaped once");
  assert.match(failed, /Overlook couldn't ask for that\. · 14 s/);
  assert.match(failed, /tone-red.*#s-down/, "what the owner asked for did not happen");
  assert.match(failed, /data-toast-close/);
  assert.doesNotMatch(failed, /data-undo/);
  assert.match(problem("control.error.other"), /role="alert"/);
});

test("the selection bar counts the rows and offers each control that works on many", () => {
  const html = selectionBar(3, [restart]);
  assert.match(html, /3 selected/);
  assert.match(html, /data-many="restart" data-source="Fixture"/);
  assert.match(html, /data-sel-clear>Clear<\/button>/);
});

test("signing out sends the session's token, and draws the page again only once the server ended it", async () => {
  const sent = [];
  let reloads = 0;
  const realFetch = globalThis.fetch;
  globalThis.location = { reload: () => reloads++ };
  globalThis.document = { dispatchEvent() {} };
  use({ password: true, signed: true, token: "t0k3n" });
  try {
    globalThis.fetch = async (url, init) => {
      sent.push([url, init.method, JSON.parse(init.body)]);
      return { ok: true };
    };
    await signOut();
    assert.deepEqual(sent, [["signout", "POST", { token: "t0k3n" }]]);
    assert.equal(reloads, 1);
    globalThis.fetch = async () => ({ ok: false });
    await signOut();
    globalThis.fetch = async () => {
      throw new Error("no server");
    };
    await signOut();
    assert.equal(reloads, 1, "a session the server did not end is not drawn as ended");
  } finally {
    globalThis.fetch = realFetch;
    delete globalThis.location;
    delete globalThis.document;
  }
});

test("with nothing granted, the overview's rows and a problem's close-up draw, with no control on them", () => {
  // What GET /controls answers with nothing granted, word for word.
  const answer = '{"password":false,"signed":false,"offers":[],"running":[],"finished":[]}';
  globalThis.document = { dispatchEvent() {} };
  try {
    use(JSON.parse(answer));
    const chore = { kind: "guest", source: "Fixture", thing: "web", name: "Web server" };
    assert.equal(choreControls(chore).acts, "");
    // A close-up with nothing to add is left as it was, so it needs no panel.
    decorate(null, { kind: "guest", source: "Fixture", id: "web", name: "Web server" });
  } finally {
    delete globalThis.document;
  }
});

test("a problem's close-up holds the controls of the one thing its check watches, as that thing's own does", () => {
  const read = JSON.parse(readFileSync(new URL("../../demo/large.json", import.meta.url), "utf8"));
  const m = page(read, Date.parse(read.at));
  const { acts } = checkCloseup(m, { kind: "problem", source: "Gatus", name: "servers_damson" });
  const host = { ...restart, source: "Cluster", kind: "host" };
  const offers = [host, { ...host, id: "stop", level: "stopping" }];
  // Just enough of a close-up, and of a page for its confirmation, to see what each holds.
  let head = "";
  let pressed = null;
  const box = {
    insertAdjacentHTML: (_, html) => {
      head = html;
    },
    addEventListener: (_, f) => {
      pressed = f;
    },
  };
  const opened = [];
  const element = () => ({ setAttribute() {}, addEventListener() {}, showModal() {}, focus() {} });
  globalThis.document = {
    dispatchEvent() {},
    body: { append: (el) => opened.push(el) },
    createElement: () => ({ ...element(), querySelector: element }),
  };
  try {
    use({ password: true, signed: true, offers });
    decorate({ querySelector: () => box }, acts);
    assert.match(head, /data-control="restart".*data-control="stop"/s, "the thing's controls, in its source");
    pressed({ target: { closest: () => ({ dataset: { control: "stop" }, getAttribute: () => null }) } });
    assert.match(opened[0].innerHTML, /Type damson to confirm\./, "a stopping control asks for the thing's own name");

    use({ password: true, signed: false, offers });
    decorate({ querySelector: () => box }, acts);
    assert.equal(head, '<a class="action" href="signin">Sign in to restart</a>', "signed out, Sign in in their place");
  } finally {
    use({ offers: [] });
    delete globalThis.document;
  }
});
