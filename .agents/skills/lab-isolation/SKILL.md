---
name: lab-isolation
description: Enforces real Kubernetes lab execution boundaries, Podman/kind/k3d Windows 11 30 GB storage limits, isolated remote cluster/VM sandboxing, TTL cleanup, and strict non-fallback rules. Use for lab runner design and security reviews.
---

# Lab Isolation & Lifecycle Management

## Workflow
1. **Never rely on Namespace isolation alone** for untrusted workloads; isolate at VM/ephemeral cluster boundary (`kind`/microVM/per-session remote cluster) with network egress policies and resource quotas.
2. **Never silently fall back to simulation** when real cluster provisioning fails; surface clear actionable diagnostics (e.g., Podman machine stopped, 30 GB quota warning).
3. Enforce Windows 11 Podman storage cap (`<= 30 GB` total): preflight disk check, shared base node image, idle session TTL teardown, and explicit cleanup verification.
4. Issue short-lived, least-privilege scoped credentials per lab session; never mount host Docker/Podman sockets into learner containers.
