# Contributing to Overlook

Thank you for helping. Overlook answers the same questions for every homelab, in one fixed page (ADR 0001), so most contributions are an adapter for a source, a translation, or a fix.

Before you start, read [CONTEXT.md](CONTEXT.md) for the words the project uses and [docs/adr](docs/adr) for what has been decided. For anything larger than a fix, open an issue first, so nobody's work is wasted.

## How Overlook is written

Overlook is written with an AI coding agent, Claude Code. The maintainer decides, with the agent, what Overlook does and how: the road, the words in CONTEXT.md and every ADR. The agent writes the code, the tests and the docs, following [AGENTS.md](AGENTS.md). The maintainer reviews every pull request before it merges, and `make check` is the gate it passes.

## Setting up

You need:

| Tool | Version | For |
| --- | --- | --- |
| [Go](https://go.dev/dl/) | 1.27 or later | the server |
| [Node.js](https://nodejs.org/) | 22.12 or later | the page's tests, with its own runner (no npm) |
| [Biome](https://biomejs.dev/guides/manual-installation/) | 2.6.3 | linting and formatting the page |
| [golangci-lint](https://golangci-lint.run/welcome/install/) | 2.15.0 | linting and formatting the Go code |

`go.mod` says `go 1.26.0` because the memory's SQLite driver, `modernc.org/sqlite`, requires it (ADR 0022); `go mod tidy` would raise a lower line again.

Then:

```bash
make check
```

That runs every check a pull request passes, in the order CI does: `go vet`, golangci-lint, Biome, the Go tests with the race detector, the page's tests, govulncheck, and the page's look (below). `make fmt` formats everything the way the linters expect. CI also runs Home Assistant's own linter, [frenck/action-app-linter](https://github.com/frenck/action-app-linter), on the app in `homeassistant/`.

To see the page with every adapter's parts in it, run the demo, which draws it from an invented snapshot and reads no source:

```bash
go run ./demo -serve localhost:8000
```

and open <http://localhost:8000>. The demo serves two more homelabs, each from an invented snapshot of its own: a small one, at <http://localhost:8000/small/>, and a large one, at the most the page is made for, at <http://localhost:8000/large/>. Every change to the page is looked at with all three, in the light page and the dark one: the page follows the system's appearance, which a browser's developer tools can also set, as Chrome's Rendering panel does. To see it read your own sources, give the server a config with only those, starting from `overlook.example.yaml`:

```bash
go run ./cmd/overlook -config path/to/overlook.yaml
```

and open <http://localhost:8080>. Give it a config that isn't there, in a folder of its own, and it serves the setup page instead, with the code the setup page asks for in its log (ADR 0018 (the setup code)).

## Where things are

| Path | What it holds |
| --- | --- |
| `cmd/overlook` | the binary: flags, the server's start and its graceful stop |
| `internal/config` | `overlook.yaml`: strict loading, `${VAR}`s and `.env`, every adapter's config, and what the setup page asks of each (ADR 0014) |
| `internal/fetch` | the only way to read a source: a `fetch.Source` for each, which sends GET requests under its address and a login where it offers no other way in, and NUT's LIST VAR, nothing else (ADR 0001, ADR 0009, ADR 0013) |
| `internal/snapshot` | the shapes every adapter gives back, what every resolver and media server shows whichever adapter reads it (ADR 0012), how every store and backup run shows in Storage (ADR 0016), the reader that builds a snapshot on demand and reads the client sources every five minutes (ADR 0022), the four findings (ADR 0027), and the state of each check, app, tool, area and the homelab, which it decides as its last step (ADR 0017) |
| `internal/memory` | the memory: one SQLite file, its version, the clients seen, when and in which hours, and the hourly readings of what no source keeps, kept as long as the config says (ADR 0022), and the owner's facts about things, which the config's `things:` says too and wins over (ADR 0028) |
| `internal/adapters/<name>` | one adapter each, with its recorded answers in `testdata/` |
| `internal/adapters/adaptertest` | the contract test every adapter passes |
| `internal/server` | the routes, the four findings a check engine runs as checks (ADR 0027), `/sources.json`, which says which sources a reading still waits on and what each adapter asks, for a screen with nothing to show yet, the setup page's and its try's while there is no config, and the headers every answer carries |
| `web` | the page, embedded in the binary: HTML, `style.css`, the modules in `js/`, their tests in `test/`, the words in `i18n/`. A state, and which checks and sources make it, is decided in `internal/snapshot`, with a Go test (ADR 0017); every other decision the page makes goes in `js/page.js`, and ⌘K's match in `js/text.js`, each with a test. `overview.js`, `area.js`, `timeline.js` and `shell.js` only write what those return, `closeup.js` opens, moves and closes every close-up, `over.js` draws what opens over a name (the peek, its menu and the sheet of keys), `waiting.js` what a screen shows with nothing to show, `copy.js` copies, `field.js` says what is wrong with a form's field, `lists.js` does what every list does, and `shell.js` keeps the keys, focus and tooltips. A page is at an address the plan of screens gives it, such as `/servers/guests`, listed once in `web.Pages` (`web/web.go`), which the server, the demo and `js/pages.js` all follow; the addresses in a page stay relative, so that it works under any path a proxy gives it (ADR 0019 (Home Assistant)), and `web.Page` writes each page's for its depth, while `js/pages.js` finds the way up to the root for the addresses the page draws. `setup.html` and `setup.js` are the setup page, and `config.js` the files it hands back |
| `unraid` | the template for Unraid's Community Applications and its icon; `ca_profile.xml`, at the root, where the listing looks for it, is the listing's profile |
| `homeassistant` | the Home Assistant app (ADR 0019): `config.yaml`, which names the image and its version, and what Home Assistant shows of it, `README.md` in its store, `DOCS.md` on its Documentation tab, `CHANGELOG.md`, `icon.png` and the port's words in `translations/`; `repository.yaml`, at the root, where Home Assistant's app store looks for it, names the repository |
| `demo` | the demo: an invented snapshot with every adapter's parts, a small and a large homelab beside it, each with the states Go decides from its facts, which its test checks, the contract the server and the page keep (ADR 0003), and what writes the page from them for GitHub Pages |

## The page's look

`make check` visits the demo's three homelabs with a headless Chromium (Chrome, Chromium, Edge or Brave, found on `PATH` or in `/Applications`, or the one `OVERLOOK_BROWSER` names): the overview, each area's page and its lists beneath it, and its close-ups, at desktop and phone width, light and dark, with the clock frozen and motion reduced (`web/test/shots.test.js`, over the browser's DevTools protocol, with no package). It is a smoke test. Visits run a few at once, as many as the machine has cores up to eight. A visit that times out, waiting for the page to load or to draw, is tried once more in a fresh tab and fails if it times out twice. Nothing else is tried again: each visit fails if the page is wider than its window, if a request fails (a font or a logo too), if an error is logged or thrown, or if the heading or the page's entry in the navigation is missing. With no browser it says so and skips; CI's runner has one.

Each visit is held to the design language in [docs/design](docs/design/README.md) too, in two ways:

- **The pieces a screen shows**, declared in `web/test/screens.js`: the ones it must draw, in their order, and the ones the plan moved off it. Each screen has a block of its own, and the head of the file says how to write one. A change to what a screen shows changes its block in the same pull request.
- **The rules every screen keeps**, in `web/test/look.js`: ember marks only a problem, every colour is a token, Mono is only what a machine wrote, and an icon is 12, 16 or 20 px. What breaks a rule until a later ticket redraws it is a line in `LATER` there, with the ticket's number. A line the page no longer needs fails a full run, so the change that fixes it takes it out.

It compares nothing with an earlier picture. Every run leaves each visit's screenshot in the git-ignored `_shots/`, and `make shots` does only that, so a change to the page is looked at there, and its screenshots go in the pull request:

```bash
make shots
```

## Adding an adapter

An adapter reads the sources of one program and gives back their facts in Overlook's shapes. It comes in by pull request from someone who runs that source, who then keeps it (ADR 0005), or from the maintainer, recorded from a scratch instance (ADR 0008).

A source gets an adapter when three things hold: Overlook can read it with GET, and at most one login (ADR 0009), using a key its owner makes once and that lasts a year or more, and, if its GETs can change things too, as Tautulli's do, through a fixed list of the ones that read, which its test checks (ADR 0011); about one homelab in ten runs it, or its author does; and it shows more than whether it answers, which a check engine already says. A source that can't be read is listed under [Can't be read](README.md#cant-be-read), with why.

One adapter per pull request, with:

1. **Its package**, `internal/adapters/<name>`, with a `Config` (whose `Check` fills its defaults and refuses what can't work) and a `Read(ctx, Config, now time.Time) (snapshot.Parts, error)` that reads only through `internal/fetch`. Over HTTP, its `Check` fills a `fetch.Source` with the source's address, its key in `Header`, its `Login` where it lets Overlook in only after one (ADR 0009), with the status it refuses a lapsed session with as its `Lapsed` when that isn't a 401 or a 403, and its `CA` where the system doesn't trust its certificate; `Read` then asks it for paths under that address, with `JSON`, or `Text` for an answer that isn't JSON, such as iCalendar (ADR 0013). `JSON` leaves out an item of a list it can't read, such as one whose time is in another format, and reads the rest; JSON inside an answer, as Tautulli's data, is read with `fetch.Decode`, which does the same. NUT is read with `fetch.NUTVars`. It takes the time from `now`, the moment the snapshot is read, never from the clock, so every source in a snapshot agrees on what today is and its test can set it. An answer too big to read with every snapshot, such as Radarr's films, is read through a `fetch.Cache`, at most every 10 minutes. Its home area, the one its parts go in, is its `Area`; a check engine, whose checks go in every area, has none, and builds each check with `snapshot.CheckOf`, from its results, the stretches it failed and whether it alerts on the check now, which works out whether it's a problem, since when, why, its outages, and its threshold when the check reached it without a problem. It says what it is once, in its `Adapter`, a `snapshot.Adapter[Config]`: its key under `sources`, its `Area`, its kind if it has one, which the page asks by: `checkengine`, `todolist`, `resolver` or `mediaserver`, whether it gives stores or backup runs, as `Storage`, so that the page names it in Storage too when it doesn't answer, and its `Read`. A fact it leaves out is none. Wire it into `internal/config`: a field in `Sources`, its tag its key, and one line in `check`, `add(c, <name>.Adapter, c.Sources.<Name>)`, both in the place it takes on the page, since an area's sections come in that order; a test holds the two to each other. A check engine's key goes in `CHECK_ENGINES` in `web/js/page.js` too, so that the page names it to a homelab with none. A resolver's or a media server's adapter fills in its kind's facts, a `snapshot.Resolver` or a `snapshot.MediaServer`, and returns their `Parts`, which are what every source of that kind shows, so that they add up (ADR 0012); its own words are for its own rows. An adapter that reads stores, such as ZFS pools or a datastore, fills in a `snapshot.Store` for each, with, as its `On`, the adapter whose own source a store is, such as `pbs` for a Proxmox VE storage on a backup server, so that it shows once, and one that reads backup runs a `snapshot.BackupRun` for each; their `Parts` go in Storage whatever its home area, and look the same whichever adapter reads them (ADR 0016).
2. **Recorded answers**, in its `testdata/`, by the path read, such as `testdata/api/v1/endpoints/statuses.json`, with `.ics` for an answer in iCalendar, or with `.http` for one whose status or headers matter, such as the cookie a login gives, written whole as `curl -si` prints it. A login (ADR 0009) is recorded at its path like any other answer. An answer that the query sets apart goes at `<path>@<pairs>.json`, naming only the pairs of the query that set it apart, such as Pi-hole's `api/stats/top_domains@blocked=true&count=10.json` or Prometheus's `api/v1/query_range@step=300.json`. Write a pair as the address escapes it, `%3A` for a `:`, which Windows and Go's modules refuse in a file name. Every answer is one the adapter reads: one that nothing reads fails its test. Record them from your own source, then replace every key, host, name and number that is yours. For a source you don't run, record them from a scratch instance filled with invented data, with its compose file and the steps that fill it beside them (ADR 0008), which run again every week, as [below](#recording-a-scratch-instance-again-every-week).
3. **Its test**, which replays them with `adaptertest.Replay` at the moment they were recorded, checks the result with `adaptertest.Validate`, given its `Adapter`, which fails a part outside its home area, but its checks, stores and backup runs, and a part it doesn't say it gives: a store or a backup run without `Storage`, a check from anything but a check engine, or a resolver's or a media server's part from an adapter of another kind, and asserts what the adapter makes of them and, through the replay's `Sent()`, what it sent: its key with every read, its login once, and, for a source such as Tautulli, only the commands on its list (ADR 0011). If its answers are JSON, it runs `adaptertest.Bend` too, which reads them again once for each odd one a source may give, one item of a list bent: a field null or left out, the item null, or a time in another format. It fails when the adapter then gives back an error or panics, since an odd item may cost its row, never its source: `fetch` leaves out an item it can't read, and an item with no id to read more of it by is the adapter's to leave out. A variation is a few edits to the recorded answers, given to `Replay` as old and new text, or, for a source that answers less, a directory of its own. A server of its own is only for what `Replay` can't play: a source that changes between reads, such as Beszel forgetting a session, a certificate, or a source that isn't HTTP, such as NUT's upsd, whose transcript is replayed through a fake upsd.
4. **Its words**, in `web/i18n/en/<name>.json`, each key starting with `<name>.`. Every word the adapter adds to the page is a key and its values (ADR 0006); names from the source are shown as written. A section another adapter gives too, such as its hosts or its certificates, takes the title they share, `snapshot.HostsSection` or `snapshot.CertificatesSection`, so that the page can name each by its source when a homelab runs both.
5. **Its config**, in `overlook.example.yaml`, and the least key it needs, in its section of the README. On its `Config`, a `setup:` tag marks each field the setup page asks for, the ones a source can't be read without and `name`: `text`, `key` for a key or a password, which goes to `.env`, or `list`, then `,optional` if a source can be read without it; an `example:` tag gives an invented value, such as its usual address (ADR 0014). Its name on the setup page, `setup.adapter.<key>` in `web/i18n/en/page.json`, is its README section's heading, which the page links to, and the product a resolver's address says, such as `#resolver/AdGuard Home/Primary DNS`, and its logo there is the `icon:` tag on its field in `Sources`.
6. **Its controls**, only where the plan has them for this source (`docs/screens/controls.md`), each a design discussion of its own (ADR 0021). Its `Config` gets a `Control control.Grant` field tagged `yaml:"control"` for the owner's grant, and its `Check` fills the `fetch.Source`'s `Controls`, the fixed list of `fetch.Control`: an ID, a level, a POST, PUT or PATCH to a path under the source's address that may hold `{thing}` once, the kind of thing it acts on, the control that undoes it, and a `Check` that reads the source again and says what it shows now. The source's `Write` is the key that can write: the read key where the source has no other, which the README says for that source, or a second key from the config, with none and no control offered. Its `Adapter` gives `Source`, so that the config can reach the list. Its test calls `adaptertest.Controls` and `adaptertest.ControlWords`, and its words, `<adapter>.control.<id>.` with `pill`, `signin`, `title`, `about`, `verb`, `running` and each sentence its check says, are in its file. No control deletes, prunes, changes a source's settings, runs a command in a machine or touches a key.
7. **Its author**, in `.github/CODEOWNERS`, beside its folder and its words, unless that's the maintainer, whom the file's first line already names for everything.
8. **Its parts in the demo**, `demo/snapshot.json`, after the parts of the adapters before it in `check`, with names and numbers made up, and its source among the demo's sources, with the area, kind and storage its `Adapter` says. The demo's test fails until a word of the adapter's is there, and when a source there says otherwise than its adapter.
9. **Its logo**, in `web/icons/`, named after the program, such as `adguard-home.svg`, for an owner to name in a link's `icon:`. Take it unchanged from [homarr-labs/dashboard-icons](https://github.com/homarr-labs/dashboard-icons) when it has one, and say in the pull request when it hasn't. Where it comes in a dark and a light version, take the one that shows on the page's dark tiles, which stay dark on the light page too, as `github.svg` is its `github-light.svg`. Check that it is the program's own logo, and that it holds no script, no event handler and nothing it loads or links to outside itself. An adapter that reads a format, such as iCalendar, brings the logos of the programs that serve it.

## Recording a scratch instance again every week

Every Monday, `.github/workflows/record.yml` records each scratch instance again, at its source's newest version, so that a source that changes its answers is found before an owner finds it. For each `internal/adapters/<name>/testdata/compose.yaml`, it starts the instance, fills and records it with the scripts beside it, reads what they recorded with the adapter, through `TestRecorded` in `internal/config`, and checks that with `adaptertest.Validate`. When a step fails, it opens an issue for the adapter, or comments on the one still open. It never commits what it recorded. An adapter recorded from a scratch instance keeps, in its `testdata/`:

- **`compose.yaml`**, which starts the instance with `docker compose up -d --build --wait`, as the project `overlook-<name>`, each image pinned to the version its answers were recorded from. The weekly run takes each image at the newest release shaped like its pin, such as 17.0.1's newest x.y.z, or at the tag its line names as `# newest: <tag>`, such as `latest`, for a source whose betas look like releases. A dependency rather than the source, such as a database, is marked `# pinned` on its line, and stays as it is. A version pinned outside an image's tag, such as a package's in a build, is written `${PIN-=<version>}`, which the weekly run sets empty. A service that can start only once the instance is filled, such as a runner that needs a token, is in a profile, for `fill.sh` to start.
- **`fill.sh`**, which waits until the instance answers, fills it with invented data, and prints only the key `record.sh` takes, if it takes one. A source set up only over a WebSocket may have a `fill.mjs` instead, which Node runs.
- **`record.sh`**, which records, beside itself, every answer the adapter reads, since the weekly run removes the ones recorded before. Where its answers depend on the moment it read them, such as a query for the week before now, it prints that moment as `date -u +%Y-%m-%dT%H:%M:%SZ` writes it, and the adapter reads at it.
- **`overlook.yaml`**, the config that reads the instance's answers, served again at `${URL}`. `TestScratch` holds it to a config that loads and reads that adapter alone.

## Translating

A translation is one file, `web/i18n/<language>.json`, such as `fr.json`, with any of the keys of `web/i18n/en/*.json`. A key it lacks shows in English, so a translation can be partial and never blocks a release (ADR 0006). A message with plurals takes the forms of [the language's plural rules](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html), such as `{"one": "…", "other": "…"}`. A value English writes as a string can take plural forms where the language needs them, such as a count in Russian. `make check` checks that each value keeps English's placeholders and markup and uses its language's plural forms. A language has one file for all its regions, so `zh.json` is Simplified Chinese and `pt.json` Brazilian Portuguese. Look at the page in the language, at desktop and phone width, for words longer than English's: the browser's language decides it, or the demo with `--lang=<code>` given to Chromium.

Each translation's messages are recorded with the English each was made from, in `web/test/translated.json` (ADR 0020), and `make check` fails when English changes under one, naming the language and the key. A change to English then updates each translation of it, or deletes the key from those it can't, so that it shows in English until someone translates it again, and runs `make translated`. The record's diff shows a reviewer which messages were recorded again. `make check` also prints how many of English's messages each language has.

## Recording a decision

A decision that is hard to reverse, surprising to a newcomer and the result of a real trade-off gets an ADR in `docs/adr`, numbered after the last, in the format of the ones there. Anything less belongs in the pull request's description.

Two numbers are each held by two ADRs: 0018 (a thing relates to another only where a source or the config says so; the setup page asks for a code from the log) and 0019 (Home Assistant frames the page from an app kept here; hosts and guests are built by one module). Both pairs were written at once for the same road, and many places cite them. Until the maintainer renumbers one of each pair, a citation says which it means by its subject, as in "ADR 0018 (ties)".

## Pull requests

- Keep each to one change, and describe what it changes and why.
- `make check` passes.
- A change to the page is looked at with the demo's three homelabs, light and dark, and comes with screenshots at desktop and phone width.
- Commit messages are a plain sentence, then a body that says why.

By contributing, you agree that your contribution is licensed under the project's [MIT licence](LICENSE).

## Releasing

The maintainer tags a commit of `main` as `v` and its version, such as `v0.1.0`, and pushes the tag. The release workflow runs `make check`, then [GoReleaser](https://goreleaser.com) builds the Linux binaries for amd64 and arm64, publishes them as the tag's release, and pushes one image for both to `ghcr.io/bnlqn/overlook` (`.goreleaser.yaml`, `Dockerfile`). A tag with a suffix, such as `v0.1.0-rc.1`, is a release candidate, and the image's `latest` stays where it was.

Versions follow [Semantic Versioning](https://semver.org) to the letter. A fix is a patch, such as `v0.3.1`. Anything new, such as an adapter, is a minor version, such as `v0.4.0`, never a patch. A change that breaks what worked, such as a config key or one of the page's promises, is a major version from 1.0 on; until then it is a minor one, and its notes say so first.

Each release goes in four steps:

1. **A pull request** brings every file that names a version up to the new one: the image in the README's quick start and its line on the image, the README's road under What's next, the commands in SECURITY.md, and any proposed ADR written for the next road. Unraid's template, in `unraid/`, follows `latest` and names no version, so its owners get each release as an update: a release that breaks a config says so first in its notes, as above. Home Assistant's app names its version, and comes last.
2. **The tag**, on `main` once that pull request is merged, annotated as `Overlook v0.4.0, which …`, saying what it brings.
3. **The notes**: once the release is published, they go above GitHub's list of what was merged: what's new, how to upgrade, with anything that breaks first, and how to check the build (SECURITY.md).
4. **The app**: once the image is on GHCR, a pull request brings `version` in `homeassistant/config.yaml` up to the release, such as `"0.4.0"`. Home Assistant pulls the image tagged with that version and offers it as an update once it changes, so it must never name an image that isn't there yet. A release candidate never goes there.

To try a release without publishing anything, with Docker running:

```bash
go run github.com/goreleaser/goreleaser/v2@v2.19.0 release --snapshot --clean
```

That leaves the binaries in `dist/` and an image for each platform in Docker.

## Security

Please report a vulnerability privately, as [SECURITY.md](SECURITY.md) explains, rather than in an issue.
