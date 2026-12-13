package unifi

import (
	"context"
	"net/http"
	"strings"

	"github.com/bnlqn/overlook/internal/fetch"
)

// The older API's one command path for a client, which takes the command and
// the client's MAC in a body: it is how UniFi's own page blocks, unblocks and
// kicks a client. Its documented API has no such command.
//
// ponytail: the site is the one called default, which every console has and
// most keep. A console whose clients sit in another site sends the command
// to the wrong one, which the check then reports as not done; a `site:` in
// the config, with its own list built from it, is the upgrade.
const stamgr = older + "default/cmd/stamgr"

// The three controls on a client: a stopping one that keeps it off the network,
// its undo, and a disruptive one that sends it away so that it joins again.
// The key that reads is the key that writes: UniFi's API keys have no read-only
// kind, so the grant and the list are the only fence (ADR 0021).
var (
	block = fetch.Control{
		ID: "block", Level: fetch.Stopping, Method: http.MethodPost, Path: stamgr,
		Body: `{"cmd":"block-sta","mac":"{thing}"}`, Kind: "client", Undo: "unblock",
		Check: blocked(true, "unifi.control.block.done"),
	}
	unblock = fetch.Control{
		ID: "unblock", Level: fetch.Gentle, Method: http.MethodPost, Path: stamgr,
		Body: `{"cmd":"unblock-sta","mac":"{thing}"}`, Kind: "client",
		Check: blocked(false, "unifi.control.unblock.done"),
	}
	reconnect = fetch.Control{
		ID: "reconnect", Level: fetch.Disruptive, Method: http.MethodPost, Path: stamgr,
		Body: `{"cmd":"kick-sta","mac":"{thing}"}`, Kind: "client",
		Check: reconnected,
	}
	controls = []fetch.Control{block, unblock, reconnect}
)

// blocked checks that the console's known clients say the client at mac is,
// or is not, blocked. A blocked client isn't connected, so the connected ones
// can't say.
func blocked(want bool, said string) func(context.Context, fetch.Source, string) fetch.Outcome {
	return func(ctx context.Context, s fetch.Source, mac string) fetch.Outcome {
		var known struct {
			Data []struct {
				MAC     string `json:"mac"`
				Blocked bool   `json:"blocked"`
			} `json:"data"`
		}
		if s.JSON(ctx, older+"default/rest/user", &known) != nil {
			return fetch.Outcome{}
		}
		for _, k := range known.Data {
			if strings.EqualFold(k.MAC, mac) && k.Blocked == want {
				return fetch.Outcome{Done: true, Said: said}
			}
		}
		return fetch.Outcome{}
	}
}

// reconnected checks that the client at mac is connected again, by its
// session being new.
//
// ponytail: "connected for under a minute" is the proof, so a client that
// was that new already passes as soon as the request is taken, as Docker's
// restart does. Better: the time the request was taken, kept with the run.
func reconnected(ctx context.Context, s fetch.Source, mac string) fetch.Outcome {
	var connected struct {
		Data []station `json:"data"`
	}
	if s.JSON(ctx, older+"default/stat/sta", &connected) != nil {
		return fetch.Outcome{}
	}
	for _, c := range connected.Data {
		if strings.EqualFold(c.MAC, mac) && c.Uptime < 60 {
			return fetch.Outcome{Done: true, Said: "unifi.control.reconnect.done"}
		}
	}
	return fetch.Outcome{}
}
