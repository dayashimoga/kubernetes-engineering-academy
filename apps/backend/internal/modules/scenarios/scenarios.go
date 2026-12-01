package scenarios

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/labs"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
)

// ManifestFile defines a YAML fixture applied during scenario setup.
type ManifestFile struct {
	Filename string `json:"filename"`
	YAML     string `json:"yaml"`
}

// FaultInjector defines a deterministic broken resource or policy injected cleanly into the lab cluster.
type FaultInjector struct {
	ID          string `json:"id"`
	Type        string `json:"type"`
	Description string `json:"description"`
	Filename    string `json:"filename"`
	YAML        string `json:"yaml"`
}

// OfficialRef links to official Kubernetes documentation.
type OfficialRef struct {
	Label string `json:"label"`
	URL   string `json:"url"`
}

// Definition mirrors scenario.schema.json.
type Definition struct {
	ID               string               `json:"id"`
	Version          string               `json:"version"`
	Title            string               `json:"title"`
	Category         string               `json:"category"`
	Difficulty       string               `json:"difficulty"`
	Runtime          string               `json:"runtime"`
	EstimatedMinutes int                  `json:"estimatedMinutes"`
	CertDomains      []string             `json:"certDomains"`
	RelatedLessonIDs []string             `json:"relatedLessonIds"`
	Symptoms         []string             `json:"symptoms"`
	InitialTelemetry string               `json:"initialTelemetry"`
	SetupManifests   []ManifestFile       `json:"setupManifests"`
	FaultInjectors   []FaultInjector      `json:"faultInjectors"`
	Hints            []string             `json:"hints"`
	Assertions       []labs.AssertionSpec `json:"assertions"`
	PostMortem       string               `json:"postMortem"`
	OfficialRefs     []OfficialRef        `json:"officialRefs"`
}

// Catalog matches content/scenarios/catalog.json.
type Catalog struct {
	SchemaVersion  string       `json:"schemaVersion"`
	CatalogVersion string       `json:"catalogVersion"`
	Scenarios      []Definition `json:"scenarios"`
}

// AttemptRecord stores objective server-side grading outcomes for learner portfolio history.
type AttemptRecord struct {
	ScenarioID  string                   `json:"scenarioId"`
	SessionID   string                   `json:"sessionId"`
	Passed      bool                     `json:"passed"`
	Score       int                      `json:"score"`
	Evaluations []labs.AssertionEvaluation `json:"evaluations"`
	GradedAt    time.Time                `json:"gradedAt"`
}

// Service manages scenario catalog lookups, real fault-injection launches, and objective cluster grading.
type Service struct {
	catalog  Catalog
	byID     map[string]Definition
	sessions *labs.SessionsHandler

	mu       sync.RWMutex
	attempts []AttemptRecord
}

// LoadFromFile reads and indexes content/scenarios/catalog.json.
func LoadFromFile(path string, sessions *labs.SessionsHandler) (*Service, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read scenario catalog %s: %w", path, err)
	}
	return LoadFromBytes(raw, sessions)
}

// LoadFromBytes parses a scenario catalog JSON payload.
func LoadFromBytes(raw []byte, sessions *labs.SessionsHandler) (*Service, error) {
	var cat Catalog
	if err := json.Unmarshal(raw, &cat); err != nil {
		return nil, fmt.Errorf("parse scenario catalog: %w", err)
	}
	if cat.CatalogVersion == "" || len(cat.Scenarios) == 0 {
		return nil, fmt.Errorf("scenario catalog missing catalogVersion or scenarios")
	}
	byID := make(map[string]Definition, len(cat.Scenarios))
	for _, s := range cat.Scenarios {
		byID[s.ID] = s
	}
	return &Service{
		catalog:  cat,
		byID:     byID,
		sessions: sessions,
		attempts: make([]AttemptRecord, 0),
	}, nil
}

// HandleList handles GET /api/v1/scenarios?category=...&difficulty=...&cert=...
func (s *Service) HandleList(w http.ResponseWriter, r *http.Request) {
	catFilter := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("category")))
	diffFilter := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("difficulty")))
	certFilter := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("cert")))

	out := make([]Definition, 0, len(s.catalog.Scenarios))
	for _, item := range s.catalog.Scenarios {
		if catFilter != "" && strings.ToLower(item.Category) != catFilter {
			continue
		}
		if diffFilter != "" && strings.ToLower(item.Difficulty) != diffFilter {
			continue
		}
		if certFilter != "" && !slices.Contains(item.CertDomains, certFilter) {
			continue
		}
		out = append(out, item)
	}

	writeJSON(w, http.StatusOK, map[string]any{
		"catalogVersion": s.catalog.CatalogVersion,
		"count":          len(out),
		"scenarios":      out,
	})
}

