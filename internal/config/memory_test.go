package config

import (
	"testing"
	"time"
)

func TestMemory(t *testing.T) {
	t.Parallel()
	c, err := Load(write(t, "sources: {}\n"))
	if err != nil {
		t.Fatal(err)
	}
	if got := c.Memory.Clients(); got != 90*24*time.Hour {
		t.Errorf("clients are kept %v by default", got)
	}
	c, err = Load(write(t, "memory:\n  path: /var/lib/overlook\n  keep:\n    clients: 30\n"))
	if err != nil {
		t.Fatal(err)
	}
	if c.Memory.Path != "/var/lib/overlook" || c.Memory.Clients() != 30*24*time.Hour {
		t.Errorf("read %+v", c.Memory)
	}
	for _, bad := range []string{
		"memory:\n  keep:\n    clients: -1\n",
		"memory:\n  keep:\n    clients: 400000\n",
		"memory:\n  keep:\n    notes: 5\n",
	} {
		if _, err := Load(write(t, bad)); err == nil {
			t.Errorf("%q should be refused", bad)
		}
	}
}
