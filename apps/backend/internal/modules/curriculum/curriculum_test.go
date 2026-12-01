package curriculum

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
)

func loadRealBundle(t *testing.T) *Service {
	t.Helper()
	bundlePath := filepath.Join("..", "..", "..", "..", "..", "content", "curriculum", "v1", "bundle.json")
	svc, err := LoadFromFile(bundlePath)
	if err != nil {
		t.Fatalf("load real curriculum bundle from %s: %v", bundlePath, err)
	}
	return svc
}

func TestCurriculumTracksLessonsAndSearch(t *testing.T) {
	svc := loadRealBundle(t)

	currVer, k8sVer := svc.Version()
	if currVer == "" || k8sVer == "" {
		t.Fatalf("expected non-empty versions, got %q %q", currVer, k8sVer)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/curriculum/tracks", svc.HandleTracks)
	mux.HandleFunc("GET /api/v1/curriculum/lessons/{id}", svc.HandleLessonByID)
	mux.HandleFunc("GET /api/v1/search", svc.HandleSearch)

	// 1. Tracks endpoint returns all 11 tracks
	tracksRec := httptest.NewRecorder()
	mux.ServeHTTP(tracksRec, httptest.NewRequest(http.MethodGet, "/api/v1/curriculum/tracks", nil))
	if tracksRec.Code != http.StatusOK {
		t.Fatalf("expected 200 tracks, got %d", tracksRec.Code)
	}
	var tracksPayload struct {
		Tracks []Track `json:"tracks"`
	}
	if err := json.Unmarshal(tracksRec.Body.Bytes(), &tracksPayload); err != nil {
		t.Fatalf("decode tracks response: %v", err)
	}
	if len(tracksPayload.Tracks) != 11 {
		t.Fatalf("expected 11 tracks, got %d", len(tracksPayload.Tracks))
	}

	// 2. Valid lesson returns 200
	lessonRec := httptest.NewRecorder()
	mux.ServeHTTP(lessonRec, httptest.NewRequest(http.MethodGet, "/api/v1/curriculum/lessons/l0-linux-namespaces", nil))
	if lessonRec.Code != http.StatusOK {
		t.Fatalf("expected 200 lesson, got %d", lessonRec.Code)
	}

	// 3. Unknown lesson returns 404 Problem Details
	missingRec := httptest.NewRecorder()
	mux.ServeHTTP(missingRec, httptest.NewRequest(http.MethodGet, "/api/v1/curriculum/lessons/does-not-exist", nil))
	if missingRec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 missing lesson, got %d", missingRec.Code)
	}

	// 4. Search across concepts/commands
	searchRec := httptest.NewRecorder()
	mux.ServeHTTP(searchRec, httptest.NewRequest(http.MethodGet, "/api/v1/search?q=cgroups", nil))
	if searchRec.Code != http.StatusOK {
		t.Fatalf("expected 200 search, got %d", searchRec.Code)
	}
	var searchPayload struct {
		Count   int            `json:"count"`
		Results []SearchResult `json:"results"`
	}
	if err := json.Unmarshal(searchRec.Body.Bytes(), &searchPayload); err != nil {
		t.Fatalf("decode search: %v", err)
	}
	if searchPayload.Count == 0 {
		t.Fatal("expected at least 1 search match for 'cgroups'")
	}
}

func TestLoadFromBytesInvalid(t *testing.T) {
	if _, err := LoadFromBytes([]byte(`{invalid`)); err == nil {
		t.Fatal("expected error for malformed JSON")
	}
	if _, err := LoadFromBytes([]byte(`{"tracks":[]}`)); err == nil {
		t.Fatal("expected error for empty curriculum bundle")
	}
}
