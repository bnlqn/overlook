// What the page says: the snapshot read at a moment, made into what the
// overview, each area's page, the sidebar and ⌘K show. Every decision the page
// makes is here, where Node tests it (ADR 0007), but the states, which Go
// decides and the snapshot carries, and the page only words (ADR 0017);
// overview.js, area.js, timeline.js and shell.js only write what page() returns.

import { anchor, readme } from "./config.js";
import { english, span, t } from "./text.js";

const DAY = 864e5;

export const AREAS = ["network", "servers", "storage", "apps", "security"];

/**
 * The one figure of each area's tile on the overview: the number that says
 * most of the area, its label and, from the readings kept of it, what it was
 * each hour. Each is null where no source gives what it is made of, and the
 * tile then says the first figure the area's sources give, or its checks.
 */
const AREA_FIGURES = {
  // The share of the lookups blocked today.
  network: ({ figures }) => {
    const f = figures.find(hasBlocked);
    return (
      f && {
        value: percentage(f.detail.args.blocked / f.value),
        label: { key: "tile.blocked" },
        hours: f.within && f.hours.map((all, i) => (all ? f.within.hours[i] / all : 0)),
        said: percentage,
      }
    );
  },
  // How busy the hosts are.
  // ponytail: the plain mean of the hosts, a small one counting as much as a
  // large one; weigh them by their threads once every source gives those.
  servers: ({ hosts, charts }) => {
    const busy = (hosts?.rows ?? []).map((h) => h.cpu).filter((cpu) => cpu !== null);
    const levels = charts.find((c) => c.measures && c.title.key === "chart.processor")?.series ?? [];
    return (
      busy.length && {
        value: percentage(mean(busy)),
        label: { key: "tile.processor" },
        hours: levels[0]?.hours.map((_, i) => mean(levels.map((s) => s.hours[i]))),
        said: outOfHundred,
      }
    );
  },
  // The fullest store.
  storage: ({ lists }) => {
    const share = ({ row: { meter } }) => meter.used / meter.total;
    const [fullest] = rowsOf(lists, "store")
      .filter((r) => r.row.meter?.total > 0)
      .sort((a, b) => share(b) - share(a));
    return (
      fullest && {
        value: percentage(share(fullest)),
        label: { key: "tile.room", args: { name: fullest.name } },
        hours: fullest.charts[0]?.series[0].hours,
        said: outOfHundred,
      }
    );
  },
  // The plays going on.
  apps: ({ figures }) => {
    const f = figures.find((x) => x.label.key === "mediaserver.plays");
    return f && { value: count(f.detail?.args?.n ?? 0), label: { key: "tile.playing" }, hours: f.hours };
  },
  // The days until the next certificate ends. One that has ended is a notice.
  security: ({ lists }) => {
    const left = rowsOf(lists, "certificate")
      .filter((r) => r.value?.key === "certificate.expires")
      .map((r) => r.value.args.ms);
    return (
      left.length && {
        value: { key: "span.days", args: { n: Math.floor(Math.min(...left) / DAY) } },
        label: { key: "tile.expiry" },
      }
    );
  },
};

const count = (n) => ({ key: "number", args: { n } });
const percentage = (share) => ({ key: "percent", args: { n: Math.round(100 * share) } });
// A reading already out of a hundred, such as a processor's, said as a percentage.
const outOfHundred = (n) => percentage(n / 100);
const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;

/**
 * The check engines Overlook reads, by their adapters' keys, in the order
 * the setup page offers them, which the page names to a homelab with none.
 * The server's tests keep it in step with the adapters.
 */
export const CHECK_ENGINES = ["gatus", "uptimekuma", "grafana", "prometheus", "checkmate"];

/** How many results a strip shows: as many as a check engine gives (snapshot.Recent). */
export const RECENT = 30;

/**
 * What the page says of the snapshot read, at now:
 *
 * - homelab: its state, what lights its headline, the headline, what it is
 *   about and the facts beneath, as texts, and its last 24 hours;
 * - problems: the checks that are problems;
 * - failing: the checks failing that aren't yet problems, the early warning;
 * - needs: those two as the overview's rows, or null with no check to say;
 * - notices: the rows a source says something is wrong in, the worst first,
 *   each with the thing it is about, where that has a close-up;
 * - checks: every check, each with its state, what its state doesn't say,
 *   and what its strip says in words;
 * - areas: the five, in the page's order, each with whether it's shown and
 *   whether its checks judge it, its state, its checks and problems, how many
 *   are up and how many are in each state, its summary, its middle response
 *   time, its strip and what it says in words, its charts, its sections and
 *   its silent sources;
 * - tiles: the overview's tile of each area shown;
 * - today: every figure the sources give for today, as tiles, each with its
 *   area, on whose page it is, and the overview's: its strip of at most four
 *   and its chart of the lookups since midnight, or null;
 * - timeline: everything the sources remember of the week, newest first,
 *   and the lanes along the last day and the last week, by area and by check;
 * - apps and tools: each link with its check and the check's state;
 * - unwatched: the apps and tools no check engine has a check for, or null;
 * - findings: what Overlook finds that no check engine sees, as rows of a
 *   list, or null;
 * - chores: those due, this week's and the next, and the updates, and how
 *   many wait now, the updates and those due; the first of those, for the
 *   overview; and all of them in groups by kind, for the Chores screen;
 * - checkEngines: with no check engine in the homelab, those Overlook
 *   reads, each its name and its section of the README;
 * - version: the Overlook that read it, if it says.
 *
 * Texts are the snapshot's own: a message's key and its values, or a name.
 * Moments are dates; where the page draws along a span, as along the week,
 * a place on it is a fraction of it.
 */
export function page(read, now) {
  const snap = named(read);
  const checks = readChecks(snap);
  const silence = silent(snap);
  const engines = checkEngines(snap);
  // What the owner says of a thing, with the stretches of the check that watches it.
  const told = new Map(
    (snap.told ?? []).map((x) => [x.thing, { ...x, stretches: stretches(checks.filter((c) => watches(c, x))) }]),
  );
  const areas = AREAS.map((area) => areaOf(area, snap, checks, engines, told));
  const apps = { links: snap.apps.map((link) => linked(link, checks)) };
  const tools = snap.tools.map((link) => linked(link, checks));
  const noticed = notices(snap);
  const waits = chores(snap, now);
  const owns = owned(snap, areas);
  const links = [...apps.links, ...tools];
  const figures = today(snap, now);
  return {
    now,
    // When the snapshot was read, for the bar's freshness, and the sources
    // that didn't answer, for its band.
    read: Date.parse(snap.at) || null,
    missing: snap.sources.filter((s) => !s.answered).map((s) => ({ name: s.name, area: s.area ?? null })),
    // Every source as it was read, for Sources and About.
    sources: snap.sources,
    homelab: homelab(snap, checks, areas, silence, engines, { notices: noticed, chores: waits }, now),
    problems: checks.filter((c) => c.problem),
    failing: checks.filter((c) => c.state === "failing" && !c.problem),
    needs: needs(checks, areas, owns.things, links, now),
    notices: noticed.map((n) => ({ ...n, open: opened(n, areas) })),
    checks,
    areas,
    tiles: areas.filter((a) => a.shown).map((a) => areaTile(a, figures.tiles, noticed, now)),
    today: figures,
    timeline: timeline(snap, checks, areas, now),
    apps,
    tools,
    unwatched: unwatched(apps.links, tools),
    findings: findingList(snap.findings ?? []),
    chores: waits,
    checkEngines: engines,
    version: snap.version,
    // Whether Overlook has a memory to keep the owner's facts in, and why not.
    memory: snap.memory ?? { kept: false },
    ...owns,
  };
}

/**
 * With no check engine to read, nothing says what's wrong, so the page
 * names the check engines Overlook reads, each linking its section of the
 * README of the Overlook that runs, as the setup page does.
 */
function checkEngines(snap) {
  if (snap.sources.some((s) => s.kind === "checkengine")) return [];
  return CHECK_ENGINES.map((adapter) => {
    const key = `setup.adapter.${adapter}`;
    return { key, url: `${readme(snap.version)}#${anchor(english(key))}` };
  });
}

// The snapshot's checks, with their times as dates.
function readChecks(snap) {
  return snap.checks.map((c) => {
    const outages = (c.outages || []).map((o) => ({ from: new Date(o.from), to: o.to ? new Date(o.to) : null }));
    const recent = alerted(
      c.results.map((r) => ({ ...r, at: new Date(r.at) })),
      outages,
      c.threshold,
    );
    const check = {
      ...c,
      recent,
      failing: c.run > 0,
      ms: recent.length ? recent[recent.length - 1].ms : null,
      // The slowest of the results that passed, which the bars of its times end at.
      most: recent.reduce((most, r) => (r.ok && r.ms !== null && r.ms > (most ?? -1) ? r.ms : most), null),
      since: c.since ? new Date(c.since) : null,
      watched: c.watched ? new Date(c.watched) : null,
      outages,
    };
    check.health = health(check);
    check.lately = lately(recent);
    return check;
  });
}

/**
 * The results, each with whether its check engine had alerted by then: in a
 * stretch that alerted, the failures from the threshold on, so that a strip
 * shows a check failing, then a problem. With no threshold given, every
 * failure of the stretch has.
 */
function alerted(results, outages, threshold) {
  let run = 0;
  return results.map((r, i) => {
    const within = !r.ok && outages.some((o) => r.at >= o.from && (!o.to || r.at < o.to));
    // A stretch under way before the oldest result kept is past its threshold.
    if (!within) run = 0;
    else run = !i && outages.some((o) => o.from < r.at && (!o.to || r.at < o.to)) ? Number.POSITIVE_INFINITY : run + 1;
    return { ...r, alerted: within && run >= threshold };
  });
}

/**
 * The stretches of some checks, as a chart washes them behind its series:
 * those that alerted, down, and the one a failing check is in now.
 */
const stretches = (checks) =>
  checks.flatMap((c) => [
    ...c.outages.map((o) => ({ ...o, name: c.name, state: "down" })),
    ...(c.state === "failing" && c.since ? [{ from: c.since, to: null, name: c.name, state: "failing" }] : []),
  ]);

/** What went wrong but is no problem, such as a run that failed, is a notice at most: never a problem's colour. */
const eventTone = (e) => (e.tone === "red" ? "orange" : e.tone || "ink");

/**
 * What a check's state doesn't say by itself: while it's failing, how many
 * times in a row, against how many make a problem where its check engine
 * says; with no result yet, that it has none. Up or down, its state's word
 * says it all, and there's nothing more.
 */
function health(c) {
  if (c.state === "failing") {
    return c.threshold
      ? { key: "check.failed_n", args: { run: c.run, threshold: c.threshold } }
      : { key: "check.failed_run", args: { n: c.run } };
  }
  return c.state === "unknown" ? { key: "check.no_results" } : null;
}

/**
 * What a strip says in words, for a screen reader and the keyboard, since
 * its marks say it by colour: how many of a check's results
 * passed, or of an area's ticks all its checks did, and, when one failed,
 * when the last did, the newest or one before it, and in an area's, which
 * checks. With no result, nothing: its state says so.
 */
function lately(marks, area = false) {
  const had = marks.filter(Boolean).slice(-RECENT);
  if (!had.length) return null;
  const n = had.length;
  const last = had.findLast((m) => !m.ok);
  if (!last) return area ? { key: "results.area_all", args: { n } } : { key: "results.all", args: { n } };
  const args = { n, passed: had.filter((m) => m.ok).length, at: last.at };
  const newest = last === had[n - 1];
  if (!area) return newest ? { key: "results.newest_failed", args } : { key: "results.last_failed", args };
  args.names = last.failed.map((f) => f.check.name);
  return newest ? { key: "results.area_newest_failed", args } : { key: "results.area_last_failed", args };
}

/**
 * The snapshot with each part named by its source, as by, where another
 * source of the same adapter is read, so that two of one adapter can be told
 * apart. One that didn't answer still counts, so the names don't come and go.
 * A check is named where another check engine has a check of its name, a
 * section where another source gives one of its title, such as the hosts of
 * Proxmox and of Beszel, and a chore where another source gives chores, such
 * as Seerr's requests beside a to-do list's, so that each says where it waits.
 */
function named(snap) {
  const twins = new Set(
    snap.sources
      .filter((s) => s.adapter && snap.sources.some((o) => o !== s && o.adapter === s.adapter))
      .map((s) => s.name),
  );
  const mark = (parts) => parts.map((p) => (twins.has(p.source) ? { ...p, by: p.source } : p));
  // A check is named only where another engine has one of its name.
  const shared = (c) => snap.checks.some((o) => o.name === c.name && o.source !== c.source);
  const titled = (s) => snap.sections.some((o) => o.title.key === s.title.key && o.source !== s.source);
  const listed = (c) => snap.chores.some((o) => o.source !== c.source);
  return {
    ...snap,
    checks: snap.checks.map((c) => (shared(c) ? { ...c, by: c.source } : c)),
    sections: mark(snap.sections).map((s) => ({
      ...(titled(s) ? { ...s, by: s.source } : s),
      icon: snap.sources.find((o) => o.name === s.source)?.icon,
    })),
    charts: mark(snap.charts),
    figures: mark(snap.figures),
    events: mark(snap.events),
    chores: mark(snap.chores).map((c) => (listed(c) ? { ...c, by: c.source } : c)),
  };
}

// ── The homelab and its areas ────────────────────────────────────────────

/** How many problems the headline names before it counts the rest. */
const NAMED = 4;

