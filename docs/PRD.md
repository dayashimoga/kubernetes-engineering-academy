# Product Requirements Document (PRD) — Kubernetes Engineering Academy

**Version**: 1.0.0  
**Status**: Baseline Approved for Stage 1  
**Target Kubernetes Baseline**: Kubernetes v1.32+ (with explicit version metadata per module)

---

## 1. Product Vision & North Star

**Kubernetes Engineering Academy (KEA)** is a learning-first, visually immersive, high-performance engineering platform that transforms learners from zero systems background into production-ready Kubernetes engineers, SREs, security practitioners, and platform architects.

**Core Pedagogical Arc**:  
`Learn visually → Understand interactively → Practice → Solve real-world scenarios → Design architectures → Demonstrate mastery.`

### What KEA Is Not
- **Not** a cluster administration console (Rancher/Lens clone).
- **Not** a static documentation reader or passive quiz app.
- **Not** a brittle lab-management dashboard or fake CLI simulator disguised as real execution.

---

## 2. Target Learner Personas

| Persona | Starting Point | Primary Goal | Key Surfaces Used |
| --- | --- | --- | --- |
| **P1 — Absolute Beginner** | Knows basic coding or IT; new to Linux/containers | Build mental models of processes, networking, Pods, Deployments, Services | Visual Lessons, Guided Mode, Pod/DNS Animations |
| **P2 — Application Developer** | Builds services; deploys to cloud | Master containers, manifests, probes, config/secrets, Helm/Kustomize, CKAD | Split-screen YAML/Terminal Workspace, Explore Mode |
| **P3 — Platform / DevOps / SRE** | Manages clusters or CI/CD | Debug incidents, tune scheduling/HPA/PDBs, GitOps, Operators, CKA/CKS | Real Labs, Incident Scenarios, Architecture Studio |
| **P4 — Enterprise Architect** | Designs multi-team platforms | Design multi-cluster HA/DR, zero-trust security, multi-tenancy, edge/hybrid | Architecture Studio, Reference Blueprints, Portfolio |

---

## 3. Learning Modes

1. **Guided Mode**: Scaffolded narrative with synchronized diagram highlights, inline concept checks, pre-configured manifests, and step-by-step hints.
2. **Explore Mode**: Open interactive inspection of visual state machines, live YAML/schema exploration, and unconstrained real sandbox labs.
3. **Challenge Mode**: Goal-driven tasks with zero step-by-step spoilers, fault-injected clusters, timed constraints (optional), and automated cluster-state grading.

---

## 4. MVP vs. Full Mastery Scope Boundaries

We explicitly distinguish **Early Functional Milestones** from **Full Professional Mastery** so progress is never misrepresented:

| Capability Area | Stage 2–5 Functional Foundation | Stage 6–12 Full Professional Mastery |
| --- | --- | --- |
| **UX & Navigation** | Responsive adaptive shell, light/dark themes, global indexed search, flexible lesson workspace | Full offline PWA sync, cross-device session continuity, Tauri 2 desktop & Android |
| **Curriculum** | Tracks 0–3 (Linux/Containers/K8s Fundamentals/Workloads) + DAG knowledge graph | Complete Tracks 0–10 through Multi-Cluster, Internals, Platform Engineering & Enterprise |
| **Visualizations** | Architecture, Pod lifecycle, Scheduler, Deployment rollouts | Full suite: CNI/DNS packet flow, CSI storage, RBAC evaluation, HPA/VPA, failure cascade/recovery |
| **Hands-On Labs** | Real local Podman + `kind` lifecycle, Monaco YAML + `xterm.js`, strict cleanup | Remote disposable isolated clusters, multi-node topologies, Windows 11 <=30 GB budget enforcement |
| **Scenarios & Studio** | Core troubleshooting scenarios + basic topology canvas | 40+ incident/SRE/security/DR scenarios, full Architecture Studio validator & reference blueprints |
| **AI & Readiness** | Deterministic rule-based mentor fallback | Provider-independent AI mentor gateway, gap detection, KCNA/CKA/CKAD/CKS/KCSA timed exams & portfolio |

---

## 5. Core Product Principles

1. **Strict Simulation vs. Real Execution Honesty**: Visualizations always display a clear *"Interactive Simulation"* indicator. Real lab steps never silently fall back to mocks when local Podman/kind or remote clusters are unavailable.
2. **Visual-First Clarity**: Every abstract Kubernetes mechanism (reconciliation loops, iptables/eBPF routing, leader election, PVC binding) has an interactive inspectable visual model paired with real manifests.
3. **Zero-Friction Keyboard & Touch Ergonomics**: Full keyboard navigation, command palette (`Ctrl/Cmd+K`), and genuinely adapted mobile/tablet reading + diagram inspection modes.
4. **Evidence-Based Mastery**: Progress tracks demonstrated hands-on verification (passed labs, solved scenarios, validated architectures), not just page views.
