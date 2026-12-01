package kinddriver

import (
	"context"
	"errors"
	"strings"
	"testing"
)

type assertionStubRunner struct {
	epEmpty bool
}

func (a *assertionStubRunner) Run(_ context.Context, name string, args ...string) ([]byte, error) {
	if name == "kind" {
		return []byte("kind v0.32.0"), nil
	}
	if name == "podman" {
		if len(args) > 0 && args[0] == "machine" {
			return []byte(`[{"Name":"podman-machine-default","Default":true,"Running":true}]`), nil
		}
		if len(args) > 0 && args[0] == "info" {
			return []byte(`{}`), nil
		}
		return []byte(`{"Images":[{"Size":512000000}]}`), nil
	}
	if name == "kubectl" {
		joined := strings.Join(args, " ")
		switch {
		case strings.Contains(joined, "version"):
			return []byte("v1.37.1"), nil
		case strings.Contains(joined, "get endpoints"):
			if a.epEmpty {
				return []byte(`{"subsets":[]}`), nil
			}
			return []byte(`{"subsets":[{"addresses":[{"ip":"10.244.0.10"}],"ports":[{"port":8080}]}]}`), nil
		case strings.Contains(joined, "get service"):
			return []byte(`{"spec":{"ports":[{"targetPort":8080}]}}`), nil
		case strings.Contains(joined, "get pods"):
			return []byte(`{"items":[{"status":{"phase":"Running","conditions":[{"type":"Ready","status":"True"}]}}]}`), nil
		case strings.Contains(joined, "get pvc"):
			return []byte(`{"status":{"phase":"Bound"}}`), nil
		case strings.Contains(joined, "auth can-i"):
			return []byte("yes\n"), nil
		case strings.Contains(joined, "get configmap/orders-config"):
			return []byte("configmap/orders-config\n"), nil
		}
	}
	return nil, errors.New("unhandled")
}

func (a *assertionStubRunner) RunWithStdin(_ context.Context, stdin, name string, args ...string) ([]byte, error) {
	return []byte("applied"), nil
}

func TestEvaluateAssertions(t *testing.T) {
	ctx := context.Background()
	runner := &assertionStubRunner{epEmpty: true}
	mgr := NewManager(runner, t.TempDir())

	sess, _, err := mgr.Provision(ctx, "scn-dns-ndots-outage")
	if err != nil {
		t.Fatalf("provision failed: %v", err)
	}

	specs := []AssertionSpec{
		{ID: "ep", Type: "kubernetes_endpoints_nonempty", Title: "Endpoints populated", Namespace: "kea-lab", ResourceName: "payment-svc"},
		{ID: "pods", Type: "kubernetes_pods_ready", Title: "Pods Ready", Namespace: "kea-lab", ResourceName: "payment-api", Selector: "app=payment-api", ExpectedValue: "1"},
		{ID: "pvc", Type: "kubernetes_pvc_bound", Title: "PVC Bound", Namespace: "kea-lab", ResourceName: "ledger-data"},
		{ID: "rbac", Type: "kubernetes_rbac_can_i", Title: "SA can list", Namespace: "kea-lab", ResourceName: "watcher-sa", ExpectedValue: "list pods"},
		{ID: "obj", Type: "kubernetes_object_exists", Title: "ConfigMap exists", Namespace: "kea-lab", ResourceName: "configmap/orders-config"},
		{ID: "http", Type: "pod_http_probe", Title: "HTTP probe", Namespace: "kea-lab", ResourceName: "catalog-svc"},
	}

	// Faulty state: empty endpoints makes overall grade fail cleanly with exact telemetry
	failRes, err := mgr.EvaluateAssertions(ctx, sess.ID, specs)
	if err != nil {
		t.Fatalf("evaluate failed: %v", err)
	}
	if failRes.Passed || failRes.Score >= 100 {
		t.Fatalf("expected failure when endpoints empty, got %+v", failRes)
	}

	// Fixed state: endpoints populated -> 100% pass
	runner.epEmpty = false
	passRes, err := mgr.EvaluateAssertions(ctx, sess.ID, specs)
	if err != nil {
		t.Fatalf("evaluate fixed failed: %v", err)
	}
	if !passRes.Passed || passRes.Score != 100 {
		t.Fatalf("expected 100%% pass after remediation, got %+v", passRes)
	}
}
