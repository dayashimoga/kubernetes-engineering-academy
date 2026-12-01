package labs

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httputil"
	"strings"
	"sync"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
)

// SessionsHandler exposes /api/v1/labs/sessions lifecycle endpoints and terminal WS proxy.
type SessionsHandler struct {
	mu      sync.RWMutex
	drivers map[string]RuntimeDriver
	owners  map[string]RuntimeDriver // sessionID -> owning runtime driver
}

// NewSessionsHandler wires local_kind and remote RuntimeDrivers cleanly.
func NewSessionsHandler(drivers ...RuntimeDriver) *SessionsHandler {
	m := make(map[string]RuntimeDriver, len(drivers))
	for _, d := range drivers {
		if d != nil {
			m[d.Kind()] = d
		}
	}
	return &SessionsHandler{
		drivers: m,
		owners:  make(map[string]RuntimeDriver),
	}
}

// ProvisionWithManifests provisions a real cluster session and sequentially applies setup + fault YAML manifests.
func (h *SessionsHandler) ProvisionWithManifests(ctx context.Context, runtimeKind, labID string, manifests []string) (CreateSessionResult, error) {
	if runtimeKind == "" || runtimeKind == "remote_isolated" {
		if runtimeKind == "remote_isolated" {
			runtimeKind = "remote"
		} else {
			runtimeKind = "local_kind"
		}
	}
	drv, ok := h.drivers[runtimeKind]
	if !ok {
		return CreateSessionResult{}, &RuntimeError{
			Status: http.StatusUnprocessableEntity,
			Title:  "Unsupported Runtime",
			Detail: "Unsupported lab runtime: " + runtimeKind,
			Code:   "INVALID_RUNTIME",
		}
	}

	created, err := drv.CreateSession(ctx, labID)
	if err != nil {
		return CreateSessionResult{}, err
	}

	h.mu.Lock()
	h.owners[created.Session.ID] = drv
	h.mu.Unlock()

	for _, yamlBody := range manifests {
		if _, err := drv.ApplyManifest(ctx, created.Session.ID, yamlBody); err != nil {
			_ = drv.DeleteSession(ctx, created.Session.ID)
			h.mu.Lock()
			delete(h.owners, created.Session.ID)
			h.mu.Unlock()
			return CreateSessionResult{}, err
		}
	}
	return created, nil
}

// EvaluateAssertions runs scenario grading assertions directly against the owning cluster session.
func (h *SessionsHandler) EvaluateAssertions(ctx context.Context, sessionID string, specs []AssertionSpec) (GradeResult, error) {
	drv, ok := h.resolveDriver(sessionID)
	if !ok {
		return GradeResult{}, &RuntimeError{
			Status: http.StatusNotFound,
			Title:  "Session Not Found",
			Detail: "No active lab session found for grading: " + sessionID,
			Code:   "SESSION_NOT_FOUND",
		}
	}
	return drv.EvaluateAssertions(ctx, sessionID, specs)
}

// WriteRuntimeError writes structured RFC 9457 diagnostics for RuntimeError failures.
func WriteRuntimeError(w http.ResponseWriter, r *http.Request, err error) {
	writeRuntimeError(w, r, err, writeProblem)
}

// HandleCreate handles POST /api/v1/labs/sessions.
func (h *SessionsHandler) HandleCreate(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Runtime string `json:"runtime"`
		LabID   string `json:"labId"`
	}
	if r.Body != nil {
		_ = json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10)).Decode(&req)
	}
	runtimeKind := strings.TrimSpace(req.Runtime)
	if runtimeKind == "" {
		runtimeKind = "local_kind"
	}
	labID := strings.TrimSpace(req.LabID)
	if labID == "" {
		labID = "default-lab"
	}

	drv, ok := h.drivers[runtimeKind]
	if !ok {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/invalid-runtime",
			Title:  "Unsupported Lab Runtime",
			Status: http.StatusUnprocessableEntity,
			Detail: "runtime must be 'local_kind' or 'remote'.",
			Code:   "INVALID_RUNTIME",
		})
		return
	}

	created, err := drv.CreateSession(r.Context(), labID)
	if err != nil {
		writeRuntimeError(w, r, err, writeProblem)
		return
	}

	h.mu.Lock()
	h.owners[created.Session.ID] = drv
	h.mu.Unlock()

	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusCreated)
	_ = json.NewEncoder(w).Encode(created)
}

