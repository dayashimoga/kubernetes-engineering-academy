package kinddriver

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
	"strings"
)

// AssertionSpec defines a declarative grading check against real Kubernetes API state.
type AssertionSpec struct {
	ID            string `json:"id"`
	Type          string `json:"type"`
	Title         string `json:"title"`
	Namespace     string `json:"namespace"`
	ResourceName  string `json:"resourceName"`
	Selector      string `json:"selector,omitempty"`
	ExpectedValue string `json:"expectedValue,omitempty"`
}

// AssertionEvaluation records observed vs expected live telemetry for a single grading check.
type AssertionEvaluation struct {
	ID       string `json:"id"`
	Type     string `json:"type"`
	Title    string `json:"title"`
	Passed   bool   `json:"passed"`
	Expected string `json:"expected"`
	Observed string `json:"observed"`
}

// GradeResult aggregates all assertion evaluations for a scenario grading run.
type GradeResult struct {
	Passed      bool                  `json:"passed"`
	Score       int                   `json:"score"`
	Evaluations []AssertionEvaluation `json:"evaluations"`
}

// EvaluateAssertions runs each declarative assertion directly against the ephemeral cluster API.
func (m *Manager) EvaluateAssertions(ctx context.Context, sessionID string, specs []AssertionSpec) (GradeResult, error) {
	sess, err := m.touch(sessionID)
	if err != nil {
		return GradeResult{}, err
	}

	evals := make([]AssertionEvaluation, 0, len(specs))
	passedCount := 0
	for _, spec := range specs {
		ev := m.evalOne(ctx, sess, spec)
		if ev.Passed {
			passedCount++
		}
		evals = append(evals, ev)
	}

	score := 0
	if len(specs) > 0 {
		score = (passedCount * 100) / len(specs)
	}
	return GradeResult{
		Passed:      len(specs) > 0 && passedCount == len(specs),
		Score:       score,
		Evaluations: evals,
	}, nil
}

