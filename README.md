# Kubernetes Engineering Academy (KEA)

> **Learn visually → Understand interactively → Practice → Solve real-world scenarios → Design architectures → Demonstrate mastery.**

Kubernetes Engineering Academy is a learning-first, visually immersive, high-performance platform that takes learners from absolute beginner (Linux, networking, containers) to advanced Kubernetes engineer, SRE, security specialist, and enterprise platform architect.

## Current Project State

- **Stage**: Stage 1 — Discovery & Foundation
- **Phase**: Phase 1 — Workspace Discovery, Antigravity Multi-Agent System, Governance & Technical Blueprint
- **Status**: `IN_PROGRESS` (See [PROJECT_STATUS.md](./PROJECT_STATUS.md) and [TODO.md](./TODO.md))
- **License**: *Pending user confirmation at Stage 1 Phase 1 exit gate (no `LICENSE` file created yet).*

## Core Capabilities (Roadmap Overview)

1. **Learning-First Responsive UX**: SvelteKit + Svelte 5 + TypeScript + Tailwind CSS, light/dark themes, mobile-to-ultrawide adaptive layouts, offline-capable PWA, WCAG 2.2 AA accessibility.
2. **Versioned Curriculum & Knowledge Graph**: Prerequisite-mapped curriculum from Linux & Networking to Kubernetes internals, Helm/Kustomize/GitOps, Operators, Multi-Cluster, SRE, and KCNA/CKA/CKAD/CKS/KCSA preparation.
3. **Interactive Visualizations**: Real-time interactive state-machine & flow visualizations (Svelte Flow + D3) covering cluster architecture, Pod lifecycle, scheduling, CNI/DNS/Service routing, CSI storage, RBAC, autoscaling, rollouts, and failure recovery.
4. **Real Local & Remote Kubernetes Labs**: Integrated Monaco/CodeMirror YAML workspace + `xterm.js` terminal backed by real ephemeral `kind`/`k3d` or isolated remote clusters—never silently faked by simulation.
5. **Production-Grade Scenarios & Architecture Studio**: Realistic incident response, troubleshooting, security hardening, DR, performance tuning, and interactive architecture design with automated verification.
6. **Provider-Independent AI Mentor**: Context-aware explanations, troubleshooting guidance, adaptive learning paths, and gap detection with zero mandatory paid API or local GPU.
7. **Cross-Platform Delivery & CI/CD**: Web app, Go backend API, local lab agent, Tauri 2 desktop (Windows/Linux/macOS), and Android wrapper—each built and published as an independent downloadable GitHub Actions artifact.

## Repository Structure

```text
kea/
├── .agents/                  # Antigravity multi-agent team, skills, and rules
├── .github/                  # Issue/PR templates, CODEOWNERS, GitHub Actions (Stage 11)
├── docs/                     # Specifications, architecture, curriculum & ADRs
│   └── adr/                  # Architecture Decision Records
├── scripts/                  # Validation, build, and developer automation scripts
├── CONTRIBUTING.md
├── SECURITY.md
├── ROADMAP.md
├── PROJECT_STATUS.md
├── TODO.md                   # Strictly append-only subphase ledger
└── CHANGELOG.md              # Strictly append-only release & milestone log
```

## Documentation Index

- [ROADMAP.md](./ROADMAP.md) — Stages 1–12, phases, and subphase structure
- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — Live synchronized stage/phase/subphase status
- [TODO.md](./TODO.md) — Append-only task and subphase execution log
- [CHANGELOG.md](./CHANGELOG.md) — Append-only change history
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Engineering contract and contribution guide
- [SECURITY.md](./SECURITY.md) — Vulnerability disclosure and lab isolation principles
