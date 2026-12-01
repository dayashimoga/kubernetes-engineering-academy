package studio

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestValidateDesignDetectsSPOFAndSecurityViolations(t *testing.T) {
	// Healthy reference blueprints score 100 & ProductionReady=true
	for _, bp := range DefaultBlueprints() {
		rep := ValidateDesign(bp.Design)
		if !rep.ProductionReady || rep.Score != 100 {
			t.Fatalf("expected blueprint %s to pass cleanly, got score=%d ready=%v findings=%+v", bp.ID, rep.Score, rep.ProductionReady, rep.Findings)
		}
	}

	// Single control plane + exposed ingress without NetworkPolicy + regulated missing KMS + orphan + privileged
	flawed := ArchitectureDesign{
		Title:   "Flawed Prod",
		Profile: "regulated_pci",
		Nodes: []ArchNode{
			{ID: "cp", Kind: "control_plane", Label: "Single CP", Replicas: 1, Zones: 1, CPUCores: 2, MemoryGi: 4},
			{ID: "workers", Kind: "worker_pool", Label: "Single AZ Pool", Replicas: 2, Zones: 1, CPUCores: 4, MemoryGi: 8},
			{ID: "ing", Kind: "ingress", Label: "Public LB", Replicas: 1, Zones: 1, CPUCores: 1, MemoryGi: 1},
			{ID: "app", Kind: "workload", Label: "Privileged Pod", Replicas: 1, Zones: 1, CPUCores: 1, MemoryGi: 2, PSSProfile: "privileged"},
			{ID: "orphan", Kind: "storage", Label: "Orphan Volume", Replicas: 1, Zones: 1, CPUCores: 0.5, MemoryGi: 1},
		},
		Edges: []ArchEdge{
			{ID: "e1", Source: "ing", Target: "app"},
			{ID: "e2", Source: "cp", Target: "workers"},
		},
	}

	rep := ValidateDesign(flawed)
	if rep.ProductionReady || rep.Score >= 50 {
		t.Fatalf("expected flawed architecture rejected, got score=%d ready=%v", rep.Score, rep.ProductionReady)
	}

	seenRules := make(map[string]string)
	for _, f := range rep.Findings {
		seenRules[f.RuleIdOrEmpty()] = f.Severity
	}
	for _, want := range []string{"ARCH-CP-QUORUM", "ARCH-NETPOL-GAP", "ARCH-PSS-PRIVILEGED", "ARCH-KMS-MISSING", "ARCH-ORPHAN-NODES"} {
		if seenRules[want] == "" || seenRules[want] == "pass" {
			t.Fatalf("expected non-pass finding for %s, got %+v", want, rep.Findings)
		}
	}
}

func (f ValidationFinding) RuleIdOrEmpty() string {
	return f.RuleID
}

func TestStudioHTTPHandlers(t *testing.T) {
	svc := NewService()
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/v1/studio/blueprints", svc.HandleBlueprints)
	mux.HandleFunc("POST /api/v1/studio/validate", svc.HandleValidate)
	mux.HandleFunc("GET /api/v1/studio/designs", svc.HandleListDesigns)
	mux.HandleFunc("POST /api/v1/studio/designs", svc.HandleSaveDesign)

	bpRec := httptest.NewRecorder()
	mux.ServeHTTP(bpRec, httptest.NewRequest(http.MethodGet, "/api/v1/studio/blueprints", nil))
	if bpRec.Code != http.StatusOK {
		t.Fatalf("expected 200 blueprints, got %d", bpRec.Code)
	}

	bp := DefaultBlueprints()[0].Design
	body, _ := json.Marshal(bp)

	valRec := httptest.NewRecorder()
	mux.ServeHTTP(valRec, httptest.NewRequest(http.MethodPost, "/api/v1/studio/validate", bytes.NewReader(body)))
	if valRec.Code != http.StatusOK {
		t.Fatalf("expected 200 validate, got %d", valRec.Code)
	}

	saveRec := httptest.NewRecorder()
	mux.ServeHTTP(saveRec, httptest.NewRequest(http.MethodPost, "/api/v1/studio/designs", bytes.NewReader(body)))
	if saveRec.Code != http.StatusCreated {
		t.Fatalf("expected 201 save design, got %d", saveRec.Code)
	}

	// Reject missing title with 422
	badSave := httptest.NewRecorder()
	mux.ServeHTTP(badSave, httptest.NewRequest(http.MethodPost, "/api/v1/studio/designs", bytes.NewBufferString(`{"title":""}`)))
	if badSave.Code != http.StatusUnprocessableEntity {
		t.Fatalf("expected 422 missing title, got %d", badSave.Code)
	}

	listRec := httptest.NewRecorder()
	mux.ServeHTTP(listRec, httptest.NewRequest(http.MethodGet, "/api/v1/studio/designs", nil))
	var listed struct {
		Designs []SavedDesign `json:"designs"`
	}
	if err := json.Unmarshal(listRec.Body.Bytes(), &listed); err != nil || len(listed.Designs) != 1 {
		t.Fatalf("expected 1 saved design, got len=%d err=%v", len(listed.Designs), err)
	}
}