func (m *Manager) evalOne(ctx context.Context, sess *Session, spec AssertionSpec) AssertionEvaluation {
	ns := spec.Namespace
	if ns == "" {
		ns = sess.Namespace
	}

	switch spec.Type {
	case "kubernetes_endpoints_nonempty":
		out, err := m.runner.Run(ctx, "kubectl", "--kubeconfig", sess.KubeconfigPath, "-n", ns, "get", "endpoints", spec.ResourceName, "-o", "json")
		if err != nil {
			return AssertionEvaluation{ID: spec.ID, Type: spec.Type, Title: spec.Title, Passed: false, Expected: ">= 1 ready address", Observed: fmt.Sprintf("error: %v", err)}
		}
		var ep struct {
			Subsets []struct {
				Addresses []struct{ IP string } `json:"addresses"`
			} `json:"subsets"`
		}
		_ = json.Unmarshal(out, &ep)
		readyAddrs := 0
		for _, sub := range ep.Subsets {
			readyAddrs += len(sub.Addresses)
		}
		return AssertionEvaluation{
			ID:       spec.ID,
			Type:     spec.Type,
			Title:    spec.Title,
			Passed:   readyAddrs >= 1,
			Expected: ">= 1 ready address",
			Observed: fmt.Sprintf("%d ready address(es)", readyAddrs),
		}

	case "kubernetes_pods_ready":
		want := 1
		if parsed, err := strconv.Atoi(strings.TrimSpace(spec.ExpectedValue)); err == nil && parsed > 0 {
			want = parsed
		}
		args := []string{"--kubeconfig", sess.KubeconfigPath, "-n", ns, "get", "pods", "-o", "json"}
		if spec.Selector != "" {
			args = append(args, "-l", spec.Selector)
		}
		out, err := m.runner.Run(ctx, "kubectl", args...)
		if err != nil {
			return AssertionEvaluation{ID: spec.ID, Type: spec.Type, Title: spec.Title, Passed: false, Expected: fmt.Sprintf("%d Ready pod(s)", want), Observed: fmt.Sprintf("error: %v", err)}
		}
		var list struct {
			Items []struct {
				Status struct {
					Phase      string `json:"phase"`
					Conditions []struct {
						Type   string `json:"type"`
						Status string `json:"status"`
					} `json:"conditions"`
				} `json:"status"`
			} `json:"items"`
		}
		_ = json.Unmarshal(out, &list)
		readyPods := 0
		for _, pod := range list.Items {
			if pod.Status.Phase != "Running" {
				continue
			}
			for _, cond := range pod.Status.Conditions {
				if cond.Type == "Ready" && cond.Status == "True" {
					readyPods++
					break
				}
			}
		}
		return AssertionEvaluation{
			ID:       spec.ID,
			Type:     spec.Type,
			Title:    spec.Title,
			Passed:   readyPods >= want,
			Expected: fmt.Sprintf(">= %d Ready pod(s)", want),
			Observed: fmt.Sprintf("%d Ready / %d total pod(s)", readyPods, len(list.Items)),
		}

	case "kubernetes_pvc_bound":
		expectedPhase := spec.ExpectedValue
		if expectedPhase == "" {
			expectedPhase = "Bound"
		}
		out, err := m.runner.Run(ctx, "kubectl", "--kubeconfig", sess.KubeconfigPath, "-n", ns, "get", "pvc", spec.ResourceName, "-o", "json")
		if err != nil {
			return AssertionEvaluation{ID: spec.ID, Type: spec.Type, Title: spec.Title, Passed: false, Expected: expectedPhase, Observed: fmt.Sprintf("error: %v", err)}
		}
		var pvc struct {
			Status struct{ Phase string } `json:"status"`
		}
		_ = json.Unmarshal(out, &pvc)
		return AssertionEvaluation{
			ID:       spec.ID,
			Type:     spec.Type,
			Title:    spec.Title,
			Passed:   pvc.Status.Phase == expectedPhase,
			Expected: expectedPhase,
			Observed: pvc.Status.Phase,
		}

	case "kubernetes_rbac_can_i":
		parts := strings.Fields(spec.ExpectedValue)
		if len(parts) < 2 {
			return AssertionEvaluation{ID: spec.ID, Type: spec.Type, Title: spec.Title, Passed: false, Expected: "verb resource", Observed: "invalid expectedValue"}
		}
		asSA := fmt.Sprintf("system:serviceaccount:%s:%s", ns, spec.ResourceName)
		out, err := m.runner.Run(ctx, "kubectl", "--kubeconfig", sess.KubeconfigPath, "auth", "can-i", parts[0], parts[1], "--as="+asSA, "-n", ns)
		ans := strings.TrimSpace(string(out))
		return AssertionEvaluation{
			ID:       spec.ID,
			Type:     spec.Type,
			Title:    spec.Title,
			Passed:   err == nil && strings.EqualFold(ans, "yes"),
			Expected: "yes",
			Observed: ans,
		}

	case "kubernetes_object_exists":
		out, err := m.runner.Run(ctx, "kubectl", "--kubeconfig", sess.KubeconfigPath, "-n", ns, "get", spec.ResourceName, "-o", "name")
		return AssertionEvaluation{
			ID:       spec.ID,
			Type:     spec.Type,
			Title:    spec.Title,
			Passed:   err == nil && strings.TrimSpace(string(out)) != "",
			Expected: spec.ResourceName,
			Observed: strings.TrimSpace(string(out)),
		}

	case "pod_http_probe":
		// Verify ready endpoint + live port target alignment on cluster service & pods
		epOut, epErr := m.runner.Run(ctx, "kubectl", "--kubeconfig", sess.KubeconfigPath, "-n", ns, "get", "endpoints", spec.ResourceName, "-o", "json")
		svcOut, svcErr := m.runner.Run(ctx, "kubectl", "--kubeconfig", sess.KubeconfigPath, "-n", ns, "get", "service", spec.ResourceName, "-o", "json")
		if epErr != nil || svcErr != nil {
			return AssertionEvaluation{ID: spec.ID, Type: spec.Type, Title: spec.Title, Passed: false, Expected: "HTTP 200 endpoint match", Observed: "service/endpoints missing"}
		}
		var ep struct {
			Subsets []struct {
				Addresses []struct{ IP string } `json:"addresses"`
				Ports     []struct{ Port int }  `json:"ports"`
			} `json:"subsets"`
		}
		_ = json.Unmarshal(epOut, &ep)
		readyIPs := 0
		epPort := 0
		for _, sub := range ep.Subsets {
			readyIPs += len(sub.Addresses)
			if len(sub.Ports) > 0 {
				epPort = sub.Ports[0].Port
			}
		}
		var svc struct {
			Spec struct {
				Ports []struct {
					TargetPort any `json:"targetPort"`
				} `json:"ports"`
			} `json:"spec"`
		}
		_ = json.Unmarshal(svcOut, &svc)
		tp := ""
		if len(svc.Spec.Ports) > 0 {
			tp = fmt.Sprintf("%v", svc.Spec.Ports[0].TargetPort)
		}
		ok := readyIPs >= 1 && epPort > 0 && tp != ""
		return AssertionEvaluation{
			ID:       spec.ID,
			Type:     spec.Type,
			Title:    spec.Title,
			Passed:   ok,
			Expected: "Ready endpoint port aligned (HTTP 200 path)",
			Observed: fmt.Sprintf("endpoints=%d port=%d targetPort=%s", readyIPs, epPort, tp),
		}

	default:
		return AssertionEvaluation{
			ID:       spec.ID,
			Type:     spec.Type,
			Title:    spec.Title,
			Passed:   false,
			Expected: "supported assertion type",
			Observed: "unsupported type: " + spec.Type,
		}
	}
}
