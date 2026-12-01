package studio

import (
	"encoding/json"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/dayashimoga/kubernetes-engineering-academy/apps/backend/internal/platform/problem"
)

// ArchNode describes a composable Kubernetes architecture block inside a design graph.
type ArchNode struct {
	ID         string  `json:"id"`
	Kind       string  `json:"kind"` // control_plane | worker_pool | ingress | workload | network_policy | storage | observability | kms_secrets
	Label      string  `json:"label"`
	Replicas   int     `json:"replicas"`
	Zones      int     `json:"zones"`
	CPUCores   float64 `json:"cpuCores"`
	MemoryGi   float64 `json:"memoryGi"`
	PSSProfile string  `json:"pssProfile,omitempty"`
	HasPDB     bool    `json:"hasPdb,omitempty"`
	X          float64 `json:"x"`
	Y          float64 `json:"y"`
}

// ArchEdge connects two architecture blocks cleanly.
type ArchEdge struct {
	ID     string `json:"id"`
	Source string `json:"source"`
	Target string `json:"target"`
	Label  string `json:"label,omitempty"`
}

// ArchitectureDesign represents a learner-created or reference Kubernetes topology.
type ArchitectureDesign struct {
	ID                string     `json:"id"`
	Title             string     `json:"title"`
	Profile           string     `json:"profile"` // dev | ha_production | regulated_pci | edge
	Description       string     `json:"description"`
	Nodes             []ArchNode `json:"nodes"`
	Edges             []ArchEdge `json:"edges"`
	IsPortfolioPublic bool       `json:"isPortfolioPublic"`
	UpdatedAt         time.Time  `json:"updatedAt,omitempty"`
}

// ValidationFinding captures a single architectural review rule result.
type ValidationFinding struct {
	RuleID      string `json:"ruleId"`
	Severity    string `json:"severity"` // critical | warning | pass
	Category    string `json:"category"` // availability | security | observability | topology
	Title       string `json:"title"`
	Detail      string `json:"detail"`
	Remediation string `json:"remediation,omitempty"`
}

// ValidationReport summarizes structural health, SPOF checks, security boundaries, and resource budgets.
type ValidationReport struct {
	Score               int                 `json:"score"`
	ProductionReady     bool                `json:"productionReady"`
	TotalCPUCores       float64             `json:"totalCpuCores"`
	TotalMemoryGi       float64             `json:"totalMemoryGi"`
	EstimatedMonthlyUSD int                 `json:"estimatedMonthlyUsd"`
	Findings            []ValidationFinding `json:"findings"`
}

// ReferenceBlueprint showcases an enterprise-grade validated Kubernetes architecture.
type ReferenceBlueprint struct {
	ID          string             `json:"id"`
	Title       string             `json:"title"`
	Industry    string             `json:"industry"`
	Summary     string             `json:"summary"`
	CertDomains []string           `json:"certDomains"`
	Design      ArchitectureDesign `json:"design"`
}

// SavedDesign binds a persisted ArchitectureDesign with its server-computed ValidationReport.
type SavedDesign struct {
	Design ArchitectureDesign `json:"design"`
	Report ValidationReport   `json:"report"`
}