/**
 * The homelab's state, as the snapshot carries it, and the headline: what
 * lights it, "down" while there is a problem or no check engine answers,
 * "failing" while a check fails and none is down, or null; its sentence; what
 * that is about, as parts, each texts said one after the other; the facts
 * beneath, counts of the rest; and its last 24 hours. Quiet, it is the
 * sentence alone. With no check engine, it names those Overlook reads, as
 * readable.
 */
function homelab(snap, checks, areas, silence, readable, waiting, now) {
  const { state } = snap.homelab;
  const bare = { state, lit: null, facts: [], day: null };
  const problems = checks.filter((c) => c.problem);
  const failing = checks.filter((c) => c.state === "failing" && !c.problem);
  const silentText = { key: "source.no_answer", args: { names: silence } };
  const day = lastDay(checks, now);
  const clients = rowsOf(
    areas.flatMap((a) => a.lists ?? []),
    "client",
  ).length;
  const facts = (some) =>
    Object.entries({ ...some, notices: waiting.notices.length, chores: waiting.chores.waiting, clients })
      .filter(([, n]) => n)
      .map(([what, n]) => ({ key: `status.fact_${what}`, args: { n } }));
  // Down with no checks can only mean that no check engine answered, since
  // only a check engine gives checks: nothing says what works, and the first
  // one's error says why.
  if (state === "down" && !checks.length) {
    const { error } = snap.sources.find((s) => s.kind === "checkengine");
    return {
      ...bare,
      lit: "down",
      headline: silentText,
      summary: [[{ key: "source.no_answer_why", args: { error } }]],
      facts: facts(),
    };
  }
  // Checks with no result yet say nothing of the homelab, so nothing is quiet.
  if (state === "unknown") {
    const how = readable.length ? [[{ key: "status.no_engine", args: { engines: readable } }]] : [];
    return {
      ...bare,
      headline: { key: checks.length ? "check.no_results" : "status.no_checks" },
      summary: [...how, ...(silence.length ? [[silentText]] : [])],
    };
  }
  if (problems.length) {
    const [first] = problems;
    const about =
      problems.length === 1 && first.since
        ? { key: "status.down_since", args: { name: first.name, at: first.since } }
        : { key: "status.checks_are_down", args: { n: problems.length, names: someOf(problems) } };
    return {
      state,
      lit: "down",
      headline: { key: "status.problems", args: { n: problems.length } },
      summary: [[about]],
      facts: facts({ failing: failing.length }),
      day,
    };
  }
  if (failing.length) {
    const [{ name, run, threshold }] = failing;
    const about =
      failing.length === 1 && threshold
        ? { key: "status.failing_of", args: { name, run, threshold } }
        : { key: "status.checks_failing", args: { n: failing.length, names: someOf(failing) } };
    return { state, lit: "failing", headline: { key: "status.nothing_down" }, summary: [[about]], facts: facts(), day };
  }
  const since = quietSince(checks);
  const n = waiting.chores.waiting;
  return {
    ...bare,
    headline: since ? { key: "status.quiet_for", args: { ms: now - since } } : { key: "status.up" },
    summary: n ? [[{ key: "status.chores", args: { n } }]] : [],
  };
}

/** The checks' names, or past NAMED the first few and how many more. */
const someOf = (checks) =>
  checks.length > NAMED
    ? [...checks.slice(0, NAMED - 1).map((c) => c.name), t("list.more", { n: checks.length - NAMED + 1 })]
    : checks.map((c) => c.name);

/**
 * What sources say is wrong (CONTEXT.md, Notice), the worst first: the rows
 * they mark so, each with its area and source, the ones Overlook's own
 * finding names (internal/snapshot/findings.go).
 * ponytail: a row about a thing whose check is down is still one, as it is in
 * that finding; leave it out of both once rows are tied to their checks.
 */
const notices = (snap) =>
  ["red", "orange"].flatMap((tone) =>
    snap.sections.flatMap(({ area, source, by, rows }) =>
      rows.filter((r) => r.tone === tone).map((row) => ({ area, source, by, row })),
    ),
  );

/** The thing a notice is about, { kind, source, id }, where it has a close-up to open, or null. */
function opened({ source, row: { thing } }, areas) {
  const { kind, id } = thing ?? {};
  return areas.some((a) => thing && thingCloseup(a, kind, source, id)) ? { kind, source, id } : null;
}

const HOUR = 3600e3;

/**
 * The last 24 hours as 24 hours of the clock, the last this one so far, each
 * with its start and end, the worst its checks were in it: down while any was
 * a problem, failing while any failed, up, or null where no check was watched
 * yet, and the checks that were, the problems first; and, for the words, how
 * many problems there were, how long they lasted and in how many hours no
 * more than a failure was. Null with none watched.
 */
function lastDay(checks, now) {
  const last = new Date(now).setMinutes(0, 0, 0);
  const start = last - 23 * HOUR;
  // Since when a check is known: as its engine says, or else from the
  // earliest it remembers of it.
  const known = Math.min(
    ...checks.map((c) =>
      c.watched ? +c.watched : Math.min(...[c.since, c.recent[0]?.at, c.outages[0]?.from].filter(Boolean)),
    ),
  );
  if (known === Number.POSITIVE_INFINITY) return null;
  const problems = checks.flatMap((c) => c.outages).filter((o) => !o.to || o.to > start);
  const failures = (c) => [
    ...c.recent.filter((r) => !r.ok).map((r) => ({ from: +r.at, to: +r.at })),
    ...(c.failing && c.since ? [{ from: +c.since, to: now }] : []),
  ];
  const hours = Array.from({ length: 24 }, (_, i) => {
    const at = start + i * HOUR;
    const within = (o) => o.from < at + HOUR && (o.to ?? now) >= at;
    const down = checks.filter((c) => c.outages.some(within));
    const failed = checks.filter((c) => !down.includes(c) && failures(c).some(within));
    const state = down.length ? "down" : failed.length ? "failing" : known < at + HOUR ? "up" : null;
    return { at: new Date(at), to: new Date(Math.min(at + HOUR, now)), state, checks: [...down, ...failed] };
  });
  return {
    hours,
    problems: problems.length,
    ms: problems.reduce((sum, o) => sum + ((o.to ?? now) - Math.max(o.from, start)), 0),
    failing: hours.filter((h) => h.state === "failing").length,
  };
}

/** Whether some checks say anything: one of them has a result, or is a problem. */
const measured = (checks) => checks.some((c) => c.state !== "unknown");

/**
 * When the last problem ended, or, with none remembered, since when the
 * check engine has watched what has a result, or null where neither is known.
 */
function quietSince(checks) {
  const ends = checks.flatMap((c) => c.outages.map((o) => o.to)).filter(Boolean);
  if (ends.length) return Math.max(...ends);
  const starts = checks
    .filter((c) => c.state !== "unknown")
    .map((c) => c.watched)
    .filter(Boolean);
  return starts.length ? Math.min(...starts) : null;
}

/**
 * An area: whether it's shown, which it is with anything in it, and whether
 * its checks judge it, which they do when it's shown with any; its state, as
 * the snapshot carries it; its checks and problems; how many of its checks
 * are up, and how many are in each state, those up first, so that a failing
 * check is never counted as up; its summary; the middle response time of
 * those answering; its strip, and what it says in words; its charts, those
 * of several sources added up;
 * its sections; and the sources the snapshot says it names that didn't
 * answer.
 */
function areaOf(area, snap, checks, engines, told) {
  const own = snap.sections.filter((s) => s.area === area);
  const guests = guestList(own, told);
  const decided = snap.areas.find((a) => a.area === area);
  const mine = checks.filter((c) => c.area === area);
  const problems = mine.filter((c) => c.problem);
  const times = mine
    .filter((c) => !c.failing && c.ms !== null)
    .map((c) => c.ms)
    .sort((x, y) => x - y);
  const shown = [snap.checks, snap.sections, snap.charts, snap.figures, snap.events].some((l) =>
    l.some((x) => x.area === area),
  );
  const counts = CHECK_STATES.map((state) => ({ state, n: mine.filter((c) => c.state === state).length })).filter(
    (c) => c.n,
  );
  const up = mine.filter((c) => c.state === "up").length;
  const silence = silent(snap, decided.sources);
  const strip = worst(mine);
  const lists = thingLists(own, told);
  const fronts = frontsOf(lists);
  return {
    area,
    shown,
    judged: shown && mine.length > 0,
    state: decided.state,
    checks: mine,
    problems,
    up,
    counts,
    summary: areaSummary(shown, mine, problems, up, engines, silence),
    ms: times.length ? times[times.length >> 1] : null,
    strip,
    lately: lately(strip, true),
    charts: joinCharts(snap.charts.filter((c) => c.area === area)).map((c) => {
      const names = c.sources.map((s) => s.name);
      return { ...c, stretches: stretches(mine), lacking: missing(snap, names), silent: missing(snap, names, false) };
    }),
    sections: snap.sections
      .filter((s) => s.area === area && !LISTED.has(s.title.key) && !s.rows.some((r) => r.thing))
      // A section of only routes is the routes list's.
      .flatMap((s) => {
        const rows = s.rows.filter((r) => !isRoute(s, r));
        return rows.length || !s.rows.length ? [{ ...s, rows }] : [];
      }),
    hosts: hostList(own, told),
    apps: area === "apps" ? appList(snap.apps, checks) : null,
    lists,
    fronts,
    map: networkMap(lists, fronts),
    // Whether Overlook has a memory, and why not, which a client's close-up says.
    memory: snap.memory ?? { kept: false },
    // Whether the owner has turned lookups on, without which no lookup is shown (ADR 0025).
    lookups: snap.lookups === true,
    guests,
    stacks: stackList(guests),
    resolvers: resolverList(
      snap.sources.filter((x) => x.area === area),
      own,
    ),
    routes: routeList(own),
    // Every chart as its source gave it, before added up, for a close-up's own.
    own: snap.charts.filter((c) => c.area === area),
    // The sources that say what it has, or with none its check engines.
    sources: own.length ? [...new Set(own.map((s) => s.source))] : decided.sources,
    silent: silence,
  };
}

/** How many of some checks are up, of how many where some aren't, or that none has a result yet. */
const howMany = (checks, up) =>
  !measured(checks)
    ? { key: "check.no_results" }
    : up === checks.length
      ? { key: "area.checks_up", args: { n: up } }
      : { key: "area.checks_up_of", args: { up, n: checks.length } };

/**
 * What an area's own page says of it after its state, as parts, each texts
 * said one after the other, as the homelab's summary is: with nothing in the
 * area, none, since its page's tile says so; with no checks, that it has
 * none; with problems, their checks down; with no result yet, that; else how
 * many of its checks are up, of how many where some aren't. Then, with no
 * check engine, those Overlook reads, and the sources that didn't answer.
 */
function areaSummary(shown, mine, problems, up, engines, silence) {
  const said = !mine.length
    ? { key: "area.no_checks" }
    : problems.length
      ? { key: "status.checks_down", args: { names: problems.map((c) => c.name) } }
      : howMany(mine, up);
  return [
    ...(shown ? [[said]] : []),
    ...(engines.length ? [[{ key: "status.no_engine", args: { engines } }]] : []),
    ...(silence.length ? [[{ key: "source.no_answer", args: { names: silence } }]] : []),
  ];
}

/**
 * An area's recent past as RECENT ticks, each as long as its most frequent
 * check takes between results and the last ending with its newest result,
 * so that checks run at different paces line up by time. In each tick, a
 * check is the worst result it had in it or, with none, the one in force
 * from before, as its state is its last result: a check failing at a slower
 * pace fails all along, not every so often. A tick says whether all passed,
 * the share of the checks that failed, when it ends, how many checks there
 * were, and those that failed. A tick before any result is empty.
 */
function worst(checks) {
  const ticks = Array.from({ length: RECENT }, () => new Map());
  const all = checks.flatMap((c) => c.recent);
  if (!all.length) return ticks.map(() => null);
  const end = Math.max(...all.map((r) => +r.at));
  // With no check's pace known, every result is in the last tick.
  const step = Math.min(...checks.map((c) => pace(c.recent)));
  const tickOf = (r) => RECENT - 1 - Math.floor((end - r.at) / step);
  for (const c of checks) {
    let held = null;
    let i = 0;
    for (let k = 0; k < RECENT; k++) {
      let worst = null;
      for (; i < c.recent.length && tickOf(c.recent[i]) <= k; i++) {
        const r = c.recent[i];
        if (tickOf(r) === k && (!worst || (worst.ok && !r.ok))) worst = r;
        held = r;
      }
      if (worst || held) ticks[k].set(c, worst || held);
    }
  }
  return ticks.map((tick, k) => {
    if (!tick.size) return null;
    const at = [...tick];
    const failed = at.filter(([, r]) => !r.ok).map(([check, r]) => ({ check, why: r.why, alerted: r.alerted }));
    const ends = new Date(k === RECENT - 1 ? end : end - (RECENT - 1 - k) * step);
    return { ok: !failed.length, alerted: failed.some((f) => f.alerted), at: ends, n: at.length, failed };
  });
}

// How long a check takes between results: the middle of its gaps, so that a
// gap while its engine was away doesn't stretch it. With fewer than two
// results, it isn't known.
function pace(recent) {
  const gaps = recent
    .slice(1)
    .map((r, i) => r.at - recent[i].at)
    .filter((gap) => gap > 0)
    .sort((a, b) => a - b);
  return gaps.length ? gaps[gaps.length >> 1] : Number.POSITIVE_INFINITY;
}

/** How many hours of its readings an area's tile shows, a tick each. */
const TICKS = 12;

