package labs

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

// LabSession models an active or recently provisioned Kubernetes lab session.
type LabSession struct {
	ID           string    `json:"id"`
	LabID        string    `json:"labId"`
	ClusterName  string    `json:"clusterName"`
	Namespace    string    `json:"namespace"`
	RuntimeKind  string    `json:"runtimeKind"`
	Status       string    `json:"status"`
	StorageBytes int64     `json:"storageBytes"`
	CreatedAt    time.Time `json:"createdAt"`
	ExpiresAt    time.Time `json:"expiresAt"`
}

// CreateSessionResult contains the created session metadata and ephemeral terminal token.
type CreateSessionResult struct {
	Session       LabSession `json:"session"`
	TerminalToken string     `json:"terminalToken"`
}

// VerifyCheck represents an individual objective grading check from Kubernetes API state.
type VerifyCheck struct {
	Name   string `json:"name"`
	Passed bool   `json:"passed"`
	Detail string `json:"detail"`
}

// VerifyResult captures objective lab verification output.
type VerifyResult struct {
	Passed bool          `json:"passed"`
	Checks []VerifyCheck `json:"checks"`
}

// AssertionSpec matches scenario.schema.json grading assertion inputs.
type AssertionSpec struct {
	ID            string `json:"id"`
	Type          string `json:"type"`
	Title         string `json:"title"`
	Namespace     string `json:"namespace"`
	ResourceName  string `json:"resourceName"`
	Selector      string `json:"selector,omitempty"`
	ExpectedValue string `json:"expectedValue,omitempty"`
}

// AssertionEvaluation records observed vs expected telemetry from live Kubernetes state.
type AssertionEvaluation struct {
	ID       string `json:"id"`
	Type     string `json:"type"`
	Title    string `json:"title"`
	Passed   bool   `json:"passed"`
	Expected string `json:"expected"`
	Observed string `json:"observed"`
}

// GradeResult aggregates scenario grading assertions.
type GradeResult struct {
	Passed      bool                  `json:"passed"`
	Score       int                   `json:"score"`
	Evaluations []AssertionEvaluation `json:"evaluations"`
}

// RuntimeError carries structured RFC 9457 diagnostics surfaced from lab drivers.
type RuntimeError struct {
	Status      int
	Title       string
	Detail      string
	Code        string
	Remediation string
}

func (e *RuntimeError) Error() string {
	return fmt.Sprintf("%s (%d): %s", e.Code, e.Status, e.Detail)
}

// RuntimeDriver abstracts real Kubernetes lab cluster orchestration across local_kind and remote drivers.
type RuntimeDriver interface {
	Kind() string
	CreateSession(ctx context.Context, labID string) (CreateSessionResult, error)
	GetSession(ctx context.Context, id string) (LabSession, error)
	ApplyManifest(ctx context.Context, id, yamlContent string) (string, error)
	VerifySession(ctx context.Context, id string) (VerifyResult, error)
	EvaluateAssertions(ctx context.Context, id string, assertions []AssertionSpec) (GradeResult, error)
	DeleteSession(ctx context.Context, id string) error
	UpstreamTarget(sessionID string) (*url.URL, string, error)
}

// LocalAgentDriver delegates real local Podman/kind lifecycle to kea-lab-agent.
type LocalAgentDriver struct {
	baseURL string
	secret  string
	client  *http.Client
}

// NewLocalAgentDriver constructs a LocalAgentDriver pointing at baseURL.
func NewLocalAgentDriver(baseURL, secret string) *LocalAgentDriver {
	return &LocalAgentDriver{
		baseURL: strings.TrimRight(strings.TrimSpace(baseURL), "/"),
		secret:  secret,
		client:  &http.Client{Timeout: 75 * time.Second},
	}
}

func (d *LocalAgentDriver) Kind() string { return "local_kind" }