// ValidateDesign runs deterministic architecture constraint checks with zero heuristic fuzziness.
func ValidateDesign(design ArchitectureDesign) ValidationReport {
	findings := make([]ValidationFinding, 0, 8)
	isProd := design.Profile == "ha_production" || design.Profile == "regulated_pci"

	var cpNodes, workerNodes, ingressNodes, workloadNodes, netPolNodes, obsNodes, kmsNodes, storageNodes []ArchNode
	totalCPU := 0.0
	totalMem := 0.0
	nodeIDs := make(map[string]bool, len(design.Nodes))

	for _, n := range design.Nodes {
		nodeIDs[n.ID] = true
		mult := max(1, n.Replicas)
		totalCPU += n.CPUCores * float64(mult)
		totalMem += n.MemoryGi * float64(mult)

		switch n.Kind {
		case "control_plane":
			cpNodes = append(cpNodes, n)
		case "worker_pool":
			workerNodes = append(workerNodes, n)
		case "ingress":
			ingressNodes = append(ingressNodes, n)
		case "workload":
			workloadNodes = append(workloadNodes, n)
		case "network_policy":
			netPolNodes = append(netPolNodes, n)
		case "observability":
			obsNodes = append(obsNodes, n)
		case "kms_secrets":
			kmsNodes = append(kmsNodes, n)
		case "storage":
			storageNodes = append(storageNodes, n)
		}
	}

	// 1. Control plane & etcd quorum check
	if len(cpNodes) == 0 {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-CP-MISSING",
			Severity:    "critical",
			Category:    "availability",
			Title:       "Missing Control Plane",
			Detail:      "Architecture has no control_plane / etcd quorum component.",
			Remediation: "Add a Control Plane block (replicas=3 across 3 zones for production HA).",
		})
	} else {
		cp := cpNodes[0]
		if isProd && (cp.Replicas < 3 || cp.Replicas%2 == 0) {
			findings = append(findings, ValidationFinding{
				RuleID:      "ARCH-CP-QUORUM",
				Severity:    "critical",
				Category:    "availability",
				Title:       "Control Plane Single Point of Failure / Split-Brain Risk",
				Detail:      "Production HA requires an odd Raft quorum of >= 3 control plane / etcd replicas.",
				Remediation: "Set control_plane replicas to 3 (or 5) distributed across >= 3 availability zones.",
			})
		} else {
			findings = append(findings, ValidationFinding{
				RuleID:   "ARCH-CP-QUORUM",
				Severity: "pass",
				Category: "availability",
				Title:    "Control Plane Quorum Satisfied",
				Detail:   "Control plane replica count meets profile quorum requirements.",
			})
		}
	}

	// 2. Multi-AZ Worker & PodDisruptionBudget check
	if len(workerNodes) == 0 {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-WORKERS-MISSING",
			Severity:    "critical",
			Category:    "availability",
			Title:       "Missing Worker Compute Pool",
			Detail:      "No worker_pool nodes exist to schedule Kubernetes workloads.",
			Remediation: "Add a Worker Node Pool sized across >= 2 availability zones.",
		})
	} else if isProd && (workerNodes[0].Zones < 2 || workerNodes[0].Replicas < 3) {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-MULTI-AZ",
			Severity:    "warning",
			Category:    "availability",
			Title:       "Single-AZ Worker Failure Domain",
			Detail:      "Production worker pool runs in < 2 zones or < 3 nodes.",
			Remediation: "Spread worker_pool across >= 3 zones and >= 3 nodes for rolling upgrade headroom.",
		})
	} else {
		findings = append(findings, ValidationFinding{
			RuleID:   "ARCH-MULTI-AZ",
			Severity: "pass",
			Category: "availability",
			Title:    "Multi-Zone Worker Resilience",
			Detail:   "Worker nodes provide fault-domain redundancy.",
		})
	}

	// 3. Workload PDB & Privileged PSS check
	privilegedFound := false
	missingPDB := false
	for _, w := range workloadNodes {
		if w.PSSProfile == "privileged" {
			privilegedFound = true
		}
		if isProd && (!w.HasPDB || w.Replicas < 2) {
			missingPDB = true
		}
	}
	if privilegedFound {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-PSS-PRIVILEGED",
			Severity:    "critical",
			Category:    "security",
			Title:       "Privileged Pod Security Profile Detected",
			Detail:      "Workload permits privileged containers outside an isolated CKS sandbox.",
			Remediation: "Enforce Pod Security Standards 'restricted' with runAsNonRoot.",
		})
	}
	if missingPDB {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-WORKLOAD-PDB",
			Severity:    "warning",
			Category:    "availability",
			Title:       "Production Workload Lacks HA Replicas or PDB",
			Detail:      "Critical workloads need replicas >= 2 and a PodDisruptionBudget to survive node drains.",
			Remediation: "Enable hasPdb=true and replicas >= 2 on production workload nodes.",
		})
	}

	// 4. Ingress / NetworkPolicy zero-trust check
	if len(ingressNodes) > 0 && len(netPolNodes) == 0 {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-NETPOL-GAP",
			Severity:    "critical",
			Category:    "security",
			Title:       "Exposed Ingress Without Zero-Trust NetworkPolicy",
			Detail:      "Public ingress/Gateway routes traffic without default-deny NetworkPolicy segmentation.",
			Remediation: "Add a NetworkPolicy Guard enforcing default-deny ingress/egress + CoreDNS UDP/TCP 53.",
		})
	} else if len(netPolNodes) > 0 {
		findings = append(findings, ValidationFinding{
			RuleID:   "ARCH-NETPOL-GAP",
			Severity: "pass",
			Category: "security",
			Title:    "Zero-Trust NetworkPolicy Enforced",
			Detail:   "Lateral pod movement is constrained via NetworkPolicy.",
		})
	}

	// 5. Regulated profile KMS envelope encryption check
	if design.Profile == "regulated_pci" && len(kmsNodes) == 0 {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-KMS-MISSING",
			Severity:    "critical",
			Category:    "security",
			Title:       "Regulated Profile Missing KMSv2 Secret Encryption",
			Detail:      "Regulated architectures must encrypt Kubernetes Secrets at rest in etcd via KMSv2.",
			Remediation: "Add a KMSv2 Envelope Encryption node protecting etcd Secrets.",
		})
	}

	// 6. Stateful storage & observability check
	if isProd && len(obsNodes) == 0 {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-OBS-MISSING",
			Severity:    "warning",
			Category:    "observability",
			Title:       "No Telemetry / Observability Stack",
			Detail:      "Production clusters need Prometheus + OpenTelemetry metrics/alerts for SLI error budgets.",
			Remediation: "Add an Observability (Prometheus + OTel) component linked to workloads.",
		})
	}
	if len(storageNodes) > 0 && storageNodes[0].Zones < 2 && isProd {
		findings = append(findings, ValidationFinding{
			RuleID:      "ARCH-STORAGE-AZ",
			Severity:    "warning",
			Category:    "availability",
			Title:       "Single-Zone Storage Snapshot Risk",
			Detail:      "CSI Storage backups should span multi-AZ or object storage snapshots.",
			Remediation: "Set storage zones >= 2 or attach off-cluster backup destination.",
		})
	}

	// 7. Topology connectivity (orphan nodes check when graph has >1 nodes)
	if len(design.Nodes) > 1 {
		connected := make(map[string]bool, len(design.Nodes))
		for _, e := range design.Edges {
			if nodeIDs[e.Source] && nodeIDs[e.Target] {
				connected[e.Source] = true
				connected[e.Target] = true
			}
		}
		orphans := 0
		for _, n := range design.Nodes {
			if !connected[n.ID] {
				orphans++
			}
		}
		if orphans > 0 {
			findings = append(findings, ValidationFinding{
				RuleID:      "ARCH-ORPHAN-NODES",
				Severity:    "warning",
				Category:    "topology",
				Title:       "Disconnected Architecture Components",
				Detail:      "One or more architecture blocks have zero graph edges defining trust/data flow.",
				Remediation: "Connect isolated components cleanly in the graph canvas.",
			})
		}
	}

	score := 100
	hasCritical := false
	for _, f := range findings {
		switch f.Severity {
		case "critical":
			score -= 25
			hasCritical = true
		case "warning":
			score -= 10
		}
	}
	if score < 0 {
		score = 0
	}

	// Realistic rough cloud compute estimate (~$28/vCPU-mo + $4/GiB-mo)
	estCost := int(totalCPU*28.0 + totalMem*4.0)

	return ValidationReport{
		Score:               score,
		ProductionReady:     !hasCritical && score >= 80 && len(design.Nodes) >= 3,
		TotalCPUCores:       totalCPU,
		TotalMemoryGi:       totalMem,
		EstimatedMonthlyUSD: estCost,
		Findings:            findings,
	}
}

