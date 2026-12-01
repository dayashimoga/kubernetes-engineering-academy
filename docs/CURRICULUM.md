# Kubernetes Engineering Academy — Versioned Curriculum Blueprint

**Curriculum Schema Version**: `1.0.0` | **Target Kubernetes Baseline**: `v1.32+`

---

## 1. Pedagogical Structure & Knowledge Graph

Every curriculum unit is a node in a **directed acyclic graph (DAG)** with explicit prerequisites, learning objectives, interactive visualizations, real labs (where applicable), and certification domain tags.

**Module Hierarchy**: `Track → Module → Lesson → Mode Variants (Guided | Explore | Challenge)`

---

## 2. Complete Track Map (Beginner to Enterprise Professional)

| Track | Title | Level | Core Topics Covered | Primary Visuals & Labs |
| --- | --- | --- | --- | --- |
| **T0** | **Linux, OS & Networking Foundations** | Beginner | Processes, signals, PID/NET/MNT/UTS/IPC/USER namespaces, `cgroups v2`, `overlayfs`, TCP/UDP, DNS, TLS, HTTP, `ip`/`ss`/`dig`/`tcpdump` | Namespace isolation visual; Linux container-from-scratch lab |
| **T1** | **Containers & OCI Internals** | Beginner | Images, layers, registries, multi-stage Containerfiles, `runc`, `containerd`, CRI, rootless Podman, resource limits & OOM | OCI layer stack visual; Podman image optimization lab |
| **T2** | **Kubernetes Architecture & Control Plane** | Beginner | API Server, `etcd` (Raft), Scheduler, Controller Manager, Kubelet, `kube-proxy`, declarative reconciliation loop, `kubectl` | Live cluster reconciliation visual; API request lifecycle |
| **T3** | **Pods & Workload Controllers** | Beginner→Int | Pod anatomy, init/sidecar containers, probes (`startup`/`readiness`/`liveness`), QoS, ReplicaSet, Deployment (rolling/canary/rollback), StatefulSet, DaemonSet, Job, CronJob | Pod state machine, RollingUpdate visual, real `kind` rollout lab |
| **T4** | **Networking, Services & DNS** | Intermediate | Pod IP model, CNI plugins, `ClusterIP`/`NodePort`/`LoadBalancer`/Headless Services, `EndpointSlice`, CoreDNS (`ndots`), Ingress & Gateway API, NetworkPolicy | Packet-flow & DNS tracer visual; Gateway + NetworkPolicy lab |
| **T5** | **Storage & Stateful Workloads** | Intermediate | Volumes (`emptyDir`, `configMap`, `secret`), PV/PVC lifecycle, `StorageClass`, dynamic CSI provisioning, `StatefulSet` volumeClaimTemplates, snapshots | CSI bind/mount visual; StatefulSet persistence & recovery lab |
| **T6** | **Cluster Administration & Operations** | Intermediate→Adv | `kubeadm` lifecycle, node cordon/drain, etcd snapshot/restore, TLS certificates & CSRs, upgrades & version skew, Helm v3, Kustomize, GitOps (Argo CD / Flux), CI/CD | Upgrade/drain visual, etcd restore & Helm/Kustomize labs |
| **T7** | **Security & Hardening** | Advanced | AuthN/AuthZ, RBAC least privilege, ServiceAccounts, Pod Security Standards (`restricted`), Secrets/KMS, supply chain (Cosign/SBOM/admission/Kyverno/OPA), runtime security | RBAC evaluator visual; hardened workload & admission lab |
| **T8** | **Observability & SRE** | Advanced | Metrics (Prometheus), traces (OTel), structured logs, SLIs/SLOs/error budgets, HPA/VPA/KEDA, PDBs, topology spread, incident triage & chaos/DR | Autoscaling & failure cascade visual; live incident triage lab |
| **T9** | **Extensibility, Operators & Platform Eng** | Expert | CRDs, OpenAPI validation, controller-runtime reconciliation loops, webhooks, Operator SDK, Internal Developer Platforms (IDPs) | Reconciliation queue visual; custom CRD + controller lab |
| **T10** | **Cloud, Multi-Cluster, Hybrid, Edge & Internals** | Expert | Managed K8s (GKE/EKS/AKS patterns), multi-cluster federation/DNS/DR, edge (`k3s` constraints), scheduler plugins, API server watch/informer cache, performance tuning | Multi-cluster failover visual; Architecture Studio capstones |

---

## 3. Curriculum Authoring Standards

1. **No Passive Walls of Text**: Every lesson alternates concise mental-model prose (`<= 3` paragraphs per block) with an interactive diagram, runnable manifest diff, or verification checkpoint.
2. **Official Reference Grounding**: Every lesson records `officialRefs` (URLs to `kubernetes.io/docs/...` or CNCF docs) and `kubernetesVersion`.
3. **Progression Integrity**: A learner can jump directly via **Explore Mode**, while **Guided Mode** highlights unmet prerequisites dynamically without hard-locking experienced engineers out of advanced lessons.
