package scenarios

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/modules/labs"
)

func loadRealCatalogService(t *testing.T, sessions *labs.SessionsHandler) *Service {
	t.Helper()
	catalogPath := filepath.Join("..", "..", "..", "..", "..", "content", "scenarios", "catalog.json")
	svc, err := LoadFromFile(catalogPath, sessions)
	if err != nil {
		t.Fatalf("load scenarios catalog: %v", err)
	}
	return svc
}

func TestScenarioStartFaultInjectAndObjectiveGrader(t *testing.T) {
	appliedManifests := 0
	assertionsPassed := false

	agentSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch {
		case r.Method == http.MethodPost && r.URL.Path == "/v1/sessions":
			w.WriteHeader(http.StatusCreated)
			_ = json.NewEncoder(w).Encode(labs.CreateSessionResult{
				Session: labs.LabSession{
					ID:          "scn-sess-1",
					LabID:       "scn-dns-ndots-outage",
					ClusterName: "kea-scn-sess-1",
					Namespace:   "kea-lab",
					RuntimeKind: "local_kind",
					Status:      "READY",
					CreatedAt:   time.Now().UTC(),
					ExpiresAt:   time.Now().UTC().Add(30 * time.Minute),
				},
				TerminalToken: "tok-scn",
			})
		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/apply"):
			appliedManifests++
			_ = json.NewEncoder(w).Encode(map[string]string{"output": "configured"})
		case r.Method == http.MethodPost && strings.HasSuffix(r.URL.Path, "/assertions"):
			_ = json.NewEncoder(w).Encode(labs.GradeResult{
				Passed: assertionsPassed,
				Score:  map[bool]int{true: 100, false: 50}[assertionsPassed],
				Evaluations: []labs.AssertionEvaluation{
					{ID: "payment-endpoints-nonempty", Type: "kubernetes_endpoints_nonempty", Title: "Endpoints ready", Passed: assertionsPassed, Expected: ">= 1", Observed: map[bool]string{true: "1", false: "0"}[assertionsPassed]},
					{ID: "payment-pods-ready", Type: "kubernetes_pods_ready", Title: "Pods Ready", Passed: true, Expected: ">= 1", Observed: "1"},
				},
			})
		default:
			w.WriteHeader(http.StatusNotFound)
		}
	}))
	defer agentSrv.Close()

	sessions := labs.NewSessionsHandler(
		labs.NewLocalAgentDriver(agentSrv.URL, ""),
		labs.NewRemoteProvisionerDriver(false, "", ""),
	)
	svc := loadRealCatalogService(t, sessions)

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/scenarios", svc.HandleList)
	mux.HandleFunc("GET /api/v1/scenarios/attempts", svc.HandleAttempts)
	mux.HandleFunc("GET /api/v1/scenarios/{id}", svc.HandleGet)
	mux.HandleFunc("POST /api/v1/scenarios/{id}/start", svc.HandleStart)
	mux.HandleFunc("POST /api/v1/scenarios/{id}/grade", svc.HandleGrade)

	// 1. Filter by category
	listRec := httptest.NewRecorder()
	mux.ServeHTTP(listRec, httptest.NewRequest(http.MethodGet, "/api/v1/scenarios?category=networking", nil))
	if listRec.Code != http.StatusOK || !strings.Contains(listRec.Body.String(), "scn-dns-ndots-outage") {
		t.Fatalf("expected networking scenario list, got %d %s", listRec.Code, listRec.Body.String())
	}

	// 2. Start scenario injects setup + fault manifests sequentially
	startRec := httptest.NewRecorder()
	mux.ServeHTTP(startRec, httptest.NewRequest(http.MethodPost, "/api/v1/scenarios/scn-dns-ndots-outage/start", nil))
	if startRec.Code != http.StatusCreated {
		t.Fatalf("expected 201 scenario start, got %d (%s)", startRec.Code, startRec.Body.String())
	}
	if appliedManifests != 2 {
		t.Fatalf("expected setup+fault manifests injected (2 applies), got %d", appliedManifests)
	}

	// 3. Grade faulty cluster -> Passed=false, no postMortem leaked yet
	failGradeRec := httptest.NewRecorder()
	mux.ServeHTTP(failGradeRec, httptest.NewRequest(http.MethodPost, "/api/v1/scenarios/scn-dns-ndots-outage/grade", bytes.NewBufferString(`{"sessionId":"scn-sess-1"}`)))
	if failGradeRec.Code != http.StatusOK || strings.Contains(failGradeRec.Body.String(), "postMortem") {
		t.Fatalf("expected failed grade without postMortem, got %d %s", failGradeRec.Code, failGradeRec.Body.String())
	}

	// 4. Grade fixed cluster -> Passed=true, includes postMortem and records 2 attempts
	assertionsPassed = true
	passGradeRec := httptest.NewRecorder()
	mux.ServeHTTP(passGradeRec, httptest.NewRequest(http.MethodPost, "/api/v1/scenarios/scn-dns-ndots-outage/grade", bytes.NewBufferString(`{"sessionId":"scn-sess-1"}`)))
	if passGradeRec.Code != http.StatusOK || !strings.Contains(passGradeRec.Body.String(), "postMortem") {
		t.Fatalf("expected passing grade with postMortem, got %d %s", passGradeRec.Code, passGradeRec.Body.String())
	}

	attRec := httptest.NewRecorder()
	mux.ServeHTTP(attRec, httptest.NewRequest(http.MethodGet, "/api/v1/scenarios/attempts", nil))
	var attResp struct {
		Attempts []AttemptRecord `json:"attempts"`
	}
	if err := json.Unmarshal(attRec.Body.Bytes(), &attResp); err != nil {
		t.Fatal(err)
	}
	if len(attResp.Attempts) != 2 || attResp.Attempts[0].Passed || !attResp.Attempts[1].Passed {
		t.Fatalf("unexpected attempt history: %+v", attResp.Attempts)
	}

	// 5. Starting remote_isolated DR scenario with remote disabled -> honest 503
	drRec := httptest.NewRecorder()
	mux.ServeHTTP(drRec, httptest.NewRequest(http.MethodPost, "/api/v1/scenarios/scn-etcd-dr-failover/start", nil))
	if drRec.Code != http.StatusServiceUnavailable {
		t.Fatalf("expected 503 for disabled remote DR scenario, got %d", drRec.Code)
	}
}
