package observability

import (
	"bytes"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestMiddlewareAndMetrics(t *testing.T) {
	var logBuf bytes.Buffer
	logger := slog.New(slog.NewJSONHandler(&logBuf, nil))
	metrics := NewMetrics()

	var capturedID string
	next := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		capturedID = RequestID(r.Context())
		w.WriteHeader(http.StatusInternalServerError)
	})

	wrapped := Middleware(logger, metrics, next)

	// Auto-generated request ID path
	req := httptest.NewRequest(http.MethodGet, "/boom", nil)
	rec := httptest.NewRecorder()
	wrapped.ServeHTTP(rec, req)

	if capturedID == "" || rec.Header().Get("X-Request-Id") != capturedID {
		t.Fatalf("expected generated X-Request-Id, got %q", capturedID)
	}

	// Explicit request ID path
	req2 := httptest.NewRequest(http.MethodGet, "/ok", nil)
	req2.Header.Set("X-Request-Id", "req-custom-123")
	rec2 := httptest.NewRecorder()
	Middleware(logger, metrics, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	})).ServeHTTP(rec2, req2)

	if rec2.Header().Get("X-Request-Id") != "req-custom-123" {
		t.Fatalf("expected preserved X-Request-Id, got %q", rec2.Header().Get("X-Request-Id"))
	}

	mRec := httptest.NewRecorder()
	metrics.Handler().ServeHTTP(mRec, httptest.NewRequest(http.MethodGet, "/metrics", nil))
	body := mRec.Body.String()
	if !strings.Contains(body, "kea_http_requests_total 2") || !strings.Contains(body, "kea_http_requests_5xx_total 1") {
		t.Fatalf("unexpected Prometheus metrics output:\n%s", body)
	}
	if !strings.Contains(logBuf.String(), "req-custom-123") {
		t.Fatalf("expected structured log entry with request_id, got %s", logBuf.String())
	}
}
