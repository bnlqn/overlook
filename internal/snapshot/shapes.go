package snapshot

import "time"

// Areas are the five fixed parts of a homelab, in the page's order (ADR 0001,
// ADR 0024).
var Areas = []string{"servers", "network", "storage", "apps", "security"}

// Tones are the colours a value may ask for; empty is the page's own.
var Tones = []string{"", "green", "orange", "red", "blue", "gray"}

// Text is a message key with its values (ADR 0006), which the page turns into
// words from its table, or, with no key, a name shown as written.
//
// A message's {x} writes Args["x"]: a number the viewer's way, anything else
// escaped. {x:format} formats it: span and ms take milliseconds, when, day
// and clock take a time, bytes takes bytes, area takes an area, and adapter
// an adapter's key. A message with plurals picks its form by Args["n"].
type Text struct {
	Key  string         `json:"key,omitempty"`
	Args map[string]any `json:"args,omitempty"`
	Name string         `json:"name,omitempty"`
}

// Msg is the message at key with its values, as a row's value and detail and
// a figure's unit and detail take it.
func Msg(key string, args map[string]any) *Text { return &Text{Key: key, Args: args} }

// Number is n written the viewer's way, as a row's value, such as a count of
// documents.
func Number[N int | int64](n N) *Text { return Msg("number", map[string]any{"n": n}) }

// Percent is v as a percentage, as a row's value, such as a battery's charge.
func Percent(v float64) *Text { return Msg("percent", map[string]any{"n": v}) }

// Bytes is n bytes written the viewer's way, as a row's value, such as the
// room a library takes.
func Bytes[N int | int64 | float64](n N) *Text { return Msg("bytes", map[string]any{"n": n}) }

// CertificatesSection is the title every adapter that reads certificates
// gives their section, so that the page names each by its source where
// another source gives one too, as beside Nginx Proxy Manager, Traefik does.
var CertificatesSection = Text{Key: "section.certificates"}

// VersionRow is a source's version: the one it runs, or, when newer names one
// that's out, that one in orange, with the one it runs under it. A source
// that says more, such as a restart it waits for, changes the row after.
func VersionRow(running, newer string) Row {
	r := Row{Title: Text{Key: "version"}, Value: &Text{Name: running}}
	if newer != "" {
		r.Value, r.Tone, r.Detail = Msg("version.newer", map[string]any{"version": newer}), "orange", &Text{Name: running}
	}
	return r
}

// Recent is how many results a check engine gives each check, which its
// strip on the page shows (RECENT in web/js/page.js): half an hour at
// Gatus's and Uptime Kuma's default minute.
const Recent = 30

// Check is one check of a check engine and its recent results.
type Check struct {
	// Key is the check engine's own key for the check.
	Key  string `json:"key"`
	Name string `json:"name"`
	// Area is empty for a check in no area: it still counts, and its
	// problems still show.
	Area string `json:"area,omitempty"`
	// Source is the name of the check engine, which the reader fills in, as
	// the config gives it.
	Source string `json:"source"`
	// URL is the check's own page in the check engine.
	URL string `json:"url"`
	// Threshold is how many failures in a row make a problem: the same
	// number as the check engine's alerts, or 0 if it doesn't say, or if
	// the failures in a row reached it without a problem, which CheckOf
	// sees to.
	Threshold int `json:"threshold"`
	// Run is the failures in a row, up to the newest result. It, Problem,
	// Why, Since and Outages are CheckOf's to fill in.
	Run     int  `json:"run"`
	Problem bool `json:"problem"`
	// State is Decide's to fill in: up, failing, down or unknown.
	State string `json:"state"`
	// Why is the newest result's failure, as the check engine words it.
	Why string `json:"why,omitempty"`
	// Since is when the run of failures started, if the check engine
	// remembers.
	Since *time.Time `json:"since,omitempty"`
	// Results are the recent results, oldest first.
	Results []Result `json:"results"`
	// Outages are the problems the check engine remembers, each from its
	// first failure to its next pass, the one still going without an end.
	Outages []Outage `json:"outages,omitempty"`
	// Watched is when the check engine started the check, if it remembers.
	Watched *time.Time `json:"watched,omitempty"`
}

// Result is one run of a check.
type Result struct {
	OK bool      `json:"ok"`
	At time.Time `json:"at"`
	// MS is how long the check took, in milliseconds, if the engine says.
	MS  *float64 `json:"ms"`
	Why string   `json:"why,omitempty"`
}

// Outage is a stretch a check was a problem.
type Outage struct {
	From time.Time  `json:"from"`
	To   *time.Time `json:"to"`
}

