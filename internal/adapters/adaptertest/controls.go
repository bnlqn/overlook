package adaptertest

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"

	"github.com/bnlqn/overlook/internal/fetch"
	"github.com/bnlqn/overlook/web"
)

// Controls holds the list of controls an adapter declares in s to what it
// sends (ADR 0021): the list must pass fetch's check, each control must say
// what it acts on, and sending each one must reach a source as exactly the
// method and path the list holds, with the write key and none other, and
// nothing besides. s is the adapter's source as its Check makes it, with its
// write key set, and is sent to a server of the test's own.
func Controls(tb testing.TB, s fetch.Source) {
	tb.Helper()
	var mu sync.Mutex
	var got []string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		b, _ := io.ReadAll(r.Body)
		got = append(got, strings.TrimSpace(r.Method+" "+r.URL.EscapedPath()+" "+string(b)))
		mu.Unlock()
		w.WriteHeader(http.StatusNoContent)
	}))
	defer srv.Close()
	s.URL, s.CA, s.ServerName, s.Login = srv.URL, "", "", nil
	if err := s.Check(); err != nil {
		tb.Fatal(err)
	}
	if !s.CanWrite() {
		tb.Fatal("the source has controls but no key that can write")
	}
	for _, c := range s.Controls {
		if c.Kind == "" {
			tb.Errorf("control %s doesn't say what it acts on", c.ID)
		}
		// A control that reads the source for its path can't be sent to a
		// server that knows nothing: its adapter's own test sends it to one
		// that answers the read, and holds the path it sends.
		if c.Where != nil {
			continue
		}
		mu.Lock()
		got = nil
		mu.Unlock()
		if err := s.Do(context.Background(), c, "thing"); err != nil {
			tb.Errorf("control %s: %v", c.ID, err)
			continue
		}
		want := strings.TrimSpace(c.Method + " " + strings.Replace(c.Path, "{thing}", "thing", 1) + " " + strings.Replace(c.Body, "{thing}", "thing", 1))
		mu.Lock()
		if len(got) != 1 || got[0] != want {
			tb.Errorf("control %s sent %v, its list says %s", c.ID, got, want)
		}
		mu.Unlock()
	}
}

// ControlWords fails tb for each of the page's words a control of s needs
// that the English table lacks, so that no owner is shown a key where a word
// should be: for a control called restart of the adapter docker, they are
// docker.control.restart. followed by pill, signin, title, about, verb and
// running. The sentence a control's Check says is checked where its Outcome
// is made, as every other message is (ADR 0006).
func ControlWords(tb testing.TB, adapter string, s fetch.Source) {
	tb.Helper()
	english, err := web.English()
	if err != nil {
		tb.Fatal(err)
	}
	for _, key := range missingControlWords(english, adapter, s) {
		tb.Errorf("the English table lacks %s", key)
	}
}

func missingControlWords(english map[string]any, adapter string, s fetch.Source) []string {
	var missing []string
	for _, c := range s.Controls {
		for _, part := range []string{"pill", "signin", "title", "about", "verb", "running"} {
			if key := adapter + ".control." + c.ID + "." + part; english[key] == nil {
				missing = append(missing, key)
			}
		}
	}
	return missing
}
