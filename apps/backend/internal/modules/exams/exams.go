package exams

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/curriculum"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/scenarios"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/studio"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/store"
)

// DomainWeight captures an official certification domain weight.
type DomainWeight struct {
	Name   string `json:"name"`
	Weight int    `json:"weight"`
}

// CertBlueprint describes a CNCF certification practice exam specification.
type CertBlueprint struct {
	Code             string         `json:"code"`
	Name             string         `json:"name"`
	Format           string         `json:"format"`
	DurationMinutes  int            `json:"durationMinutes"`
	PassingPercent   int            `json:"passingPercent"`
	MappedTracks     []string       `json:"mappedTracks"`
	PracticalLabs    []string       `json:"practicalScenarios"`
	Domains          []DomainWeight `json:"domains"`
}

// QuestionItem represents a rendered assessment prompt stripped of its answer key.
type QuestionItem struct {
	ID         string   `json:"id"`
	LessonID   string   `json:"lessonId"`
	Domain     string   `json:"domain"`
	Prompt     string   `json:"prompt"`
	Options    []string `json:"options"`
}

// QuestionResult evaluates a single submitted answer with explanation.
type QuestionResult struct {
	ID           string `json:"id"`
	Prompt       string `json:"prompt"`
	Correct      bool   `json:"correct"`
	ChosenIndex  int    `json:"chosenIndex"`
	CorrectIndex int    `json:"correctIndex"`
	Explanation  string `json:"explanation"`
}

// ExamAttempt models an active or graded timed certification assessment.
type ExamAttempt struct {
	ID              string           `json:"id"`
	UserID          string           `json:"userId"`
	CertCode        string           `json:"certCode"`
	Status          string           `json:"status"` // IN_PROGRESS | GRADED | EXPIRED
	StartedAt       time.Time        `json:"startedAt"`
	EndsAt          time.Time        `json:"endsAt"`
	SubmittedAt     *time.Time       `json:"submittedAt,omitempty"`
	PassingPercent  int              `json:"passingPercent"`
	Score           int              `json:"score"`
	Passed          bool             `json:"passed"`
	Questions       []QuestionItem   `json:"questions"`
	Results         []QuestionResult `json:"results,omitempty"`
	answerKey       map[string]curriculum.KnowledgeCheck
}

// Service manages certification blueprints, timed practical exams, and portfolio reporting.
type Service struct {
	curr       *curriculum.Service
	blueprints map[string]CertBlueprint
	ordered    []CertBlueprint
	repo       store.ProgressRepository
	scenarios  *scenarios.Service
	studio     *studio.Service

	mu       sync.RWMutex
	attempts map[string]*ExamAttempt
	nowFn    func() time.Time
}

// NewService constructs the certification exam and verifiable portfolio service.
func NewService(
	curr *curriculum.Service,
	repo store.ProgressRepository,
	scnSvc *scenarios.Service,
	studioSvc *studio.Service,
) *Service {
	bps := DefaultBlueprints()
	byCode := make(map[string]CertBlueprint, len(bps))
	for _, b := range bps {
		byCode[b.Code] = b
	}
	return &Service{
		curr:       curr,
		blueprints: byCode,
		ordered:    bps,
		repo:       repo,
		scenarios:  scnSvc,
		studio:     studioSvc,
		attempts:   make(map[string]*ExamAttempt),
		nowFn:      func() time.Time { return time.Now().UTC() },
	}
}

// HandleBlueprints handles GET /api/v1/exams/blueprints.
func (s *Service) HandleBlueprints(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"blueprints": s.ordered,
	})
}