// Section is a titled list of rows an adapter adds to its area's page.
type Section struct {
	Area  string `json:"area"`
	Title Text   `json:"title"`
	Rows  []Row  `json:"rows"`
	// Source is the name of the source it came from, which the reader fills
	// in, as the config gives it. The page shows it beside the title when
	// another source of the same adapter is read.
	Source string `json:"source"`
}

// Chart is what a source counts or measures by the hour, over as many hours
// as it keeps, drawn on its area's page, such as a resolver's lookups over a
// week. Its first series is the whole and each next one a part within it,
// such as the blocked lookups, all as long. Charts that add up and share a
// title key are drawn as one, such as two resolvers': hour by hour over the
// hours they all have, each source's own count in the tooltip.
type Chart struct {
	Area   string   `json:"area"`
	Title  Text     `json:"title"`
	Series []Series `json:"series"`
	Adds   bool     `json:"adds,omitempty"`
	// Measures says its series are levels in percent, such as each host's
	// processor, each a line of its own: charts that measure and share a
	// title key are drawn as one, their lines side by side, never added up.
	//
	// ponytail: percent only, which a processor's and memory's are. A level
	// in another unit, such as a temperature, will need the chart to say it.
	Measures bool `json:"measures,omitempty"`
	// Source is the name of the source it came from, which the reader fills
	// in, as the config gives it.
	Source string `json:"source"`
}

// Series is a count or a level by the hour, oldest first, ending with this
// hour.
type Series struct {
	Label Text      `json:"label"`
	Hours []float64 `json:"hours"`
}

// Row is one line of a section: a title, a value, a line under them, and
// sometimes a bar for how full something is.
type Row struct {
	Title  Text   `json:"title"`
	Value  *Text  `json:"value,omitempty"`
	Detail *Text  `json:"detail,omitempty"`
	Tone   string `json:"tone,omitempty"`
	Meter  *Meter `json:"meter,omitempty"`
	// Meters are drawn under the row side by side, each with its label, as
	// a figure's are, such as a host's processor and memory.
	Meters []Meter `json:"meters,omitempty"`
	// Thing says the row is a thing that opens on its own, in a close-up.
	Thing *Thing `json:"thing,omitempty"`
	// To is where a route sends what it receives, such as
	// http://10.0.20.14:80, which its close-up says.
	To *Text `json:"to,omitempty"`
	// on is a store's On, kept for the reader, which leaves the row out
	// while a source of that adapter answers.
	on string
	// asked is a resolver's top client: the address its lookups came from,
	// kept for the reader, which gives them to the client that holds it
	// once the owner turns lookups on (ADR 0025).
	asked *asked
}

// asked is the lookups a resolver says came from one address, over how long
// its statistics reach.
type asked struct {
	address string
	n       int
	over    time.Duration
}

// ThingKinds are the kinds of thing a row may be, in the order the page lists
// them: the Network area's, then Storage's, then Servers' hosts and guests.
var ThingKinds = []string{"client", "device", "port", "wifi", "segment", "store", "backup", "backuprun", "folder", "host", "guest", "certificate"}

// Thing is what a row says of the thing it is: the identifier its source
// gives it, which survives a restart and is its address with its source's name
// (ADR 0018 (ties)), the facts its list shows as columns and its close-up as lines,
// and its ties to other things of the same source, which only the source says.
type Thing struct {
	Kind string `json:"kind"`
	ID   string `json:"id"`
	// Is says which sort of its kind a thing is where its source does, such
	// as a guest that is a vm, an lxc container or a docker container.
	Is string `json:"is,omitempty"`
	// Host is the ID of the host a guest runs on and Stack the stack it was
	// started with, each only as its source says.
	Host  string `json:"host,omitempty"`
	Stack string `json:"stack,omitempty"`
	// Uptime is how long it has been up, in milliseconds, where its source
	// says.
	Uptime int64  `json:"uptime,omitempty"`
	Facts  []Fact `json:"facts,omitempty"`
	Ties   []Tie  `json:"ties,omitempty"`
	// Uplink is what a device joins the network through, and Ports every port
	// it has, the empty ones too, each where its source says.
	Uplink *Uplink `json:"uplink,omitempty"`
	Ports  []Port  `json:"ports,omitempty"`
	// Range is a segment's addresses, where its source says.
	Range *Range `json:"range,omitempty"`
	// Kept says that a client's address is kept for it alone.
	Kept bool `json:"kept,omitempty"`
	// Address is the IP address a client holds now, where its source says,
	// which a resolver's lookups are tied by (ADR 0025).
	Address string `json:"address,omitempty"`
	// Lookups are the lookups of a resolver tied to a client by its address,
	// which the reader gives only while the owner has them on.
	Lookups []Lookups `json:"lookups,omitempty"`
	// Seen is what Overlook's memory knows of a client; none where there is
	// no memory (ADR 0022).
	Seen *Seen `json:"seen,omitempty"`
	// Charts are what the memory keeps by the hour of it where its source
	// keeps none, such as a store's room, over as many hours as it has.
	Charts []Chart `json:"charts,omitempty"`
}

