# Certification & Official Reference Coverage Matrix

**Document ID**: `KEA-COV-001` | **Version**: 1.0.0

> **Scope Honesty Statement**: Stage 1 defines the complete coverage blueprint. Actual certification readiness requires completed lessons, real lab validations, and timed practical assessments built in Stages 3–9.

---

## 1. CNCF Certification Alignment Matrix

| Certification | Focus Area | Mapped KEA Tracks | Practical Assessment Format in Stage 9 |
| --- | --- | --- | --- |
| **KCNA** | Cloud Native & K8s Fundamentals, Container Orchestration, Architecture, Observability, App Delivery | T0, T1, T2, T3, T4 (intro), T6 (GitOps intro), T8 (intro) | Timed conceptual + interactive architecture identification checks |
| **KCSA** | Cloud Native Security Fundamentals, Compliance, Threat Model, K8s Security Primitives | T1, T2, T7 | Security posture analysis + RBAC/PSS policy evaluation |
| **CKAD** | Application Design/Build, Deployment, Observability/Maintenance, Config/Security, Services/Networking | T1, T3, T4, T5, T6 (Helm/Kustomize), T7 (App Sec), T8 | Timed hands-on YAML/kubectl tasks graded against real `kind` cluster state |
| **CKA** | Cluster Architecture/Install/Config, Workloads/Scheduling, Services/Networking, Storage, Troubleshooting | T2, T3, T4, T5, T6, T8 (Troubleshooting) | Timed cluster administration, etcd/upgrade/drain & fault-recovery tasks |
| **CKS** | Cluster Setup & Hardening, System Hardening, Minimize Microservice Vulnerabilities, Supply Chain, Monitoring/Runtime | T0, T1, T4 (NetworkPolicy), T7, T8 (Audit/Runtime) | Timed hardening, RBAC/PSS/admission/supply-chain & incident remediation tasks |

---

## 2. Official Technical Reference Verification Protocol

Every curriculum module, scenario, and certification domain mapping must pass a 3-point technical review before leaving `DRAFT` status:

1. **API & Schema Verification**: All manifests validated against Kubernetes JSON schemas (`kubeconform` / `kubectl --dry-run=client`) matching the module's declared `kubernetesVersion`.
2. **Command & Flag Verification**: All `kubectl`, `helm`, `kustomize`, `etcdctl`, and `podman` commands tested against actual CLI binaries or pinned container images—never synthesized from memory.
3. **Reference Link Audit**: Each lesson includes verified primary documentation anchors (`kubernetes.io`, `gateway-api.sigs.k8s.io`, `helm.sh`, `cncf.io`).