/**
 * An area's tile on the overview: its state, null while it is up or no check
 * judges it; what it holds, as texts; its one figure (AREA_FIGURES), with its
 * unit and label; its last hours, oldest first, null with no readings, and
 * each said as the figure is; and the one line at its foot, as texts said
 * side by side, with the state whose mark it has, or null.
 */
function areaTile(area, tiles, notices, now) {
  const rows = rowsOf(area.lists, "client");
  const figures = tiles.filter((f) => f.area === area.area);
  const own = AREA_FIGURES[area.area]({ ...area, figures });
  const [first] = figures;
  const hours = own?.hours ?? [];
  const checked = !own && !first;
  return {
    area: area.area,
    state: area.judged && area.state !== "up" ? area.state : null,
    holds: heldBy(area, rows),
    figure: own
      ? { value: own.value, label: own.label }
      : first
        ? { value: count(first.value), ...(first.unit && { unit: first.unit }), label: first.label }
        : area.checks.length
          ? {
              value: count(area.up),
              unit: { key: "tile.of", args: { n: area.checks.length } },
              label: { key: "tile.checks" },
            }
          : null,
    ticks: hours.length >= TICKS ? hours.slice(-TICKS) : null,
    said: hours.length >= TICKS ? hours.slice(-TICKS).map(own.said ?? count) : null,
    foot: tileFoot(
      area,
      notices.filter((n) => n.area === area.area),
      rows.filter((r) => r.seen?.new).length,
      checked,
      now,
    ),
  };
}

/** What an area holds, in counts: at most two, or with none to count, its sources' names. */
function heldBy({ lists, guests, hosts, apps, routes, resolvers, sources }, clients) {
  const listed = (kind) => rowsOf(lists, kind).length;
  const segments = new Set(clients.map((r) => r.segment).filter(Boolean)).size;
  const held = Object.entries({
    clients: clients.length,
    segments,
    guests: guests?.rows.length,
    hosts: hosts?.rows.length,
    stores: listed("store"),
    backups: listed("backup"),
    apps: apps?.rows.length,
    ways_in: routes?.rows.length,
    certificates: listed("certificate"),
    resolvers: resolvers?.rows.length,
  })
    .filter(([, n]) => n)
    .map(([what, n]) => ({ key: `holds.${what}`, args: { n } }));
  return held.length ? held.slice(0, 2) : sources.map((name) => ({ name }));
}

/**
 * The line at the foot of an area's tile, the worst there is to say: its
 * first problem, its first failing check, its sources that didn't answer, its
 * worst notice, how many clients are new, how many of its guests run, and with
 * none of them how its checks are or, where the figure says that already, how
 * long they have been quiet.
 */
function tileFoot(area, notices, fresh, checked, now) {
  const { problems, checks, up, silent, guests } = area;
  if (problems.length) {
    const since = problems.length === 1 && problems[0].since;
    const down = { key: "status.checks_down", args: { names: someOf(problems) } };
    return { mark: "down", text: [down, ...(since ? [{ key: "needs.since", args: { at: since } }] : [])] };
  }
  const failing = checks.find((c) => c.state === "failing");
  if (failing) {
    const { name, run, threshold } = failing;
    const how = threshold ? { key: "needs.failing_of", args: { run, threshold } } : { key: "state.failing" };
    return { mark: "failing", text: [{ name }, how] };
  }
  if (silent.length) return { mark: "notice", text: [{ key: "source.no_answer", args: { names: silent } }] };
  const [worst] = notices;
  if (worst) return { mark: "notice", text: [worst.row.title, ...(worst.row.value ? [worst.row.value] : [])] };
  if (fresh) return { mark: "new", text: [{ key: "tile.new_clients", args: { n: fresh } }] };
  if (guests)
    return {
      mark: null,
      text: [{ key: "tile.guests", args: { running: running(guests.rows), n: guests.rows.length } }],
    };
  if (!checks.length) return { mark: null, text: [{ key: "area.no_checks" }] };
  const since = checked && quietSince(checks);
  if (since) return { mark: null, text: [{ key: "status.quiet_for", args: { ms: now - since } }] };
  return { mark: null, text: [howMany(checks, up)] };
}

/** A check's states (CONTEXT.md, Check), in the order an area counts them. */
const CHECK_STATES = ["up", "failing", "down", "unknown"];

/**
 * The names of the sources that didn't answer: of those named, as an area
 * names its own, or else of them all.
 */
const silent = (snap, names) =>
  snap.sources.filter((s) => !s.answered && (!names || names.includes(s.name))).map((s) => s.name);

/**
 * The sources of the same kind as those a part adds up that answered but gave
 * none of it, such as a Pi-hole that keeps its counts by the day beside
 * AdGuard Homes (ADR 0012). A part of sources with no kind, such as hosts'
 * guests, lacks none: each of its adapter's sources gives it. Or, with
 * answered false, those of its kind that didn't answer.
 */
function missing(snap, names, answered = true) {
  const kind = snap.sources.find((s) => s.name === names[0])?.kind;
  return snap.sources
    .filter((s) => kind && s.answered === answered && s.kind === kind && !names.includes(s.name))
    .map((s) => s.name);
}

// ── Today: the figures, added up and joined into tiles ───────────────────

/**
 * The figures of the overview's strip, the first four of these a source
 * gives: what the homelab did since midnight, the photos as how many were
 * added, where their source says it by the day.
 */
const TODAY = [
  (tiles, charts, now) => {
    const f = tiles.find(isLookups);
    return f && { label: { key: "resolver.lookups" }, value: f.value, change: onYesterday(f, charts, now) };
  },
  (tiles) => {
    const f = tiles.find(hasBlocked);
    return (
      f && {
        label: { key: "resolver.blocked" },
        value: percentage(f.detail.args.blocked / f.value),
        detail: { key: "resolver.count", args: { n: f.detail.args.blocked } },
      }
    );
  },
  ...["mediaserver.plays", "immich.photos", "audiobookshelf.listened"].map((key) => (tiles) => {
    const f = tiles.find((x) => x.label.key === key);
    if (f?.added)
      return { label: f.added.label, value: f.added.days.at(-1), ...addedOnYesterday(f.added.days), by: f.by };
    return f && { label: f.label, value: f.value, unit: f.unit, detail: f.detail, by: f.by };
  }),
];

/**
 * How what was added today so far stands to yesterday's whole day, since its
 * source counts by the day; with none yesterday there is no share of it, and
 * the week's sum says more.
 */
function addedOnYesterday(days) {
  const [before, today] = days.slice(-2);
  return before
    ? { change: { share: today / before - 1, of: 1, total: 1 } }
    : { detail: { key: "immich.this_week", args: { n: days.reduce((a, v) => a + v, 0) } } };
}

const isLookups = (f) => f.label.key === "resolver.dns_lookups";

/** Whether a figure is today's lookups, with how many of them were blocked. */
const hasBlocked = (f) => isLookups(f) && f.value > 0 && f.detail?.args?.blocked >= 0;

/**
 * How the lookups of today's whole hours stand to those of the same hours
 * yesterday, as a share of them, and from how many of the resolvers, since
 * some keep one day alone; null where none keeps yesterday, or in the day's
 * first hour.
 */
function onYesterday({ sources = [] }, charts, now) {
  const hour = new Date(now).getHours();
  const kept = charts
    .filter((c) => c.title.key === "resolver.lookups_per_hour" && sources.includes(c.source))
    .map((c) => c.series[0].hours)
    .filter((hours) => hours.length > 24 + hour);
  const sum = (to) =>
    kept.reduce((all, h) => all + h.slice(h.length - to - hour, h.length - to).reduce((a, v) => a + v, 0), 0);
  const before = sum(25);
  return before ? { share: sum(1) / before - 1, of: kept.length, total: sources.length } : null;
}

/** How many hours of the clock today has, this one too. */
const hoursToday = (now) => new Date(now).getHours() + 1;

/**
 * Today's tiles, each drawn on its area's page, and what the overview shows
 * of today: the strip's figures, and the series of its chart, the lookups and
 * the blocked ones, an hour each since midnight, or null before there are two.
 * Each tile is a figure, added up and joined, and says whether it's wide, and
 * the sources of its kind that gave none of it.
 */
function today(snap, now) {
  const tiles = joinFigures(together(snap.figures)).map((f) => ({
    ...f,
    // A tile three or more figures share, such as two Radarrs' films and
    // two Sonarrs' shows, is two columns wide.
    wide: f.also?.length > 1,
    lacking: f.sources ? missing(snap, f.sources) : [],
  }));
  const lookups = tiles.find(isLookups);
  const hours = hoursToday(now);
  const since = (s) => ({ label: s.label, hours: s.hours.slice(-hours) });
  return {
    tiles,
    strip: TODAY.map((figure) => figure(tiles, snap.charts, now))
      .filter(Boolean)
      .slice(0, 4),
    chart:
      lookups?.hours.length && hours > 1
        ? [{ ...lookups, label: { key: "resolver.lookups" } }, lookups.within].filter(Boolean).map(since)
        : null,
  };
}

/**
 * The figures, those that add up and share a label key made one, such as two
 * resolvers' lookups: their values, their hours and the parts within them
 * hour by hour, over the hours they all keep, their meters, and the numbers
 * in their units and details. The one they make is split by source, and is
 * no longer any one source's.
 */
function together(figures) {
  const byKey = new Map();
  const bySource = new Map();
  const out = [];
  for (const f of figures) {
    const into = f.adds && byKey.get(f.label.key);
    if (!into) {
      const copy = { ...f, hours: [...(f.hours || [])] };
      if (f.within) copy.within = { ...f.within, hours: [...f.within.hours] };
      if (f.unit) copy.unit = { ...f.unit, args: { ...f.unit.args } };
      if (f.detail) copy.detail = { ...f.detail, args: { ...f.detail.args } };
      if (f.meters) copy.meters = f.meters.map((m) => ({ ...m }));
      if (f.adds) {
        byKey.set(f.label.key, copy);
        bySource.set(copy, [{ label: { name: f.source }, value: f.value }]);
        copy.sources = [f.source];
      }
      out.push(copy);
      continue;
    }
    into.value += f.value;
    into.hours = addHours(into.hours, f.hours || []);
    // The part within the hours adds up only where both have it, over the
    // same hours.
    const within = into.within && f.within && addHours(into.within.hours, f.within.hours);
    into.within = within?.length && within.length === into.hours.length ? { ...into.within, hours: within } : undefined;
    for (const field of ["unit", "detail"]) {
      for (const [name, v] of Object.entries(f[field]?.args || {})) {
        if (typeof v === "number" && typeof into[field]?.args[name] === "number") into[field].args[name] += v;
      }
    }
    // Meters add up only where both have the same ones, such as two hosts'
    // processors and memory.
    into.meters =
      into.meters && into.meters.length === f.meters?.length
        ? into.meters.map((m, i) => ({ ...m, used: m.used + f.meters[i].used, total: m.total + f.meters[i].total }))
        : undefined;
    into.tone ||= f.tone;
    into.sources.push(f.source);
    into.shares = bySource.get(into);
    into.shares.push({ label: { name: f.source }, value: f.value });
    into.by = undefined;
  }
  return out;
}

/**
 * The figures, those that share a join key made one tile when there's more
 * than one, such as films and shows in one library: under the join's words,
 * the first one's number and unit, the others in also, and each one's part
 * as a share of the bar. One alone stays as it is.
 */
function joinFigures(figures) {
  const groups = new Map();
  for (const f of figures) {
    if (f.join) groups.set(f.join.key, [...(groups.get(f.join.key) || []), f]);
  }
  return figures.flatMap((f) => {
    const group = f.join ? groups.get(f.join.key) : [f];
    if (group.length < 2) return [f];
    if (group[0] !== f) return [];
    const { detail, ...first } = f;
    // Each part keeps its figure's place in the tile, and so its colour.
    const shares = group.flatMap((g, slot) => (g.part ? [{ ...g.part, by: g.by, slot }] : []));
    return [{ ...first, label: f.join, also: group.slice(1), shares }];
  });
}

/**
 * Two sources' hours added up hour by hour over the hours both keep, the
 * latest last: a week and a day make a day (CONTEXT.md, Chart and Figure).
 */
function addHours(a, b) {
  const n = Math.min(a.length, b.length);
  return a.slice(a.length - n).map((v, i) => v + b[b.length - n + i]);
}

/**
 * How many columns n tiles take so their rows come out even, at most most
 * to a row: 8 tiles in rows of 4, not 6 and 2.
 */
export function evenColumns(n, most) {
  return n ? Math.ceil(n / Math.ceil(n / most)) : 1;
}

/**
 * The charts, those that add up and share a title key made one, such as two
 * resolvers' lookups: each series hour by hour, over the hours they all
 * have, the latest last. Each keeps its sources, each with its own whole, for
 * the tooltip.
 */
function joinCharts(charts) {
  const byKey = new Map();
  const out = [];
  for (const c of charts) {
    const joins = c.adds || c.measures;
    const into = joins && byKey.get(c.title.key);
    if (!into) {
      const copy = { ...c, series: c.series.map((s) => ({ ...s, hours: [...s.hours] })) };
      copy.sources = [{ name: c.source, hours: copy.series[0].hours }];
      if (joins) byKey.set(c.title.key, copy);
      out.push(copy);
      continue;
    }
    // Levels, such as several Proxmox's hosts' processors, are lines side by
    // side over the hours they all have, never added up.
    if (c.measures) {
      const n = Math.min(into.series[0].hours.length, c.series[0].hours.length);
      into.series = [...into.series, ...c.series].map((s) => ({ ...s, hours: s.hours.slice(s.hours.length - n) }));
      into.sources.push({ name: c.source, hours: [] });
      into.by = undefined;
      continue;
    }
    const n = Math.min(into.series[0].hours.length, c.series[0].hours.length);
    const last = (hours) => hours.slice(hours.length - n);
    into.series = into.series.map((s, k) => ({
      ...s,
      hours: addHours(last(s.hours), c.series[k]?.hours ?? Array(n).fill(0)),
    }));
    into.sources = [...into.sources, { name: c.source, hours: c.series[0].hours }].map((s) => ({
      ...s,
      hours: last(s.hours),
    }));
    into.by = undefined;
  }
  return out;
}

