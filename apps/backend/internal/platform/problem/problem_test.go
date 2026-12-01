package problem

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestWriteProblemDetails(t *testing.T) {
	rec := httptest.NewRecorder()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/labs/sessions", nil)

	Write(rec, req, Detail{
		Status:      http.StatusServiceUnavailable,
		Detail:      "Podman machine stopped.",
		Code:        "RUNTIME_UNAVAILABLE",
		Remediation: "Start Podman machine before launching local labs.",
	})

	if rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503, got %d", rec.Code)
	}
	if ct := rec.Header().Get("Content-Type"); ct != ContentType {
		t.Fatalf("unexpected Content-Type: %s", ct)
	}

	var decoded Detail
	if err := json.Unmarshal(rec.Body.Bytes(), &decoded); err != nil {
		t.Fatalf("decode problem json: %v", err)
	}
	if decoded.Instance != "/api/v1/labs/sessions" || decoded.Title != "Service Unavailable" || decoded.Code != "RUNTIME_UNAVAILABLE" {
		t.Fatalf("unexpected decoded problem: %+v", decoded)
	}
}
