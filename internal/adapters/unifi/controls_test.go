package unifi

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/bnlqn/overlook/internal/adapters/adaptertest"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
)

// Block, unblock and reconnect are each one POST to the console's stamgr
// command with a fixed body naming the client's MAC, sent with the API key and
// nothing else (ADR 0021), and each is said to have happened only when the
// console says so on reading again.
func TestClientControls(t *testing.T) {
	t.Parallel()
	c := Config{URL: "https://unifi.example.com", Key: "0123abcd", Control: control.Grant{"block", "unblock", "reconnect"}}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	s := Adapter.Source(c)
	adaptertest.Controls(t, s)
	adaptertest.ControlWords(t, "unifi", s)
	block, unblock, reconnect := s.Controls[0], s.Controls[1], s.Controls[2]
	const stamgr = "/proxy/network/api/s/default/cmd/stamgr"
	for _, w := range []struct {
		c           fetch.Control
		id, body    string
		level, undo string
	}{
		{block, "block", `{"cmd":"block-sta","mac":"{thing}"}`, "stopping", "unblock"},
		{unblock, "unblock", `{"cmd":"unblock-sta","mac":"{thing}"}`, "gentle", ""},
		{reconnect, "reconnect", `{"cmd":"kick-sta","mac":"{thing}"}`, "disruptive", ""},
	} {
		if w.c.ID != w.id || w.c.Path != stamgr || w.c.Body != w.body || string(w.c.Level) != w.level || w.c.Undo != w.undo || w.c.Kind != "client" {
			t.Errorf("%+v", w.c)
		}
	}

	const mac = "00:00:5e:00:53:21"
	for _, tc := range []struct {
		c      fetch.Control
		path   string
		answer string
		done   bool
		said   string
	}{
		{block, "/rest/user", `{"data":[{"mac":"` + mac + `","blocked":true}]}`, true, "unifi.control.block.done"},
		{block, "/rest/user", `{"data":[{"mac":"` + mac + `"}]}`, false, ""},
		{block, "/rest/user", `{"data":[{"mac":"00:00:5e:00:53:99","blocked":true}]}`, false, ""},
		{unblock, "/rest/user", `{"data":[{"mac":"` + mac + `","blocked":false}]}`, true, "unifi.control.unblock.done"},
		{unblock, "/rest/user", `{"data":[{"mac":"` + mac + `","blocked":true}]}`, false, ""},
		{reconnect, "/stat/sta", `{"data":[{"mac":"` + mac + `","uptime":4}]}`, true, "unifi.control.reconnect.done"},
		{reconnect, "/stat/sta", `{"data":[{"mac":"` + mac + `","uptime":7200}]}`, false, ""},
		{reconnect, "/stat/sta", `{"data":[]}`, false, ""},
	} {
		var asked string
		srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			asked = r.URL.Path
			_, _ = w.Write([]byte(tc.answer))
		}))
		cc := Config{URL: srv.URL, Key: "0123abcd"}
		if err := cc.Check(); err != nil {
			t.Fatal(err)
		}
		got := tc.c.Check(context.Background(), cc.source, mac)
		srv.Close()
		if got.Done != tc.done || got.Said != tc.said || asked != "/proxy/network/api/s/default"+tc.path {
			t.Errorf("%s with %s: %+v, read %s", tc.c.ID, tc.answer, got, asked)
		}
	}
}
