package progress

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/store"
)

func TestProgressHandlersValidationAndIdempotency(t *testing.T) {
	repo := store.NewMemoryRepository()
	h := NewHandler(repo, "1.0.0")

	// Reject malformed JSON
	badReq := httptest.NewRequest(http.MethodPost, "/api/v1/progress/events", bytes.NewBufferString(`{`))
	badRec := httptest.NewRecorder()
	h.HandleEvent(badRec, badReq)
	if badRec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 invalid JSON, got %d", badRec.Code)
	}

	// Reject invalid mode/status/score
	cases := []string{
		`{"lessonId":"","mode":"guided","status":"completed","score":100}`,
		`{"lessonId":"l0","mode":"invalid","status":"completed","score":100}`,
		`{"lessonId":"l0","mode":"guided","status":"unknown","score":100}`,
		`{"lessonId":"l0","mode":"guided","status":"completed","score":120}`,
	}
	for _, body := range cases {
		rec := httptest.NewRecorder()
		h.HandleEvent(rec, httptest.NewRequest(http.MethodPost, "/api/v1/progress/events", bytes.NewBufferString(body)))
		if rec.Code != http.StatusUnprocessableEntity {
			t.Fatalf("expected 422 for %s, got %d", body, rec.Code)
		}
	}

	// Valid create -> 201, replay -> 200 deduplicated
	payload := `{"userId":"u1","lessonId":"l0-linux-namespaces","mode":"guided","status":"completed","score":95,"clientEventId":"evt-1"}`
	rec1 := httptest.NewRecorder()
	h.HandleEvent(rec1, httptest.NewRequest(http.MethodPost, "/api/v1/progress/events", bytes.NewBufferString(payload)))
	if rec1.Code != http.StatusCreated {
		t.Fatalf("expected 201 created, got %d (%s)", rec1.Code, rec1.Body.String())
	}

	rec2 := httptest.NewRecorder()
	h.HandleEvent(rec2, httptest.NewRequest(http.MethodPost, "/api/v1/progress/events", bytes.NewBufferString(payload)))
	if rec2.Code != http.StatusOK {
		t.Fatalf("expected 200 deduplicated replay, got %d", rec2.Code)
	}

	listRec := httptest.NewRecorder()
	h.HandleList(listRec, httptest.NewRequest(http.MethodGet, "/api/v1/progress?userId=u1", nil))
	if listRec.Code != http.StatusOK {
		t.Fatalf("expected 200 list, got %d", listRec.Code)
	}
	var listed struct {
		Records []store.ProgressRecord `json:"records"`
	}
	if err := json.Unmarshal(listRec.Body.Bytes(), &listed); err != nil {
		t.Fatalf("decode list: %v", err)
	}
	if len(listed.Records) != 1 || listed.Records[0].Score != 95 {
		t.Fatalf("unexpected listed progress: %+v", listed.Records)
	}
}