// ── The lanes: each area, or each check, along a day or a week ───────────

const areaLanes = (areas) => areas.filter((a) => a.shown).map(({ area, checks }) => ({ area, checks }));

// A lane a check, those that need the owner first.
const checkLanes = (checks) =>
  [...checks]
    .sort((a, b) => STATES.indexOf(a.state) - STATES.indexOf(b.state) || a.name.localeCompare(b.name))
    .map((check) => ({ check, area: check.area, checks: [check] }));

/**
 * Lanes along a span of cells: the last seven days, from midnight by the
 * calendar six days ago, four hours to a cell, or hourly, the last day's 24
 * hours. Each lane, an area's or a check's, has how many problems it had and
 * how long it was down in all, and its cells. A cell is in the worst state of
 * the lane's checks over its hours, down or failing, with those checks, the
 * worst first, or up, or unknown before anything watched it, and it has the
 * events of its hours.
 *
 * ponytail: an engine remembers only the stretches that alerted, so a check
 * that failed and passed again shows only among its last results. A source
 * that keeps every failure would fill in the rest.
 */
function lanesOf(lanes, events, now, hourly = false) {
  const first = new Date(now);
  if (hourly) first.setHours(first.getHours() - 23, 0, 0, 0);
  else {
    first.setHours(0, 0, 0, 0);
    first.setDate(first.getDate() - 6);
  }
  // Where each cell starts, by the clock, since a day the clocks change lasts
  // 23 hours or 25.
  const at = (i) => {
    const d = new Date(first);
    if (hourly) return +d + i * HOUR;
    d.setHours(4 * i);
    return +d;
  };
  let n = hourly ? 24 : 6 * 6 + 1;
  while (at(n) <= now) n++;
  const edges = Array.from({ length: n + 1 }, (_, i) => at(i));
  const [start, end] = [edges[0], edges[n]];
  // The days, or the hours that are a multiple of six on the clock.
  const days = edges
    .slice(0, n)
    .map((from, i) => ({ at: new Date(from), left: i / n }))
    .filter((d, i) => (hourly ? d.at.getHours() % 6 === 0 : i % 6 === 0));
  const happened = events.map((e) => ({ ...e, at: new Date(e.at) })).filter((e) => e.at >= start && e.at <= now);
  const rows = lanes.map(({ area, check, checks }) => {
    const during = (from, to) => (o) => o.from < to && (!o.to || o.to > from);
    const mine = checks.flatMap((c) => c.outages).filter(during(start, end));
    const own = check ? [] : happened.filter((e) => e.area === area);
    const cells = Array.from({ length: n }, (_, i) => {
      const [from, to] = [edges[i], edges[i + 1]];
      const down = checks.filter((c) => c.outages.some(during(from, to)));
      const failing = checks.filter(
        (c) =>
          !down.includes(c) &&
          ((c.state === "failing" && c.since && c.since < to) ||
            c.recent.some((r) => !r.ok && r.at >= from && r.at < to)),
      );
      const watched = checks.some((c) => (c.recent.length || c.outages.length) && !(c.watched >= to));
      return {
        from: new Date(from),
        to: new Date(Math.min(to, now)),
        state: down.length ? "down" : failing.length ? "failing" : watched ? "up" : "unknown",
        checks: [...down, ...failing],
        events: own.filter((e) => e.at >= from && e.at < to),
      };
    });
    return {
      area,
      check,
      problems: mine.length,
      down: mine.reduce((sum, o) => sum + ((o.to || now) - Math.max(o.from, start)), 0),
      cells,
    };
  });
  return { hourly, days, rows, start, end };
}

// ── The apps, the tools and the chores ───────────────────────────────────

/**
 * A link with the check that says whether it answers, in the check engine the
 * snapshot names for it, and its state, as the snapshot carries it.
 */
function linked(link, checks) {
  const check = link.check ? checks.find((c) => c.name === link.check && c.source === link.engine) : undefined;
  return { link, check, state: link.state };
}

function chores(snap, now) {
  const by = choresBy(snap.chores, now);
  // A pull request is an update as any other, whose name says it already.
  const pulls = snap.updates.map((u) => ({ ...u, kind: "update", pull: true, from: new Date(u.at) }));
  const mine = [...pulls, ...by.due];
  return {
    ...by,
    waiting: mine.length,
    first: mine.slice(0, WAITING),
    groups: choreGroups([...mine, ...by.week.map((c) => ({ ...c, later: true }))]),
  };
}

/** How many notices and chores the overview lists before the rest. */
export const WAITING = 5;

/**
 * The groups the Chores screen lists, in the order of the plan
 * (docs/screens/overview.md, Chores), each with the kinds of chore it
 * gathers. One with no kind is from a list the owner keeps.
 */
const CHORE_GROUPS = {
  updates: ["update"],
  requests: ["request"],
  adopt: ["adopt", "accept"],
  certificates: ["certificate"],
  batteries: ["battery"],
  list: [undefined],
};

/**
 * Chores in their groups, each the oldest first, with how many of it wait
 * now: one that isn't due yet is later.
 */
function choreGroups(all) {
  return Object.entries(CHORE_GROUPS)
    .map(([id, kinds]) => {
      const rows = all.filter((c) => kinds.includes(c.kind || undefined)).sort((a, b) => a.from - b.from);
      return { id, rows, waiting: rows.filter((c) => !c.later).length };
    })
    .filter((g) => g.rows.length);
}

/** The group of chores an address's query keeps to, or "" for them all. */
export function parseChores(query) {
  const kind = new URLSearchParams(query).get("kind");
  return Object.hasOwn(CHORE_GROUPS, kind ?? "") ? kind : "";
}

/** The groups the Chores screen shows with its chip on kind, "" for all of them, and how many of those chores wait now. */
export function choresOf({ groups }, kind) {
  const shown = groups.filter((g) => !kind || g.id === kind);
  return { groups: shown, waiting: shown.reduce((sum, g) => sum + g.waiting, 0) };
}

/**
 * The chores by the viewer's today, each with its day as a date: those due,
 * from today or before, or with no day; those from the next six days; and
 * the first after them, the next. One that ends on a day, a certificate, has
 * how many days are left, below zero once it has passed.
 */
function choresBy(chores, now) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const week = new Date(today);
  week.setDate(week.getDate() + 7);
  // A day with no time is midnight where the page is viewed, and a chore
  // with no day is due today.
  const dated = chores
    .map((c) => ({
      ...c,
      from: c.from ? new Date(`${c.from}T00:00`) : today,
      ...(c.until && { left: Math.round((new Date(`${c.until}T00:00`) - today) / DAY) }),
    }))
    .sort((a, b) => a.from - b.from);
  return {
    due: dated.filter((c) => c.from <= today),
    week: dated.filter((c) => c.from > today && c.from < week),
    next: dated.find((c) => c.from >= week) || null,
  };
}

// ── The demo ─────────────────────────────────────────────────────────────

// A time as the snapshot writes it, in RFC 3339, and a day, as a chore's.
const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/;
const DATE = /^\d{4}-\d\d-\d\d$/;

/**
 * A snapshot as if it had just been read: every time in it, those in its
 * texts' values too, moved on by as long as has passed since it was read,
 * and every day by as many whole days. A figure with its hours counts since
 * midnight (snapshot.Figure), so it is added up again from those it now has
 * today. The demo's invented snapshot is drawn this way, so it never looks old.
 */
export function asIfNow(snap, now) {
  const by = now - Date.parse(snap.at);
  const days = Math.round(by / DAY);
  const moved = JSON.parse(JSON.stringify(snap), (_, v) => {
    if (typeof v !== "string") return v;
    if (TIME.test(v)) return new Date(Date.parse(v) + by).toISOString();
    if (DATE.test(v)) return new Date(Date.parse(v) + days * DAY).toISOString().slice(0, 10);
    return v;
  });
  // A problem in the demo is the same stretch on every visit, even though
  // the clock moves with the visitor.
  for (const [i, c] of (moved.checks ?? []).entries()) c.demoSince = snap.checks[i].since;
  const sinceMidnight = (hours) => hours.slice(-hoursToday(now)).reduce((sum, v) => sum + v, 0);
  for (const f of moved.figures ?? []) {
    if (!f.hours?.length) continue;
    f.value = sinceMidnight(f.hours);
    if (f.within && isLookups(f)) f.detail.args.blocked = sinceMidnight(f.within.hours);
  }
  return moved;
}

// ── Lists ────────────────────────────────────────────────────────────────
// A list the owner can sort, filter and search: its rows, then what they
// look like once narrowed by a view, which the address keeps.

/** The columns a list can be sorted by, and the ones a list sorts highest first. */
const SORTS = [
  "state",
  "name",
  "source",
  "area",
  "recent",
  "ms",
  "up",
  "cpu",
  "ram",
  "disk",
  // The columns the guests and stacks make.
  "what",
  "host",
  "running",
  // The columns the facts of things make, by the last part of their label's key.
  "address",
  "joins",
  "segment",
  "speed",
  "bands",
  "clients",
  "vlan",
  "subnet",
  // The columns of the resolvers and the routes.
  "lookups",
  "blocked",
  "to",
  "room",
  "size",
  // A certificate's end.
  "until",
  "left",
  "issuer",
  // Whose a client is, and when it was last seen.
  "person",
  "last",
];
const HIGHEST_FIRST = new Set([
  "last",
  "up",
  "running",
  "cpu",
  "ram",
  "disk",
  "ms",
  "lookups",
  "blocked",
  "room",
  "size",
]);

/** The states a row has, the worst first, which is the order a list opens in. */
export const STATES = ["down", "failing", "unknown", "up"];

// A host, a guest, a store or a client has the state of the check that watches
// it (ADR 0018 (ties)), which the snapshot carries with what the owner says of it,
// by its address, kind/source/id; with none it is unknown, which is what the
// page says of what no check watches. What its source says of it, such as
// stopped, is its tone, shown as the source's reading and never as its state.
const UNWATCHED = "unknown";

/** A thing's address without the hash, as the owner's facts name it. */
const keyOf = (kind, source, id) => `${kind}/${source}/${id}`;

// The tones a source gives a thing that isn't running well: a row with none
// is one the source lists and reads well.
export const NOT_WELL = new Set(["red", "orange", "gray"]);

// A meter is a host's processor, memory or disk by the end of its label's key.
const METER_COLUMN = { cpu_meter: "cpu", ram_meter: "ram", disk_meter: "disk" };

/**
 * The hosts of every source that reads them, as one list with a source
 * column, so that a host two sources read shows each source's reading (ADR
 * 0018). Null where no source gives hosts.
 */
export function hostList(sections, told = new Map()) {
  const rows = sections
    .filter((s) => s.title.key === "section.hosts")
    .flatMap((s) =>
      s.rows.map((r) => {
        const mine = told.get(keyOf("host", s.source, r.thing.id)) ?? null;
        const row = {
          name: r.title.name ?? "",
          ref: r.thing.id,
          source: s.source,
          by: s.by,
          state: mine?.state ?? UNWATCHED,
          told: mine,
          tone: r.tone ?? null,
          icon: s.icon ?? null,
          detail: r.detail ?? null,
          says: r.value ?? null,
          up: r.thing.uptime ?? null,
          cpu: null,
          ram: null,
          disk: null,
          row: r,
        };
        for (const m of r.meters ?? []) {
          const column = METER_COLUMN[m.label?.key?.split(".").pop()];
          if (column && m.total > 0) row[column] = m.used / m.total;
        }
        return row;
      }),
    );
  return rows.length ? { rows } : null;
}

// ── Things ───────────────────────────────────────────────────────────────

/** The kinds of thing a list holds, in the order their lists are tabbed. */
export const THING_KINDS = [
  "client",
  "device",
  "port",
  "wifi",
  "segment",
  "store",
  "backup",
  "backuprun",
  "folder",
  "certificate",
];

/** A fact's column, by the last part of its label's key, such as address. */
export const factColumn = (label) => label.key.split(".").pop();

/** What a fact sorts by: its name, its number, or the values its message has. */
const sortValue = (v) => v.name ?? v.args?.n ?? Object.values(v.args ?? {}).join(" ");

/**
 * The things of an area, in lists by kind. A row is a thing where its source
 * says it is (ADR 0018 (ties)); its facts are columns, sorted by their values. Null
 * where no source gives things.
 *
 * ponytail: a fact sorts by its value as the source gives it, so speeds sort
 * by their number but "2.4 GHz, 5 GHz" as text. A fact of another kind of
 * value will need the source to say how it sorts.
 */