func (d *LocalAgentDriver) CreateSession(ctx context.Context, labID string) (CreateSessionResult, error) {
	if d.baseURL == "" {
		return CreateSessionResult{}, &RuntimeError{
			Status:      http.StatusServiceUnavailable,
			Title:       "Local Lab Runtime Unavailable",
			Detail:      "KEA_LAB_AGENT_URL is not configured.",
			Code:        "LAB_AGENT_UNCONFIGURED",
			Remediation: "Start kea-lab-agent locally and configure KEA_LAB_AGENT_URL.",
		}
	}

	payload, _ := json.Marshal(map[string]string{"labId": labID})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, d.baseURL+"/v1/sessions", bytes.NewReader(payload))
	if err != nil {
		return CreateSessionResult{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	if d.secret != "" {
		req.Header.Set("X-KEA-Agent-Secret", d.secret)
	}

	resp, err := d.client.Do(req)
	if err != nil {
		return CreateSessionResult{}, &RuntimeError{
			Status:      http.StatusServiceUnavailable,
			Title:       "Local Lab Agent Unreachable",
			Detail:      fmt.Sprintf("Could not connect to kea-lab-agent at %s (%v).", d.baseURL, err),
			Code:        "LAB_AGENT_UNREACHABLE",
			Remediation: "Start kea-lab-agent (go -C apps/lab-agent run ./cmd/kea-lab-agent) and verify Podman machine status.",
		}
	}
	defer resp.Body.Close()

	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 400 {
		return CreateSessionResult{}, parseUpstreamError(resp.StatusCode, raw)
	}

	var out CreateSessionResult
	if err := json.Unmarshal(raw, &out); err != nil {
		return CreateSessionResult{}, fmt.Errorf("decode create session response: %w", err)
	}
	return out, nil
}

func (d *LocalAgentDriver) GetSession(ctx context.Context, id string) (LabSession, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, d.baseURL+"/v1/sessions/"+url.PathEscape(id), nil)
	if err != nil {
		return LabSession{}, err
	}
	resp, err := d.client.Do(req)
	if err != nil {
		return LabSession{}, d.unreachableErr(err)
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 400 {
		return LabSession{}, parseUpstreamError(resp.StatusCode, raw)
	}
	var out LabSession
	if err := json.Unmarshal(raw, &out); err != nil {
		return LabSession{}, err
	}
	return out, nil
}

func (d *LocalAgentDriver) ApplyManifest(ctx context.Context, id, yamlContent string) (string, error) {
	payload, _ := json.Marshal(map[string]string{"yaml": yamlContent})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, d.baseURL+"/v1/sessions/"+url.PathEscape(id)+"/apply", bytes.NewReader(payload))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := d.client.Do(req)
	if err != nil {
		return "", d.unreachableErr(err)
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 400 {
		return "", parseUpstreamError(resp.StatusCode, raw)
	}
	var out struct {
		Output string `json:"output"`
	}
	_ = json.Unmarshal(raw, &out)
	return out.Output, nil
}

func (d *LocalAgentDriver) VerifySession(ctx context.Context, id string) (VerifyResult, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, d.baseURL+"/v1/sessions/"+url.PathEscape(id)+"/verify", nil)
	if err != nil {
		return VerifyResult{}, err
	}
	resp, err := d.client.Do(req)
	if err != nil {
		return VerifyResult{}, d.unreachableErr(err)
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 400 {
		return VerifyResult{}, parseUpstreamError(resp.StatusCode, raw)
	}
	var out VerifyResult
	if err := json.Unmarshal(raw, &out); err != nil {
		return VerifyResult{}, err
	}
	return out, nil
}

func (d *LocalAgentDriver) EvaluateAssertions(ctx context.Context, id string, assertions []AssertionSpec) (GradeResult, error) {
	payload, _ := json.Marshal(map[string]any{"assertions": assertions})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, d.baseURL+"/v1/sessions/"+url.PathEscape(id)+"/assertions", bytes.NewReader(payload))
	if err != nil {
		return GradeResult{}, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := d.client.Do(req)
	if err != nil {
		return GradeResult{}, d.unreachableErr(err)
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if resp.StatusCode >= 400 {
		return GradeResult{}, parseUpstreamError(resp.StatusCode, raw)
	}
	var out GradeResult
	if err := json.Unmarshal(raw, &out); err != nil {
		return GradeResult{}, err
	}
	return out, nil
}

func (d *LocalAgentDriver) DeleteSession(ctx context.Context, id string) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, d.baseURL+"/v1/sessions/"+url.PathEscape(id), nil)
	if err != nil {
		return err
	}
	if d.secret != "" {
		req.Header.Set("X-KEA-Agent-Secret", d.secret)
	}
	resp, err := d.client.Do(req)
	if err != nil {
		return d.unreachableErr(err)
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		raw, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
		return parseUpstreamError(resp.StatusCode, raw)
	}
	return nil
}

func (d *LocalAgentDriver) UpstreamTarget(sessionID string) (*url.URL, string, error) {
	u, err := url.Parse(d.baseURL)
	if err != nil {
		return nil, "", err
	}
	return u, "/v1/sessions/" + url.PathEscape(sessionID) + "/terminal", nil
}

func (d *LocalAgentDriver) unreachableErr(err error) error {
	return &RuntimeError{
		Status:      http.StatusServiceUnavailable,
		Title:       "Local Lab Agent Unreachable",
		Detail:      err.Error(),
		Code:        "LAB_AGENT_UNREACHABLE",
		Remediation: "Ensure kea-lab-agent is running on the configured local endpoint.",
	}
}

