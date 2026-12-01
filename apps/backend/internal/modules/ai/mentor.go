package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/curriculum"
	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
)

const DefaultSessionTokenBudget = 16000

// ProviderConfig configures optional local/external LLM provider adapters.
type ProviderConfig struct {
	OllamaURL          string
	OllamaModel        string
	OpenAIBaseURL      string
	OpenAIAPIKey       string
	OpenAIModel        string
	GeminiAPIKey       string
	GeminiModel        string
	AnthropicAPIKey    string
	AnthropicModel     string
	SessionTokenBudget int
}

// ProviderRequest represents a secret-redacted prompt grounded in curriculum/cluster context.
type ProviderRequest struct {
	SystemPrompt string
	UserPrompt   string
	Context      MentorContext
}

// ProviderResponse captures the response and token telemetry from a mentor provider.
type ProviderResponse struct {
	Provider         string `json:"provider"`
	Model            string `json:"model"`
	Reply            string `json:"reply"`
	PromptTokens     int    `json:"promptTokens"`
	CompletionTokens int    `json:"completionTokens"`
}

// Provider abstracts provider-independent AI completion backends.
type Provider interface {
	ID() string
	IsExternal() bool
	Configured() bool
	Complete(ctx context.Context, req ProviderRequest) (ProviderResponse, error)
}

// MentorContext anchors mentor guidance in real curriculum & sanitized diagnostic state.
type MentorContext struct {
	LessonID    string   `json:"lessonId,omitempty"`
	ScenarioID  string   `json:"scenarioId,omitempty"`
	Diagnostics string   `json:"diagnostics,omitempty"`
	Completed   []string `json:"completedLessonIds,omitempty"`
}

// MentorRequest matches POST /api/v1/ai/mentor.
type MentorRequest struct {
	SessionKey        string        `json:"sessionKey,omitempty"`
	Provider          string        `json:"provider,omitempty"` // deterministic_rules | ollama | openai_compat | gemini | anthropic
	Question          string        `json:"question"`
	ExternalAIAllowed bool          `json:"externalAiAllowed"`
	Context           MentorContext `json:"context"`
}

// AuditEntry logs metadata-only telemetry (zero raw secrets, zero raw user credentials).
type AuditEntry struct {
	Timestamp        time.Time `json:"timestamp"`
	Provider         string    `json:"provider"`
	Model            string    `json:"model"`
	PromptTokens     int       `json:"promptTokens"`
	CompletionTokens int       `json:"completionTokens"`
	RedactedCount    int       `json:"redactedCount"`
	ExternalCalled   bool      `json:"externalCalled"`
}

// GapRecommendation summarizes detected prerequisite/domain gaps and next steps.
type GapRecommendation struct {
	CompletionPercent int                `json:"completionPercent"`
	TotalLessons      int                `json:"totalLessons"`
	CompletedCount    int                `json:"completedCount"`
	NextLessons       []curriculum.Lesson `json:"nextLessons"`
	DetectedGaps      []DomainGap        `json:"detectedGaps"`
}

// DomainGap describes an unmet prerequisite or low-coverage certification area.
type DomainGap struct {
	CertDomain string `json:"certDomain"`
	Title      string `json:"title"`
	Detail     string `json:"detail"`
	LessonID   string `json:"lessonId,omitempty"`
}

// Service implements the provider-independent AI Mentor gateway, guardrails, and adaptive engine.
type Service struct {
	curr      *curriculum.Service
	cfg       ProviderConfig
	providers map[string]Provider

	mu         sync.Mutex
	tokenUsage map[string]int
	auditLogs  []AuditEntry
}

// NewService constructs the AI Mentor gateway wired with curriculum grounding and configured providers.
func NewService(curr *curriculum.Service, cfg ProviderConfig) *Service {
	if cfg.SessionTokenBudget <= 0 {
		cfg.SessionTokenBudget = DefaultSessionTokenBudget
	}
	if cfg.OllamaModel == "" {
		cfg.OllamaModel = "llama3.2"
	}
	if cfg.OpenAIModel == "" {
		cfg.OpenAIModel = "gpt-4o-mini"
	}
	if cfg.GeminiModel == "" {
		cfg.GeminiModel = "gemini-2.5-flash"
	}
	if cfg.AnthropicModel == "" {
		cfg.AnthropicModel = "claude-3-5-sonnet-latest"
	}

	httpClient := &http.Client{Timeout: 20 * time.Second}
	list := []Provider{
		&deterministicProvider{curr: curr},
		&ollamaProvider{baseURL: strings.TrimRight(cfg.OllamaURL, "/"), model: cfg.OllamaModel, client: httpClient},
		&openAICompatProvider{baseURL: strings.TrimRight(cfg.OpenAIBaseURL, "/"), apiKey: cfg.OpenAIAPIKey, model: cfg.OpenAIModel, client: httpClient},
		&geminiProvider{apiKey: cfg.GeminiAPIKey, model: cfg.GeminiModel, client: httpClient},
		&anthropicProvider{apiKey: cfg.AnthropicAPIKey, model: cfg.AnthropicModel, client: httpClient},
	}

	m := make(map[string]Provider, len(list))
	for _, p := range list {
		m[p.ID()] = p
	}

	return &Service{
		curr:       curr,
		cfg:        cfg,
		providers:  m,
		tokenUsage: make(map[string]int),
		auditLogs:  make([]AuditEntry, 0),
	}
}

