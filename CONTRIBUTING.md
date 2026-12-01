# Contributing to Kubernetes Engineering Academy

Thank you for contributing to **Kubernetes Engineering Academy (KEA)**.

## Core Engineering Contract

1. **No Fake Functionality**: Never submit hardcoded mock responses, inert UI controls, placeholder screens, or silent simulation fallbacks in place of real Kubernetes lab execution.
2. **Strict Separation of Simulation vs. Real Labs**: Interactive visualizations and dry-run explanations must always be labeled as simulations; real lab exercises must execute against real ephemeral clusters (`kind`, `k3d`, or isolated remote clusters).
3. **Traceability & Subphase Discipline**: Every change maps to a documented Stage → Phase → Subphase ID, passes unit/integration/E2E checks, and appends dated entries to `TODO.md` and `CHANGELOG.md` (strictly append-only).
4. **Accessibility & Performance**: All UI work targets **WCAG 2.2 AA** and documented latency/FPS budgets (`LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`, local navigation `< 150ms`).
5. **Security & Isolation**: Never commit secrets, tokens, or kubeconfigs. Untrusted lab workloads must never rely on Kubernetes Namespace isolation alone.

## Branching & Commit Conventions

- Default branch: `main` (protected; release-blocking CI checks required).
- Feature branches: `feat/<subphase-id>-<short-slug>` (e.g., `feat/s2-p1-sp1-design-system`).
- Fix branches: `fix/<issue-or-subphase>-<short-slug>`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):
  - `feat(web): ...`
  - `fix(lab): ...`
  - `docs(arch): ...`
  - `ci(actions): ...`
  - `sec(isolation): ...`

## Local Development Prerequisites

- Windows 11, Linux, or macOS
- Node.js 25+ & `pnpm` 12+
- Go 1.24+ (for backend & lab agent)
- Podman (with 30 GB maximum storage budget enforced on Windows 11) + `kind` + `kubectl`
- Rust (`rustc`/`cargo`) for Tauri 2 desktop packaging (Stage 10+)

## Pull Request Process

1. Ensure your branch is up to date with `main` and passes all local tests and linters.
2. Complete the PR template checklist with test evidence and subphase reference.
3. Append your completed entry to `CHANGELOG.md` and `TODO.md` without modifying prior entries.