// Service serves enterprise blueprints, constraint validation, and saved portfolio designs.
type Service struct {
	mu         sync.RWMutex
	blueprints []ReferenceBlueprint
	designs    []SavedDesign
}

// NewService constructs a studio Service seeded with reference enterprise blueprints.
func NewService() *Service {
	bps := DefaultBlueprints()
	return &Service{
		blueprints: bps,
		designs:    make([]SavedDesign, 0),
	}
}

// HandleBlueprints handles GET /api/v1/studio/blueprints.
func (s *Service) HandleBlueprints(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"blueprints": s.blueprints,
	})
}

// HandleValidate handles POST /api/v1/studio/validate.
func (s *Service) HandleValidate(w http.ResponseWriter, r *http.Request) {
	var design ArchitectureDesign
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 256<<10)).Decode(&design); err != nil {
		problem.Write(w, r, problem.Detail{
			Type:   "https://kea.dev/problems/invalid-json",
			Title:  "Invalid Architecture Design JSON",
			Status: http.StatusBadRequest,
			Detail: "Request body must be valid ArchitectureDesign JSON.",
			Code:   "INVALID_JSON",
		})
		return
	}
	report := ValidateDesign(design)
	writeJSON(w, http.StatusOK, report)
}

// DesignsSnapshot returns a copy of saved portfolio designs.
func (s *Service) DesignsSnapshot() []SavedDesign {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]SavedDesign, len(s.designs))
	copy(out, s.designs)
	return out
}

