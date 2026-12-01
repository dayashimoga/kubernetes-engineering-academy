package kinddriver

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/lab-agent/internal/preflight"
)

const (
	DefaultNamespace = "kea-lab"
	DefaultTTL       = 30 * time.Minute
	MaxLocalClusters = 1
)

var (
	ErrRuntimeUnavailable = errors.New("local lab runtime unavailable")
	ErrClusterLimit       = errors.New("maximum active local kind cluster limit reached")
	ErrSessionNotFound    = errors.New("lab session not found")
	ErrUnsafeManifest     = errors.New("manifest rejected by Pod Security Standards guard")
)

// BaselineIsolationManifest defines Pod Security Admission restricted labels,
// ResourceQuota, and LimitRange applied automatically to every ephemeral lab cluster.
const BaselineIsolationManifest = `apiVersion: v1
kind: Namespace
metadata:
  name: kea-lab
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/enforce-version: latest
    pod-security.kubernetes.io/audit: restricted
    pod-security.kubernetes.io/warn: restricted
    app.kubernetes.io/managed-by: kea-lab-agent
---
apiVersion: v1
kind: ResourceQuota
metadata:
  name: kea-lab-quota
  namespace: kea-lab
spec:
  hard:
    pods: "20"
    requests.cpu: "2"
    requests.memory: "2Gi"
    limits.cpu: "3"
    limits.memory: "3Gi"
---
apiVersion: v1
kind: LimitRange
metadata:
  name: kea-lab-limits
  namespace: kea-lab
spec:
  limits:
    - type: Container
      default:
        cpu: "250m"
        memory: "256Mi"
      defaultRequest:
        cpu: "50m"
        memory: "64Mi"
`

// RunnerWithStdin extends preflight.Runner with stdin pipe capability for `kubectl apply -f -`.
type RunnerWithStdin interface {
	preflight.Runner
	RunWithStdin(ctx context.Context, stdin string, name string, args ...string) ([]byte, error)
}

// Session represents a provisioned real local kind cluster session.
type Session struct {
	ID             string    `json:"id"`
	LabID          string    `json:"labId"`
	ClusterName    string    `json:"clusterName"`
	Namespace      string    `json:"namespace"`
	RuntimeKind    string    `json:"runtimeKind"`
	Status         string    `json:"status"`
	Token          string    `json:"-"`
	KubeconfigPath string    `json:"-"`
	StorageBytes   int64     `json:"storageBytes"`
	CreatedAt      time.Time `json:"createdAt"`
	LastActiveAt   time.Time `json:"lastActiveAt"`
	ExpiresAt      time.Time `json:"expiresAt"`
}

// VerifyCheck summarizes a single cluster-state grading assertion.
type VerifyCheck struct {
	Name   string `json:"name"`
	Passed bool   `json:"passed"`
	Detail string `json:"detail"`
}

// VerifyResult contains the objective verification outcome from querying live Kubernetes state.
type VerifyResult struct {
	Passed bool          `json:"passed"`
	Checks []VerifyCheck `json:"checks"`
}

// Manager orchestrates real local Podman/kind clusters with strict TTL & storage governance.
type Manager struct {
	mu             sync.RWMutex
	sessions       map[string]*Session
	runner         RunnerWithStdin
	kubeconfigDir  string
	ttl            time.Duration
	maxClusters    int
	nowFn          func() time.Time
}

// NewManager creates a Manager backed by the supplied command runner.
func NewManager(runner RunnerWithStdin, kubeconfigDir string) *Manager {
	return &Manager{
		sessions:      make(map[string]*Session),
		runner:        runner,
		kubeconfigDir: kubeconfigDir,
		ttl:           DefaultTTL,
		maxClusters:   MaxLocalClusters,
		nowFn:         func() time.Time { return time.Now().UTC() },
	}
}

// Preflight runs live Podman + kind + storage cap verification.
func (m *Manager) Preflight(ctx context.Context) preflight.Report {
	return preflight.Probe(ctx, m.runner)
}

