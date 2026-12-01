package preflight

import (
	"context"
	"errors"
	"strings"
	"testing"
)

type fakeRunner struct {
	handlers map[string]func(args []string) ([]byte, error)
}

func (f fakeRunner) Run(_ context.Context, name string, args ...string) ([]byte, error) {
	if fn, ok := f.handlers[name]; ok {
		return fn(args)
	}
	return nil, errors.New("binary not mocked: " + name)
}

func TestProbeHyperVAndOfflineDiagnostics(t *testing.T) {
	ctx := context.Background()

	// Hyper-V permission warning matching real Windows 11 Podman error
	rHyperV := fakeRunner{
		handlers: map[string]func([]string) ([]byte, error){
			"kind":    func([]string) ([]byte, error) { return []byte("kind v0.32.0"), nil },
			"kubectl": func([]string) ([]byte, error) { return []byte("Client Version: v1.37.1"), nil },
			"podman": func(args []string) ([]byte, error) {
				if args[0] == "machine" {
					return []byte(`time="2026" level=warning msg="unable to get state for machine podman-machine-default: Hyper-V machines require Hyper-V admin rights to be managed"
[{"Name":"podman-machine-default","Default":true,"Running":false}]`), nil
				}
				return nil, errors.New("unreachable")
			},
		},
	}

	rep := Probe(ctx, rHyperV)
	if rep.Ready || rep.FailureCode != "PODMAN_HYPERV_PERMISSION" {
		t.Fatalf("expected PODMAN_HYPERV_PERMISSION, got %+v", rep)
	}

	// Stopped Podman socket error
	rStopped := fakeRunner{
		handlers: map[string]func([]string) ([]byte, error){
			"kind":    func([]string) ([]byte, error) { return []byte("kind v0.32.0"), nil },
			"kubectl": func([]string) ([]byte, error) { return []byte("Client Version: v1.37.1"), nil },
			"podman": func(args []string) ([]byte, error) {
				if args[0] == "machine" {
					return []byte(`[{"Name":"podman-machine-default","Default":true,"Running":false}]`), nil
				}
				return []byte("dial tcp 127.0.0.1:50322: connectex"), errors.New("exit 125")
			},
		},
	}
	repStopped := Probe(ctx, rStopped)
	if repStopped.Ready || repStopped.FailureCode != "PODMAN_SOCKET_UNREACHABLE" {
		t.Fatalf("expected PODMAN_SOCKET_UNREACHABLE, got %+v", repStopped)
	}
}

func TestProbe30GBStorageCapEnforcement(t *testing.T) {
	ctx := context.Background()

	// 27 GiB used leaves only 3 GiB (< 4 GiB safety headroom) -> must refuse
	overCapRunner := fakeRunner{
		handlers: map[string]func([]string) ([]byte, error){
			"kind":    func([]string) ([]byte, error) { return []byte("kind v0.32.0"), nil },
			"kubectl": func([]string) ([]byte, error) { return []byte("Client Version: v1.37.1"), nil },
			"podman": func(args []string) ([]byte, error) {
				if len(args) > 0 && args[0] == "machine" {
					return []byte(`[{"Name":"podman-machine-default","Default":true,"Running":true}]`), nil
				}
				if len(args) > 0 && args[0] == "info" {
					return []byte(`{}`), nil
				}
				// 27 GiB
				return []byte(`{"Images":[{"Size":28991029248}],"Volumes":[],"Containers":[]}`), nil
			},
		},
	}

	over := Probe(ctx, overCapRunner)
	if over.Ready || over.WithinBudget || over.FailureCode != "PODMAN_STORAGE_BUDGET_EXCEEDED" {
		t.Fatalf("expected budget exceeded rejection, got %+v", over)
	}
	if !strings.Contains(over.RemediationCommand, "podman system prune") {
		t.Fatalf("expected prune remediation command, got %q", over.RemediationCommand)
	}

	// Healthy 4 GiB used -> Ready = true
	healthyRunner := fakeRunner{
		handlers: map[string]func([]string) ([]byte, error){
			"kind":    func([]string) ([]byte, error) { return []byte("kind v0.32.0"), nil },
			"kubectl": func([]string) ([]byte, error) { return []byte("Client Version: v1.37.1"), nil },
			"podman": func(args []string) ([]byte, error) {
				if len(args) > 0 && args[0] == "machine" {
					return []byte(`[{"Name":"podman-machine-default","Default":true,"Running":true}]`), nil
				}
				if len(args) > 0 && args[0] == "info" {
					return []byte(`{}`), nil
				}
				return []byte(`{"Images":[{"Size":4294967296}],"Volumes":[],"Containers":[]}`), nil
			},
		},
	}

	ok := Probe(ctx, healthyRunner)
	if !ok.Ready || !ok.WithinBudget || ok.UsedBytes != 4294967296 {
		t.Fatalf("expected healthy preflight report, got %+v", ok)
	}
}