export function thingLists(sections, told = new Map()) {
  const by = new Map(THING_KINDS.map((k) => [k, []]));
  for (const s of sections) {
    for (const r of s.rows) {
      if (!r.thing || !by.has(r.thing.kind)) continue;
      const mine = told.get(keyOf(r.thing.kind, s.source, r.thing.id)) ?? null;
      // A title may be a message, such as a pool and its host or the last run.
      const called = r.title.name ?? (r.title.args ? Object.values(r.title.args).join(" · ") : t(r.title.key));
      const row = {
        kind: r.thing.kind,
        id: r.thing.id,
        // What the owner calls it, else what its source does, which it keeps.
        name: mine?.name || called,
        called,
        told: mine,
        source: s.source,
        by: s.by,
        state: mine?.state ?? UNWATCHED,
        tone: r.tone ?? null,
        icon: s.icon ?? null,
        value: r.value ?? null,
        detail: r.detail ?? null,
        up: r.thing.kind === "certificate" ? null : (r.value?.args?.ms ?? null),
        cpu: null,
        ram: null,
        disk: null,
        facts: r.thing.facts ?? [],
        ties: r.thing.ties ?? [],
        // Where a device joins and its ports, a segment's addresses, and a client's.
        is: r.thing.is ?? null,
        uplink: r.thing.uplink ?? null,
        ports: r.thing.ports ?? [],
        range: r.thing.range ?? null,
        ip: r.thing.address ?? null,
        kept: r.thing.kept === true,
        // The lookups of the resolvers tied to a client by its address, where the owner has them on.
        lookups: r.thing.lookups ?? [],
        // What Overlook's memory knows of a client, where it has one.
        seen: r.thing.seen ?? null,
        // What the memory keeps of it by the hour, such as a store's room.
        charts: r.thing.charts ?? [],
        row: r,
      };
      for (const m of r.meters ?? []) {
        const c = METER_COLUMN[m.label?.key?.split(".").pop()];
        if (c && m.total > 0) row[c] = m.used / m.total;
      }
      for (const f of row.facts) row[factColumn(f.label)] = sortValue(f.value);
      if (row.kind === "client") {
        row.person = mine?.person ?? null;
        // The Wi-Fi it joins through, which its source says with the access point.
        row.wifi = row.facts.map((f) => f.value.args?.wifi).find(Boolean) ?? null;
        // One here now was last seen after any that has gone.
        row.last = row.up !== null ? Number.POSITIVE_INFINITY : row.seen ? Date.parse(row.seen.last) : null;
      }
      by.get(row.kind).push(row);
    }
  }
  const lists = THING_KINDS.filter((k) => by.get(k).length).map((kind) => ({ kind, rows: by.get(kind) }));
  return lists.length ? lists : null;
}

const TEN_GIGABIT = 10_000;

/** The rows of one kind in an area's lists. */
const rowsOf = (lists, kind) => lists?.find((l) => l.kind === kind)?.rows ?? [];

/**
 * A device's ports as they sit on it, each with what is plugged in, as the
 * clients and the other devices say: a port is down where the check that
 * watches one of those is, which is when it should answer and doesn't. Null
 * for a device whose source lists none.
 */
function frontOf(lists, device) {
  if (!device.ports.length) return null;
  const mine = (kind) => rowsOf(lists, kind).filter((r) => r.source === device.source);
  const ports = device.ports.map((p) => {
    const on = [
      ...mine("device").filter((d) => d.uplink?.device === device.id && d.uplink.port === p.n),
      ...(p.id ? mine("client").filter((c) => c.ties.some((x) => x.kind === "port" && x.id === p.id)) : []),
    ];
    return {
      n: p.n,
      id: p.id ?? null,
      speed: p.speed ?? 0,
      poe: p.poe === true,
      on,
      down: on.some((r) => r.state === "down"),
    };
  });
  return { row: device, ports };
}

/** The front of every device that has ports. */
const frontsOf = (lists) =>
  rowsOf(lists, "device")
    .map((d) => frontOf(lists, d))
    .filter(Boolean);

/**
 * How the network hangs together: the devices, each under the one it joins
 * through, from those that join through none. Each says how many clients join
 * it by Wi-Fi and by cable; a client that a check watches, or that the owner
 * says is the same machine as a host or a guest, is drawn under it instead,
 * with its port if it has one. joined is false where no device says what it joins
 * through. Null where no source gives devices.
 */
function networkMap(lists, fronts) {
  const devices = rowsOf(lists, "device");
  if (!devices.length) return null;
  const within = (d) => devices.filter((x) => x.source === d.source && x.uplink?.device === d.id);
  const placed = new Set();
  const branch = (row, port = 0, speed = 0) => {
    placed.add(row);
    const ports = fronts.find((f) => f.row === row)?.ports ?? [];
    const speedAt = (n) => ports.find((p) => p.n === n)?.speed ?? 0;
    const below = within(row)
      .filter((d) => !placed.has(d))
      .sort((a, b) => (a.uplink.port || Number.POSITIVE_INFINITY) - (b.uplink.port || Number.POSITIVE_INFINITY));
    const wired = ports.flatMap((p) =>
      p.on.filter((r) => r.kind === "client").map((r) => ({ row: r, port: p.n, fast: p.speed >= TEN_GIGABIT })),
    );
    const wifi = rowsOf(lists, "client")
      .filter((c) => c.source === row.source && c.ties.some((x) => x.kind === "device" && x.id === row.id))
      .map((r) => ({ row: r, port: 0, fast: false }));
    const named = ({ row: r }) => r.told?.check || r.told?.same;
    return {
      row,
      port,
      fast: speed >= TEN_GIGABIT,
      wifi: wifi.filter((c) => !named(c)).length,
      cable: wired.filter((c) => !named(c)).length,
      children: [
        // One already drawn, where two say they join through each other, isn't drawn twice.
        ...below.flatMap((d) => (placed.has(d) ? [] : [branch(d, d.uplink.port ?? 0, speedAt(d.uplink.port))])),
        ...[...wired, ...wifi].filter(named).map((c) => ({ ...c, wifi: 0, cable: 0, children: [] })),
      ],
    };
  };
  const parent = (d) => devices.find((x) => x.source === d.source && x.id === d.uplink?.device);
  // The device at the top of each: climbed for as many steps as there are
  // devices, so that a ring of them ends on one of its own.
  const roots = [];
  for (const d of devices) {
    const top = devices.reduce((at) => parent(at) ?? at, d);
    if (!placed.has(top)) roots.push(branch(top));
  }
  return { roots, joined: devices.some(parent), sources: [...new Set(devices.map((d) => d.source))] };
}

/** The most addresses the address map draws: those of a /24. */
const MOST_ADDRESSES = 256;
const toNumber = (ip) => ip.split(".").reduce((n, part) => n * 256 + Number(part), 0);
const toAddress = (n) => [24, 16, 8, 0].map((bits) => Math.floor(n / 2 ** bits) % 256).join(".");

/**
 * Every address of a segment, in order: held by a client, kept for one or for
 * the gateway, held by a new client, in the range DHCP hands out, or free,
 * with the client that holds it. Null where its source says no range.
 *
 * ponytail: a segment wider than a /24 has no map, since 256 squares are what
 * one can be read by; page through its /24s once an owner has one.
 */
function addressesOf(lists, segment) {
  if (!segment.range) return null;
  const { net, own, from, to } = segment.range;
  const [first, bits] = net.split("/");
  const size = 2 ** (32 - bits);
  if (size > MOST_ADDRESSES) return null;
  const clients = new Map(
    rowsOf(lists, "client")
      .filter((c) => c.source === segment.source && c.ip)
      .map((c) => [c.ip, c]),
  );
  const cells = Array.from({ length: size }, (_, i) => {
    const n = toNumber(first) + i;
    const ip = toAddress(n);
    const row = clients.get(ip) ?? null;
    const inRange = !!from && !!to && n >= toNumber(from) && n <= toNumber(to);
    const held = row?.seen?.new ? "new" : row?.kept || ip === own ? "kept" : row && "held";
    const as = held ?? (inRange ? "range" : "free");
    return { ip, as, row };
  });
  return { net, cells };
}

/**
 * What a thing's close-up holds, from its area as page() says it: its row,
 * the things it is tied to, as its source says, and the things tied to it,
 * by kind. Null where no such thing is read, which an address can name.
 */
function tiedCloseup(area, kind, source, id) {
  const all = (area.lists ?? []).flatMap((l) => l.rows).filter((r) => r.source === source);
  const thing = all.find((r) => r.kind === kind && r.id === id);
  if (!thing) return null;
  const at = (k, i) => all.find((r) => r.kind === k && r.id === i);
  return {
    thing,
    memory: area.memory,
    front: kind === "device" ? frontOf(area.lists, thing) : null,
    addresses: kind === "segment" ? addressesOf(area.lists, thing) : null,
    ties: thing.ties.map((t) => ({ role: t.role, row: at(t.kind, t.id) })).filter((t) => t.row),
    // The resolvers its lookups came through, each a resolver this area lists.
    lookups: !area.lookups
      ? []
      : thing.lookups
          .map((l) => ({ ...l, resolver: area.resolvers?.rows.find((x) => x.source === l.source) }))
          .filter((l) => l.resolver),
    held: THING_KINDS.map((k) => ({
      kind: k,
      rows: all.filter((r) => r.kind === k && r.ties.some((t) => t.kind === kind && t.id === id)),
    })).filter((h) => h.rows.length),
  };
}

/**
 * What a host's close-up holds, from its area as page() says it: the host's
 * row, its charts (the lines of its own, one chart each) and the guests that
 * say they run on it. Null where no such host is read, which an address can name (ADR 0018 (ties)).
 *
 * ponytail: the host's lines are found by its name, so two sources' hosts of
 * one name share them; `same:` and the source in each series say which.
 */
export function hostCloseup(area, source, ref) {
  const rows = area.hosts?.rows ?? [];
  const host = rows.find((r) => r.source === source && r.ref === ref);
  if (!host) return null;
  return {
    host,
    guests: (area.guests?.rows ?? []).filter((g) => g.source === source && g.host === ref),
    charts: area.charts
      .filter((c) => c.measures && c.sources.some((x) => x.name === source))
      .map((c) => ({ ...c, series: c.series.filter((x) => x.label.name === host.name) }))
      .filter((c) => c.series.length),
  };
}

// The kinds of guest, which a list is filtered by.
export const WHATS = ["vm", "lxc", "docker"];

// The sections whose rows are guests: a Proxmox VE's VMs and LXC containers
// and a Docker engine's containers.
const GUEST_SECTIONS = new Set(["proxmox.guests", "docker.containers"]);

/**
 * The guests of every source that reads them, one list: what each is, the
 * host it runs on and the stack it was started with where its source says
 * (ADR 0024). Null where no source gives guests. Its ref is the identifier its
 * source gives it, a VMID or a container's name.
 */
export function guestList(sections, told = new Map()) {
  const rows = sections
    .filter((s) => GUEST_SECTIONS.has(s.title.key))
    .flatMap((s) =>
      s.rows.map((r) => {
        const mine = told.get(keyOf("guest", s.source, r.thing.id)) ?? null;
        return {
          name: r.title.args?.name ?? r.title.name ?? "",
          ref: r.thing.id,
          source: s.source,
          by: s.by,
          icon: s.icon ?? null,
          state: mine?.state ?? UNWATCHED,
          told: mine,
          tone: r.tone ?? null,
          what: r.thing.is,
          host: r.thing.host ?? null,
          stack: r.thing.stack ?? null,
          says: r.value ?? null,
          detail: r.detail ?? null,
          up: r.thing.uptime ?? null,
          row: r,
        };
      }),
    );
  return rows.length ? { rows } : null;
}

/** How many guests run, as their source reads them, which is not their state. */
const running = (guests) => guests.filter((g) => !NOT_WELL.has(g.tone)).length;

/**
 * The stacks the guests say they were started with, one for each name of
 * each source: how many of its guests are up, and the worst state of them.
 * Null where none is in one.
 */
export function stackList(guests) {
  const by = new Map();
  for (const g of guests?.rows ?? []) {
    if (!g.stack) continue;
    const id = `${g.source}/${g.stack}`;
    if (!by.has(id)) by.set(id, { name: g.stack, ref: g.stack, source: g.source, by: g.by, icon: g.icon, guests: [] });
    by.get(id).guests.push(g);
  }
  const rows = [...by.values()].map((s) => ({
    ...s,
    state: UNWATCHED,
    total: s.guests.length,
    running: running(s.guests),
  }));
  return rows.length ? { rows } : null;
}

/** What a guest's close-up holds: the guest, and its host and stack where they are listed, so that each is a link. */
export function guestCloseup(area, source, ref) {
  const guest = area.guests?.rows.find((g) => g.source === source && g.ref === ref);
  if (!guest) return null;
  return {
    guest,
    host: area.hosts?.rows.find((h) => h.source === source && h.ref === guest.host) ?? null,
    stack: area.stacks?.rows.find((s) => s.source === source && s.name === guest.stack) ?? null,
  };
}

/** What a stack's close-up holds: the stack, with its guests. */
export function stackCloseup(area, source, name) {
  const stack = area.stacks?.rows.find((s) => s.source === source && s.name === name);
  return stack ? { stack } : null;
}

/**
 * What an area's screen says where it has nothing to list, or null where it
 * has: whether something of the area is read all the same, or would be had
 * its source answered, and fills, which of the adapters would fill it, as a
 * test of one. list is the list the screen shows alone, as js/pages.js names
 * it, or undefined on the area's own, and listed whether that list has a row.
 */
export function nothingIn(m, area, list, listed) {
  const a = m.areas.find((x) => x.area === area);
  if (list === "map" ? a.map : list ? listed : a.shown) return null;
  return {
    some: a.shown || m.sources.some((s) => s.area === area),
    // A resolver fills its own list, and gives no devices to map.
    fills: (x) =>
      list === "resolvers"
        ? x.kind === "resolver"
        : (x.area === area && !(list === "map" && x.kind === "resolver")) || (area === "storage" && !!x.storage),
  };
}

