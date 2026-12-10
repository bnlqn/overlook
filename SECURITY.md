# Security

Overlook holds a key for every source it reads, and some of those keys can do anything (ADR 0001). Its security rests on four promises:

- **It changes only what its owner grants.** The only HTTP client adapters get sends GET requests, a login where a source offers no other way in (ADR 0009), and a control from the source's fixed list, once the owner granted it and asked for it, signed in; it refuses every other request (ADR 0021).
- **Keys stay in the container.** The server reads every source; the browser gets a snapshot, never a key or a source's raw answer (ADR 0002), and so does an agent, through MCP, if the owner turns it on (ADR 0015). An error a source causes is shortened so that it never carries its URL.
- **A source's words can't run.** The page escapes everything in the snapshot and is served with a Content-Security-Policy that allows only its own scripts.
- **It serves nothing else of the config's folder** than `icons/` and `custom.css`.

A way to break any of these is a vulnerability.

While there is no config, Overlook serves the setup page in place of the page (ADR 0014), and it can be asked to read an address with a key, both typed into it, and say what it found, counted, or why it found nothing. It never sends the key back: the files it hands over are put together in the browser. It asks first for the setup code it wrote in its log as it started, a new one each start, and refuses a request without it, or whose `Origin` isn't its own (ADR 0018 (the setup code)). So only someone who can read its log can have it read: a website can't, through its owner's browser, not even one that points its own name at Overlook's address (DNS rebinding).

With `OVERLOOK_PASSWORD_HASH` in `.env` (ADR 0023), `/signin` takes the owner's password, a PBKDF2 hash made by `overlook password`, compared in constant time. The sign-in page carries a token, and a post without it, or whose `Origin` isn't Overlook's own, is refused, so a website can't try passwords through its owner's browser. Each wrong password makes the next try wait twice as long, up to a minute, for everyone at once. The session cookie is `HttpOnly` and `SameSite=Strict`, `Secure` over HTTPS, signed with a key kept in the memory (made from it and the password's hash, so a new password ends every session), or, with no memory, a key that lasts as long as the process. A session lasts 12 hours without use: each use of the page renews it. `POST /signout`, asked like a control, clears the cookie, and the sign-in and sign-out are in the record. The cookie is all a session is, so one that was copied lives until its time is up. The password and its hash are never logged. Reading stays open, as it has been.

A control (ADR 0021) is off until the source's `control:` in the config grants it, and needs a key that can write. It is a POST to `/control` that only Overlook's own page may make: the owner must be signed in, the request must carry the token of that session, which is only given to the signed-in owner and never leaves the page, and its `Origin` must be Overlook's own, so a website can't ask for one through its owner's browser, and DNS rebinding gets no session. The server insists on the confirmation each level asks (a disruptive control is confirmed, a stopping one has the thing's own name typed, which it takes from its snapshot and never from the request) whatever the page did, sends exactly the method and path the source's list holds, with the thing's identifier escaped into the path and no redirect followed, and reads the source again to say whether it happened. One control runs on a thing at a time. Every control asked for, refused, done or failed, and every sign-in, is in the record in the memory, with who, what, when and how it ended, never a key or a password, and with no memory nothing is offered. The memory file is Overlook's own, and holds the session key beside what the owner said, so it is as private as the config's `.env`. A grant with no way to sign in stops Overlook at start. MCP stays read-only.

The facts you set on the page (a name, a person, a tie, ADR 0028) are kept in the memory only with a password set: they need the owner signed in and the page's token, and the same `Origin` check. The switch for lookups (`POST /lookups`, ADR 0025), which gives a resolver's lookups to the clients that made them, is asked the same way and goes in the record. With no password Overlook accepts neither a fact nor the switch, since a website that points its own name at Overlook's address (DNS rebinding) would pass the `Origin` check, and answers 403; `/things.yaml` still hands back what the memory holds, to put in the config.

Reading is open, so anyone who can reach Overlook can read `/snapshot`, `/controls` (what is offered, and the session's token only to the signed-in owner), `/things.yaml` (the owner's names and people) and `/settings.json`, which tells whether a password, MCP and a memory are set, the controls declared and granted, the lines of the record, and the paths of the config's folder and the memory file. None of them holds a key, a hash, a source's address or a session, and a path is not a secret, but a website that points its own name at Overlook's address (DNS rebinding) can read all of it, as it can the snapshot; put Overlook behind your VPN or proxy if the names of your things are not for everyone who can reach it.

With `mcp: true`, Overlook answers MCP at `/mcp`, with no login, as the page has none, and its tools read only the snapshot the page is drawn from. It refuses a request whose `Origin` isn't its own, so a website can't read the homelab through its owner's browser. A website that points its own name at Overlook's address, DNS rebinding, gets around that, and here it is accepted: it reads no more than `/snapshot` already gives it.

## Checking a release

From v0.2.0 on, GitHub attests every release: a signed record that the binaries and the image were built from this repository by its release workflow, and from which commit. Before you give Overlook your keys, check what you run:

```bash
gh attestation verify overlook_0.8.1_linux_amd64.tar.gz --repo bnlqn/overlook
gh attestation verify oci://ghcr.io/bnlqn/overlook:0.8.1 --repo bnlqn/overlook
```

Each archive also comes with an SBOM, its name followed by `.sbom.json`, which lists everything built into the binary.

## Supported versions

Until 1.0, only the latest release gets fixes.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting: **Security**, then **Report a vulnerability**, on this repository. Don't open a public issue.

Say what an attacker can do, and how: the version, the config (without its keys), and the steps or a proof of concept. You'll get an answer within a week, and credit in the release that fixes it unless you'd rather not.