// HandleStart handles POST /api/v1/exams/start.
func (s *Service) HandleStart(w http.ResponseWriter, r *http.Request) {
	var req struct {
		CertCode string `json:"certCode"`
		UserID   string `json:"userId"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10)).Decode(&req); err != nil {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusBadRequest,
			Title:  "Invalid JSON",
			Detail: "Request body must be valid JSON.",
			Code:   "INVALID_JSON",
		})
		return
	}

	code := strings.ToUpper(strings.TrimSpace(req.CertCode))
	bp, ok := s.blueprints[code]
	if !ok {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusUnprocessableEntity,
			Title:  "Unsupported Certification Code",
			Detail: fmt.Sprintf("certCode %q must be one of KCNA, KCSA, CKAD, CKA, CKS.", req.CertCode),
			Code:   "INVALID_CERT_CODE",
		})
		return
	}

	userID := strings.TrimSpace(req.UserID)
	if userID == "" {
		userID = "local-learner"
	}

	questions := make([]QuestionItem, 0)
	answerKey := make(map[string]curriculum.KnowledgeCheck)
	tracks := s.curr.Tracks()
	lessons := s.curr.Lessons()

	for _, t := range tracks {
		for _, lid := range t.LessonIDs {
			l, exists := lessons[lid]
			if !exists || !slices.Contains(l.CertDomains, code) {
				continue
			}
			for _, chk := range l.Checks {
				questions = append(questions, QuestionItem{
					ID:       chk.ID,
					LessonID: l.ID,
					Domain:   t.Title,
					Prompt:   chk.Prompt,
					Options:  chk.Options,
				})
				answerKey[chk.ID] = chk
			}
		}
	}

	now := s.nowFn()
	attempt := &ExamAttempt{
		ID:             "exam-" + randomHex(6),
		UserID:         userID,
		CertCode:       code,
		Status:         "IN_PROGRESS",
		StartedAt:      now,
		EndsAt:         now.Add(time.Duration(bp.DurationMinutes) * time.Minute),
		PassingPercent: bp.PassingPercent,
		Questions:      questions,
		answerKey:      answerKey,
	}

	s.mu.Lock()
	s.attempts[attempt.ID] = attempt
	s.mu.Unlock()

	writeJSON(w, http.StatusCreated, attempt)
}

// HandleSubmit handles POST /api/v1/exams/{id}/submit.
func (s *Service) HandleSubmit(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimSpace(r.PathValue("id"))

	var req struct {
		Answers map[string]int `json:"answers"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10)).Decode(&req); err != nil {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusBadRequest,
			Title:  "Invalid JSON",
			Detail: "answers map is required.",
			Code:   "INVALID_JSON",
		})
		return
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	attempt, ok := s.attempts[id]
	if !ok {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusNotFound,
			Title:  "Exam Attempt Not Found",
			Detail: fmt.Sprintf("No exam attempt found for %q.", id),
			Code:   "EXAM_NOT_FOUND",
		})
		return
	}

	now := s.nowFn()
	if now.After(attempt.EndsAt.Add(30 * time.Second)) {
		attempt.Status = "EXPIRED"
		problem.Write(w, r, problem.Detail{
			Status: http.StatusConflict,
			Title:  "Exam Time Expired",
			Detail: "Submitted after exam deadline expired.",
			Code:   "EXAM_EXPIRED",
		})
		return
	}

	correctCount := 0
	results := make([]QuestionResult, 0, len(attempt.Questions))
	for _, q := range attempt.Questions {
		key := attempt.answerKey[q.ID]
		chosen, answered := req.Answers[q.ID]
		if !answered {
			chosen = -1
		}
		isCorrect := answered && chosen == key.CorrectIndex
		if isCorrect {
			correctCount++
		}
		results = append(results, QuestionResult{
			ID:           q.ID,
			Prompt:       q.Prompt,
			Correct:      isCorrect,
			ChosenIndex:  chosen,
			CorrectIndex: key.CorrectIndex,
			Explanation:  key.Explanation,
		})
	}

	score := 0
	if len(attempt.Questions) > 0 {
		score = (correctCount * 100) / len(attempt.Questions)
	}
	attempt.Score = score
	attempt.Passed = score >= attempt.PassingPercent
	attempt.Status = "GRADED"
	attempt.SubmittedAt = &now
	attempt.Results = results

	writeJSON(w, http.StatusOK, attempt)
}

// HandleAttempts handles GET /api/v1/exams/attempts.
func (s *Service) HandleAttempts(w http.ResponseWriter, r *http.Request) {
	s.mu.RLock()
	out := make([]*ExamAttempt, 0, len(s.attempts))
	for _, a := range s.attempts {
		cp := *a
		out = append(out, &cp)
	}
	s.mu.RUnlock()
	writeJSON(w, http.StatusOK, map[string]any{"attempts": out})
}

// HandlePortfolio handles GET /api/v1/portfolio/{userId}.
func (s *Service) HandlePortfolio(w http.ResponseWriter, r *http.Request) {
	userID := strings.TrimSpace(r.PathValue("userId"))
	if userID == "" {
		userID = "local-learner"
	}

	var prog []store.ProgressRecord
	if s.repo != nil {
		prog, _ = s.repo.ListProgress(r.Context(), userID)
	}
	var scnAttempts []scenarios.AttemptRecord
	if s.scenarios != nil {
		scnAttempts = s.scenarios.AttemptsSnapshot()
	}
	var designs []studio.SavedDesign
	if s.studio != nil {
		designs = s.studio.DesignsSnapshot()
	}

	s.mu.RLock()
	examAttempts := make([]ExamAttempt, 0, len(s.attempts))
	for _, a := range s.attempts {
		if a.UserID == userID || userID == "local-learner" {
			examAttempts = append(examAttempts, *a)
		}
	}
	s.mu.RUnlock()

	writeJSON(w, http.StatusOK, map[string]any{
		"userId":              userID,
		"generatedAt":         s.nowFn(),
		"lessonProgress":      prog,
		"scenarioAttempts":    scnAttempts,
		"architectureDesigns": designs,
		"examAttempts":        examAttempts,
	})
}