// HandleListDesigns handles GET /api/v1/studio/designs.
func (s *Service) HandleListDesigns(w http.ResponseWriter, r *http.Request) {
	s.mu.RLock()
	out := make([]SavedDesign, len(s.designs))
	copy(out, s.designs)
	s.mu.RUnlock()
	writeJSON(w, http.StatusOK, map[string]any{"designs": out})
}

// HandleSaveDesign handles POST /api/v1/studio/designs.
func (s *Service) HandleSaveDesign(w http.ResponseWriter, r *http.Request) {
	var design ArchitectureDesign
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 256<<10)).Decode(&design); err != nil {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusBadRequest,
			Title:  "Invalid JSON",
			Detail: "Request body must be valid JSON.",
			Code:   "INVALID_JSON",
		})
		return
	}
	if strings.TrimSpace(design.Title) == "" {
		problem.Write(w, r, problem.Detail{
			Status: http.StatusUnprocessableEntity,
			Title:  "Validation Error",
			Detail: "Architecture title is required.",
			Code:   "MISSING_TITLE",
		})
		return
	}

	if design.ID == "" {
		design.ID = "arch-" + time.Now().UTC().Format("20060102150405")
	}
	design.UpdatedAt = time.Now().UTC()
	report := ValidateDesign(design)
	saved := SavedDesign{Design: design, Report: report}

	s.mu.Lock()
	replaced := false
	for i := range s.designs {
		if s.designs[i].Design.ID == design.ID {
			s.designs[i] = saved
			replaced = true
			break
		}
	}
	if !replaced {
		s.designs = append(s.designs, saved)
	}
	s.mu.Unlock()

	writeJSON(w, http.StatusCreated, saved)
}