// Provision creates a real single-node ephemeral kind cluster and injects PSS restricted baselines.
func (m *Manager) Provision(ctx context.Context, labID string) (*Session, preflight.Report, error) {
	rep := m.Preflight(ctx)
	if !rep.Ready {
		return nil, rep, fmt.Errorf("%w: %s", ErrRuntimeUnavailable, rep.Diagnostic)
	}

	m.mu.Lock()
	active := m.activeCountLocked()
	if active >= m.maxClusters {
		m.mu.Unlock()
		return nil, rep, fmt.Errorf("%w (active=%d, max=%d)", ErrClusterLimit, active, m.maxClusters)
	}
	id := randomHex(8)
	token := randomHex(24)
	clusterName := "kea-" + id
	now := m.nowFn()
	kubePath := filepath.Join(m.kubeconfigDir, clusterName+".kubeconfig")
	sess := &Session{
		ID:             id,
		LabID:          labID,
		ClusterName:    clusterName,
		Namespace:      DefaultNamespace,
		RuntimeKind:    "local_kind",
		Status:         "PROVISIONING",
		Token:          token,
		KubeconfigPath: kubePath,
		StorageBytes:   rep.UsedBytes,
		CreatedAt:      now,
		LastActiveAt:   now,
		ExpiresAt:      now.Add(m.ttl),
	}
	m.sessions[id] = sess
	m.mu.Unlock()

	if err := os.MkdirAll(m.kubeconfigDir, 0o700); err != nil {
		m.cleanupFailed(ctx, sess)
		return nil, rep, fmt.Errorf("prepare kubeconfig dir: %w", err)
	}

	createCtx := context.WithValue(ctx, struct{}{}, nil)
	if out, err := m.runner.Run(createCtx, "kind", "create", "cluster", "--name", clusterName, "--kubeconfig", kubePath, "--wait", "60s"); err != nil {
		m.cleanupFailed(ctx, sess)
		return nil, rep, fmt.Errorf("kind create cluster failed (%w): %s", err, strings.TrimSpace(string(out)))
	}

	if out, err := m.runner.RunWithStdin(ctx, BaselineIsolationManifest, "kubectl", "--kubeconfig", kubePath, "apply", "-f", "-"); err != nil {
		m.cleanupFailed(ctx, sess)
		return nil, rep, fmt.Errorf("apply PSS restricted baseline failed (%w): %s", err, strings.TrimSpace(string(out)))
	}

	m.mu.Lock()
	sess.Status = "READY"
	m.mu.Unlock()
	return cloneSession(sess), rep, nil
}

// Get returns a snapshot of a session if present.
func (m *Manager) Get(id string) (*Session, error) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	sess, ok := m.sessions[id]
	if !ok {
		return nil, ErrSessionNotFound
	}
	return cloneSession(sess), nil
}

// ValidateToken verifies the per-session bearer/WS token using constant-time checking.
func (m *Manager) ValidateToken(id, candidate string) (*Session, bool) {
	m.mu.RLock()
	defer m.mu.RUnlock()
	sess, ok := m.sessions[id]
	if !ok || candidate == "" || sess.Token == "" {
		return nil, false
	}
	if len(candidate) != len(sess.Token) {
		return nil, false
	}
	var diff byte
	for i := range len(candidate) {
		diff |= candidate[i] ^ sess.Token[i]
	}
	if diff != 0 {
		return nil, false
	}
	return cloneSession(sess), true
}

// ApplyManifest validates a learner YAML manifest against restricted PSS rules and applies it to the session cluster.
func (m *Manager) ApplyManifest(ctx context.Context, id, yamlContent string) (string, error) {
	if err := ValidateManifestSafety(yamlContent); err != nil {
		return "", err
	}
	sess, err := m.touch(id)
	if err != nil {
		return "", err
	}

	out, err := m.runner.RunWithStdin(ctx, yamlContent, "kubectl", "--kubeconfig", sess.KubeconfigPath, "-n", sess.Namespace, "apply", "-f", "-")
	if err != nil {
		return string(out), fmt.Errorf("kubectl apply failed: %w", err)
	}
	return string(out), nil
}

