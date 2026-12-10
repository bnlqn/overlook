package server

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"

	"github.com/bnlqn/overlook/internal/config"
	"github.com/bnlqn/overlook/internal/memory"
	"github.com/bnlqn/overlook/internal/snapshot"
)

func memoryOf(t *testing.T, c config.Config, dir string) snapshot.Memory {
	t.Helper()
	h, err := New(t.Context(), c, dir)
	if err != nil {
		t.Fatal(err)
	}
	var snap snapshot.Snapshot
	if err := json.Unmarshal(get(t, h, "/snapshot").Body.Bytes(), &snap); err != nil {
		t.Fatal(err)
	}
	return snap.Memory
}

// The memory is in the config's folder, or where the config says.
func TestMemoryIsKeptInTheConfigsFolderOrWhereItSays(t *testing.T) {
	t.Parallel()
	dir, elsewhere := t.TempDir(), filepath.Join(t.TempDir(), "state")
	if m := memoryOf(t, config.Config{}, dir); !m.Kept {
		t.Errorf("no memory in the config's folder: %+v", m)
	}
	if _, err := os.Stat(filepath.Join(dir, memory.File)); err != nil {
		t.Error(err)
	}
	if m := memoryOf(t, config.Config{Memory: config.Memory{Path: elsewhere}}, dir); !m.Kept {
		t.Errorf("no memory at memory.path: %+v", m)
	}
	if _, err := os.Stat(filepath.Join(elsewhere, memory.File)); err != nil {
		t.Error(err)
	}
}

// A homelab with nowhere to write still works, and the snapshot says why it
// has no memory.
func TestWithNowhereToWriteOverlookStillWorks(t *testing.T) {
	t.Parallel()
	if os.Getuid() == 0 {
		t.Skip("root can write anywhere")
	}
	dir := t.TempDir()
	if err := os.Chmod(dir, 0o500); err != nil { //nolint:gosec // a folder to be read-only
		t.Fatal(err)
	}
	m := memoryOf(t, config.Config{}, dir)
	if m.Kept || m.Why == nil || m.Why.Key != "memory.why.folder" || m.Why.Args["path"] != dir {
		t.Errorf("memory: %+v, %+v", m, m.Why)
	}
}