// HandleGet handles GET /api/v1/labs/sessions/{id}.
func (h *SessionsHandler) HandleGet(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	drv, ok := h.resolveDriver(id)
	if !ok {
		writeNotFound(w, r, id)
		return
	}

	sess, err := drv.GetSession(r.Context(), id)
	if err != nil {
		writeRuntimeError(w, r, err, writeProblem)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(sess)
}

// HandleApply handles POST /api/v1/labs/sessions/{id}/apply.
func (h *SessionsHandler) HandleApply(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	drv, ok := h.resolveDriver(id)
	if !ok {
		writeNotFound(w, r, id)
		return
	}

	var req struct {
		YAML string `json:"yaml"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 256<<10)).Decode(&req); err != nil {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusBadRequest,
			Title:  "Invalid JSON",
			Detail: "Request body must be JSON containing a 'yaml' field.",
			Code:   "INVALID_JSON",
		})
		return
	}

	out, err := drv.ApplyManifest(r.Context(), id, req.YAML)
	if err != nil {
		writeRuntimeError(w, r, err, writeProblem)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(map[string]any{"output": out})
}

// HandleVerify handles POST /api/v1/labs/sessions/{id}/verify.
func (h *SessionsHandler) HandleVerify(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	drv, ok := h.resolveDriver(id)
	if !ok {
		writeNotFound(w, r, id)
		return
	}

	res, err := drv.VerifySession(r.Context(), id)
	if err != nil {
		writeRuntimeError(w, r, err, writeProblem)
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_ = json.NewEncoder(w).Encode(res)
}

// HandleDelete handles DELETE /api/v1/labs/sessions/{id}.
func (h *SessionsHandler) HandleDelete(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	drv, ok := h.resolveDriver(id)
	if !ok {
		writeNotFound(w, r, id)
		return
	}

	if err := drv.DeleteSession(r.Context(), id); err != nil {
		writeRuntimeError(w, r, err, writeProblem)
		return
	}
	h.mu.Lock()
	delete(h.owners, id)
	h.mu.Unlock()
	w.WriteHeader(http.StatusNoContent)
}

// HandleTerminalWS reverse-proxies WebSocket terminal connections directly to the owning runtime driver.
func (h *SessionsHandler) HandleTerminalWS(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	drv, ok := h.resolveDriver(id)
	if !ok {
		writeNotFound(w, r, id)
		return
	}

	targetURL, upstreamPath, err := drv.UpstreamTarget(id)
	if err != nil {
		writeRuntimeError(w, r, err, writeProblem)
		return
	}

	proxy := httputil.NewSingleHostReverseProxy(targetURL)
	origDirector := proxy.Director
	proxy.Director = func(req *http.Request) {
		origDirector(req)
		req.URL.Path = upstreamPath
		req.URL.RawPath = ""
		req.Host = targetURL.Host
	}
	proxy.ServeHTTP(w, r)
}

func (h *SessionsHandler) resolveDriver(id string) (RuntimeDriver, bool) {
	h.mu.RLock()
	drv, ok := h.owners[id]
	h.mu.RUnlock()
	if ok {
		return drv, true
	}
	// Fallback lookup to local_kind if API restarted after session creation
	local, hasLocal := h.drivers["local_kind"]
	return local, hasLocal && id != ""
}

func writeNotFound(w http.ResponseWriter, r *http.Request, id string) {
	problem.Write(w, r, problem.Detail{
		Type:   "https://kea.dev/problems/session-not-found",
		Title:  "Lab Session Not Found",
		Status: http.StatusNotFound,
		Detail: "No active lab session found for id " + id,
		Code:   "SESSION_NOT_FOUND",
	})
}

func writeProblem(w http.ResponseWriter, r *http.Request, status int, title, detail, code, remediation string) {
	problem.Write(w, r, problem.Detail{
		Type:        "https://kea.dev/problems/lab-runtime",
		Title:       title,
		Status:      status,
		Detail:      detail,
		Code:        code,
		Remediation: remediation,
	})
}
