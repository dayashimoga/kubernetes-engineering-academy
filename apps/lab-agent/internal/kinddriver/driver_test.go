package kinddriver

import (
	"context"
	"errors"
	"os"
	"strings"
	"testing"
	"time"
)

type mockKindRunner struct {
	calls        [][]string
	lastStdin    string
	podsRunning  bool
	podmanOnline bool
}

func (m *mockKindRunner) Run(_ context.Context, name string, args ...string) ([]byte, error) {
	m.calls = append(m.calls, append([]string{name}, args...))
	switch name {
	case "kind":
		return []byte("kind v0.32.0"), nil
	case "podman":
		if !m.podmanOnline {
			return []byte("dial tcp 127.0.0.1:50322: connectex"), errors.New("offline")
		}
		if len(args) > 0 && args[0] == "machine" {
			return []byte(`[{"Name":"podman-machine-default","Default":true,"Running":true}]`), nil
		}
		if len(args) > 0 && args[0] == "info" {
			return []byte(`{}`), nil
		}
		return []byte(`{"Images":[{"Size":1073741824}]}`), nil
	case "kubectl":
		if len(args) > 0 && args[0] == "version" {
			return []byte("Client Version: v1.37.1"), nil
		}
		joined := strings.Join(args, " ")
		if strings.Contains(joined, "get namespace") {
			return []byte(`{"metadata":{"labels":{"pod-security.kubernetes.io/enforce":"restricted"}}}`), nil
		}
		if strings.Contains(joined, "get pods") {
			if m.podsRunning {
				return []byte(`{"items":[{"metadata":{"name":"web"},"status":{"phase":"Running"}}]}`), nil
			}
			return []byte(`{"items":[]}`), nil
		}
		return []byte("NAME   STATUS\nweb    Pending\n"), nil
	}
	return nil, nil
}

func (m *mockKindRunner) RunWithStdin(_ context.Context, stdin string, name string, args ...string) ([]byte, error) {
	m.lastStdin = stdin
	m.calls = append(m.calls, append([]string{name}, args...))
	return []byte("pod/demo created"), nil
}

func TestValidateManifestSafety(t *testing.T) {
	unsafeCases := []string{
		"",
		"spec:\n  containers:\n  - securityContext:\n      privileged: true\n",
		"spec:\n  hostPID: true\n",
		"spec:\n  hostNetwork: true\n",
		"spec:\n  volumes:\n  - name: root\n    hostPath:\n      path: /\n",
	}
	for _, y := range unsafeCases {
		if err := ValidateManifestSafety(y); !errors.Is(err, ErrUnsafeManifest) {
			t.Fatalf("expected ErrUnsafeManifest for:\n%s\ngot: %v", y, err)
		}
	}

	safe := `apiVersion: v1
kind: Pod
metadata:
  name: safe-nginx
spec:
  securityContext:
    runAsNonRoot: true
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      securityContext:
        allowPrivilegeEscalation: false
`
	if err := ValidateManifestSafety(safe); err != nil {
		t.Fatalf("expected safe manifest to pass, got %v", err)
	}
}

func TestProvisionApplyVerifyQuotaAndTTLReaper(t *testing.T) {
	ctx := context.Background()
	tmpDir := t.TempDir()

	// Offline runtime fails honestly with ErrRuntimeUnavailable
	offlineRunner := &mockKindRunner{podmanOnline: false}
	offlineMgr := NewManager(offlineRunner, tmpDir)
	if _, rep, err := offlineMgr.Provision(ctx, "l3-pod-probes"); !errors.Is(err, ErrRuntimeUnavailable) || rep.Ready {
		t.Fatalf("expected ErrRuntimeUnavailable when Podman offline, got err=%v rep=%+v", err, rep)
	}

	// Online provision succeeds, injects PSS restricted baseline, enforces max=1 cluster limit
	runner := &mockKindRunner{podmanOnline: true, podsRunning: true}
	mgr := NewManager(runner, tmpDir)
	baseNow := time.Date(2026, 12, 1, 12, 0, 0, 0, time.UTC)
	mgr.nowFn = func() time.Time { return baseNow }

	sess, _, err := mgr.Provision(ctx, "l3-pod-probes")
	if err != nil {
		t.Fatalf("provision failed: %v", err)
	}
	if !strings.Contains(runner.lastStdin, "pod-security.kubernetes.io/enforce: restricted") {
		t.Fatal("expected PSS restricted baseline manifest applied on cluster creation")
	}

	// Second concurrent cluster refused under 30 GB single-cluster cap
	if _, _, err := mgr.Provision(ctx, "another"); !errors.Is(err, ErrClusterLimit) {
		t.Fatalf("expected ErrClusterLimit, got %v", err)
	}

	// Verify live cluster checks
	res, err := mgr.Verify(ctx, sess.ID)
	if err != nil || !res.Passed {
		t.Fatalf("expected verify passed, got res=%+v err=%v", res, err)
	}

	// Scoped kubectl terminal blocks --kubeconfig override and disallowed verbs
	if _, err := mgr.RunKubectl(ctx, sess.ID, "get pods --kubeconfig=/etc/shadow"); err == nil {
		t.Fatal("expected --kubeconfig override rejection")
	}
	if out, err := mgr.RunKubectl(ctx, sess.ID, "kubectl get pods"); err != nil || !strings.Contains(out, "web") {
		t.Fatalf("expected kubectl output, got out=%q err=%v", out, err)
	}

	// Reaper removes expired session and deletes cluster
	if err := os.WriteFile(sess.KubeconfigPath, []byte("kubeconfig"), 0o600); err != nil {
		t.Fatal(err)
	}
	mgr.nowFn = func() time.Time { return baseNow.Add(DefaultTTL + time.Minute) }
	if reaped := mgr.ReapExpired(ctx); reaped != 1 {
		t.Fatalf("expected 1 reaped session, got %d", reaped)
	}
	if _, err := os.Stat(sess.KubeconfigPath); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("expected ephemeral kubeconfig removed on teardown, err=%v", err)
	}
}