// Verify queries real Kubernetes API objects inside the ephemeral cluster namespace.
func (m *Manager) Verify(ctx context.Context, id string) (VerifyResult, error) {
	sess, err := m.touch(id)
	if err != nil {
		return VerifyResult{}, err
	}

	checks := make([]VerifyCheck, 0, 2)

	// 1. Confirm kea-lab namespace exists with restricted PSS enforce label.
	nsOut, nsErr := m.runner.Run(ctx, "kubectl", "--kubeconfig", sess.KubeconfigPath, "get", "namespace", sess.Namespace, "-o", "json")
	if nsErr != nil {
		checks = append(checks, VerifyCheck{
			Name:   "Namespace & PSS Restricted Isolation",
			Passed: false,
			Detail: fmt.Sprintf("Failed to query namespace %s: %v", sess.Namespace, nsErr),
		})
	} else {
		var ns struct {
			Metadata struct {
				Labels map[string]string `json:"labels"`
			} `json:"metadata"`
		}
		_ = json.Unmarshal(nsOut, &ns)
		enforced := ns.Metadata.Labels["pod-security.kubernetes.io/enforce"] == "restricted"
		checks = append(checks, VerifyCheck{
			Name:   "Namespace & PSS Restricted Isolation",
			Passed: enforced,
			Detail: fmt.Sprintf("pod-security.kubernetes.io/enforce=%q", ns.Metadata.Labels["pod-security.kubernetes.io/enforce"]),
		})
	}

	// 2. Inspect running pods inside the learner namespace.
	podOut, podErr := m.runner.Run(ctx, "kubectl", "--kubeconfig", sess.KubeconfigPath, "-n", sess.Namespace, "get", "pods", "-o", "json")
	if podErr != nil {
		checks = append(checks, VerifyCheck{
			Name:   "Workloads Running",
			Passed: false,
			Detail: fmt.Sprintf("kubectl get pods failed: %v", podErr),
		})
	} else {
		var list struct {
			Items []struct {
				Metadata struct{ Name string } `json:"metadata"`
				Status   struct{ Phase string } `json:"status"`
			} `json:"items"`
		}
		_ = json.Unmarshal(podOut, &list)
		runningCount := 0
		for _, item := range list.Items {
			if item.Status.Phase == "Running" {
				runningCount++
			}
		}
		checks = append(checks, VerifyCheck{
			Name:   "Workloads Running",
			Passed: runningCount > 0,
			Detail: fmt.Sprintf("%d/%d pods in Running phase", runningCount, len(list.Items)),
		})
	}

	allPassed := len(checks) > 0
	for _, c := range checks {
		if !c.Passed {
			allPassed = false
			break
		}
	}
	return VerifyResult{Passed: allPassed, Checks: checks}, nil
}

// RunKubectl executes an allowlisted read/diagnostic/apply kubectl command strictly scoped
// to the session's ephemeral kubeconfig without invoking a host shell.
func (m *Manager) RunKubectl(ctx context.Context, id string, commandLine string) (string, error) {
	sess, err := m.touch(id)
	if err != nil {
		return "", err
	}

	tokens := splitArgs(commandLine)
	if len(tokens) == 0 {
		return "", nil
	}
	if tokens[0] == "kubectl" {
		tokens = tokens[1:]
	}
	if len(tokens) == 0 {
		return "Usage: kubectl <get|describe|logs|events|top|api-resources|version> [args...]", nil
	}

	allowedSubcommands := []string{
		"get", "describe", "logs", "events", "top", "explain", "version", "api-resources", "config", "auth",
	}
	if !slices.Contains(allowedSubcommands, tokens[0]) {
		return "", fmt.Errorf("subcommand %q is restricted in session terminal; allowed: %s", tokens[0], strings.Join(allowedSubcommands, ", "))
	}

	// Reject attempts to override kubeconfig inside user terminal arguments.
	for _, tok := range tokens {
		if strings.HasPrefix(tok, "--kubeconfig") || strings.HasPrefix(tok, "--context") {
			return "", fmt.Errorf("overriding %q is forbidden inside session terminal", tok)
		}
	}

	args := append([]string{"--kubeconfig", sess.KubeconfigPath, "-n", sess.Namespace}, tokens...)
	out, err := m.runner.Run(ctx, "kubectl", args...)
	if err != nil {
		return string(out), fmt.Errorf("kubectl error: %w", err)
	}
	return string(out), nil
}

