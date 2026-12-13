---
status: accepted
---

# A control needs the owner signed in, through their proxy or a password

Overlook knows one owner, and asks who is there only before a control (ADR 0021). It knows them in one of two ways, set in the config's `access:`. Behind a proxy that signs people in, such as Authelia or Authentik through Traefik, Caddy or nginx, it reads the name the proxy passes in a header, `Remote-User` unless the config names another, and believes that header only from the addresses the config gives for the proxy; the name must be the owner's, as the config gives it. Home Assistant's ingress passes the person signed in to it in a header too, and works the same way (ADR 0019 (Home Assistant)). Without such a proxy, the owner signs in to Overlook itself with a password, whose hash, made with PBKDF2 from Go's standard library, sits in `.env` as `OVERLOOK_PASSWORD_HASH`; `overlook password` prints that line. A signed-in owner gets a session cookie, signed with a key kept in the memory (ADR 0022). Reading stays open, as today, unless `access: reading: signed-in` asks for the owner everywhere; then MCP asks for a token from `.env`, and Overlook's findings give counts only (ADR 0027). There are no accounts and no roles, and the page is never for anyone but the owner. This amends ADR 0001 and ADR 0015, and the README's No login.

Proposed on 8 December 2026, for the plan in `docs/screens/`, since controls are only safe for someone who has proven who they are, while today anyone who reaches the page reads all of it. Gone through decision by decision with the maintainer (`docs/screens/decisions.md`, D3 and D9). Decided on 10 December 2026, as the plan's third road opened. Amended on 10 December 2026, once the build was held to this text: the session key is kept in the memory, made with the password's hash so that a new password signs everyone out, and with no memory it lives only as long as the process; a session lasts 12 hours without use, each use renewing its cookie, as the plan says, and not 12 hours from signing in; and signing out is built, a `POST /signout` asked like a control that clears the cookie and goes in the record with the sign-ins. Overlook keeps no list of ended sessions, so a copied cookie lives until its time is up. The password came first: `overlook password`, `/signin` and the session cookie. The proxy's header, `access:` and the MCP token follow, as the plan's later steps.

## Considered options

- **No sign-in, and so no controls.** Rejected with D1: controls need someone to answer for them.
- **Only the proxy's header.** The runner-up: it adds no password to keep. Rejected: many homelabs reach Overlook through a VPN with no proxy in front, and they would have no controls at all.
- **A passkey.** Rejected for now: reading its format needs code Go's standard library doesn't have, so a dependency or a parser written by hand. The password can be joined by one later.
- **OpenID Connect, with Overlook speaking to the identity provider itself.** Rejected: the proxy's header already carries what Authelia and Authentik decide, and a client written here would be a second way to get it wrong.
- **HTTP basic authentication.** Rejected: the browser sends the password on every request and offers no way to sign out.
- **Accounts and roles**, such as a household member who may only read. Rejected: the page is for the owner (D9), and roles would need a screen of their own and a decision for every control.
- **Reading signed in by default.** Rejected: an owner who keeps Overlook behind their VPN today would find a sign-in where there was none, and reading is what most look at.

## Consequences

- A header is trusted only from the proxy's addresses. A config that names the header but no address is refused at start, since anyone could send it otherwise; SECURITY.md says so.
- A config that grants a control with no `access:` is refused at start, and says why.
- Signing in with the password is a POST to `/signin`, which takes a token against forged requests, checks `Origin`, and waits longer after each wrong password. The cookie is `HttpOnly`, `SameSite=Strict`, and `Secure` when Overlook is reached over HTTPS.
- A restart keeps the owner signed in, since the key is in the memory. With no memory, the key lives only as long as the process, and a restart signs the owner out. A session lasts 12 hours without use, and signing out clears the cookie.
- Sign-ins and sign-outs go in the record, with the controls.
- The statuses of ADR 0001 and ADR 0015 say that this one amends them.
- A password hash that isn't one stops Overlook at start and says so, without printing it. The password and its hash are never logged.
- A password is compared in constant time, and a wrong one is answered the same whatever was wrong with it. One count of wrong passwords serves everyone, since there is one owner: a stranger who keeps trying can keep the owner waiting, a minute at most. The threat is a website the owner visits trying passwords through their browser, which the token and the `Origin` check stop, and a stranger on the network guessing, which the wait slows.
