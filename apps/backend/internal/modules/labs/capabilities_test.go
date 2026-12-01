package labs

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestProbeLocalAgent(t *testing.T) {
	ctx := context.Background()

	if capEmpty := ProbeLocalAgent(ctx, ""); capEmpty.Available {
		t.Fatal("expected unavailable when URL is empty")
	}

	readySrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/readyz" {
			w.WriteHeader(http.StatusOK)
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	defer readySrv.Close()

	if capReady := ProbeLocalAgent(ctx, readySrv.URL); !capReady.Available {
		t.Fatalf("expected ready=true, got %+v", capReady)
	}

	unhealthySrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusServiceUnavailable)
	}))
	defer unhealthySrv.Close()

	if capDown := ProbeLocalAgent(ctx, unhealthySrv.URL); capDown.Available || capDown.Reason == "" {
		t.Fatalf("expected unavailable with diagnostic reason, got %+v", capDown)
	}
}
