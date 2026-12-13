package proxmox

import (
	"context"
	"net/http"
	"net/http/httptest"
	"slices"
	"sync"
	"testing"

	"github.com/bnlqn/overlook/internal/adapters/adaptertest"
	"github.com/bnlqn/overlook/internal/control"
	"github.com/bnlqn/overlook/internal/fetch"
)

// A guest is started or shut down through its node: the control finds the node
// and kind from the list of resources, sends only its listed method and path
// with the write key, and says it happened only when the list shows the guest
// running, or stopped (ADR 0021).
func TestPowerControls(t *testing.T) {
	t.Parallel()
	var mu sync.Mutex
	var sent, keys []string
	status := "stopped"
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		if r.Method == http.MethodPost {
			sent, keys = append(sent, r.Method+" "+r.URL.EscapedPath()), append(keys, r.Header.Get("Authorization"))
			_, _ = w.Write([]byte(`{"data":"UPID:nova:0000:0000:0000:qmstart:105:overlook@pve!power:"}`))
			return
		}
		_, _ = w.Write([]byte(`{"data":[{"type":"node","node":"nova","status":"online"},
			{"type":"qemu","node":"nova","vmid":105,"name":"media","status":"` + status + `"},
			{"type":"lxc","node":"nova","vmid":110,"name":"wiki","status":"running"},
			{"type":"qemu","node":"nova","vmid":900,"name":"base","status":"stopped","template":1}]}`))
	}))
	t.Cleanup(srv.Close)
	c := Config{URL: srv.URL, Token: "overlook@pve!overlook", Secret: "0", WriteToken: "overlook@pve!power", WriteSecret: "1", Control: control.Grant{"gentle", "stopping"}}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	s := Adapter.Source(c)
	adaptertest.Controls(t, s)
	adaptertest.ControlWords(t, "proxmox", s)
	start, shutdown := s.Controls[0], s.Controls[1]
	if start.ID != "start" || start.Level != fetch.Gentle || start.Undo != "shutdown" || shutdown.ID != "shutdown" || shutdown.Level != fetch.Stopping || shutdown.Undo != "start" {
		t.Fatalf("%+v %+v", start, shutdown)
	}
	ctx := context.Background()
	if err := s.Do(ctx, start, "105"); err != nil {
		t.Fatal(err)
	}
	if err := s.Do(ctx, shutdown, "110"); err != nil {
		t.Fatal(err)
	}
	if err := s.Do(ctx, start, "900"); err == nil {
		t.Error("a template was started")
	}
	if err := s.Do(ctx, start, "404"); err == nil {
		t.Error("a guest the source doesn't show was started")
	}
	mu.Lock()
	want := []string{"POST /api2/json/nodes/nova/qemu/105/status/start", "POST /api2/json/nodes/nova/lxc/110/status/shutdown"}
	if !slices.Equal(sent, want) {
		t.Errorf("sent %v, want %v", sent, want)
	}
	for _, k := range keys {
		if k != "PVEAPIToken=overlook@pve!power=1" {
			t.Errorf("sent with %q, not the write key", k)
		}
	}
	mu.Unlock()

	// The proof is the list of resources, never the answer to the request.
	if got := start.Check(ctx, c.source, "105"); got.Done || got.Said != "" {
		t.Errorf("a stopped guest was said to be started: %+v", got)
	}
	mu.Lock()
	status = "running"
	mu.Unlock()
	if got := start.Check(ctx, c.source, "105"); !got.Done || got.Said != "proxmox.control.start.done" {
		t.Errorf("%+v", got)
	}
	if got := shutdown.Check(ctx, c.source, "110"); got.Done {
		t.Errorf("a running guest was said to be shut down: %+v", got)
	}
}

// Without a key of its own for writing, no control is offered; a half-given one is refused.
func TestWriteKey(t *testing.T) {
	t.Parallel()
	c := Config{URL: "https://pve.example.com:8006", Token: "overlook@pve!overlook", Secret: "0"}
	if err := c.Check(); err != nil {
		t.Fatal(err)
	}
	if Adapter.Source(c).CanWrite() {
		t.Error("the read key was used to write")
	}
	c.WriteToken = "overlook@pve!power"
	if err := c.Check(); err == nil {
		t.Error("a write token without its secret was taken")
	}
	c.WriteToken, c.WriteSecret = "power", "1"
	if err := c.Check(); err == nil {
		t.Error("a write token that isn't a token's ID was taken")
	}
}