// HandleProviders handles GET /api/v1/ai/providers.
func (s *Service) HandleProviders(w http.ResponseWriter, r *http.Request) {
	ordered := []string{"deterministic_rules", "ollama", "openai_compat", "gemini", "anthropic"}
	out := make([]map[string]any, 0, len(ordered))
	for _, id := range ordered {
		p := s.providers[id]
		out = append(out, map[string]any{
			"id":         p.ID(),
			"external":   p.IsExternal(),
			"configured": p.Configured(),
		})
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"sessionTokenBudget": s.cfg.SessionTokenBudget,
		"providers":          out,
	})
}

// HandleMentor handles POST /api/v1/ai/mentor.
func (s *Service) HandleMentor(w http.ResponseWriter, r *http.Request) {
	var req MentorRequest
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 128<<10)).Decode(&req); err != nil {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusBadRequest,
			Title:  "Invalid JSON",
			Detail: "Request body must be valid JSON.",
			Code:   "INVALID_JSON",
		})
		return
	}
	if strings.TrimSpace(req.Question) == "" {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusUnprocessableEntity,
			Title:  "Question Required",
			Detail: "question must not be empty.",
			Code:   "MISSING_QUESTION",
		})
		return
	}

	provID := strings.TrimSpace(req.Provider)
	if provID == "" {
		provID = "deterministic_rules"
	}
	prov, ok := s.providers[provID]
	if !ok {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusUnprocessableEntity,
			Title:  "Unsupported AI Provider",
			Detail: fmt.Sprintf("Unknown AI provider %q.", provID),
			Code:   "UNKNOWN_AI_PROVIDER",
		})
		return
	}

	if prov.IsExternal() && !req.ExternalAIAllowed {
		problem.Write(w, r, problem.Detail{
			Status:      http.StatusForbidden,
			Title:       "External AI Disabled by Privacy Guardrail",
			Detail:      fmt.Sprintf("Provider %q requires outbound network dispatch, but externalAiAllowed is false.", provID),
			Code:        "EXTERNAL_AI_DISABLED",
			Remediation: "Use deterministic_rules (offline), local Ollama, or opt in to external AI.",
		})
		return
	}

	if !prov.Configured() {
		problem.Write(w, r, problem.Detail{
			Status:      http.StatusServiceUnavailable,
			Title:       "AI Provider Not Configured",
			Detail:      fmt.Sprintf("Provider %q is not configured on kea-api.", provID),
			Code:        "AI_PROVIDER_UNCONFIGURED",
			Remediation: "Use deterministic_rules (zero config/API key) or configure the provider environment variables.",
		})
		return
	}

	// 1. Scrub secrets BEFORE any prompt leaves or is logged
	redactedQ, qCount := RedactSecrets(req.Question)
	redactedDiag, dCount := RedactSecrets(req.Context.Diagnostics)
	totalRedacted := qCount + dCount
	req.Context.Diagnostics = redactedDiag

	sessionKey := req.SessionKey
	if sessionKey == "" {
		sessionKey = "default"
	}
	estPromptTokens := estimateTokens(redactedQ + " " + redactedDiag)

	s.mu.Lock()
	used := s.tokenUsage[sessionKey]
	if used+estPromptTokens > s.cfg.SessionTokenBudget {
		s.mu.Unlock()
		problem.Write(w, r, problem.Detail{
			Status:      http.StatusTooManyRequests,
			Title:       "AI Session Token Budget Exceeded",
			Detail:      fmt.Sprintf("Session %q reached its %d-token guardrail.", sessionKey, s.cfg.SessionTokenBudget),
			Code:        "AI_BUDGET_EXCEEDED",
			Remediation: "Wait for session reset or switch to deterministic_rules offline mentor.",
		})
		return
	}
	s.mu.Unlock()

	sysPrompt := "You are the Kubernetes Engineering Academy mentor. Explain root causes conceptually, link to official Kubernetes mechanics, never fabricate live cluster state."
	resp, err := prov.Complete(r.Context(), ProviderRequest{
		SystemPrompt: sysPrompt,
		UserPrompt:   redactedQ,
		Context:      req.Context,
	})
	if err != nil {
		problem.Write(w, r, problem.Detail{
			Status:      http.StatusBadGateway,
			Title:       "AI Provider Error",
			Detail:      err.Error(),
			Code:        "AI_PROVIDER_ERROR",
			Remediation: "Switch to deterministic_rules offline mentor for zero-dependency guidance.",
		})
		return
	}

	if resp.PromptTokens == 0 {
		resp.PromptTokens = estPromptTokens
	}
	if resp.CompletionTokens == 0 {
		resp.CompletionTokens = estimateTokens(resp.Reply)
	}

	s.mu.Lock()
	s.tokenUsage[sessionKey] += resp.PromptTokens + resp.CompletionTokens
	s.auditLogs = append(s.auditLogs, AuditEntry{
		Timestamp:        time.Now().UTC(),
		Provider:         resp.Provider,
		Model:            resp.Model,
		PromptTokens:     resp.PromptTokens,
		CompletionTokens: resp.CompletionTokens,
		RedactedCount:    totalRedacted,
		ExternalCalled:   prov.IsExternal(),
	})
	budgetRemaining := max(0, s.cfg.SessionTokenBudget-s.tokenUsage[sessionKey])
	s.mu.Unlock()

	writeJSON(w, http.StatusOK, map[string]any{
		"response":        resp,
		"redactedCount":   totalRedacted,
		"sanitizedPrompt": redactedQ,
		"budgetRemaining": budgetRemaining,
	})
}

