---
name: cluster-administration
description: Covers kubeadm cluster lifecycle, etcd backup/restore, certificate rotation, node maintenance (cordon/drain), upgrades, Helm, Kustomize, and GitOps controllers. Use when building CKA/administration modules or cluster lifecycle labs.
---

# Cluster Administration & GitOps

## Workflow
1. Cover real operational procedures: `kubectl cordon/drain/uncordon`, `etcdctl snapshot save/restore`, TLS CSR approval, kubeconfig contexts, and safe control-plane/worker version skew upgrades.
2. Model declarative packaging accurately with Helm v3 (`Chart.yaml`, `values.yaml`, hooks, release secrets) and Kustomize (`kustomization.yaml`, strategic merge/JSON6902 patches, overlays).
3. Include reconciliation loop mechanics for GitOps (Argo CD / Flux) and drift detection.