// Uplink is the ID of the device another joins through and the number of the
// port it is plugged into there, 0 where it joins by radio or its source
// doesn't say. It may be the last one known of a device that is gone.
type Uplink struct {
	Device string `json:"device"`
	Port   int    `json:"port,omitempty"`
}

// Port is one port of a device, by its number. ID is that of the port's own
// thing, which only a port with a link has; Speed is the link's, in Mbit/s,
// and PoE says that the port powers what is plugged in.
type Port struct {
	N     int    `json:"n"`
	ID    string `json:"id,omitempty"`
	Speed int    `json:"speed,omitempty"`
	PoE   bool   `json:"poe,omitempty"`
}

// Range is a segment's IPv4 addresses, as 192.0.2.0/24: Own is the address
// the gateway holds in it, and From and To the first and the last DHCP hands
// out, empty where it hands out none.
type Range struct {
	Net  string `json:"net"`
	Own  string `json:"own,omitempty"`
	From string `json:"from,omitempty"`
	To   string `json:"to,omitempty"`
}

// Lookups are the lookups one resolver counted from the address a client
// holds: N of them over Over milliseconds, through the resolver named Source.
type Lookups struct {
	Source string `json:"source"`
	N      int    `json:"n"`
	Over   int64  `json:"over"`
}

// NewFor is how long after it was first seen a client is new, unless the
// owner has said it is known.
const NewFor = 7 * 24 * time.Hour

// Seen is when a client was first and last seen, whether it is new, and
// whether it was online in each hour of the last week, oldest first, ending
// with this one.
type Seen struct {
	First time.Time `json:"first"`
	Last  time.Time `json:"last"`
	New   bool      `json:"new,omitempty"`
	Hours []bool    `json:"hours"`
}

// Fact is one line of a thing and one column of its list. Its Label's key,
// which is also its column's identifier in the address, must be the same on
// every thing of its kind.
type Fact struct {
	Label Text `json:"label"`
	Value Text `json:"value"`
}

// Tie joins a thing to another of its source, a client to the port it is on:
// Role says what the other is to it, as a message.
type Tie struct {
	Kind string `json:"kind"`
	ID   string `json:"id"`
	Role Text   `json:"role"`
}

// Meter is how full something is. It is grey however full, since Overlook
// draws no line of its own for too full; its tone is orange or red where a
// source says it is a problem, and any other tone is drawn grey.
type Meter struct {
	// Label names a figure's meter, such as Battery; a row's meter has the
	// row's title.
	Label *Text   `json:"label,omitempty"`
	Used  float64 `json:"used"`
	Total float64 `json:"total"`
	Tone  string  `json:"tone,omitempty"`
	// FullIn is a store's forecast: about how many days until it is full,
	// from its room by the hour in the memory. Zero while there is none.
	FullIn int `json:"fullIn,omitempty"`
}

// Figure is a number for today, sometimes with the hours that make it up or
// the shares it splits into, and sometimes sharing a tile with others.
type Figure struct {
	Area string `json:"area"`
	// Icon is one of the page's own icons, such as shield or photos.
	Icon   string  `json:"icon"`
	Label  Text    `json:"label"`
	Value  float64 `json:"value"`
	Unit   *Text   `json:"unit,omitempty"`
	Detail *Text   `json:"detail,omitempty"`
	Tone   string  `json:"tone,omitempty"`
	// Hours are the last 24 hours, oldest first, ending with this one:
	// ticks under the figure, and a chart of their own on the overview.
	Hours []float64 `json:"hours,omitempty"`
	// Within is the part of each of the hours its label names, such as the
	// blocked lookups.
	Within *Series `json:"within,omitempty"`
	// Shares split the figure into its parts, such as each person's photos,
	// drawn as one bar under it.
	Shares []Share `json:"shares,omitempty"`
	// Join names the tile it shares with the other figures of the same Join
	// key, such as films and shows in one library, whichever sources give
	// them. With more than one there, the page draws them as one tile under
	// Join's words: the first one's number and unit, the others' after it,
	// and a bar of each one's Part. Alone, it is a tile of its own.
	Join *Text  `json:"join,omitempty"`
	Part *Share `json:"part,omitempty"`
	// Meters are drawn under the figure, each with its label, such as a
	// battery's charge.
	Meters []Meter `json:"meters,omitempty"`
	// Added is what it grew by on each of the last days, where its source
	// says, such as the photos added.
	Added *Added `json:"added,omitempty"`
	// Adds says the page may add it up with the others that add up and share
	// its label key, such as two resolvers' lookups: their values, their
	// hours and the parts within them hour by hour, their meters, and the
	// numbers in their units and details, which must therefore be counts.
	// The tile it makes is split by source.
	Adds bool `json:"adds,omitempty"`
	// Source is the name of the source it came from, which the reader fills
	// in, as the config gives it.
	Source string `json:"source"`
}