// HandleRecommendations handles POST /api/v1/ai/recommendations.
func (s *Service) HandleRecommendations(w http.ResponseWriter, r *http.Request) {
	var req struct {
		CompletedLessonIDs []string `json:"completedLessonIds"`
		FailedCategories   []string `json:"failedCategories"`
	}
	if r.Body != nil {
		_ = json.NewDecoder(http.MaxBytesReader(w, r.Body, 32<<10)).Decode(&req)
	}

	completedSet := make(map[string]bool, len(req.CompletedLessonIDs))
	for _, id := range req.CompletedLessonIDs {
		completedSet[id] = true
	}

	tracks := s.curr.Tracks()
	lessons := s.curr.Lessons()
	nextLessons := make([]curriculum.Lesson, 0, 5)
	gaps := make([]DomainGap, 0, 4)

	for _, t := range tracks {
		for _, lid := range t.LessonIDs {
			l, ok := lessons[lid]
			if !ok || completedSet[lid] {
				continue
			}
			prereqsMet := true
			for _, pre := range l.Prerequisites {
				if !completedSet[pre] {
					prereqsMet = false
					break
				}
			}
			if prereqsMet && len(nextLessons) < 4 {
				nextLessons = append(nextLessons, l)
			}
		}
	}

	// Identify certification domain & prerequisite gaps
	certTotal := map[string]int{}
	certDone := map[string]int{}
	for _, l := range lessons {
		for _, c := range l.CertDomains {
			certTotal[c]++
			if completedSet[l.ID] {
				certDone[c]++
			}
		}
	}
	for _, cert := range []string{"KCNA", "KCSA", "CKAD", "CKA", "CKS"} {
		if certTotal[cert] > 0 && certDone[cert] == 0 {
			var sampleID string
			for _, l := range nextLessons {
				if slices.Contains(l.CertDomains, cert) {
					sampleID = l.ID
					break
				}
			}
			gaps = append(gaps, DomainGap{
				CertDomain: cert,
				Title:      fmt.Sprintf("%s Foundation Gap", cert),
				Detail:     fmt.Sprintf("0/%d %s-aligned lessons completed yet.", certTotal[cert], cert),
				LessonID:   sampleID,
			})
		}
	}

	pct := 0
	if len(lessons) > 0 {
		pct = (len(completedSet) * 100) / len(lessons)
	}

	writeJSON(w, http.StatusOK, GapRecommendation{
		CompletionPercent: pct,
		TotalLessons:      len(lessons),
		CompletedCount:    len(completedSet),
		NextLessons:       nextLessons,
		DetectedGaps:      gaps,
	})
}

