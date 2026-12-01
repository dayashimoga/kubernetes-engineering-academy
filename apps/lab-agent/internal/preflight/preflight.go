package preflight

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"os/exec"
	"strings"
)

const (
	// HardPodmanBudgetBytes is the hard 30 GiB Windows 11 Podman disk limit.
	HardPodmanBudgetBytes int64 = 30 * 1024 * 1024 * 1024
	// SafetyHeadroomBytes reserves 4 GiB inside the 30 GiB VM per KEA-LAB-001.
	SafetyHeadroomBytes int64 = 4 * 1024 * 1024 * 1024
)

// Runner abstracts host CLI execution for deterministic testing without shelling out.
type Runner interface {
	Run(ctx context.Context, name string, args ...string) ([]byte, error)
}

// ExecRunner executes real OS binaries with zero shell interpolation.
type ExecRunner struct{}

// Run executes the target binary directly with args and captures combined stdout/stderr.
func (ExecRunner) Run(ctx context.Context, name string, args ...string) ([]byte, error) {
	cmd := exec.CommandContext(ctx, name, args...)
	var out bytes.Buffer
	cmd.Stdout = &out
	cmd.Stderr = &out
	err := cmd.Run()
	return out.Bytes(), err
}

// RunWithStdin executes the target binary with stdin supplied via bytes.Reader.
func (ExecRunner) RunWithStdin(ctx context.Context, stdin string, name string, args ...string) ([]byte, error) {
	cmd := exec.CommandContext(ctx, name, args...)
	cmd.Stdin = strings.NewReader(stdin)
	var out bytes.Buffer
	cmd.Stdout = &out
	cmd.Stderr = &out
	err := cmd.Run()
	return out.Bytes(), err
}

// Report captures verified Podman, storage cap, kind, and kubectl readiness.
type Report struct {
	Ready              bool   `json:"ready"`
	PodmanReachable    bool   `json:"podmanReachable"`
	MachineName        string `json:"machineName,omitempty"`
	MachineRunning     bool   `json:"machineRunning"`
	KindInstalled      bool   `json:"kindInstalled"`
	KubectlInstalled   bool   `json:"kubectlInstalled"`
	UsedBytes          int64  `json:"usedBytes"`
	BudgetBytes        int64  `json:"budgetBytes"`
	RemainingBytes     int64  `json:"remainingBytes"`
	WithinBudget       bool   `json:"withinBudget"`
	FailureCode        string `json:"failureCode,omitempty"`
	Diagnostic         string `json:"diagnostic,omitempty"`
	RemediationCommand string `json:"remediationCommand,omitempty"`
}

type machineEntry struct {
	Name    string `json:"Name"`
	Default bool   `json:"Default"`
	Running bool   `json:"Running"`
}

type dfOutput struct {
	Images []dfItem `json:"Images"`
	Volumes []dfItem `json:"Volumes"`
	Containers []dfItem `json:"Containers"`
}

type dfItem struct {
	Size int64 `json:"Size"`
}