// DefaultBlueprints returns official CNCF certification blueprints aligned to KEA-COV-001.
func DefaultBlueprints() []CertBlueprint {
	return []CertBlueprint{
		{
			Code:            "KCNA",
			Name:            "Kubernetes and Cloud Native Associate",
			Format:          "Conceptual & Architecture Verification",
			DurationMinutes: 30,
			PassingPercent:  75,
			MappedTracks:    []string{"T0", "T1", "T2", "T3", "T4", "T6", "T8"},
			PracticalLabs:   []string{"scn-crashloop-config", "scn-oom-memory-limit"},
			Domains: []DomainWeight{
				{Name: "Kubernetes Fundamentals", Weight: 46},
				{Name: "Container Orchestration", Weight: 22},
				{Name: "Cloud Native Architecture", Weight: 16},
				{Name: "Cloud Native Observability", Weight: 8},
				{Name: "Cloud Native Application Delivery", Weight: 8},
			},
		},
		{
			Code:            "KCSA",
			Name:            "Kubernetes and Cloud Native Security Associate",
			Format:          "Security Posture & RBAC/PSS Assessment",
			DurationMinutes: 30,
			PassingPercent:  75,
			MappedTracks:    []string{"T1", "T2", "T7"},
			PracticalLabs:   []string{"scn-rbac-sa-forbidden", "scn-dns-ndots-outage"},
			Domains: []DomainWeight{
				{Name: "Kubernetes Cluster Component Security", Weight: 22},
				{Name: "Kubernetes Security Fundamentals", Weight: 22},
				{Name: "Kubernetes Threat Model", Weight: 16},
				{Name: "Platform Security & Compliance", Weight: 20},
				{Name: "Cloud Native Security Overview", Weight: 20},
			},
		},
		{
			Code:            "CKAD",
			Name:            "Certified Kubernetes Application Developer",
			Format:          "Timed Workload, Config, Probes & Networking",
			DurationMinutes: 45,
			PassingPercent:  66,
			MappedTracks:    []string{"T1", "T3", "T4", "T5", "T6", "T7", "T8"},
			PracticalLabs:   []string{"scn-crashloop-config", "scn-gateway-route-mismatch", "scn-probe-cascade-hpa"},
			Domains: []DomainWeight{
				{Name: "Application Design and Build", Weight: 20},
				{Name: "Application Deployment", Weight: 20},
				{Name: "Application Observability and Maintenance", Weight: 15},
				{Name: "Application Environment, Configuration and Security", Weight: 25},
				{Name: "Services and Networking", Weight: 20},
			},
		},
		{
			Code:            "CKA",
			Name:            "Certified Kubernetes Administrator",
			Format:          "Cluster Admin, Scheduling, Storage & Troubleshooting",
			DurationMinutes: 45,
			PassingPercent:  66,
			MappedTracks:    []string{"T2", "T3", "T4", "T5", "T6", "T8"},
			PracticalLabs:   []string{"scn-pending-taint-affinity", "scn-pvc-storageclass-pending", "scn-pdb-drain-deadlock", "scn-etcd-dr-failover"},
			Domains: []DomainWeight{
				{Name: "Troubleshooting", Weight: 30},
				{Name: "Cluster Architecture, Installation & Configuration", Weight: 25},
				{Name: "Services & Networking", Weight: 20},
				{Name: "Workloads & Scheduling", Weight: 15},
				{Name: "Storage", Weight: 10},
			},
		},
		{
			Code:            "CKS",
			Name:            "Certified Kubernetes Security Specialist",
			Format:          "Cluster Hardening, RBAC/PSS & Supply Chain",
			DurationMinutes: 45,
			PassingPercent:  67,
			MappedTracks:    []string{"T0", "T1", "T4", "T7", "T8"},
			PracticalLabs:   []string{"scn-dns-ndots-outage", "scn-rbac-sa-forbidden", "scn-etcd-dr-failover"},
			Domains: []DomainWeight{
				{Name: "System Hardening & Minimize Microservice Vulnerabilities", Weight: 30},
				{Name: "Cluster Setup & Hardening", Weight: 30},
				{Name: "Supply Chain Security", Weight: 20},
				{Name: "Monitoring, Logging and Runtime Security", Weight: 20},
			},
		},
	}
}

func randomHex(n int) string {
	b := make([]byte, n)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("%x", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
