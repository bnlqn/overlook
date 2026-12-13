// The page's own addresses (docs/screens/README.md, section 6): its pages,
// and how a page, however deep it sits, reaches the others. They are all
// relative (ADR 0019 (Home Assistant)), so that the page works under any path a proxy gives
// it, as Home Assistant's ingress does. This file imports nothing, so that
// every other file may use it.

/**
 * The pages, in the sidebar's order, each by its address from the root, and
 * so as web.Pages in web/web.go has it; key goes after G to jump there. An
 * area's lists are pages of theirs ("of"): list is the list of area.html that
 * a page shows alone, kind the kind of thing or the Servers' lists it holds.
 */
export const PAGES = [
  { href: "", icon: "pulse", key: "o" },
  { href: "chores", icon: "chore", key: "c", words: "chores.title" },
  { href: "timeline", page: "timeline", icon: "clock", key: "t" },
  { href: "network", area: "network", icon: "network", key: "n" },
  { href: "servers", area: "servers", icon: "server", key: "s" },
  { href: "storage", area: "storage", icon: "storage", key: "d" },
  { href: "apps", area: "apps", icon: "apps", key: "a" },
  { href: "security", area: "security", icon: "shield", key: "w" },
  // The checks, and what no check watches: pages of their own, not areas.
  { href: "checks", page: "checks", icon: "check", key: "k" },
  { href: "checks/unwatched", page: "unwatched", of: "checks", icon: "eye" },
  { href: "checks/findings", page: "findings", of: "checks", icon: "search" },
  // The people the owner has named, and the ties the owner confirms (ADR 0028).
  { href: "people", page: "people", icon: "people" },
  // Sources, and Settings with each of its parts (docs/screens/settings.md).
  { href: "sources", page: "sources", icon: "plug" },
  { href: "settings", page: "settings", icon: "settings" },
  { href: "settings/gaps", of: "settings", page: "gaps", icon: "plus", words: "settings.gaps" },
  { href: "settings/ties", of: "settings", page: "ties", icon: "network", words: "settings.ties" },
  { href: "settings/lookups", of: "settings", page: "lookups", icon: "search", words: "settings.lookups" },
  { href: "settings/controls", of: "settings", page: "controls", icon: "bolt", words: "settings.controls" },
  { href: "settings/access", of: "settings", page: "access", icon: "shield", words: "settings.access" },
  { href: "settings/record", of: "settings", page: "record", icon: "clock", words: "settings.record" },
  { href: "settings/about", of: "settings", page: "about", icon: "document", words: "settings.about" },
  // The lists of the areas, each a screen of its area.
  { href: "servers/hosts", of: "servers", list: "hosts", kind: "host", words: "section.hosts", icon: "server" },
  { href: "servers/guests", of: "servers", list: "hosts", kind: "guest", words: "page.guests", icon: "box" },
  { href: "servers/stacks", of: "servers", list: "hosts", kind: "stack", words: "page.stacks", icon: "stack" },
  { href: "network/map", of: "network", list: "map", words: "page.map", icon: "network" },
  { href: "network/clients", of: "network", list: "hosts", kind: "client", words: "things.client", icon: "phone" },
  { href: "network/devices", of: "network", list: "hosts", kind: "device", words: "things.device", icon: "switch" },
  { href: "network/ports", of: "network", list: "hosts", kind: "port", words: "things.port", icon: "plug" },
  { href: "network/wifi", of: "network", list: "hosts", kind: "wifi", words: "things.wifi", icon: "wifi" },
  { href: "network/segments", of: "network", list: "hosts", kind: "segment", words: "things.segment", icon: "network" },
  { href: "network/dns", of: "network", list: "resolvers", words: "section.resolvers", icon: "dns" },
  { href: "storage/stores", of: "storage", list: "hosts", kind: "store", words: "things.store", icon: "storage" },
  { href: "storage/backups", of: "storage", list: "hosts", kind: "backup", words: "things.backup", icon: "archive" },
  { href: "storage/runs", of: "storage", list: "hosts", kind: "backuprun", words: "things.backuprun", icon: "archive" },
  { href: "storage/sync", of: "storage", list: "hosts", kind: "folder", words: "things.folder", icon: "refresh" },
  { href: "security/ways-in", of: "security", list: "routes", words: "section.routes", icon: "globe" },
  {
    href: "security/certificates",
    of: "security",
    list: "hosts",
    kind: "certificate",
    words: "things.certificate",
    icon: "key",
  },
];

/**
 * The folders from a page up to the root: "" at the root, "../" one folder
 * down, as a page at servers/guests is. The files sit in the root's folder,
 * and the root is wherever the page is served, so it is found from where
 * this file is: js/ under it.
 */
export function upFrom(root, pathname) {
  if (!pathname.startsWith(root)) return "";
  return "../".repeat(pathname.slice(root.length).split("/").length - 1);
}

/** Where the root is, as an address. */
const ROOT = new URL("../", import.meta.url).pathname;

/** The folders up from the page showing to the root. */
export const UP = upFrom(ROOT, globalThis.location?.pathname ?? "");

/**
 * An address from the root, as the page showing reaches it: the page's own
 * address, a file or a service's, and where it is the root's, "./", since an
 * address left empty is the page showing.
 */
export const to = (path) => UP + path || "./";

/**
 * The address a page is at, from the root: with no ".html" if a static file
 * server gave it one, as the demo's does for a person who opens the file, and
 * with no slash after it, which a folder's index.html is served at.
 */
export const pathOf = (root, pathname) =>
  pathname.startsWith(root)
    ? pathname
        .slice(root.length)
        .replace(/(^|\/)index\.html$/, "$1")
        .replace(/\.html$/, "")
        // A folder's own address, as GitHub Pages gives an area's page.
        .replace(/\/$/, "")
    : "";

/** The page showing. */
export const HERE =
  PAGES.find((p) => p.href && p.href === pathOf(ROOT, globalThis.location?.pathname ?? "")) || PAGES[0];
