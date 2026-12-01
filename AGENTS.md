# Kubernetes Engineering Academy — Workspace Engineering Contract

This workspace rule applies to all agents, subagents, and contributors operating in `H:\kea`.

## 1. Product & Pedagogical North Star

- Build a **learning-first, visually immersive, fast, intuitive, responsive** Kubernetes Engineering Academy—never an administration, testing, or lab-management dashboard.
- Pedagogical arc: **Learn visually → Understand interactively → Practice → Solve real-world scenarios → Design architectures → Demonstrate mastery.**
- Strictly separate **simulation/visualization** from **real Kubernetes execution**. Never silently fall back to simulation when a real lab fails or is unavailable.

## 2. Global Engineering Contract

1. **Zero Fake Functionality**: Never ship hardcoded mock data, inert UI controls, placeholder screens, hidden mocks, swallowed errors, or unverified integrations.
2. **Feature Lifecycle**: Requirements → Design → Implementation → Unit/Integration/E2E Tests → Security/Performance/Accessibility Review → Documentation → Evidence.
3. **Quality Bars**:
   - >=95% meaningful test coverage on critical domain logic; 100% pass for release-blocking tests.
   - WCAG 2.2 AA accessibility target across desktop, tablet, and mobile.
   - Performance budgets: useful initial content <2s, local navigation <150ms, feedback <100ms, indexed search <300ms, 60 FPS target, LCP <=2.5s, INP <=200ms, CLS <=0.1.
   - Zero unresolved critical/high security blockers.
4. **Code Discipline**: Small single-purpose functions, shallow nesting, uniform variant handling, typed contracts, structured error handling, no duplicated logic, preserve unrelated comments/docstrings.

## 3. Lab Isolation & Host Constraints

- **Kubernetes Namespace isolation alone is never sufficient** for untrusted workloads.
- Local development targets Windows 11 with Podman/container-first workflows, zero unnecessary host installs, no assumed GPU, and a **hard 30 GB maximum Podman storage budget**.
- Heavy/multi-node or untrusted scenarios must target isolated disposable environments with strict egress, RBAC, Pod Security Standards, and TTL cleanup.

## 4. Subphase & Tracking Protocol

- Execute **one subphase at a time** within an approved phase; never cross phase approval boundaries without explicit user confirmation.
- `TODO.md` and `CHANGELOG.md` are **strictly append-only**—never overwrite or delete history.
- Keep `PROJECT_STATUS.md` synchronized with actual verified state (`NOT_STARTED / IN_PROGRESS / BLOCKED / IMPLEMENTED / VALIDATING / COMPLETED / DEFERRED`).
- Only claim completion after running tests/checks and observing actual passing output.

## 5. Continuous Course Correction

- Continuously verify changes against `docs/PRD.md`, `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, and active subphase acceptance criteria.
- Flag scope creep, overengineering, duplication, UI clutter, or architecture drift early; apply the smallest corrective fix within approved scope or escalate material changes before proceeding.
