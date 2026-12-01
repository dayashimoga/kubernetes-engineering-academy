---
name: kubernetes-core
description: Validates Kubernetes API objects, manifests, control-plane semantics, scheduling, workloads, services, DNS, storage, and official documentation alignment. Use when authoring or reviewing any Kubernetes lesson, diagram, lab manifest, or validator.
---

# Kubernetes Core Verification

## Workflow
1. Confirm exact `apiVersion`, `kind`, and field names against current official Kubernetes API conventions (prefer stable GA APIs like `apps/v1`, `networking.k8s.io/v1`, `rbac.authorization.k8s.io/v1`, `autoscaling/v2`).
2. Validate manifests deterministically using `kubectl apply --dry-run=client` or `kubeconform` when available.
3. Explicitly distinguish control-plane reconciliation (API Server → etcd → Scheduler → Controller Manager → Kubelet) from data-plane packet paths.
4. Cross-check version skew, probe behavior (`startupProbe`, `readinessProbe`, `livenessProbe`), QoS classes (`Guaranteed`, `Burstable`, `BestEffort`), and graceful termination (`terminationGracePeriodSeconds`, `preStop`).