// DefaultBlueprints returns curated reference Kubernetes enterprise architectures.
func DefaultBlueprints() []ReferenceBlueprint {
	return []ReferenceBlueprint{
		{
			ID:          "saas-ha-multiaz",
			Title:       "Multi-AZ Production SaaS Platform",
			Industry:    "Cloud SaaS",
			Summary:     "3-node HA control plane quorum, 3-AZ workers, Gateway API ingress, zero-trust NetworkPolicies, PDBs, and Prometheus/OTel.",
			CertDomains: []string{"CKA", "CKAD"},
			Design: ArchitectureDesign{
				ID:          "saas-ha-multiaz",
				Title:       "Multi-AZ Production SaaS Platform",
				Profile:     "ha_production",
				Description: "Resilient multi-AZ topology eliminating single points of failure across control plane, ingress, compute, and storage.",
				Nodes: []ArchNode{
					{ID: "cp", Kind: "control_plane", Label: "HA Control Plane + etcd", Replicas: 3, Zones: 3, CPUCores: 4, MemoryGi: 16, X: 80, Y: 40},
					{ID: "ing", Kind: "ingress", Label: "Gateway API + TLS", Replicas: 2, Zones: 2, CPUCores: 1, MemoryGi: 2, X: 80, Y: 200},
					{ID: "netpol", Kind: "network_policy", Label: "Default-Deny NetworkPolicy", Replicas: 1, Zones: 3, CPUCores: 0.1, MemoryGi: 0.2, X: 360, Y: 200},
					{ID: "app", Kind: "workload", Label: "Checkout Stateless API", Replicas: 3, Zones: 3, CPUCores: 2, MemoryGi: 4, PSSProfile: "restricted", HasPDB: true, X: 360, Y: 40},
					{ID: "workers", Kind: "worker_pool", Label: "Worker Nodes Pool", Replicas: 3, Zones: 3, CPUCores: 8, MemoryGi: 32, X: 640, Y: 40},
					{ID: "obs", Kind: "observability", Label: "Prometheus + OpenTelemetry", Replicas: 2, Zones: 2, CPUCores: 2, MemoryGi: 8, X: 640, Y: 200},
				},
				Edges: []ArchEdge{
					{ID: "e1", Source: "ing", Target: "netpol", Label: "TLS Terminate"},
					{ID: "e2", Source: "netpol", Target: "app", Label: "Allowed Port 8080"},
					{ID: "e3", Source: "cp", Target: "workers", Label: "Watch / Schedule"},
					{ID: "e4", Source: "app", Target: "workers", Label: "Runs On"},
					{ID: "e5", Source: "app", Target: "obs", Label: "OTLP /metrics"},
				},
			},
		},
		{
			ID:          "fintech-zero-trust-cks",
			Title:       "Regulated FinTech Zero-Trust Cluster (CKS)",
			Industry:    "Financial Services",
			Summary:     "KMSv2 envelope secret encryption, strict PSS restricted namespaces, multi-AZ CSI encryption, and mTLS segmentation.",
			CertDomains: []string{"CKS", "KCSA", "CKA"},
			Design: ArchitectureDesign{
				ID:          "fintech-zero-trust-cks",
				Title:       "Regulated FinTech Zero-Trust Cluster (CKS)",
				Profile:     "regulated_pci",
				Description: "PCI-aligned hardened Kubernetes architecture encrypting Secrets with KMSv2 and denying lateral movement.",
				Nodes: []ArchNode{
					{ID: "cp", Kind: "control_plane", Label: "Hardened Control Plane", Replicas: 3, Zones: 3, CPUCores: 4, MemoryGi: 16, X: 60, Y: 40},
					{ID: "kms", Kind: "kms_secrets", Label: "KMSv2 Envelope Provider", Replicas: 2, Zones: 2, CPUCores: 0.5, MemoryGi: 1, X: 60, Y: 200},
					{ID: "ing", Kind: "ingress", Label: "mTLS WAF Ingress", Replicas: 2, Zones: 2, CPUCores: 2, MemoryGi: 4, X: 340, Y: 40},
					{ID: "netpol", Kind: "network_policy", Label: "Zero-Trust L4/L7 Policy", Replicas: 1, Zones: 3, CPUCores: 0.2, MemoryGi: 0.5, X: 340, Y: 200},
					{ID: "ledger", Kind: "workload", Label: "Ledger Core (PSS Restricted)", Replicas: 3, Zones: 3, CPUCores: 2, MemoryGi: 8, PSSProfile: "restricted", HasPDB: true, X: 620, Y: 40},
					{ID: "store", Kind: "storage", Label: "Encrypted Multi-AZ CSI", Replicas: 2, Zones: 3, CPUCores: 1, MemoryGi: 4, X: 620, Y: 200},
					{ID: "workers", Kind: "worker_pool", Label: "Confidential Worker Pool", Replicas: 3, Zones: 3, CPUCores: 8, MemoryGi: 32, X: 900, Y: 40},
					{ID: "obs", Kind: "observability", Label: "Audit Logs + Falco + OTel", Replicas: 2, Zones: 2, CPUCores: 2, MemoryGi: 8, X: 900, Y: 200},
				},
				Edges: []ArchEdge{
					{ID: "e1", Source: "cp", Target: "kms", Label: "DEK/KEK"},
					{ID: "e2", Source: "ing", Target: "netpol", Label: "mTLS"},
					{ID: "e3", Source: "netpol", Target: "ledger", Label: "Strict Policy"},
					{ID: "e4", Source: "ledger", Target: "store", Label: "Encrypted PVC"},
					{ID: "e5", Source: "cp", Target: "workers", Label: "Control"},
					{ID: "e6", Source: "ledger", Target: "obs", Label: "Telemetry"},
				},
			},
		},
		{
			ID:          "gitops-platform-idp",
			Title:       "Internal Developer Platform + GitOps Engine",
			Industry:    "Platform Engineering",
			Summary:     "Hub cluster with Argo CD/Flux controllers, Kyverno policy gate, HA Gateway API, and multi-AZ stateful backing.",
			CertDomains: []string{"CKA", "CKAD", "KCNA"},
			Design: ArchitectureDesign{
				ID:          "gitops-platform-idp",
				Title:       "Internal Developer Platform + GitOps Engine",
				Profile:     "ha_production",
				Description: "Self-service IDP enforcing GitOps reconciliation, admission policies, and multi-tenant isolation.",
				Nodes: []ArchNode{
					{ID: "cp", Kind: "control_plane", Label: "Platform Control Plane", Replicas: 3, Zones: 3, CPUCores: 4, MemoryGi: 16, X: 80, Y: 40},
					{ID: "ing", Kind: "ingress", Label: "Platform Gateway API", Replicas: 2, Zones: 2, CPUCores: 1, MemoryGi: 2, X: 80, Y: 200},
					{ID: "netpol", Kind: "network_policy", Label: "Tenant Isolation Policy", Replicas: 1, Zones: 3, CPUCores: 0.1, MemoryGi: 0.2, X: 360, Y: 200},
					{ID: "gitops", Kind: "workload", Label: "Argo CD + Admission Webhook", Replicas: 2, Zones: 2, CPUCores: 2, MemoryGi: 4, PSSProfile: "restricted", HasPDB: true, X: 360, Y: 40},
					{ID: "workers", Kind: "worker_pool", Label: "Tenant Workload Pool", Replicas: 3, Zones: 3, CPUCores: 8, MemoryGi: 32, X: 640, Y: 40},
					{ID: "obs", Kind: "observability", Label: "Grafana + Tempo + Prom", Replicas: 2, Zones: 2, CPUCores: 2, MemoryGi: 8, X: 640, Y: 200},
				},
				Edges: []ArchEdge{
					{ID: "e1", Source: "ing", Target: "netpol", Label: "OIDC Auth"},
					{ID: "e2", Source: "netpol", Target: "gitops", Label: "Policy Verified"},
					{ID: "e3", Source: "cp", Target: "workers", Label: "Reconcile"},
					{ID: "e4", Source: "gitops", Target: "workers", Label: "Deploy Apps"},
					{ID: "e5", Source: "gitops", Target: "obs", Label: "Metrics"},
				},
			},
		},
		{
			ID:          "edge-retail-k3s",
			Title:       "Lightweight Edge Store Cluster (k3s)",
			Industry:    "Edge / Retail",
			Summary:     "Compact low-footprint single-store k3s cluster balancing tight hardware budget with local PVC persistence and NetPol.",
			CertDomains: []string{"KCNA", "CKA"},
			Design: ArchitectureDesign{
				ID:          "edge-retail-k3s",
				Title:       "Lightweight Edge Store Cluster (k3s)",
				Profile:     "edge",
				Description: "Edge-profile topology sized for remote sites with intermittent WAN connectivity and local SQLite/etcd.",
				Nodes: []ArchNode{
					{ID: "cp", Kind: "control_plane", Label: "k3s Embedded Server", Replicas: 1, Zones: 1, CPUCores: 2, MemoryGi: 4, X: 80, Y: 40},
					{ID: "ing", Kind: "ingress", Label: "Traefik Edge Proxy", Replicas: 1, Zones: 1, CPUCores: 0.5, MemoryGi: 1, X: 80, Y: 200},
					{ID: "netpol", Kind: "network_policy", Label: "POS VLAN Segmentation", Replicas: 1, Zones: 1, CPUCores: 0.1, MemoryGi: 0.1, X: 360, Y: 200},
					{ID: "pos", Kind: "workload", Label: "Point-of-Sale Sync API", Replicas: 2, Zones: 1, CPUCores: 1, MemoryGi: 2, PSSProfile: "restricted", HasPDB: true, X: 360, Y: 40},
					{ID: "workers", Kind: "worker_pool", Label: "Edge Agent Nodes", Replicas: 2, Zones: 1, CPUCores: 4, MemoryGi: 8, X: 640, Y: 40},
					{ID: "store", Kind: "storage", Label: "Local Path Storage", Replicas: 1, Zones: 1, CPUCores: 0.5, MemoryGi: 1, X: 640, Y: 200},
				},
				Edges: []ArchEdge{
					{ID: "e1", Source: "ing", Target: "netpol", Label: "LAN HTTPS"},
					{ID: "e2", Source: "netpol", Target: "pos", Label: "Allowed"},
					{ID: "e3", Source: "pos", Target: "store", Label: "Queue Buffer"},
					{ID: "e4", Source: "cp", Target: "workers", Label: "Local Control"},
				},
			},
		},
	}
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
