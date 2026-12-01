package labs

import (
	"context"
	"net/http"
	"strings"
	"time"
)

// RuntimeCapability describes the live status of a real Kubernetes lab runtime.
type RuntimeCapability struct {
	Available bool   `json:"available"`
	Endpoint  string `json:"endpoint,omitempty"`
	Reason    string `json:"reason,omitempty"`
}

// CapabilitiesResponse reports live runtime, AI, and curriculum metadata.
type CapabilitiesResponse struct {
	CurriculumVersion string                       `json:"curriculumVersion"`
	KubernetesVersion string                       `json:"kubernetesVersion"`
	SimulationEnabled bool                         `json:"simulationEnabled"`
	StrictNoFallback  bool                         `json:"strictNoFallback"`
	PodmanMaxGB       int64                        `json:"podmanMaxGb"`
	Runtimes          map[string]RuntimeCapability `json:"runtimes"`
}

// ProbeLocalAgent inspects whether the local Podman/kind lab-agent HTTP endpoint responds ready.
func ProbeLocalAgent(ctx context.Context, baseURL string) RuntimeCapability {
	trimmed := strings.TrimRight(strings.TrimSpace(baseURL), "/")
	if trimmed == "" {
		return RuntimeCapability{
			Available: false,
			Reason:    "KEA_LAB_AGENT_URL is not configured.",
		}
	}

	probeCtx, cancel := context.WithTimeout(ctx, 1200*time.Millisecond)
	defer cancel()

	req, err := http.NewRequestWithContext(probeCtx, http.MethodGet, trimmed+"/readyz", nil)
	if err != nil {
		return RuntimeCapability{
			Available: false,
			Endpoint:  trimmed,
			Reason:    err.Error(),
		}
	}

	resp, err := (&http.Client{Timeout: 1500 * time.Millisecond}).Do(req)
	if err != nil {
		return RuntimeCapability{
			Available: false,
			Endpoint:  trimmed,
			Reason:    "Lab agent unreachable; real local labs unavailable (zero silent simulation fallback).",
		}
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return RuntimeCapability{
			Available: false,
			Endpoint:  trimmed,
			Reason:    "Lab agent reported runtime not ready (Podman/kind offline or over 30 GB storage budget).",
		}
	}

	return RuntimeCapability{
		Available: true,
		Endpoint:  trimmed,
	}
}
