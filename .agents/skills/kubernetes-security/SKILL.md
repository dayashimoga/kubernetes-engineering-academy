---
name: kubernetes-security
description: Enforces Kubernetes security best practices including RBAC least privilege, Pod Security Standards, NetworkPolicies, Secrets/KMS, supply-chain signing, and CKS/KCSA coverage. Use for security reviews, hardening labs, and threat modeling.
---

# Kubernetes Security & Hardening

## Workflow
1. Apply **Pod Security Standards (`restricted`)** by default: `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, `seccompProfile.type: RuntimeDefault`, read-only root filesystem where feasible.
2. Enforce least-privilege RBAC (no wildcard `*` verbs/resources; scoped `Role`/`RoleBinding` over `ClusterRole` unless cluster-scoped required).
3. Require explicit default-deny `NetworkPolicy` baselines in multi-tier security scenarios.
4. Audit container images for CVEs, secrets in env/ConfigMaps, and hostPath/privileged mounts.