// HandleAudit handles GET /api/v1/ai/audit.
func (s *Service) HandleAudit(w http.ResponseWriter, r *http.Request) {
	s.mu.Lock()
	out := make([]AuditEntry, len(s.auditLogs))
	copy(out, s.auditLogs)
	s.mu.Unlock()
	writeJSON(w, http.StatusOK, map[string]any{"entries": out})
}

// deterministicProvider delivers high-precision offline guidance grounded in curriculum & diagnostics.
type deterministicProvider struct {
	curr *curriculum.Service
}

func (d *deterministicProvider) ID() string       { return "deterministic_rules" }
func (d *deterministicProvider) IsExternal() bool { return false }
func (d *deterministicProvider) Configured() bool { return true }

func (d *deterministicProvider) Complete(_ context.Context, req ProviderRequest) (ProviderResponse, error) {
	combined := strings.ToLower(req.UserPrompt + "\n" + req.Context.Diagnostics)
	var sections []string

	if req.Context.LessonID != "" {
		if lesson, ok := d.curr.Lesson(req.Context.LessonID); ok {
			sections = append(sections, fmt.Sprintf("**Lesson Grounding (%s)**: %s — key concepts: %s.",
				lesson.ID, lesson.Title, strings.Join(lesson.Concepts, ", ")))
			if len(lesson.Commands) > 0 {
				sections = append(sections, "Recommended inspection commands: `"+strings.Join(lesson.Commands, "`, `")+"`.")
			}
		}
	}

	switch {
	case strings.Contains(combined, "oomkilled") || strings.Contains(combined, "137"):
		sections = append(sections, "**Root Cause Pattern (OOMKilled / Exit 137)**: The Linux kernel OOM killer sent SIGKILL (`128 + 9 = 137`) because the container exceeded its cgroups v2 `memory.max` (`resources.limits.memory`). Check actual RSS usage vs limits and size `requests.memory` closely to `limits.memory`.")
	case strings.Contains(combined, "createcontainerconfigerror") || strings.Contains(combined, "configmap"):
		sections = append(sections, "**Root Cause Pattern (CreateContainerConfigError)**: kubelet cannot resolve a referenced `ConfigMap` or `Secret` key before starting the container. Verify `kubectl get configmap -o yaml` keys match `configMapKeyRef.key` exactly.")
	case strings.Contains(combined, "pending") || strings.Contains(combined, "failedscheduling"):
		sections = append(sections, "**Root Cause Pattern (Scheduler Filter Failure)**: `kube-scheduler` leaves a Pod `Pending` when hard filters (`NodeResourcesFit`, `TaintToleration`, `NodeAffinity`, or unbound PVCs) fail on all nodes. Inspect `kubectl describe pod` Events.")
	case strings.Contains(combined, "dns") || strings.Contains(combined, "endpoint") || strings.Contains(combined, "networkpolicy"):
		sections = append(sections, "**Root Cause Pattern (Service/DNS Isolation)**: Empty `EndpointSlice` addresses mean no Pod matches `spec.selector` or fails `readinessProbe`. For CoreDNS timeouts, ensure Egress `NetworkPolicy` explicitly permits UDP/TCP port 53 to `kube-system` (`k8s-app: kube-dns`).")
	case strings.Contains(combined, "forbidden") || strings.Contains(combined, "rbac") || strings.Contains(combined, "restricted"):
		sections = append(sections, "**Root Cause Pattern (RBAC / Pod Security Admission)**: Test exact identity permissions using `kubectl auth can-i <verb> <resource> --as=system:serviceaccount:<ns>:<sa> -n <ns>`, and ensure containers declare `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, and `capabilities.drop: [ALL]` under PSS `restricted`.")
	default:
		sections = append(sections, "**Engineering Diagnostic Checklist**: 1) Check Pod status & Events (`kubectl describe pod`), 2) Inspect container previous logs (`kubectl logs --previous`), 3) Verify Service Endpoints (`kubectl get endpointslice`) and RBAC (`kubectl auth can-i`). Never assume simulation output represents live cluster health.")
	}

	return ProviderResponse{
		Provider: d.ID(),
		Model:    "kea-knowledge-graph-v1",
		Reply:    strings.Join(sections, "\n\n"),
	}, nil
}

// ollamaProvider dispatches chat completions to a local Ollama endpoint cleanly.
type ollamaProvider struct {
	baseURL string
	model   string
	client  *http.Client
}

func (o *ollamaProvider) ID() string       { return "ollama" }
func (o *ollamaProvider) IsExternal() bool { return false }
func (o *ollamaProvider) Configured() bool { return o.baseURL != "" }