// Added is what a figure grew by on each of the last days, by its source's
// days, oldest first, the last today's so far.
type Added struct {
	Label Text      `json:"label"`
	Days  []float64 `json:"days"`
}

// Share is one part of a figure, such as one person's photos. Its width in
// the bar is its value's share of them all, and its colour its tone or one
// the page picks. Its tooltip is its label over its rows, such as the
// person's photos, videos and space, or over its value and share without.
type Share struct {
	Label Text    `json:"label"`
	Value float64 `json:"value"`
	Tone  string  `json:"tone,omitempty"`
	Rows  []Row   `json:"rows,omitempty"`
}

// Event is something the homelab did this week, as a source remembers it.
type Event struct {
	At   time.Time `json:"at"`
	Area string    `json:"area"`
	// Icon is one of the page's own icons, such as archive.
	Icon string `json:"icon"`
	Tone string `json:"tone,omitempty"`
	Text Text   `json:"text"`
	// Source is the name of the source it came from, which the reader fills
	// in, as the config gives it.
	Source string `json:"source"`
	// Control says the event is a line of the record: a control asked for,
	// refused, done or failed (ADR 0021), and Who is who asked.
	Control bool   `json:"control,omitempty"`
	Who     string `json:"who,omitempty"`
}

// Update is one waiting for the owner's merge.
type Update struct {
	Name string    `json:"name"`
	URL  string    `json:"url"`
	At   time.Time `json:"at"`
	// Source is the name of the source it waits in, such as GitHub, which
	// the reader fills in, as the config gives it.
	Source string `json:"source"`
}

// Parts are what one source gives back, in Overlook's shapes.
type Parts struct {
	Checks   []Check   `json:"checks"`
	Sections []Section `json:"sections"`
	Charts   []Chart   `json:"charts"`
	Figures  []Figure  `json:"figures"`
	Events   []Event   `json:"events"`
	Updates  []Update  `json:"updates"`
	Chores   []Chore   `json:"chores"`
}

// Link is an app or a tool the page links to, from the config.
type Link struct {
	Name string `yaml:"name" json:"name"`
	URL  string `yaml:"url" json:"url"`
	// Icon is a file in icons/, the owner's or one Overlook ships, or a URL.
	Icon string `yaml:"icon" json:"icon,omitempty"`
	// Check is the name of the check that says whether it answers.
	Check string `yaml:"check" json:"check,omitempty"`
	// Engine is the check engine the check is in, when the config names it
	// as Engine/Check, for a name two check engines share; in the snapshot,
	// the one whose check decided its state.
	Engine string `yaml:"-" json:"engine,omitempty"`
	// State is the state of that check, which Decide fills in: up, failing,
	// down or unknown, and unknown with none.
	State       string `yaml:"-" json:"state"`
	Description string `yaml:"description" json:"description,omitempty"`
	// Color is read so that an old config still loads; the page no longer draws
	// it, since colour means a state and nothing else (ADR 0029).
	Color string `yaml:"color" json:"color,omitempty"`
}

// ChoreKinds are the kinds of chore an adapter may name, beside none, each of
// which the page has a group for.
var ChoreKinds = []string{"update", "request", "adopt", "accept", "certificate", "battery"}

// Chore is something the owner does while nothing is broken, which is done
// in the source it waits in, never on the page: one kept on a to-do list,
// done when it's marked done there (ADR 0010), or one a tool keeps, such as
// an update Home Assistant waits to install.
type Chore struct {
	Name string `json:"name"`
	// From is the day it's due from, as YYYY-MM-DD: a day of the viewer's
	// calendar, not a moment. With none, it's due now.
	From string `json:"from,omitempty"`
	Note string `json:"note,omitempty"`
	// URL is where in its source it's done, if the source has a page for it.
	URL string `json:"url,omitempty"`
	// Source is the name of the source it waits in, such as a to-do list or
	// Seerr, which the reader fills in, as the config gives it.
	Source string `json:"source"`
	// Until is the day a certificate to renew ends, as From is written.
	Until string `json:"until,omitempty"`
	// Kind says what there is to do, one of ChoreKinds, for the page to group
	// it by and put in words: a certificate to renew, an update to install, a
	// device to adopt or accept, a request to answer, or a battery to change,
	// whose name says it; with none, it is the owner's own. Thing is the
	// source's own id of it, such as a request's number, where the source has a
	// control that acts on that kind (ADR 0021).
	Kind  string `json:"kind,omitempty"`
	Thing string `json:"thing,omitempty"`
}