// ── Resolvers and routes ─────────────────────────────────────────────────

// The sections whose rows a list holds, so that the area's page doesn't draw
// them twice: the hosts, and a resolver's own rows.
const LISTED = new Set(["section.hosts", "resolver.section"]);
// A proxy's sections of routes, and the rows of Traefik's routing section that
// are one of its routers in trouble.
const ROUTE_SECTIONS = new Set(["npm.domains", "npm.streams"]);
const ROUTER_ROWS = new Set(["traefik.router_disabled", "traefik.router_warning"]);

/** Whether a row of a section is a route, which the routes list holds and the section doesn't. */
const isRoute = (s, r) =>
  ROUTER_ROWS.has(r.value?.key) || (ROUTE_SECTIONS.has(s.title.key) && r.title.key !== "version");

/**
 * The resolvers of an area, as the rows of a list: each source of the kind
 * resolver, with its blocking, its lookups and the share it blocked as its
 * own section says them. One that didn't answer is unknown, with what it
 * said; one with a notice in its rows, such as blocking off, is failing.
 * Null where there is none.
 */
export function resolverList(sources, sections) {
  const rows = sources
    .filter((s) => s.kind === "resolver")
    .map((s) => {
      const own = sections.filter((x) => x.source === s.name);
      const mine = own.find((x) => x.title.key === "resolver.section")?.rows ?? [];
      const find = (key) => mine.find((r) => r.title.key === key);
      const noticed = mine.some((r) => r.tone === "red" || r.tone === "orange");
      return {
        name: s.name,
        source: s.name,
        product: productOf(s.adapter),
        state: UNWATCHED,
        tone: noticed ? "orange" : null,
        icon: s.icon ?? null,
        detail: s.answered ? null : { name: s.error ?? "" },
        silent: !s.answered,
        blocking: find("resolver.blocking")?.value ?? null,
        lookups: find("resolver.lookups")?.value?.args?.n ?? null,
        blocked: find("resolver.blocked")?.value?.args?.n ?? null,
        facts: mine,
        busiest: own.filter((x) => x.title.key.startsWith("resolver.top_")),
        row: mine,
      };
    });
  return rows.length ? { rows } : null;
}

/**
 * The routes of an area, as the rows of a list: every name Nginx Proxy
 * Manager answers to and every stream it forwards, and each of Traefik's
 * routers it holds in trouble. A route says where it sends traffic only
 * where its source does, which Traefik's API doesn't for a router. Null
 * where there is none.
 */
export function routeList(sections) {
  const rows = sections.flatMap((s) =>
    s.rows
      .filter((r) => isRoute(s, r))
      .map((r) => ({
        // A stream is named by its port.
        name: r.title.name ?? String(r.title.args?.port ?? ""),
        title: r.title,
        source: s.source,
        by: s.by,
        state: UNWATCHED,
        tone: r.tone ?? null,
        icon: s.icon ?? null,
        detail: r.detail ?? null,
        kind: r.value ?? null,
        to: r.to?.name ?? null,
        row: r,
      })),
  );
  return rows.length ? { rows } : null;
}

/** What a close-up of a resolver or a route holds, as a host's does: the row, and what its source says of it. */
function rowCloseup(area, kind, source, name) {
  const row = area[`${kind}s`]?.rows.find((r) => r.source === source && r.name === name);
  if (!row) return null;
  return {
    [kind]: row,
    facts: row.facts ?? [],
    busiest: row.busiest ?? [],
    // The clients that look up through a resolver, by the address each holds, where lookups are on.
    clients:
      kind === "resolver" && area.lookups
        ? (area.lists ?? [])
            .flatMap((l) => l.rows)
            .flatMap((r) => r.lookups.filter((l) => l.source === source).map((l) => ({ ...l, client: r })))
        : [],
    // A chart as its source gave it, which is its own whole.
    charts:
      kind === "resolver"
        ? area.own
            .filter((c) => c.source === source)
            .map((c) => ({ ...c, sources: [{ name: source, hours: c.series[0].hours }] }))
        : [],
    guests: [],
  };
}

/**
 * The apps as rows of the Apps area's list, each with the state of its check
 * and how fast it answered, so that the same narrowing sorts and filters
 * them. Null where the config has no app.
 */
function appList(apps, checks) {
  const rows = apps.map((link) => {
    const row = linked(link, checks);
    return {
      name: link.name,
      state: row.state,
      source: "app",
      ms: row.check?.failing ? null : (row.check?.most ?? null),
      row,
    };
  });
  return rows.length ? { rows } : null;
}

/** What an app's close-up holds: its row. Null where no such app is listed; an app is its own source, as a resolver is. */
function appCloseup(area, _source, name) {
  const app = area.apps?.rows.find((r) => r.name === name);
  return app ? { app } : null;
}

const CLOSEUPS = {
  app: appCloseup,
  host: hostCloseup,
  guest: guestCloseup,
  stack: stackCloseup,
  resolver: rowCloseup,
  route: rowCloseup,
};

/**
 * What the close-up of a thing of any kind holds, from its area as page()
 * says it, or null where no such thing is read, which an address can name
 * (ADR 0018 (ties)). name is what the kind is addressed by: a host's, a resolver's
 * or a route's name, a guest's ref, a stack's name or a thing's id.
 */
export function thingCloseup(area, kind, source, name) {
  if (THING_KINDS.includes(kind)) return tiedCloseup(area, kind, source, name);
  const open = CLOSEUPS[kind];
  return open === rowCloseup ? open(area, kind, source, name) : (open?.(area, source, name) ?? null);
}

/**
 * A thing's address, which is where its close-up is: its kind, its source
 * and its name or id, as the plan writes them (docs/screens/README.md). A
 * resolver is its own source, so it says its product, the adapter's name that
 * reads it, and then its own name; an app is its own source and says its
 * name once. An id keeps its colons, as a MAC address has.
 */
export const thingAddress = (kind, source, name, product = "") =>
  kind === "app"
    ? `#app/${encodeURIComponent(name)}`
    : kind === "resolver"
      ? `#resolver/${encodeURIComponent(product)}/${encodeURIComponent(name)}`
      : kind === "person"
        ? `#person/${encodeURIComponent(name)}`
        : `#${kind}/${encodeURIComponent(source)}/${
            THING_KINDS.includes(kind) ? encodeURIComponent(name).replaceAll("%3A", ":") : encodeURIComponent(name)
          }`;

/** How many things a close-up's trail names. */
const TRAIL = 5;

/**
 * The trail of the close-up at an address, as { name, href }s, from the one
 * kept, { to, items }: what the owner came through by links. Going back to one
 * of them cuts it there, and a thing opened any other way starts with none.
 */
export function cutTrail(kept, hash) {
  if (!Array.isArray(kept?.items)) return [];
  if (kept.to === hash) return kept.items;
  const at = kept.items.findIndex((x) => x.href.endsWith(hash));
  return at < 0 ? [] : kept.items.slice(0, at);
}

/** The trail to keep as a link in the close-up of from, { name, href }, leads to another's. */
export const followTrail = (items, from, to) => ({ to, items: [...items, from].slice(-TRAIL) });

/**
 * An adapter's product, as its address says it: the name the setup page gives
 * it, in English whatever the viewer reads, since an address is the same for
 * everyone. An adapter with no name there says its key.
 */
export const productOf = (adapter) => english(`setup.adapter.${adapter}`).replace(/^setup\.adapter\./, "");

/**
 * The thing an address names, an app or a resolver being its own source,
 * { kind, source, name }, or null. A problem's can also say at, when it began.
 */
export function parseThing(hash) {
  const m =
    /^#(?:(person)\/([^/]+)|(app)\/([^/]+)|(resolver)\/([^/]+)\/([^/]+)|(host|guest|stack|route|client|device|port|wifi|segment|store|backup|backuprun|folder|certificate)\/([^/]+)\/([^/]+))$/.exec(
      hash,
    );
  try {
    const judged = /^#(check|problem)\/([^/]+)\/([^/]+?)(?:\/([^/]+))?$/.exec(hash);
    if (judged) {
      const { at } = parseTimeline(`?at=${judged[4] ?? ""}`);
      return {
        kind: judged[1],
        source: decodeURIComponent(judged[2]),
        name: decodeURIComponent(judged[3]),
        ...(at && { at }),
      };
    }
    if (!m) return null;
    // A person is the config's or the memory's, with no source.
    if (m[1]) return { kind: "person", source: "", name: decodeURIComponent(m[2]) };
    if (m[3]) return { kind: "app", source: decodeURIComponent(m[4]), name: decodeURIComponent(m[4]) };
    // The product only says which resolver is meant to whoever reads the address.
    if (m[5]) return { kind: "resolver", source: decodeURIComponent(m[7]), name: decodeURIComponent(m[7]) };
    return { kind: m[8], source: decodeURIComponent(m[9]), name: decodeURIComponent(m[10]) };
  } catch {
    return null;
  }
}

/**
 * What the owner says of things (ADR 0028), as the page draws it, from what
 * the snapshot carries and the rows the areas list:
 *
 * - things: every host, guest and thing of a list, as { kind, source, id,
 *   name, state }, to choose from and to link;
 * - people: each person, with the clients and other things that belong to
 *   them, and where the person is kept (config or memory);
 * - suggestions: the pairs Overlook only suggests, as { a, b, why } of
 *   things, never drawn as ties until the owner says;
 * - made: the ties the owner made or the config gave, by kind (watched,
 *   same, person), each with where it is kept.
 *
 * A fact about a thing no source gives now is left out of each, since there
 * is nothing to show or open.
 */
function owned(snap, areas) {
  const things = new Map();
  for (const a of areas) {
    for (const r of a.hosts?.rows ?? []) things.set(keyOf("host", r.source, r.ref), pick("host", r.source, r.ref, r));
    for (const r of a.guests?.rows ?? [])
      things.set(keyOf("guest", r.source, r.ref), pick("guest", r.source, r.ref, r));
    for (const r of (a.lists ?? []).flatMap((l) => l.rows))
      things.set(keyOf(r.kind, r.source, r.id), pick(r.kind, r.source, r.id, r));
  }
  const told = snap.told ?? [];
  const people = (snap.people ?? []).map((p) => ({
    ...p,
    clients: told
      .filter((x) => x.person === p.name)
      .map((x) => things.get(x.thing))
      .filter(Boolean),
  }));
  const suggestions = (snap.suggestions ?? [])
    .map((s) => ({ ...s, a: things.get(s.a), b: things.get(s.b) }))
    .filter((s) => s.a && s.b);
  const made = told.flatMap((x) => {
    const thing = things.get(x.thing);
    const ties = [
      ["watched", x.check, null],
      ["same", x.same, things.get(x.same)],
      ["person", x.person, null],
    ];
    return thing
      ? ties
          .filter(([, v]) => v)
          .map(([kind, other, to]) => ({ kind, thing, other, to, from: x.from[kind === "watched" ? "check" : kind] }))
      : [];
  });
  return { things: [...things.values()], people, suggestions, made };
}

/** A thing as the owner's facts see it. */
const pick = (kind, source, id, r) => ({
  kind,
  source,
  id,
  name: r.name,
  state: r.state,
  told: r.told,
  // Only a client comes and goes: whether it is online now.
  ...(kind === "client" && { here: r.up !== null }),
});

// ── What needs the owner ─────────────────────────────────────────────────

/**
 * The overview's Needs you: the problems, then the checks failing that aren't
 * yet problems, each with the oldest first and one whose start its engine
 * doesn't remember last. Each is its check, the address of its close-up,
 * where the Timeline shows its start, null past the week it holds, and how
 * many things what it watches holds up. Null with no check, since nothing
 * then says what is wrong.
 */
function needs(checks, areas, things, links, now) {
  if (!checks.length) return null;
  // A close-up's address only knows the minute. Two stretches of the same
  // check can begin in it, so keep the full start for a snooze.
  const stretch = (c) => {
    if (!c.problem || !c.source || !c.key || !(+c.since > 0 && +c.since <= now)) return null;
    if (checks.some((o) => o !== c && o.source === c.source && o.key === c.key)) return null;
    return JSON.stringify([c.source, c.key, c.demoSince ?? +c.since]);
  };
  const rows = (some) =>
    some
      .toSorted((a, b) => (a.since ?? Number.POSITIVE_INFINITY) - (b.since ?? Number.POSITIVE_INFINITY) || 0)
      .map((c) => ({
        check: c,
        href: trouble(c),
        stretch: stretch(c),
        around: c.since && now - c.since < 7 * DAY ? `timeline${timelineQuery({ at: +c.since })}` : null,
        holds: heldUp(watchedBy(c, things, links), areas),
      }));
  return {
    problems: rows(checks.filter((c) => c.problem)),
    failing: rows(checks.filter((c) => c.state === "failing" && !c.problem)),
  };
}

/**
 * What this browser snoozed on the overview, until the chosen time. Keep only stretches
 * still going, even across a reload that missed a pass and another failure.
 * A broken or implausible record leaves the problem in its usual place.
 */
export function snoozes(needs, text, now, change) {
  let saved;
  try {
    saved = JSON.parse(text || "{}");
  } catch {
    saved = {};
  }
  const live = {};
  for (const { stretch } of needs?.problems ?? []) {
    if (!stretch) continue;
    const until = change?.stretch === stretch ? change.until : saved?.[stretch];
    if (Number.isSafeInteger(until) && now < until && new Date(until).getFullYear() <= 9999) live[stretch] = until;
  }
  return live;
}

