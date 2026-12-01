package server

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/curriculum"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/labs"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/config"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/observability"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/store"
)

type failingRepo struct {
	*store.MemoryRepository
}

func (f failingRepo) Ping(context.Context) error {
	return errors.New("database unreachable")
}

func newTestHandler(t *testing.T, repo store.ProgressRepository, localReady bool) http.Handler {
	t.Helper()
	bundlePath := filepath.Join("..", "..", "..", "..", "content", "curriculum", "v1", "bundle.json")
	currSvc, err := curriculum.LoadFromFile(bundlePath)
	if err != nil {
		t.Fatalf("load bundle: %v", err)
	}
	return New(Dependencies{
		Config: config.Config{
			AllowedOrigins: []string{"http://localhost:5173"},
			PodmanMaxGB:    30,
		},
		Metrics:    observability.NewMetrics(),
		Repo:       repo,
		Curriculum: currSvc,
		ProbeAgent: func(context.Context, string) labs.RuntimeCapability {
			if localReady {
				return labs.RuntimeCapability{Available: true, Endpoint: "http://127.0.0.1:8090"}
			}
			return labs.RuntimeCapability{Available: false, Reason: "Podman offline"}
		},
	})
}

func TestServerHealthCapabilitiesCORSAnd404(t *testing.T) {
	h := newTestHandler(t, store.NewMemoryRepository(), false)

	// /healthz
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/healthz", nil))
	if rec.Code != http.StatusOK || rec.Header().Get("X-Content-Type-Options") != "nosniff" {
		t.Fatalf("unexpected healthz response: code=%d headers=%v", rec.Code, rec.Header())
	}

	// /readyz OK
	rRec := httptest.NewRecorder()
	h.ServeHTTP(rRec, httptest.NewRequest(http.MethodGet, "/readyz", nil))
	if rRec.Code != http.StatusOK {
		t.Fatalf("expected 200 readyz, got %d", rRec.Code)
	}

	// /api/v1/capabilities reports strictNoFallback=true and honest local_kind=false
	capRec := httptest.NewRecorder()
	h.ServeHTTP(capRec, httptest.NewRequest(http.MethodGet, "/api/v1/capabilities", nil))
	var caps labs.CapabilitiesResponse
	if err := json.Unmarshal(capRec.Body.Bytes(), &caps); err != nil {
		t.Fatalf("decode capabilities: %v", err)
	}
	if !caps.StrictNoFallback || caps.PodmanMaxGB != 30 || caps.Runtimes["local_kind"].Available {
		t.Fatalf("unexpected capabilities payload: %+v", caps)
	}

	// CORS preflight
	optReq := httptest.NewRequest(http.MethodOptions, "/api/v1/capabilities", nil)
	optReq.Header.Set("Origin", "http://localhost:5173")
	optRec := httptest.NewRecorder()
	h.ServeHTTP(optRec, optReq)
	if optRec.Code != http.StatusNoContent || optRec.Header().Get("Access-Control-Allow-Origin") != "http://localhost:5173" {
		t.Fatalf("unexpected CORS preflight response: %d %v", optRec.Code, optRec.Header())
	}

	// Unmatched route returns RFC 9457 JSON
	nfRec := httptest.NewRecorder()
	h.ServeHTTP(nfRec, httptest.NewRequest(http.MethodGet, "/api/v1/nonexistent", nil))
	if nfRec.Code != http.StatusNotFound || nfRec.Header().Get("Content-Type") != problem.ContentType {
		t.Fatalf("expected 404 Problem Details, got %d (%s)", nfRec.Code, nfRec.Header().Get("Content-Type"))
	}

	// /readyz fails cleanly when store Ping fails
	downHandler := newTestHandler(t, failingRepo{store.NewMemoryRepository()}, false)
	downRec := httptest.NewRecorder()
	downHandler.ServeHTTP(downRec, httptest.NewRequest(http.MethodGet, "/readyz", nil))
	if downRec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 when store unhealthy, got %d", downRec.Code)
	}
}
