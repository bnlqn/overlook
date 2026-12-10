package server

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/bnlqn/overlook/internal/memory"
)

func TestLookupsAreTurnedOnByTheOwnerSignedIn(t *testing.T) {
	t.Parallel()
	o := newOwner(t, true)
	on := func() map[string]any { return map[string]any{"on": true} }
	if rec := o.to(t, "/lookups", map[string]any{"on": true, "token": "wrong"}, func(r *http.Request) { r.AddCookie(o.cookie) }); rec.Code != http.StatusForbidden {
		t.Errorf("a wrong token: %d", rec.Code)
	}
	if rec := o.to(t, "/lookups", map[string]any{"on": true, "token": o.token}, nil); rec.Code != http.StatusUnauthorized {
		t.Errorf("not signed in: %d", rec.Code)
	}
	if rec := o.to(t, "/lookups", on(), func(r *http.Request) { r.Header.Set("Origin", "https://elsewhere.example.com") }); rec.Code != http.StatusForbidden {
		t.Errorf("another site: %d", rec.Code)
	}
	if o.mem.Lookups() {
		t.Fatal("a refused request turned lookups on")
	}
	if rec := o.to(t, "/lookups", on(), nil); rec.Code != http.StatusNoContent {
		t.Fatalf("signed in: %d %s", rec.Code, rec.Body)
	}
	if !o.mem.Lookups() {
		t.Error("lookups are not on")
	}
	// The change is in the record, after the sign-in, with no more than that it was made.
	got := o.mem.Entries(time.Now().Add(-time.Hour), 10)
	if len(got) != 2 || got[0].Control != "lookups" || got[0].Name != "on" || got[0].Outcome != "done" {
		t.Errorf("record %+v", got)
	}
	var out struct {
		Lookups  bool `json:"lookups"`
		Password bool `json:"password"`
		Record   []struct{ Control string }
	}
	if err := json.Unmarshal(get(t, o.h, "/settings.json").Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	if !out.Lookups || !out.Password || len(out.Record) != 2 || out.Record[0].Control != "lookups" {
		t.Errorf("settings %+v", out)
	}
}

func TestLookupsStayOffWithNoPassword(t *testing.T) {
	t.Parallel()
	o := newOwner(t, false)
	rec := o.to(t, "/lookups", map[string]any{"on": true}, nil)
	if rec.Code != http.StatusForbidden {
		t.Errorf("%d %q", rec.Code, rec.Body)
	}
	if o.mem.Lookups() || len(o.mem.Entries(time.Now().Add(-time.Hour), 10)) != 0 {
		t.Error("something was kept")
	}
	body := get(t, o.h, "/settings.json").Body.String()
	if !strings.Contains(body, `"password":false`) || !strings.Contains(body, `"lookups":false`) {
		t.Errorf("settings %s", body)
	}
}

func TestSettingsNeverHoldASecret(t *testing.T) {
	t.Parallel()
	o := newOwner(t, true)
	if _, err := o.mem.Asked(memory.Entry{At: time.Now(), Who: "owner", Control: "signin", Outcome: "refused"}); err != nil {
		t.Fatal(err)
	}
	body := get(t, o.h, "/settings.json").Body.String()
	for _, secret := range []string{"pbkdf2", "open sesame", "overlook_session"} {
		if strings.Contains(body, secret) {
			t.Errorf("settings say %q", secret)
		}
	}
	if !strings.Contains(body, `"control":"signin"`) {
		t.Errorf("the sign-in is not in the record: %s", body)
	}
}
