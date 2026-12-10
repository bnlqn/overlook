package config

import (
	"slices"
	"testing"

	"github.com/bnlqn/overlook/internal/snapshot"
)

const engine = "sources:\n  gatus:\n    - url: http://gatus:8080\n"

func TestThings(t *testing.T) {
	t.Parallel()
	c, err := Load(write(t, engine+`things:
  - thing: guest/Proxmox/105
    check: Gatus/media
    same: host/Beszel/media
  - thing: client/UniFi/00:00:5e:00:53:01
    name: Noor's tablet
    known: true
    person: Noor
  - thing: person/Noor
`))
	if err != nil {
		t.Fatal(err)
	}
	want := []snapshot.Said{
		{Thing: "guest/Proxmox/105", Check: "Gatus/media", Same: "host/Beszel/media"},
		{Thing: "client/UniFi/00:00:5e:00:53:01", Name: "Noor's tablet", Known: true, Person: "Noor"},
		{Thing: "person/Noor"},
	}
	if !slices.Equal(c.Things, want) {
		t.Errorf("read %+v", c.Things)
	}
}

func TestThingsRefusesWhatCannotWork(t *testing.T) {
	t.Parallel()
	for name, bad := range map[string]string{
		"no address":          engine + "things:\n  - name: Tablet\n",
		"no kind of thing":    engine + "things:\n  - thing: toaster/Kitchen/1\n    name: x\n",
		"no source":           engine + "things:\n  - thing: guest/105\n    name: x\n",
		"named twice":         engine + "things:\n  - thing: guest/Proxmox/105\n    name: x\n  - thing: guest/Proxmox/105\n    name: y\n",
		"a check with no one": "things:\n  - thing: guest/Proxmox/105\n    check: media\n",
		"a bad same":          engine + "things:\n  - thing: guest/Proxmox/105\n    same: itself\n",
		"a person with a tie": engine + "things:\n  - thing: person/Noor\n    same: guest/Proxmox/105\n",
		"an unknown key":      engine + "things:\n  - thing: guest/Proxmox/105\n    colour: red\n",
	} {
		if _, err := Load(write(t, bad)); err == nil {
			t.Errorf("%s should be refused", name)
		}
	}
}

// An address is written as the page's close-up has it, with a hash and the
// characters of its URL escaped, and means the same.
func TestThingsAddressesAreAsTheCloseUpHasThem(t *testing.T) {
	t.Parallel()
	c, err := Load(write(t, engine+"things:\n  - thing: '#backup/PBS/vm%2F110'\n    name: Wiki's backup\n"))
	if err != nil {
		t.Fatal(err)
	}
	if got := c.Things[0].Thing; got != "backup/PBS/vm/110" {
		t.Errorf("address %q", got)
	}
}
