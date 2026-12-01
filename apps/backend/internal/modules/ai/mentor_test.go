package ai

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/curriculum"
)

func loadTestCurriculum(t *testing.T) *curriculum.Service {
	t.Helper()
	bundlePath := filepath.Join("..", "..", "..", "..", "..", "content", "curriculum", "v1", "bundle.json")
	svc, err := curriculum.LoadFromFile(bundlePath)
	if err != nil {
		t.Fatalf("load bundle: %v", err)
	}
	return svc
}

func TestMentorGatewayPrivacyRedactionBudgetAndAdapters(t *testing.T) {
	curr := loadTestCurriculum(t)

	// Fake Ollama & OpenAI-compat servers verify scrubbed prompt reaches wire cleanly
	var capturedOpenAIPayload string
	openAISrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var body bytes.Buffer
		_, _ = body.ReadFrom(r.Body)
		capturedOpenAIPayload = body.String()
		_ = json.NewEncoder(w).Encode(map[string]any{
			"choices": []map[string]any{
				{"message": map[string]string{"content": "Inspect pod resources.limits.memory."}},
			},
		})
	}))
	defer openAISrv.Close()

	ollamaSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = json.NewEncoder(w).Encode(map[string]any{
			"message": map[string]string{"content": "Local Ollama guidance: verify Readiness probe path."},
		})
	}))
	defer ollamaSrv.Close()

	svc := NewService(curr, ProviderConfig{
		OllamaURL:          ollamaSrv.URL,
		OpenAIBaseURL:      openAISrv.URL,
		SessionTokenBudget: 200,
	})

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/ai/providers", svc.HandleProviders)
	mux.HandleFunc("POST /api/v1/ai/mentor", svc.HandleMentor)
	mux.HandleFunc("POST /api/v1/ai/recommendations", svc.HandleRecommendations)
	mux.HandleFunc("GET /api/v1/ai/audit", svc.HandleAudit)

	// 1. Offline deterministic_rules grounded in lesson ID + OOM diagnostic
	detReq := `{"sessionKey":"s1","provider":"deterministic_rules","question":"Why did container exit 137?","context":{"lessonId":"l0-linux-namespaces","diagnostics":"Last State: OOMKilled token: secret-sa-tok"}}`
	detRec := httptest.NewRecorder()
	mux.ServeHTTP(detRec, httptest.NewRequest(http.MethodPost, "/api/v1/ai/mentor", bytes.NewBufferString(detReq)))
	if detRec.Code != http.StatusOK || !strings.Contains(detRec.Body.String(), "cgroups v2") || !strings.Contains(detRec.Body.String(), `"redactedCount":1`) {
		t.Fatalf("unexpected deterministic mentor response: %d %s", detRec.Code, detRec.Body.String())
	}

	// 2. External provider blocked cleanly when externalAiAllowed=false
	blockedReq := `{"sessionKey":"s1","provider":"openai_compat","externalAiAllowed":false,"question":"Help"}`
	blockedRec := httptest.NewRecorder()
	mux.ServeHTTP(blockedRec, httptest.NewRequest(http.MethodPost, "/api/v1/ai/mentor", bytes.NewBufferString(blockedReq)))
	if blockedRec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 EXTERNAL_AI_DISABLED, got %d", blockedRec.Code)
	}

	// 3. Opted-in external dispatch scrubs secret BEFORE leaving backend
	extReq := `{"sessionKey":"s1","provider":"openai_compat","externalAiAllowed":true,"question":"Check Bearer my.secret.token== OOM"}`
	extRec := httptest.NewRecorder()
	mux.ServeHTTP(extRec, httptest.NewRequest(http.MethodPost, "/api/v1/ai/mentor", bytes.NewBufferString(extReq)))
	if extRec.Code != http.StatusOK {
		t.Fatalf("expected 200 openai_compat, got %d %s", extRec.Code, extRec.Body.String())
	}
	if strings.Contains(capturedOpenAIPayload, "my.secret.token==") || !strings.Contains(capturedOpenAIPayload, "[REDACTED:JWT_OR_TOKEN]") {
		t.Fatalf("secret leaked in outbound LLM payload: %s", capturedOpenAIPayload)
	}

	// 4. Local Ollama works even with externalAiAllowed=false
	olReq := `{"sessionKey":"s1","provider":"ollama","externalAiAllowed":false,"question":"Check probe"}`
	olRec := httptest.NewRecorder()
	mux.ServeHTTP(olRec, httptest.NewRequest(http.MethodPost, "/api/v1/ai/mentor", bytes.NewBufferString(olReq)))
	if olRec.Code != http.StatusOK || !strings.Contains(olRec.Body.String(), "Local Ollama guidance") {
		t.Fatalf("unexpected ollama response: %d %s", olRec.Code, olRec.Body.String())
	}

	// 5. Budget exceeded guardrail rejects cleanly (budget=200 vs 201+ words)
	bigQuestion := strings.Repeat("word ", 220)
	overReq, _ := json.Marshal(map[string]any{
		"sessionKey": "budget-test",
		"provider":   "deterministic_rules",
		"question":   bigQuestion,
	})
	overRec := httptest.NewRecorder()
	mux.ServeHTTP(overRec, httptest.NewRequest(http.MethodPost, "/api/v1/ai/mentor", bytes.NewReader(overReq)))
	if overRec.Code != http.StatusTooManyRequests {
		t.Fatalf("expected 429 AI_BUDGET_EXCEEDED, got %d", overRec.Code)
	}

	// 6. Adaptive learning recommendations & DAG gap analysis
	recReq := `{"completedLessonIds":["l0-linux-namespaces"]}`
	recRec := httptest.NewRecorder()
	mux.ServeHTTP(recRec, httptest.NewRequest(http.MethodPost, "/api/v1/ai/recommendations", bytes.NewBufferString(recReq)))
	if recRec.Code != http.StatusOK {
		t.Fatalf("expected 200 recommendations, got %d", recRec.Code)
	}
	var gapResp GapRecommendation
	if err := json.Unmarshal(recRec.Body.Bytes(), &gapResp); err != nil {
		t.Fatal(err)
	}
	if len(gapResp.NextLessons) == 0 || len(gapResp.DetectedGaps) == 0 {
		t.Fatalf("expected next lessons & detected cert gaps, got %+v", gapResp)
	}

	// 7. Audit log captured metadata-only records
	auditRec := httptest.NewRecorder()
	mux.ServeHTTP(auditRec, httptest.NewRequest(http.MethodGet, "/api/v1/ai/audit", nil))
	if auditRec.Code != http.StatusOK || !strings.Contains(auditRec.Body.String(), `"redactedCount":1`) {
		t.Fatalf("expected audit metadata entries, got %d %s", auditRec.Code, auditRec.Body.String())
	}
}