// Teardown destroys the ephemeral kind cluster and deletes its scoped kubeconfig.
func (m *Manager) Teardown(ctx context.Context, id string) error {
	m.mu.Lock()
	sess, ok := m.sessions[id]
	if !ok {
		m.mu.Unlock()
		return ErrSessionNotFound
	}
	sess.Status = "TEARDOWN"
	delete(m.sessions, id)
	m.mu.Unlock()

	var errs []error
	if out, err := m.runner.Run(ctx, "kind", "delete", "cluster", "--name", sess.ClusterName); err != nil {
		errs = append(errs, fmt.Errorf("kind delete cluster %s: %w (%s)", sess.ClusterName, err, strings.TrimSpace(string(out))))
	}
	if sess.KubeconfigPath != "" {
		if err := os.Remove(sess.KubeconfigPath); err != nil && !errors.Is(err, os.ErrNotExist) {
			errs = append(errs, fmt.Errorf("remove kubeconfig: %w", err))
		}
	}
	return errors.Join(errs...)
}

// ReapExpired destroys any sessions past their ExpiresAt idle deadline.
func (m *Manager) ReapExpired(ctx context.Context) int {
	now := m.nowFn()
	m.mu.RLock()
	expiredIDs := make([]string, 0)
	for id, sess := range m.sessions {
		if !now.Before(sess.ExpiresAt) {
			expiredIDs = append(expiredIDs, id)
		}
	}
	m.mu.RUnlock()

	reaped := 0
	for _, id := range expiredIDs {
		if err := m.Teardown(ctx, id); err == nil {
			reaped++
		}
	}
	return reaped
}

// StartReaper runs periodic TTL reaping until ctx is canceled.
func (m *Manager) StartReaper(ctx context.Context, interval time.Duration) {
	ticker := time.NewTicker(interval)
	go func() {
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				m.ReapExpired(ctx)
			}
		}
	}()
}

var forbiddenManifestPatterns = []*regexp.Regexp{
	regexp.MustCompile(`(?m)^\s*privileged\s*:\s*true\b`),
	regexp.MustCompile(`(?m)^\s*hostPID\s*:\s*true\b`),
	regexp.MustCompile(`(?m)^\s*hostNetwork\s*:\s*true\b`),
	regexp.MustCompile(`(?m)^\s*hostIPC\s*:\s*true\b`),
	regexp.MustCompile(`(?m)^\s*hostPath\s*:`),
}

// ValidateManifestSafety blocks cluster-escape primitives before applying to a local kind cluster.
func ValidateManifestSafety(yamlContent string) error {
	if strings.TrimSpace(yamlContent) == "" {
		return fmt.Errorf("%w: manifest body is empty", ErrUnsafeManifest)
	}
	for _, pat := range forbiddenManifestPatterns {
		if pat.MatchString(yamlContent) {
			return fmt.Errorf("%w: matched forbidden directive %q (host escapes require an isolated remote CKS VM)", ErrUnsafeManifest, pat.String())
		}
	}
	return nil
}

func (m *Manager) touch(id string) (*Session, error) {
	m.mu.Lock()
	defer m.mu.Unlock()
	sess, ok := m.sessions[id]
	if !ok {
		return nil, ErrSessionNotFound
	}
	now := m.nowFn()
	sess.LastActiveAt = now
	sess.ExpiresAt = now.Add(m.ttl)
	return cloneSession(sess), nil
}

func (m *Manager) activeCountLocked() int {
	return len(m.sessions)
}

func (m *Manager) cleanupFailed(ctx context.Context, sess *Session) {
	_, _ = m.runner.Run(ctx, "kind", "delete", "cluster", "--name", sess.ClusterName)
	if sess.KubeconfigPath != "" {
		_ = os.Remove(sess.KubeconfigPath)
	}
	m.mu.Lock()
	delete(m.sessions, sess.ID)
	m.mu.Unlock()
}

func cloneSession(s *Session) *Session {
	c := *s
	return &c
}

func splitArgs(raw string) []string {
	return strings.Fields(strings.TrimSpace(raw))
}

func randomHex(numBytes int) string {
	b := make([]byte, numBytes)
	if _, err := rand.Read(b); err != nil {
		return fmt.Sprintf("%x", time.Now().UnixNano())
	}
	return hex.EncodeToString(b)
}