// RemoteProvisionerDriver delegates isolated multi-node/CKS microVM labs to an external remote provisioner,
// cleanly returning 503 if remote execution is disabled or unconfigured (zero mock fallback).
type RemoteProvisionerDriver struct {
	enabled bool
	baseURL string
	delegate *LocalAgentDriver
}

// NewRemoteProvisionerDriver constructs the isolated remote lab driver.
func NewRemoteProvisionerDriver(enabled bool, baseURL, secret string) *RemoteProvisionerDriver {
	var delegate *LocalAgentDriver
	if enabled && strings.TrimSpace(baseURL) != "" {
		delegate = NewLocalAgentDriver(baseURL, secret)
	}
	return &RemoteProvisionerDriver{
		enabled:  enabled,
		baseURL:  strings.TrimSpace(baseURL),
		delegate: delegate,
	}
}

func (r *RemoteProvisionerDriver) Kind() string { return "remote" }

func (r *RemoteProvisionerDriver) unconfiguredErr() error {
	return &RuntimeError{
		Status:      http.StatusServiceUnavailable,
		Title:       "Remote Disposable Cluster Runtime Unavailable",
		Detail:      "Remote microVM/disposable cluster provisioning is disabled or KEA_REMOTE_PROVISIONER_URL is unset.",
		Code:        "REMOTE_RUNTIME_UNAVAILABLE",
		Remediation: "Switch runtime to local_kind (Podman + kind) or configure KEA_REMOTE_LAB_ENABLED=true and KEA_REMOTE_PROVISIONER_URL.",
	}
}

func (r *RemoteProvisionerDriver) CreateSession(ctx context.Context, labID string) (CreateSessionResult, error) {
	if r.delegate == nil {
		return CreateSessionResult{}, r.unconfiguredErr()
	}
	return r.delegate.CreateSession(ctx, labID)
}

func (r *RemoteProvisionerDriver) GetSession(ctx context.Context, id string) (LabSession, error) {
	if r.delegate == nil {
		return LabSession{}, r.unconfiguredErr()
	}
	return r.delegate.GetSession(ctx, id)
}

func (r *RemoteProvisionerDriver) ApplyManifest(ctx context.Context, id, yamlContent string) (string, error) {
	if r.delegate == nil {
		return "", r.unconfiguredErr()
	}
	return r.delegate.ApplyManifest(ctx, id, yamlContent)
}

func (r *RemoteProvisionerDriver) VerifySession(ctx context.Context, id string) (VerifyResult, error) {
	if r.delegate == nil {
		return VerifyResult{}, r.unconfiguredErr()
	}
	return r.delegate.VerifySession(ctx, id)
}

func (r *RemoteProvisionerDriver) EvaluateAssertions(ctx context.Context, id string, assertions []AssertionSpec) (GradeResult, error) {
	if r.delegate == nil {
		return GradeResult{}, r.unconfiguredErr()
	}
	return r.delegate.EvaluateAssertions(ctx, id, assertions)
}

func (r *RemoteProvisionerDriver) DeleteSession(ctx context.Context, id string) error {
	if r.delegate == nil {
		return r.unconfiguredErr()
	}
	return r.delegate.DeleteSession(ctx, id)
}

func (r *RemoteProvisionerDriver) UpstreamTarget(sessionID string) (*url.URL, string, error) {
	if r.delegate == nil {
		return nil, "", r.unconfiguredErr()
	}
	return r.delegate.UpstreamTarget(sessionID)
}

func parseUpstreamError(status int, raw []byte) error {
	var p struct {
		Title       string `json:"title"`
		Detail      string `json:"detail"`
		Code        string `json:"code"`
		Remediation string `json:"remediation"`
	}
	if err := json.Unmarshal(raw, &p); err == nil && (p.Detail != "" || p.Code != "") {
		return &RuntimeError{
			Status:      status,
			Title:       p.Title,
			Detail:      p.Detail,
			Code:        p.Code,
			Remediation: p.Remediation,
		}
	}
	return &RuntimeError{
		Status: status,
		Title:  http.StatusText(status),
		Detail: strings.TrimSpace(string(raw)),
		Code:   "UPSTREAM_LAB_ERROR",
	}
}

func writeRuntimeError(w http.ResponseWriter, r *http.Request, err error, writeProblemFn func(http.ResponseWriter, *http.Request, int, string, string, string, string)) {
	var rtErr *RuntimeError
	if errors.As(err, &rtErr) {
		writeProblemFn(w, r, rtErr.Status, rtErr.Title, rtErr.Detail, rtErr.Code, rtErr.Remediation)
		return
	}
	writeProblemFn(w, r, http.StatusBadGateway, "Lab Runtime Error", err.Error(), "LAB_RUNTIME_ERROR", "")
}
