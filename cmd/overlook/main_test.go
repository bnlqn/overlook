package main

import (
	"bytes"
	"strings"
	"testing"

	"github.com/bnlqn/overlook/internal/access"
)

// `overlook password` prints the line for .env, and only the hash.
func TestPassword(t *testing.T) {
	t.Parallel()
	var out, prompt bytes.Buffer
	if err := password(strings.NewReader("open sesame\n"), &out, &prompt); err != nil {
		t.Fatal(err)
	}
	line := strings.TrimSpace(out.String())
	hash, ok := strings.CutPrefix(line, "OVERLOOK_PASSWORD_HASH=")
	if !ok || !access.Verify(hash, "open sesame") {
		t.Fatalf("not the line for .env: %q", line)
	}
	if strings.Contains(out.String()+prompt.String(), "open sesame") {
		t.Fatal("the password was printed")
	}
	for _, empty := range []string{"", "\n"} {
		if err := password(strings.NewReader(empty), &out, &prompt); err == nil {
			t.Errorf("%q gave a hash", empty)
		}
	}
}
