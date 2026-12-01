package exams

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/curriculum"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/studio"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/store"
)

func TestExamLifecycleTimerExpiryAndPortfolio(t *testing.T) {
	bundlePath := filepath.Join("..", "..", "..", "..", "..", "content", "curriculum", "v1", "bundle.json")
	currSvc, err := curriculum.LoadFromFile(bundlePath)
	if err != nil {
		t.Fatalf("load bundle: %v", err)
	}
	repo := store.NewMemoryRepository()
	studioSvc := studio.NewService()
	svc := NewService(currSvc, repo, nil, studioSvc)

	baseNow := time.Date(2026, 12, 1, 12, 0, 0, 0, time.UTC)
	svc.nowFn = func() time.Time { return baseNow }

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/exams/blueprints", svc.HandleBlueprints)
	mux.HandleFunc("POST /api/v1/exams/start", svc.HandleStart)
	mux.HandleFunc("POST /api/v1/exams/{id}/submit", svc.HandleSubmit)
	mux.HandleFunc("GET /api/v1/exams/attempts", svc.HandleAttempts)
	mux.HandleFunc("GET /api/v1/portfolio/{userId}", svc.HandlePortfolio)

	// 1. All 5 CNCF blueprints exposed
	bpRec := httptest.NewRecorder()
	mux.ServeHTTP(bpRec, httptest.NewRequest(http.MethodGet, "/api/v1/exams/blueprints", nil))
	if bpRec.Code != http.StatusOK || !strings.Contains(bpRec.Body.String(), "KCNA") || !strings.Contains(bpRec.Body.String(), "CKS") {
		t.Fatalf("unexpected blueprints response: %d %s", bpRec.Code, bpRec.Body.String())
	}

	// 2. Start KCNA timed sprint
	startRec := httptest.NewRecorder()
	mux.ServeHTTP(startRec, httptest.NewRequest(http.MethodPost, "/api/v1/exams/start", bytes.NewBufferString(`{"certCode":"KCNA","userId":"learner-9"}`)))
	if startRec.Code != http.StatusCreated {
		t.Fatalf("expected 201 start exam, got %d %s", startRec.Code, startRec.Body.String())
	}
	var started ExamAttempt
	if err := json.Unmarshal(startRec.Body.Bytes(), &started); err != nil {
		t.Fatal(err)
	}
	if len(started.Questions) == 0 {
		t.Fatal("expected KCNA exam populated with curriculum knowledge checks")
	}

	// Build 100% correct submission from stored answer key
	answers := make(map[string]int, len(started.Questions))
	for _, q := range started.Questions {
		answers[q.ID] = svc.attempts[started.ID].answerKey[q.ID].CorrectIndex
	}
	subBody, _ := json.Marshal(map[string]any{"answers": answers})

	subRec := httptest.NewRecorder()
	mux.ServeHTTP(subRec, httptest.NewRequest(http.MethodPost, "/api/v1/exams/"+started.ID+"/submit", bytes.NewReader(subBody)))
	if subRec.Code != http.StatusOK {
		t.Fatalf("expected 200 submit, got %d %s", subRec.Code, subRec.Body.String())
	}
	var graded ExamAttempt
	_ = json.Unmarshal(subRec.Body.Bytes(), &graded)
	if !graded.Passed || graded.Score != 100 {
		t.Fatalf("expected 100%% passing grade, got passed=%v score=%d", graded.Passed, graded.Score)
	}

	// 3. Late submission after EndsAt rejects with 409 EXAM_EXPIRED
	svc.nowFn = func() time.Time { return baseNow.Add(60 * time.Minute) }
	lateRec := httptest.NewRecorder()
	mux.ServeHTTP(lateRec, httptest.NewRequest(http.MethodPost, "/api/v1/exams/"+started.ID+"/submit", bytes.NewReader(subBody)))
	if lateRec.Code != http.StatusConflict {
		t.Fatalf("expected 409 EXAM_EXPIRED after deadline, got %d", lateRec.Code)
	}

	// 4. Verifiable portfolio endpoint returns learner exam attempt
	portRec := httptest.NewRecorder()
	mux.ServeHTTP(portRec, httptest.NewRequest(http.MethodGet, "/api/v1/portfolio/learner-9", nil))
	if portRec.Code != http.StatusOK || !strings.Contains(portRec.Body.String(), started.ID) {
		t.Fatalf("unexpected portfolio response: %d %s", portRec.Code, portRec.Body.String())
	}
}
