# Lab Infrastructure & Isolation Architecture

**Document ID**: `KEA-LAB-001` | **Version**: 1.0.0

---

## 1. Core Mandate: Honest Real Execution

- **No Silent Simulation Fallback**: If Podman is stopped, Hyper-V permissions are missing, or the 30 GB disk threshold is reached, KEA surfaces the exact cause and remediation command—never faking `kubectl` output.
- **Simulation vs. Lab Separation**: In-browser visual sandboxes live in `Visualizations` and display an *Interactive Simulation* badge; `Lab Workspace` connects strictly to real clusters.

---

## 2. Local Windows 11 Podman + `kind` Architecture (`<= 30 GB` Budget)

### Storage Budget Allocation (30 GB Cap)
| Allocation | Budget | Enforcement Mechanism |
| --- | --- | --- |
| Base `kindest/node` image (single pinned version) | `~1.1 GB` | Shared across labs; prune older node tags automatically |
| Core lab workload images (`nginx:alpine`, `busybox`, `coredns`, `metrics-server`, sample Go/Web images) | `~2.5 GB` | Pre-warmed minimal alpine/distroless images; forbid multi-GB images |
| Active `kind` cluster writable overlay & etcd/logs | `~3.0 GB` | Max 1 active local single/2-node `kind` cluster by default |
| Safety headroom inside 30 GiB Podman VM | `~23.4 GB` | Hard preflight refuse if `podman system df` + free space < 4 GB remaining |

### Lifecycle State Machine
`REQUESTED` → `PREFLIGHT_CHECK` (Podman alive + disk budget OK) → `PROVISIONING` (`kind create cluster` + PSS/quotas/fixtures) → `READY` → `VERIFYING` → `TEARDOWN` (explicit delete or 30-min idle TTL).

---

## 3. Remote Disposable Lab Architecture (Heavy / Multi-Cluster / Untrusted)

For scenarios exceeding local single-machine resources (e.g., 5-node HA etcd, multi-cluster failover, kernel/Falco CKS runtime security):
- Provisioned inside **ephemeral per-session microVMs or isolated disposable clusters** (never shared namespaces on a shared cluster).
- Default-deny egress except required registries; automatic hard destroy at `max_ttl = 90 min`.