/** The local minute a date and time field takes, without a UTC offset. */
export function localMinute(at) {
  const d = new Date(at);
  return new Date(at - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
}

/** A clock change can skip a minute. Refuse it instead of silently choosing another. */
export function snoozeUntil(value, now) {
  const at = Date.parse(value);
  return at > now && localMinute(at) === value ? at : null;
}

/**
 * Whether a check is the one the owner says watches a thing, in the check
 * engine the snapshot found it in: by its name alone or, as the page and the
 * config may write it, after its check engine's, such as Gatus/Films.
 */
export const watches = (c, told) => told?.engine === c.source && [c.name, `${c.source}/${c.name}`].includes(told.check);

/** What a check watches, as the config and the owner say: the things, then the apps and tools. */
const watchedBy = (c, things, links) => [
  ...things.filter(({ told }) => watches(c, told)),
  ...links
    .filter((l) => l.check === c)
    .map(({ link, state }) => ({ kind: "app", source: link.name, id: link.name, name: link.name, state })),
];

/** What a thing holds up, as its close-up's ties say, or nothing where no area has it. */
const reachOfThing = (areas, { kind, source, id }) => {
  const open = areas.map((a) => thingCloseup(a, kind, source, id)).find(Boolean);
  return open ? reachOf(open) : [];
};

/** How many things rely on the ones given, as their close-ups' ties say. */
const heldUp = (watched, areas) => watched.flatMap((x) => reachOfThing(areas, x)).reduce((sum, r) => sum + r.n, 0);

/**
 * The thing a check's controls act on: the one thing it watches, or null
 * where it watches several or none, since a control on a problem must never
 * leave the owner guessing which thing it touches. Apps have no controls.
 */
function actsOn(watched, areas) {
  const things = watched.filter((x) => x.kind !== "app");
  if (things.length !== 1) return null;
  const { kind, source, id, name } = things[0];
  return { kind, source, id, name, reach: reachOfThing(areas, things[0]) };
}

/** Whether the owner can take a declared control: granted, behind a key that can write. */
export const usable = (d) => d.granted && d.write;

/**
 * The controls a source declares, from /settings.json, for one kind of thing
 * where kind is given, and how many of them the owner can take.
 */
export function grants(controls, source, kind) {
  const own = controls.filter((d) => d.source === source && (!kind || d.kind === kind));
  return { declared: own.length, granted: own.filter(usable).length, write: own.some((d) => d.write) };
}

/**
 * The quiet line a problem's close-up says where the thing its controls would
 * act on has controls the owner can't take yet: its source declares some for
 * its kind, and none of those can be taken, for want of a password, of a key
 * that can do more than read, or of a grant. settings is what /settings.json
 * says, or null before it is read. It never says a control would end the
 * problem; it can't know that.
 */
function gapOf(acts, settings) {
  if (!acts || !settings) return null;
  const own = grants(settings.controls, acts.source, acts.kind);
  if (!own.declared || own.granted) return null;
  const args = { source: acts.source, name: acts.name };
  if (!settings.password) return { key: "closeup.gap_password", args };
  return { key: own.write ? "closeup.gap_controls" : "closeup.gap_key", args };
}

/**
 * The address of a check's close-up or, with the moment a problem of it
 * began, of that problem's, as the plan writes them (docs/screens/checks.md).
 * Null for a moment is a problem whose start nothing remembers.
 */
export const checkAddress = (c, from) =>
  `#${from === undefined ? "check" : "problem"}/${encodeURIComponent(c.source)}/${encodeURIComponent(c.key)}${from ? `/${minute(+from)}` : ""}`;

/** The address of the close-up that says most of a check now: its problem's while it is one, else its own. */
const trouble = (c) => checkAddress(c, c.problem ? c.since : undefined);

/**
 * What the close-up of a check or of a problem holds, from what page() says
 * and the address: the check; the problem's stretch, the one the address's
 * moment began, or with none the one going on or the last, and null for the
 * check itself; what the check watches; what else began within ten minutes of
 * the stretch, oldest first, never which caused which (ADR 0018 (ties)), or
 * null past the week the Timeline holds; and the check's other problems,
 * newest first. A problem's also has the line that leads to Gaps, from what
 * /settings.json says, settings, where it applies. Null where no such check
 * is read.
 */
export function checkCloseup(m, want, settings = null) {
  if (want?.kind !== "check" && want?.kind !== "problem") return null;
  const check = m.checks.find((c) => c.source === want.source && c.key === want.name);
  if (!check) return null;
  const stretch =
    want.kind === "check"
      ? null
      : ((want.at
          ? check.outages.find((o) => minute(+o.from) === minute(+want.at))
          : (check.outages.find((o) => !o.to) ?? check.outages.at(-1))) ?? null);
  const near =
    stretch && m.now - stretch.from < 7 * DAY
      ? m.timeline.items
          .filter((i) => Math.abs(i.at - stretch.from) <= AROUND && i.at !== stretch.from && i.mark.state !== "up")
          .toReversed()
      : null;
  const watched = watchedBy(check, m.things, [...m.apps.links, ...m.tools]);
  const acts = actsOn(watched, m.areas);
  return {
    check,
    stretch,
    address: checkAddress(check, stretch?.from),
    read: m.read,
    watches: watched,
    acts,
    gap: want.kind === "problem" ? gapOf(acts, settings) : null,
    near,
    past: check.outages.filter((o) => o !== stretch).toReversed(),
  };
}

/**
 * Every check as a row of the checks list: the address of its close-up, its
 * results as the share that passed, to sort by, and no area as null. Null
 * where there are no checks.
 */
export function checkList(checks) {
  const rows = checks.map((c) => ({
    name: c.name,
    href: trouble(c),
    state: c.state,
    source: c.source,
    area: c.area ?? null,
    ms: c.failing ? null : c.most,
    recent: c.recent.length ? c.recent.filter((r) => r.ok).length / c.recent.length : null,
    row: c,
  }));
  return rows.length ? { rows } : null;
}

/**
 * The apps and tools nothing watches, as rows of a list, the kind in the
 * source's place, so that the same narrowing sorts and filters them. Their
 * state is unknown, which is what unwatched means. Null where all are watched.
 */
function unwatched(apps, tools) {
  const rows = [...apps.map((l) => ["app", l]), ...tools.map((l) => ["tool", l])]
    .filter(([, l]) => !l.check)
    .map(([kind, l]) => ({ name: l.link.name, state: "unknown", source: kind, row: l.link }));
  return rows.length ? { rows } : null;
}

/**
 * The findings as rows of a list, each in the state it answers with: up
 * while its address answers 200, a notice while it answers 503, and unknown
 * where it can't say, such as with no memory. The address is its name.
 */
function findingList(findings) {
  const rows = findings.map((f) => ({
    name: f.address,
    state: f.unavailable ? "unknown" : f.fails ? "notice" : "up",
    source: f.kind,
    row: f,
  }));
  return rows.length ? { rows } : null;
}

const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// What a list's chips narrow it by, each a row's own value under its name.
const FACETS = ["state", "source", "area", "what", "segment", "wifi"];

/**
 * A list's rows narrowed by its view, { q, sort, desc, view } and a value of
 * any of FACETS, and sorted: by state, worst first, then name, unless a
 * column is chosen. A row with no reading in a column is last whichever way
 * it sorts.
 */
export function narrow(rows, look = {}, views = []) {
  const { q = "", view, sort = "state", desc = false } = look;
  const want = plain(q.trim());
  const fixed = views.find((v) => v.id === view);
  const kept = rows.filter(
    (r) => (!fixed || fixed.is(r)) && FACETS.every((f) => !look[f] || r[f] === look[f]) && plain(r.name).includes(want),
  );
  const rank = (r) => (sort === "state" ? STATES.indexOf(r.state) : r[sort]);
  const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });
  return kept.sort((a, b) => {
    const [x, y] = [rank(a), rank(b)];
    if (x === null || y === null) return x === y ? byName(a, b) : x === null ? 1 : -1;
    const order = typeof x === "string" ? x.localeCompare(y, undefined, { numeric: true }) : x - y;
    return (desc ? -order : order) || byName(a, b);
  });
}

/** The view a click on a column's head makes: sorted by it, or the same reversed. */
export function nextSort({ sort, desc: was, all, ...keep }, column) {
  const desc = sort === column ? !was : HIGHEST_FIRST.has(column);
  return { ...keep, sort: column, ...(desc ? { desc } : {}) };
}

/**
 * A view as the address's query, "" where it is the list as it opens. A
 * page with several lists gives each its own prefix, as "routes.".
 */