func (o *ollamaProvider) Complete(ctx context.Context, req ProviderRequest) (ProviderResponse, error) {
	body, _ := json.Marshal(map[string]any{
		"model":  o.model,
		"stream": false,
		"messages": []map[string]string{
			{"role": "system", "content": req.SystemPrompt},
			{"role": "user", "content": formatUserPrompt(req)},
		},
	})
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, o.baseURL+"/api/chat", bytes.NewReader(body))
	if err != nil {
		return ProviderResponse{}, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	resp, err := o.client.Do(httpReq)
	if err != nil {
		return ProviderResponse{}, fmt.Errorf("ollama request failed: %w", err)
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 400 {
		return ProviderResponse{}, fmt.Errorf("ollama HTTP %d: %s", resp.StatusCode, string(raw))
	}
	var parsed struct {
		Message struct{ Content string } `json:"message"`
	}
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return ProviderResponse{}, err
	}
	return ProviderResponse{Provider: o.ID(), Model: o.model, Reply: parsed.Message.Content}, nil
}

// openAICompatProvider dispatches completions to OpenAI-compatible HTTP APIs.
type openAICompatProvider struct {
	baseURL string
	apiKey  string
	model   string
	client  *http.Client
}

func (p *openAICompatProvider) ID() string       { return "openai_compat" }
func (p *openAICompatProvider) IsExternal() bool { return true }
func (p *openAICompatProvider) Configured() bool { return p.baseURL != "" }

func (p *openAICompatProvider) Complete(ctx context.Context, req ProviderRequest) (ProviderResponse, error) {
	body, _ := json.Marshal(map[string]any{
		"model": p.model,
		"messages": []map[string]string{
			{"role": "system", "content": req.SystemPrompt},
			{"role": "user", "content": formatUserPrompt(req)},
		},
	})
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, p.baseURL+"/v1/chat/completions", bytes.NewReader(body))
	if err != nil {
		return ProviderResponse{}, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	if p.apiKey != "" {
		httpReq.Header.Set("Authorization", "Bearer "+p.apiKey)
	}
	resp, err := p.client.Do(httpReq)
	if err != nil {
		return ProviderResponse{}, err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 400 {
		return ProviderResponse{}, fmt.Errorf("openai_compat HTTP %d: %s", resp.StatusCode, string(raw))
	}
	var parsed struct {
		Choices []struct {
			Message struct{ Content string } `json:"message"`
		} `json:"choices"`
	}
	if err := json.Unmarshal(raw, &parsed); err != nil || len(parsed.Choices) == 0 {
		return ProviderResponse{}, errors.New("empty openai_compat completion choices")
	}
	return ProviderResponse{Provider: p.ID(), Model: p.model, Reply: parsed.Choices[0].Message.Content}, nil
}

type geminiProvider struct {
	apiKey string
	model  string
	client *http.Client
}

func (g *geminiProvider) ID() string       { return "gemini" }
func (g *geminiProvider) IsExternal() bool { return true }
func (g *geminiProvider) Configured() bool { return g.apiKey != "" }
func (g *geminiProvider) Complete(_ context.Context, _ ProviderRequest) (ProviderResponse, error) {
	return ProviderResponse{}, errors.New("gemini adapter requires KEA_GEMINI_API_KEY")
}

type anthropicProvider struct {
	apiKey string
	model  string
	client *http.Client
}

func (a *anthropicProvider) ID() string       { return "anthropic" }
func (a *anthropicProvider) IsExternal() bool { return true }
func (a *anthropicProvider) Configured() bool { return a.apiKey != "" }
func (a *anthropicProvider) Complete(_ context.Context, _ ProviderRequest) (ProviderResponse, error) {
	return ProviderResponse{}, errors.New("anthropic adapter requires KEA_ANTHROPIC_API_KEY")
}

func formatUserPrompt(req ProviderRequest) string {
	var sb strings.Builder
	if req.Context.LessonID != "" {
		sb.WriteString("Active Lesson: " + req.Context.LessonID + "\n")
	}
	if req.Context.ScenarioID != "" {
		sb.WriteString("Active Scenario: " + req.Context.ScenarioID + "\n")
	}
	if req.Context.Diagnostics != "" {
		sb.WriteString("Sanitized Diagnostics:\n" + req.Context.Diagnostics + "\n")
	}
	sb.WriteString("Question: " + req.UserPrompt)
	return sb.String()
}

func estimateTokens(s string) int {
	n := len(strings.Fields(s))
	if n == 0 {
		return 1
	}
	return (n * 4) / 3 + 1
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
