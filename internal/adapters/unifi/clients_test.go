package unifi

import "testing"

// UniFi's clients come and go while nobody looks, so it is read every five
// minutes for them (ADR 0022).
func TestUniFiGivesClients(t *testing.T) {
	t.Parallel()
	if !Adapter.Clients {
		t.Error("UniFi gives clients")
	}
}