// HandleGet handles GET /api/v1/scenarios/{id}.
func (s *Service) HandleGet(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(r.PathValue("id"))
	scn, ok := s.byID[id]
	if !ok {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/scenario-not-found",
			Title:  "Scenario Not Found",
			Status: http.StatusNotFound,
			Detail: fmt.Sprintf("Scenario %q was not found.", id),
			Code:   "SCENARIO_NOT_FOUND",
		})
		return
	}
	writeJSON(w, http.StatusOK, scn)
}

// HandleStart handles POST /api/v1/scenarios/{id}/start.
// Provisions a real cluster via labs.SessionsHandler, applies setup manifests, and injects fault fixtures.
func (s *Service) HandleStart(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(r.PathValue("id"))
	scn, ok := s.byID[id]
	if !ok {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/scenario-not-found",
			Title:  "Scenario Not Found",
			Status: http.StatusNotFound,
			Detail: fmt.Sprintf("Scenario %q was not found.", id),
			Code:   "SCENARIO_NOT_FOUND",
		})
		return
	}

	var req struct {
		Runtime string `json:"runtime"`
	}
	if r.Body != nil {
		_ = json.NewDecoder(http.MaxBytesReader(w, r.Body, 8<<10)).Decode(&req)
	}
	runtimeKind := strings.TrimSpace(req.Runtime)
	if runtimeKind == "" {
		runtimeKind = scn.Runtime
	}

	manifests := make([]string, 0, len(scn.SetupManifests)+len(scn.FaultInjectors))
	for _, m := range scn.SetupManifests {
		manifests = append(manifests, m.YAML)
	}
	faultIDs := make([]string, 0, len(scn.FaultInjectors))
	for _, f := range scn.FaultInjectors {
		manifests = append(manifests, f.YAML)
		faultIDs = append(faultIDs, f.ID)
	}

	created, err := s.sessions.ProvisionWithManifests(r.Context(), runtimeKind, scn.ID, manifests)
	if err != nil {
		labs.WriteRuntimeError(w, r, err)
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"scenarioId":       scn.ID,
		"session":          created.Session,
		"terminalToken":    created.TerminalToken,
		"injectedFaults":   faultIDs,
		"initialTelemetry": scn.InitialTelemetry,
	})
}

// HandleGrade handles POST /api/v1/scenarios/{id}/grade.
func (s *Service) HandleGrade(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(r.PathValue("id"))
	scn, ok := s.byID[id]
	if !ok {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/scenario-not-found",
			Title:  "Scenario Not Found",
			Status: http.StatusNotFound,
			Detail: fmt.Sprintf("Scenario %q was not found.", id),
			Code:   "SCENARIO_NOT_FOUND",
		})
		return
	}

	var req struct {
		SessionID string `json:"sessionId"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8<<10)).Decode(&req); err != nil || strings.TrimSpace(req.SessionID) == "" {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/validation-error",
			Title:  "Session ID Required",
			Status: http.StatusUnprocessableEntity,
			Detail: "sessionId is required to grade a live scenario cluster.",
			Code:   "MISSING_SESSION_ID",
		})
		return
	}

	gradeRes, err := s.sessions.EvaluateAssertions(r.Context(), req.SessionID, scn.Assertions)
	if err != nil {
		labs.WriteRuntimeError(w, r, err)
		return
	}

	attempt := AttemptRecord{
		ScenarioID:  scn.ID,
		SessionID:   req.SessionID,
		Passed:      gradeRes.Passed,
		Score:       gradeRes.Score,
		Evaluations: gradeRes.Evaluations,
		GradedAt:    time.Now().UTC(),
	}
	s.mu.Lock()
	s.attempts = append(s.attempts, attempt)
	s.mu.Unlock()

	payload := map[string]any{
		"attempt": attempt,
	}
	if gradeRes.Passed {
		payload["postMortem"] = scn.PostMortem
	}
	writeJSON(w, http.StatusOK, payload)
}

// AttemptsSnapshot returns a copy of graded scenario attempts for portfolio reporting.
func (s *Service) AttemptsSnapshot() []AttemptRecord {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]AttemptRecord, len(s.attempts))
	copy(out, s.attempts)
	return out
}

// HandleAttempts handles GET /api/v1/scenarios/attempts.
func (s *Service) HandleAttempts(w http.ResponseWriter, r *http.Request) {
	s.mu.RLock()
	out := make([]AttemptRecord, len(s.attempts))
	copy(out, s.attempts)
	s.mu.RUnlock()
	writeJSON(w, http.StatusOK, map[string]any{"attempts": out})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