// Probe inspects real Podman, disk usage against the 30 GiB cap, kind, and kubectl.
// It never guesses or fakes readiness when any dependency is unreachable.
func Probe(ctx context.Context, runner Runner) Report {
	report := Report{
		BudgetBytes: HardPodmanBudgetBytes,
	}

	if _, err := runner.Run(ctx, "kind", "version"); err == nil {
		report.KindInstalled = true
	} else {
		report.FailureCode = "KIND_NOT_FOUND"
		report.Diagnostic = fmt.Sprintf("kind CLI check failed: %v", err)
		report.RemediationCommand = "Install kind 0.30+ and ensure it is on PATH."
		return report
	}

	if _, err := runner.Run(ctx, "kubectl", "version", "--client"); err == nil {
		report.KubectlInstalled = true
	} else {
		report.FailureCode = "KUBECTL_NOT_FOUND"
		report.Diagnostic = fmt.Sprintf("kubectl CLI check failed: %v", err)
		report.RemediationCommand = "Install kubectl and ensure it is on PATH."
		return report
	}

	machineOut, machineErr := runner.Run(ctx, "podman", "machine", "list", "--format", "json")
	machineText := string(machineOut)
	if strings.Contains(machineText, "Hyper-V admin rights") {
		report.FailureCode = "PODMAN_HYPERV_PERMISSION"
		report.Diagnostic = "Podman Hyper-V machine management requires membership in the Hyper-V Administrators group or elevated privileges."
		report.RemediationCommand = "Add your user to 'Hyper-V Administrators' or run Podman as Administrator, then run: podman machine start"
		return report
	}

	var machines []machineEntry
	if idx := strings.Index(machineText, "["); idx >= 0 {
		_ = json.Unmarshal([]byte(machineText[idx:]), &machines)
	}
	for _, m := range machines {
		if m.Default || report.MachineName == "" {
			report.MachineName = m.Name
			report.MachineRunning = m.Running
		}
	}

	if machineErr != nil && len(machines) == 0 {
		report.FailureCode = "PODMAN_UNAVAILABLE"
		report.Diagnostic = strings.TrimSpace(machineText)
		report.RemediationCommand = "Verify Podman is installed and initialize a VM: podman machine init && podman machine start"
		return report
	}

	infoOut, infoErr := runner.Run(ctx, "podman", "info", "--format", "json")
	if infoErr != nil {
		infoStr := strings.TrimSpace(string(infoOut))
		report.FailureCode = "PODMAN_SOCKET_UNREACHABLE"
		if infoStr != "" {
			report.Diagnostic = infoStr
		} else {
			report.Diagnostic = fmt.Sprintf("Podman daemon unreachable: %v", infoErr)
		}
		report.RemediationCommand = "podman machine start"
		return report
	}
	report.PodmanReachable = true
	report.MachineRunning = true

	usedBytes, err := inspectPodmanUsage(ctx, runner)
	if err != nil {
		report.FailureCode = "PODMAN_DISK_INSPECT_FAILED"
		report.Diagnostic = err.Error()
		report.RemediationCommand = "podman system df"
		return report
	}

	report.UsedBytes = usedBytes
	report.RemainingBytes = HardPodmanBudgetBytes - usedBytes
	if report.RemainingBytes < 0 {
		report.RemainingBytes = 0
	}

	if usedBytes > HardPodmanBudgetBytes-SafetyHeadroomBytes {
		report.WithinBudget = false
		report.FailureCode = "PODMAN_STORAGE_BUDGET_EXCEEDED"
		report.Diagnostic = fmt.Sprintf(
			"Podman usage (%d MiB) leaves less than 4 GiB headroom inside the hard 30 GiB Windows 11 storage budget.",
			usedBytes/(1024*1024),
		)
		report.RemediationCommand = "podman system prune -af --volumes"
		return report
	}

	report.WithinBudget = true
	report.Ready = true
	return report
}

func inspectPodmanUsage(ctx context.Context, runner Runner) (int64, error) {
	raw, err := runner.Run(ctx, "podman", "system", "df", "--format", "json")
	if err != nil {
		return 0, fmt.Errorf("podman system df failed (%w): %s", err, strings.TrimSpace(string(raw)))
	}

	trimmed := strings.TrimSpace(string(raw))
	if trimmed == "" {
		return 0, nil
	}

	// Podman may return either a single dfOutput object or a table object; handle JSON object cleanly.
	var parsed dfOutput
	if err := json.Unmarshal([]byte(trimmed), &parsed); err != nil {
		return 0, fmt.Errorf("parse podman system df json: %w", err)
	}

	var total int64
	for _, item := range parsed.Images {
		total += item.Size
	}
	for _, item := range parsed.Volumes {
		total += item.Size
	}
	for _, item := range parsed.Containers {
		total += item.Size
	}
	return total, nil
}