export function viewQuery(view, prefix = "") {
  const p = new URLSearchParams();
  for (const k of ["view", "q", ...FACETS, "sort"]) if (view[k]) p.set(`${prefix}${k}`, view[k]);
  if (view.desc) p.set(`${prefix}desc`, "1");
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** The view an address's query says under a prefix, leaving out what it has wrong. */
export function parseView(query, prefix = "") {
  const p = new URLSearchParams(query);
  const get = (k) => p.get(`${prefix}${k}`);
  const view = {};
  if (get("q")) view.q = get("q");
  if (STATES.includes(get("state"))) view.state = get("state");
  if (get("source")) view.source = get("source");
  if (AREAS.includes(get("area"))) view.area = get("area");
  if (WHATS.includes(get("what"))) view.what = get("what");
  for (const k of ["segment", "wifi"]) if (get(k)) view[k] = get(k);
  if (/^[a-z_]+$/.test(get("view") ?? "")) view.view = get("view");
  if (SORTS.includes(get("sort"))) {
    view.sort = get("sort");
    if (get("desc")) view.desc = true;
  }
  return view;
}

// ── Saved views ──────────────────────────────────────────────────────────
// The fixed ways of looking at a list, the same for every homelab and never
// made by the owner. Each is a test of a row, shown as a choice above the
// list and kept in the address as view=<id>. The plan's other views wait for
// what they need: Update waiting and No backup in 24 h for what a guest's
// source says of images and backups, Templates for a source that lists them
// (Proxmox VE's guests leave templates out), and the rest of Clients' for
// what the memory doesn't yet say of a client who has gone, or for a
// client's signal and traffic. A view that needs what a row may lack is
// drawn only where a row has it.

// What a guest's source says when it is not running.
const NOT_RUNNING = new Set(["proxmox.stopped", "docker.exited", "docker.dead", "docker.created", "docker.paused"]);
const saysAs = (key) => (g) => g.says?.key === key;

export const VIEWS = {
  guest: [
    { id: "not_running", words: "views.not_running", is: (g) => NOT_RUNNING.has(g.says?.key) },
    { id: "unhealthy", words: "views.unhealthy", is: saysAs("docker.unhealthy") },
    { id: "restarting", words: "views.restarting", is: saysAs("docker.restarting") },
  ],
  // A client with no name from its source is shown by its address, which
  // is all a client's detail adds (UniFi's adapter).
  client: [
    // First seen within the week and not known (Seen.New, which Go decides).
    { id: "new", words: "views.new", icon: "new", needs: "seen", is: (r) => r.seen?.new === true },
    { id: "unknown", words: "views.unknown", is: (r) => !r.detail },
  ],
  // ponytail: "within 30 days" is its source's own warning, which is 30 days
  // for both proxies Overlook reads; a source that warns sooner or later will
  // need the certificate to say how many days it is within.
  certificate: [{ id: "soon", words: "views.soon", is: (r) => r.tone === "orange" || r.tone === "red" }],
};

// ── The timeline ─────────────────────────────────────────────────────────

const RANGES = { "24h": DAY, "7d": 7 * DAY };
const KINDS = ["problem", "event"];

/** How long around a moment the timeline looks, each side of it. */
export const AROUND = 10 * 60e3;

/**
 * What the sources remember of the last week, newest first: each stretch a
 * check was down, as its start and its end, each with the address of that
 * problem's close-up, and each event, with its area and source; and the
 * lanes along the last day and the last week. The controls asked for are
 * events too, from the record in Overlook's memory (ADR 0022). No update
 * waiting is here, since it is a chore, not a thing the homelab did.
 */
function timeline(snap, checks, areas, now) {
  const weekAgo = now - 7 * DAY;
  const items = [];
  for (const c of checks) {
    for (const o of c.outages) {
      const base = { kind: "problem", area: c.area, source: c.source, by: c.by, href: checkAddress(c, o.from) };
      if (o.from >= weekAgo) {
        items.push({
          ...base,
          at: o.from,
          mark: { state: "down" },
          text: { key: "events.down", args: { name: c.name } },
        });
      }
      if (o.to && o.to >= weekAgo) {
        items.push({
          ...base,
          at: o.to,
          mark: { state: "up" },
          text: { key: "events.back", args: { name: c.name, ms: o.to - o.from } },
        });
      }
    }
  }
  for (const e of snap.events) {
    const at = new Date(e.at);
    if (at >= weekAgo) {
      items.push({
        kind: e.control ? "control" : "event",
        at,
        area: e.area,
        source: e.source,
        by: e.by,
        who: e.who,
        mark: { icon: e.icon, tone: eventTone(e) },
        text: e.text,
      });
    }
  }
  items.sort((a, b) => b.at - a.at);
  return {
    items,
    lanes: Object.fromEntries(
      [
        ["24h", true],
        ["7d", false],
      ].map(([range, hourly]) => [
        range,
        {
          areas: lanesOf(areaLanes(areas), snap.events, now, hourly),
          checks: lanesOf(checkLanes(checks), snap.events, now, hourly),
        },
      ]),
    ),
  };
}

/**
 * What a thing holds up, from its close-up's ties: the things tied to it the
 * other way, as [{kind, n, state}], the state being the worst of theirs
 * (docs/screens/controls.md, What it will touch). A
 * host holds up its guests and a stack its guests; any other thing the things
 * its close-up says are held. It is empty where the ties say nothing, which a
 * control's confirmation then says, rather than guess.
 */
export function reachOf(c) {
  // A guest's close-up holds its host and stack, which it runs on, not holds up.
  if (c.guest) return [];
  const held = c.host
    ? [{ kind: "guest", rows: c.guests ?? [] }]
    : c.stack
      ? [{ kind: "guest", rows: c.stack.guests ?? [] }]
      : (c.held ?? []);
  return held
    .filter((x) => x.rows.length)
    .map(({ kind, rows }) => ({
      kind,
      n: rows.length,
      state: STATES.find((s) => rows.some((r) => r.state === s)) ?? "unknown",
    }));
}

/**
 * The facts whose values a machine wrote, drawn in code. UniFi's own words are
 * kept, as the source names them; a VLAN is a plain number.
 */
export const MACHINE_FACTS = new Set(["unifi.fact.address", "unifi.fact.subnet"]);

/**
 * What a peek, a menu and the palette say of a thing without its close-up
 * open: want is { kind, source, name } as parseThing() gives it, and m what
 * page() says. Null where no such thing is read. c is what its close-up holds,
 * since and by when and by which check engine its trouble began, url the page
 * its source or its app has for it, and facts what the peek draws, [label,
 * value], each a text of the snapshot or one of ours, a value a machine wrote
 * marked as code. What it is tied to comes first, then what its source says.
 */
export function aboutThing(m, want) {
  if (want.kind === "check" || want.kind === "problem") return aboutCheck(m, want);
  const c = m.areas.map((a) => thingCloseup(a, want.kind, want.source, want.name)).find(Boolean);
  if (!c) return null;
  const row = c.thing ?? c[want.kind];
  const check = want.kind === "app" ? row.row.check : m.checks.find((x) => watches(x, row.told));
  const facts = [];
  const add = (label, value, code = false) => value && facts.push([label, value, code]);
  if (want.kind === "guest") add({ key: "col.host" }, (c.host?.name ?? row.host) && { name: c.host?.name ?? row.host });
  for (const x of c.ties ?? []) add(x.role, { name: x.row.name });
  if (want.kind === "app") {
    add(
      { key: "col.response" },
      row.ms !== null && (row.ms < 1 ? { key: "ms.under" } : { key: "ms", args: { n: Math.round(row.ms) } }),
    );
    add({ key: "col.address" }, { name: row.row.link.url.replace(/^https?:\/\/|\/$/g, "") }, true);
    add({ key: "col.check" }, row.row.check && { name: row.row.check.name });
  }
  if (want.kind === "stack")
    add({ key: "col.running" }, { key: "stack.running", args: { running: row.running, n: row.total } });
  if (want.kind === "route") add({ key: "col.sends_to" }, row.to && { name: row.to }, true);
  if (want.kind === "resolver") for (const r of c.facts) add(r.title, r.value);
  else if (c.thing) for (const f of row.facts) add(f.label, f.value, MACHINE_FACTS.has(f.label.key));
  if (want.kind === "guest") add({ key: "col.says" }, row.says);
  if (row.up > 0) add({ key: "col.up" }, { name: span(row.up) });
  if (want.kind !== "app" && want.kind !== "resolver") add({ key: "col.source" }, { name: row.source });
  return {
    ...want,
    name: row.name,
    ref: want.name,
    state: row.state,
    c,
    facts,
    since: check?.failing && check.since ? check.since : null,
    by: check?.failing ? check.source : "",
    url: want.kind === "app" ? row.row.link.url : (m.tools.find((x) => x.link.name === row.source)?.link.url ?? null),
  };
}

/** The same of a check or a problem of it, whose own trouble it is, and whose page is its check engine's. */
function aboutCheck(m, want) {
  const c = checkCloseup(m, want);
  if (!c) return null;
  const { check, stretch } = c;
  const going = check.failing && check.since && !stretch?.to;
  return {
    ...want,
    name: check.name,
    ref: want.name,
    state: check.state,
    c,
    facts: [
      ...(check.area ? [[{ key: "col.area" }, { key: `area.${check.area}` }, false]] : []),
      [{ key: "col.source" }, { name: check.source }, false],
    ],
    since: going ? check.since : null,
    by: going ? check.source : "",
    url: check.url || null,
    // What its menu's controls act on, said as a thing's own is.
    acts: c.acts && { ...c.acts, ref: c.acts.id },
  };
}

/**
 * The timeline's items within the view's range, a week unless it says a day,
 * and its kind, area and source, and holding its words in what they say, the
 * name they are about or the source. Newest first.
 */
export function narrowTimeline(items, { range = "7d", kind, area, source, q = "" } = {}, now) {
  const want = plain(q.trim());
  return items.filter(
    (i) =>
      i.at >= now - RANGES[range] &&
      (!kind || i.kind === kind) &&
      (!area || i.area === area) &&
      (!source || i.source === source) &&
      plain(`${i.text.args?.name ?? ""} ${i.source} ${i.text.key}`).includes(want),
  );
}

// A moment in the address is the owner's own time to the minute, as the plan
// writes it, 2026-12-08T13:31, with no zone (ADR 0012).
const MOMENT = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/;
const two = (n) => String(n).padStart(2, "0");
const minute = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;
};

/** The view as the address's query, "" where it is as it opens. */
export function timelineQuery({ range, lanes, kind, area, source, q, at }) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ range, lanes, kind, area, source, q, at: at && minute(at) }))
    if (v) p.set(k, v);
  // A colon is fine in a query, and reads as the plan writes the moment.
  const s = p.toString().replaceAll("%3A", ":");
  return s ? `?${s}` : "";
}

/** The view an address's query says, leaving out what it has wrong. */
export function parseTimeline(query) {
  const p = new URLSearchParams(query);
  const view = {};
  if (p.get("range") in RANGES) view.range = p.get("range");
  if (p.get("lanes") === "checks") view.lanes = "checks";
  if (KINDS.includes(p.get("kind"))) view.kind = p.get("kind");
  if (AREAS.includes(p.get("area"))) view.area = p.get("area");
  if (p.get("source")) view.source = p.get("source");
  if (p.get("q")) view.q = p.get("q");
  const m = MOMENT.exec(p.get("at") ?? "");
  const at = m && new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]);
  // A date the calendar hasn't, such as 31 February, is no moment.
  if (at && minute(at) === p.get("at")) view.at = +at;
  return view;
}

// ── Since the browser last looked, and the apps it pinned ────────────────
// Both are kept by the browser and by nothing else (D10 of
// docs/screens/decisions.md): nothing here leaves it.

/** How long away makes a visit a new one; within it, a reload counts from the same moment. */
export const AWAY = 30 * 60e3;

/**
 * What a browser that last looked as kept says at now: the moment to count
 * what changed from, or null where there was no earlier visit, and what to
 * keep in its place.
 */
export function visit(kept, now) {
  const from = !kept ? null : now - kept.seen > AWAY ? kept.seen : kept.from;
  return { from, kept: { from, seen: now } };
}

/** What a browser kept of its looks, as text: its two moments, or null. */
export function readLooked(text) {
  try {
    const k = JSON.parse(text);
    const moment = (n) => Number.isFinite(n);
    return k && moment(k.seen) && (k.from === null || moment(k.from)) ? { from: k.from, seen: k.seen } : null;
  } catch {
    return null;
  }
}

/** How many lines of what changed the overview shows. */
export const SINCE = 6;

/**
 * What the timeline's items (newest first) say happened after from, the
 * first SINCE of them and how many more; null with no earlier look.
 * ponytail: a week away still lists newest first; most important first
 * (problems, then new clients) when the page has clients to tell.
 */
export function since(items, from) {
  if (from === null) return null;
  const later = items.filter((i) => i.at > from);
  return { items: later.slice(0, SINCE), more: Math.max(0, later.length - SINCE) };
}

/** Where this browser keeps the apps it pinned. */
export const PINNED = "overlook.pinned";

/** How many apps the overview pins. */
export const PINS = 8;

/** The apps a browser pinned, as text: their names, once each, or none. */
export function readPins(text) {
  try {
    const names = JSON.parse(text);
    return Array.isArray(names) ? [...new Set(names.filter((n) => typeof n === "string"))] : [];
  } catch {
    return [];
  }
}

/** The pins with the app named pinned, or unpinned if it was; the ninth is not pinned. */
export const togglePin = (pins, name) =>
  pins.includes(name) ? pins.filter((n) => n !== name) : pins.length < PINS ? [...pins, name] : pins;

// ── Search ───────────────────────────────────────────────────────────────

/** The kinds a word and a colon narrows ⌘K to, such as client: or host:. */
export const SEARCH_KINDS = ["app", "host", "guest", "stack", "resolver", "route", ...THING_KINDS];

/** The words of a message, as written: a name, or the values it carries that are text. */
const saidPlain = (m) =>
  !m
    ? ""
    : (m.name ??
      Object.values(m.args ?? {})
        .filter((v) => typeof v === "string")
        .join(" "));

/**
 * Every thing a page's areas read, each with what it holds (own: its id, its
 * source and its facts) and what it names (names: where a route sends, who a
 * resolver answers), so that an address typed finds the thing that holds it
 * and what names it (docs/screens/overview.md, Search). ref is what its
 * address is made of, as thingAddress() has it.
 */
export function everyThing(areas) {
  const out = [];
  const add = (kind, r, ref, own, names = []) =>
    out.push({
      kind,
      source: kind === "app" ? r.name : r.source,
      ref,
      name: r.name,
      product: r.product ?? "",
      icon: r.icon ?? null,
      state: r.state,
      own: own.filter(Boolean),
      names: names.filter(Boolean),
    });
  for (const a of areas) {
    for (const r of a.hosts?.rows ?? []) add("host", r, r.ref, [r.ref, r.source, saidPlain(r.detail)]);
    for (const r of a.guests?.rows ?? [])
      add("guest", r, r.ref, [r.ref, r.source, r.host, r.stack, saidPlain(r.detail)]);
    for (const r of a.stacks?.rows ?? []) add("stack", r, r.name, [r.source]);
    for (const r of a.resolvers?.rows ?? [])
      add(
        "resolver",
        r,
        r.name,
        [r.source, ...r.facts.map((f) => `${saidPlain(f.title)} ${saidPlain(f.value)}`)],
        r.busiest.flatMap((s) => s.rows.map((x) => saidPlain(x.title))),
      );
    for (const r of a.routes?.rows ?? []) add("route", r, r.name, [r.name, r.source], [r.to]);
    for (const r of a.apps?.rows ?? []) add("app", r, r.name, [r.row.link.description, r.row.link.url]);
    for (const l of a.lists ?? [])
      for (const r of l.rows)
        add(l.kind, r, r.id, [
          r.id,
          r.source,
          saidPlain(r.detail),
          ...r.facts.map((f) => saidPlain(f.value)),
          ...r.ties.map((t) => t.id),
        ]);
  }
  return out;
}

/**
 * Whether what is typed is in a text, in any case; a certificate's wildcard,
 * "*.example.com", holds each name under it.
 */
const holds = (text, typed) =>
  text.toLowerCase().includes(typed) ||
  text
    .toLowerCase()
    .split(/,\s*/)
    .some((d) => d.startsWith("*.") && typed.endsWith(d.slice(1)) && typed.length > d.length - 1);

/** A subsequence of letters, as ⌘K finds a name by a few of them; typed is already lower-cased. */
const letters = (name, typed) => {
  let i = 0;
  for (const ch of name.toLowerCase()) if (ch === typed[i]) i++;
  return i === typed.length;
};

/**
 * The things that answer what is typed in ⌘K, the closest first: a name that
 * has it, a thing that holds it, a thing that names it, then a name with its
 * letters. Each says what matched, where it wasn't the name. A kind and a
 * colon before the words narrows to that kind. Nothing typed finds nothing.
 */
export function searchThings(areas, typed) {
  const narrowed = /^(\w+):\s*(.*)$/.exec(typed.trim());
  const kind = narrowed && SEARCH_KINDS.includes(narrowed[1].toLowerCase()) ? narrowed[1].toLowerCase() : null;
  const want = (kind ? narrowed[2] : typed).trim().toLowerCase();
  if (!want && !kind) return [];
  return everyThing(areas)
    .filter((th) => !kind || th.kind === kind)
    .map((th) => {
      if (!want) return { ...th, rank: 0, matched: "" };
      const own = th.own.find((x) => holds(x, want));
      const named = th.names.find((x) => holds(x, want));
      const rank = holds(th.name, want) ? 0 : own ? 1 : named ? 2 : letters(th.name, want) ? 3 : 4;
      return { ...th, rank, matched: rank === 1 ? own : rank === 2 ? named : "" };
    })
    .filter((th) => th.rank < 4)
    .sort((a, b) => a.rank - b.rank);
}

/** Where this browser keeps the things it opened last. */
export const OPENED = "overlook.opened";

/** How many things it keeps. */
export const OPENS = 5;

/** The things a browser opened, as text: each { kind, source, name }, or none. */
export function readOpened(text) {
  try {
    const list = JSON.parse(text);
    return Array.isArray(list)
      ? list.filter((o) => o && ["kind", "source", "name"].every((k) => typeof o[k] === "string")).slice(0, OPENS)
      : [];
  } catch {
    return [];
  }
}

/** The things opened with this one now the newest, once, and the sixth forgotten. */
export const rememberOpened = (opened, one) =>
  [one, ...opened.filter((o) => o.kind !== one.kind || o.source !== one.source || o.name !== one.name)].slice(0, OPENS);
