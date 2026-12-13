package server

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/bnlqn/overlook/internal/config"
)

func engine(t *testing.T, h http.Handler, method, path, language string) *httptest.ResponseRecorder {
	t.Helper()
	rec := httptest.NewRecorder()
	req := httptest.NewRequestWithContext(t.Context(), method, path, nil)
	if language != "" {
		req.Header.Set("Accept-Language", language)
	}
	h.ServeHTTP(rec, req)
	return rec
}

// An engine asks each finding with a GET and reads the status: 200 while all
// is well, 503 while it isn't, with words saying what it found.
func TestFindingsAnswerAnEngineWith200Or503(t *testing.T) {
	t.Parallel()
	h, err := New(t.Context(), config.Config{}, t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	cases := []struct {
		path   string
		status int
		body   string
	}{
		{"/checks/sources", 200, "Every source answers."},
		{"/checks/sources?source=Nothing", 404, ""},
		{"/checks/new-clients", 200, "No new client."},
		{"/checks/notices/servers", 200, "No source says anything in Servers is wrong."},
		{"/checks/notices/attic", 404, ""},
		{"/checks/room", 503, "two hours of readings"},
		{"/checks/room?days=7", 503, "two hours of readings"},
		{"/checks/room?days=soon", 400, ""},
	}
	for _, c := range cases {
		rec := engine(t, h, http.MethodGet, c.path, "")
		if rec.Code != c.status || !strings.Contains(rec.Body.String(), c.body) {
			t.Errorf("%s: %d %q, want %d with %q", c.path, rec.Code, rec.Body.String(), c.status, c.body)
		}
		if rec.Code == 200 || rec.Code == 503 {
			if rec.Header().Get("Cache-Control") != "no-store" {
				t.Errorf("%s may be cached", c.path)
			}
		}
	}
}

// The words are in the language the engine sends, else English, and Overlook
// answers a finding to a GET only.
func TestFindingsSpeakTheEnginesLanguageAndOnlyAnswerGET(t *testing.T) {
	t.Parallel()
	h, err := New(t.Context(), config.Config{}, t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	fr := engine(t, h, http.MethodGet, "/checks/sources", "fr-FR,fr;q=0.9")
	en := engine(t, h, http.MethodGet, "/checks/sources", "xx")
	if fr.Body.String() == en.Body.String() || fr.Header().Get("Content-Language") != "fr" || en.Header().Get("Content-Language") != "en" {
		t.Errorf("fr %q (%s), en %q (%s)", fr.Body, fr.Header().Get("Content-Language"), en.Body, en.Header().Get("Content-Language"))
	}
	if rec := engine(t, h, http.MethodPost, "/checks/sources", ""); rec.Code != http.StatusMethodNotAllowed {
		t.Errorf("POST: %d", rec.Code)
	}
}
