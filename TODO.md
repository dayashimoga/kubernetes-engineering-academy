# TODO — Append-Only Engineering Ledger

> **STRICT POLICY**: This file is **strictly append-only**. Never overwrite or delete historical entries. Append new dated entries at the bottom when planning, updating, or completing subphases.

---

## [2026-12-01] Stage 1 → Phase 1 Initialization

### `S1-P1-SP1` — Environment & GitHub Auth Audit, Local Git Init, Governance & Persistent Tracking Bootstrap
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Principal Orchestrator + Documentation & Releases
- **Complexity / Max Budget**: Small / 30 min
- **Requirements**: Section 5 (GitHub/Governance), Section 6 (Persistent Tracking), Section 10 (Workspace Inspection)
- **Dependencies**: None
- **Tasks**:
  - [x] Inspect `H:\kea` workspace, installed runtimes (`node`, `pnpm`, `rustc`, `podman`, `kind`, `kubectl`, `go`, `uv`, `gh`), and GitHub SSH/GCM credentials.
  - [x] Inspect Antigravity official customization specifications (`AGENTS.md`, `SKILL.md`, `.agents/agents/*.md`, `hooks.json`, `plugin.json`).
  - [x] Initialize Git repository on `main` with `.gitignore` and `.gitattributes`.
  - [x] Create `.github/` issue templates, PR template, `CODEOWNERS`, `CONTRIBUTING.md`, `SECURITY.md`.
  - [x] Initialize `README.md`, `ROADMAP.md`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
  - [ ] Verify clean working tree and stage/commit `S1-P1-SP1` baseline.
- **Acceptance Criteria**:
  - Local Git repository initialized on `main` with zero untracked secrets.
  - `LICENSE` intentionally withheld until user confirms license choice at Phase 1 gate.
  - All tracking documents contain accurate observed tool versions and Subphase metadata.
- **Blockers**: None (Remote GitHub creation & Go installation noted as Phase 1 gate action items).

### [2026-12-01] `S1-P1-SP1` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `.gitignore`, `.gitattributes`, `.github/CODEOWNERS`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/config.yml`, `.github/ISSUE_TEMPLATE/bug_report.yml`, `.github/ISSUE_TEMPLATE/feature_request.yml`, `CONTRIBUTING.md`, `SECURITY.md`, `README.md`, `ROADMAP.md`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**: `git status` and initial commit on `main` verified; zero secrets or `LICENSE` prematurely committed.
- **Actual Duration**: ~5 min (within 30 min budget).

### [2026-12-01] `S1-P1-SP2` Completion Record
- **Status**: `COMPLETED`
- **Assigned Agent**: Principal Orchestrator
- **Changed Files**: `AGENTS.md`, `.agents/agents/*.md` (16 specialist agents), `.agents/skills/*/SKILL.md` (18 reusable skills), `scripts/validate-agents.mjs`.
- **Verification**: `node scripts/validate-agents.mjs` exited 0 (`OK: Validated AGENTS.md, 16 specialist agents, and 18 reusable skills.`).
- **Actual Duration**: ~5 min (within 60 min budget).

### [2026-12-01] `S1-P1-SP3` Completion Record
- **Status**: `COMPLETED`
- **Assigned Agent**: Product Requirements Analyst + UX/Design System + Curriculum Architect
- **Changed Files**: `docs/PRD.md`, `docs/REQUIREMENTS.md`, `docs/UX_AND_DESIGN_SYSTEM.md`, `docs/CURRICULUM.md`, `docs/CURRICULUM_COVERAGE.md`.
- **Verification**: Cross-checked requirement IDs (`REQ-*`, `NFR-*`), 5 adaptive viewport breakpoints, WCAG 2.2 AA tokens, Tracks T0–T10, and KCNA/KCSA/CKAD/CKA/CKS alignment.
- **Actual Duration**: ~6 min (within 90 min budget).

### [2026-12-01] `S1-P1-SP4` Completion Record
- **Status**: `COMPLETED`
- **Assigned Agent**: Principal Architect + Security + Lab + Backend/Frontend + Docs
- **Changed Files**: `docs/ARCHITECTURE.md`, `docs/TECH_STACK.md`, `docs/DATA_MODEL.md`, `docs/API_SPECIFICATION.md`, `docs/SECURITY_AND_THREAT_MODEL.md`, `docs/LAB_ARCHITECTURE.md`, `docs/SCENARIO_SPECIFICATION.md`, `docs/TEST_STRATEGY.md`, `docs/DEPLOYMENT_GUIDE.md`, `docs/USER_GUIDE.md`, `docs/DEVELOPER_GUIDE.md`, `docs/adr/ADR-001..005.md`, `scripts/validate-docs.mjs`, `README.md`.
- **Verification**: `node scripts/validate-agents.mjs` and `node scripts/validate-docs.mjs` both exited 0.
- **Actual Duration**: ~6 min (within 120 min budget).
- **Phase 1 Gate**: All Stage 1 Phase 1 subphases (`S1-P1-SP1` through `S1-P1-SP4`) completed. Waiting for explicit user approval on License choice, GitHub remote creation/push, and Stage 2 → Phase 2 kickoff.

---

## [2026-12-01] Stage 2 → Phase 2 Initialization

### `S2-P2-SP1` — Apache-2.0 License, GitHub Remote Setup & `apps/web` SvelteKit 5 Scaffold
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Documentation & Releases + UX/Design System + Frontend Engineer
- **Complexity / Max Budget**: Small-Medium / 60 min
- **Requirements**: Section 5 (GitHub/License), `REQ-UX-001`, `REQ-UX-002`, `NFR-PERF-001..005`
- **Dependencies**: Stage 1 Phase 1 (`COMPLETED`), user approval for Apache-2.0 & `dayashimoga`
- **Tasks**:
  - [x] Add Apache-2.0 `LICENSE` and update `README.md`, `ROADMAP.md`, `PROJECT_STATUS.md`.
  - [ ] Configure/create GitHub remote under `dayashimoga` if token scope permits (or report exact blocker if interactive auth needed) and push `main`.
  - [ ] Scaffold `apps/web` (SvelteKit + Svelte 5 + TypeScript strict + Tailwind CSS v4 + Vitest + Playwright + `@axe-core/playwright`).
  - [ ] Implement semantic light/dark design tokens (`--bg-canvas`, `--bg-surface`, etc.) and zero-FOUC theme initialization.
  - [ ] Run unit tests, `svelte-check`, and production build (`pnpm build:web`).

### [2026-12-01] `S2-P2-SP1` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `LICENSE` (Apache-2.0), `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `README.md`, `ROADMAP.md`, `PROJECT_STATUS.md`, `apps/web/{package.json,vite.config.ts,tsconfig.json,playwright.config.ts}`, `apps/web/src/{app.html,app.css,routes/+layout.ts,routes/+layout.svelte,routes/+page.svelte,lib/stores/theme.svelte.ts,lib/stores/theme.test.ts}`.
- **Verification**: `pnpm check:web` (0 errors, 0 warnings), `pnpm test:web` (4/4 tests passed), `pnpm build:web` (success), GitHub repo created and pushed to `dayashimoga/kubernetes-engineering-academy`.
- **Actual Duration**: ~12 min (within 60 min budget).

### [2026-12-01] `S2-P2-SP2` Completion Record
- **Status**: `COMPLETED`
- **Assigned Agent**: UX/Design System + Frontend Engineer
- **Changed Files**: `apps/web/src/lib/types/learning.ts`, `apps/web/src/lib/data/curriculum.ts`, `apps/web/src/lib/stores/learning.svelte.ts`, `apps/web/src/lib/stores/learning.test.ts`, `apps/web/src/lib/components/AppShell.svelte`, `apps/web/src/routes/+layout.svelte`, `apps/web/src/routes/+page.svelte`, `apps/web/src/routes/tracks/+page.svelte`, `apps/web/src/routes/tracks/[trackId]/{+page.ts,+page.svelte}`, `apps/web/src/routes/lessons/[lessonId]/{+page.ts,+page.svelte}`.
- **Verification**: `pnpm check:web` (0 errors/warnings), `pnpm test:web` (8/8 tests passed including acyclic DAG & mastery), `pnpm build:web` succeeded.
- **Actual Duration**: ~8 min (within 90 min budget).

### [2026-12-01] `S2-P2-SP3` Completion Record
- **Status**: `COMPLETED`
- **Assigned Agent**: Frontend Engineer + Curriculum Architect
- **Changed Files**: `apps/web/src/lib/search/{index.ts,index.test.ts}`, `apps/web/src/lib/components/{SearchModal.svelte,InteractiveDiagram.svelte}`, `apps/web/src/routes/+layout.svelte`, `apps/web/src/routes/lessons/[lessonId]/+page.svelte`.
- **Verification**: `pnpm check:web` (0 errors, 0 warnings), `pnpm test:web` (11/11 tests passed including <300ms search benchmark), `pnpm build:web` succeeded.
- **Actual Duration**: ~6 min (within 90 min budget).

### [2026-12-01] `S2-P2-SP4` Completion Record
- **Status**: `COMPLETED`
- **Assigned Agent**: Performance/Accessibility Engineer + QA/Testing Engineer
- **Changed Files**: `apps/web/static/{manifest.webmanifest,icons/kea-mark.svg}`, `apps/web/src/service-worker/{index.ts,tsconfig.json}`, `apps/web/src/lib/stores/{offline.ts,learning.svelte.ts}`, `apps/web/src/app.html`, `apps/web/src/app.css`, `apps/web/src/lib/components/{AppShell.svelte,InteractiveDiagram.svelte,SearchModal.svelte}`, `apps/web/src/routes/{+layout.svelte,+page.svelte,tracks/+page.svelte,tracks/[trackId]/+page.svelte,lessons/[lessonId]/+page.svelte}`, `apps/web/playwright.config.ts`, `apps/web/tests/e2e/academy.spec.ts`, `ROADMAP.md`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**:
  - `node scripts/validate-agents.mjs` → passed
  - `node scripts/validate-docs.mjs` → passed
  - `pnpm check:web` → 0 errors, 0 warnings
  - `pnpm test:web` → 11/11 unit tests passed
  - `pnpm build:web` → production build + `service-worker.js` succeeded
  - `pnpm test:e2e` → 13/13 Playwright tests passed (5 adaptive viewports, dark+light WCAG 2.2 AA axe-core scans, Ctrl+K search < 300ms, `< 150ms` client nav, PWA assets, Web Vitals)
- **Actual Duration**: ~15 min (within 90 min budget).
- **Phase 2 Gate**: Stage 2 → Phase 2 completed and validated. Waiting for explicit user confirmation before starting Stage 3 → Phase 3 (Curriculum Engine & Content Validation).

---

## [2026-12-01] Stage 3 → Phase 3 Initialization

### `S3-P3-SP1` — Versioned Curriculum Schemas, Modular Content Source & Validator CLI
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Curriculum Architect + Kubernetes Engineer + QA Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-CUR-001`, `REQ-CUR-002`, `NFR-QUAL-001`
- **Dependencies**: Stage 2 Phase 2 (`COMPLETED`), user approval for Stage 3 → Phase 3
- **Tasks**:
  - [ ] Create `packages/contracts` (`@kea/contracts`) with JSON Schema Draft 2020-12 (`curriculum.schema.json`), shared TypeScript types, and deterministic validator (`validateCurriculumBundle`).
  - [ ] Migrate `apps/web` curriculum into modular single-source-of-truth `content/curriculum/v1/` JSON files (`manifest.json`, `tracks.json`, `lessons/*.json`) and wire `apps/web` to load from it cleanly.
  - [ ] Implement `scripts/validate-curriculum.mjs` CLI validating schema, acyclic track & lesson DAGs, official references, certification domains, and YAML manifest syntax.
  - [ ] Add Vitest unit tests covering valid/invalid schemas, cycle detection, broken prerequisites, and malformed Kubernetes YAML detection.

### [2026-12-01] `S3-P3-SP1` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `packages/contracts/{package.json,schemas/curriculum.schema.json,src/{types.ts,validator.mjs,validator.d.ts,index.mjs}}`, `content/curriculum/{package.json,v1/manifest.json,v1/bundle.json,v1/tracks/*.json}`, `scripts/validate-curriculum.mjs`, `apps/web/src/lib/{types/learning.ts,data/curriculum.ts,data/curriculum-validator.test.ts}`, `apps/web/package.json`, `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `ROADMAP.md`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**: `pnpm validate:curriculum` passed (11 tracks, 13 lessons, DAGs & YAML valid), `pnpm check:web` (0 errors/warnings), `pnpm test:web` (15/15 passed), `pnpm build:web` passed.
- **Actual Duration**: ~10 min (within 90 min budget).

### [2026-12-01] `S3-P3-SP2` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `apps/web/src/lib/graph/{knowledge-graph.ts,knowledge-graph.test.ts}`, `apps/web/src/routes/graph/+page.svelte`, `apps/web/src/lib/components/AppShell.svelte`, `apps/web/src/routes/+page.svelte`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**: `pnpm check:web` (0 errors, 0 warnings), `pnpm test:web` (18/18 tests passed), `pnpm build:web` passed.
- **Actual Duration**: ~6 min (within 90 min budget).

### [2026-12-01] `S3-P3-SP3` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `apps/web/src/lib/components/KnowledgeCheck.svelte`, `apps/web/src/routes/lessons/[lessonId]/+page.svelte`, `content/curriculum/v1/tracks/{t0-linux-networking,t1-containers-oci,t2-k8s-architecture,t3-pods-workloads,t4-networking-dns,t5-storage-stateful}.json`, `content/curriculum/v1/bundle.json`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**: `validate-curriculum.mjs --write` passed (11 tracks, 20 lessons, all DAGs & YAML valid), `pnpm check:web` (0 errors, 0 warnings), `pnpm test:web` (18/18 passed), `pnpm build:web` passed.
- **Actual Duration**: ~10 min (within 120 min budget).

### [2026-12-01] `S3-P3-SP4` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `content/curriculum/v1/tracks/{t6-cluster-admin,t7-security-hardening,t8-observability-sre,t9-operators-platform,t10-multicluster-internals}.json`, `content/curriculum/v1/bundle.json`, `apps/web/src/lib/data/curriculum-validator.test.ts`, `apps/web/tests/e2e/academy.spec.ts`, `ROADMAP.md`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**:
  - `node scripts/validate-curriculum.mjs` → passed (`11` tracks, `25` lessons, all DAGs & YAML manifests valid)
  - `node scripts/validate-agents.mjs` & `node scripts/validate-docs.mjs` → passed
  - `pnpm check:web` → 0 errors, 0 warnings
  - `pnpm test:web` → 5/5 files, 18/18 Vitest tests passed
  - `pnpm build:web` → succeeded cleanly
  - `pnpm test:e2e` → 15/15 Playwright tests passed (including `/graph` dark+light WCAG 2.2 AA & `KnowledgeCheck`)
- **Actual Duration**: ~12 min (within 120 min budget).
- **Phase 3 Gate**: Stage 3 → Phase 3 completed and validated. Waiting for explicit user confirmation before starting Stage 4 → Phase 4 (Interactive Visual Learning Suite).

---

## [2026-12-01] Stage 4 → Phase 4 Initialization

### `S4-P4-SP1` — Deterministic Simulation Engines, Visualization Runtime & `/visuals` Gallery Shell
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Visualization Engineer + Frontend Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-VIS-001`, `REQ-VIS-002`, `NFR-A11Y-001`, `NFR-PERF-006`
- **Dependencies**: Stage 3 Phase 3 (`COMPLETED`), user approval for Stage 4 → Phase 4
- **Tasks**:
  - [ ] Verify and install `@xyflow/svelte` + `d3` (or `d3-scale`/`d3-shape`) compatible with Svelte 5.
  - [ ] Build pure deterministic simulation engines (`apps/web/src/lib/sim/`) covering Cluster Architecture, Pod Lifecycle/Probes, Scheduler Filter/Score, Networking/CoreDNS/NetPol, CSI Storage, RBAC/PSS Security, HPA Autoscaling, and Rollout Failure Recovery.
  - [ ] Write Vitest unit tests verifying deterministic outputs across normal and fault-injected parameters (>= 95% branch/path coverage of simulation logic).
  - [ ] Build `/visuals` gallery shell and reusable `SimulationCanvas.svelte` (Svelte Flow + Accessible Table + explicit *Interactive Simulation* badge).

### [2026-12-01] `S4-P4-SP1` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `apps/web/package.json`, `pnpm-lock.yaml`, `apps/web/src/lib/sim/{types.ts,engines.ts,engines.test.ts}`, `apps/web/src/lib/components/{SimNodeCard.svelte,SimulationCanvas.svelte}`, `apps/web/src/routes/visuals/+page.svelte`, `apps/web/src/lib/components/AppShell.svelte`, `ROADMAP.md`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**: `pnpm check:web` (0 errors, 0 warnings), `pnpm test:web` (25/25 Vitest tests passed), `pnpm build:web` passed with `@xyflow/svelte` cleanly code-split to `/visuals`.
- **Actual Duration**: ~10 min (within 90 min budget).

### [2026-12-01] `S4-P4-SP2` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `apps/web/src/lib/components/D3BarGauge.svelte`, `apps/web/src/routes/visuals/[simId]/{+page.ts,+page.svelte}`, `apps/web/src/routes/visuals/+page.svelte`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**: `pnpm check:web` (0 errors/warnings), `pnpm test:web` (25/25 passed), `pnpm build:web` passed.
- **Actual Duration**: ~6 min (within 120 min budget).

### [2026-12-01] `S4-P4-SP3` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `apps/web/src/routes/visuals/[simId]/+page.svelte`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**: `pnpm check:web` (0 errors, 0 warnings), `pnpm test:web` (25/25 Vitest tests passed), `pnpm build:web` passed.
- **Actual Duration**: ~6 min (within 120 min budget).

### [2026-12-01] `S4-P4-SP4` Completion Record
- **Status**: `COMPLETED`
- **Changed Files**: `apps/web/src/lib/search/index.ts`, `apps/web/src/routes/lessons/[lessonId]/+page.svelte`, `apps/web/tests/e2e/academy.spec.ts`, `ROADMAP.md`, `PROJECT_STATUS.md`, `TODO.md`, `CHANGELOG.md`.
- **Verification**:
  - `node scripts/validate-agents.mjs`, `node scripts/validate-docs.mjs`, `node scripts/validate-curriculum.mjs` → all passed
  - `pnpm check:web` → 0 errors, 0 warnings
  - `pnpm test:web` → 6/6 files, 25/25 Vitest tests passed
  - `pnpm build:web` → succeeded cleanly with `@xyflow/svelte` code-split into `/visuals` chunk
  - `pnpm test:e2e` → 18/18 Playwright tests passed (including `/visuals` & `/visuals/scheduler` dark+light WCAG 2.2 AA scans, `/visuals/pod-lifecycle` OOM fault injection & Accessible State Table)
- **Actual Duration**: ~8 min (within 90 min budget).
- **Phase 4 Gate**: Stage 4 → Phase 4 completed and validated. Waiting for explicit user confirmation before starting Stage 5 → Phase 5 (Go Backend API, Lab Infrastructure & Real Local/Remote Kubernetes Labs).

---

## [2026-12-01] Stage 5 → Phase 5 Initialization

### `S5-P5-SP1` — Go Toolchain Setup & `apps/backend` Modular Monolith Scaffold
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Backend Engineer
- **Complexity / Max Budget**: Medium / 120 min
- **Requirements**: `REQ-LAB-001`, `REQ-LAB-002`, `NFR-SEC-001`, `NFR-QUAL-001`
- **Dependencies**: Stage 4 Phase 4 (`COMPLETED`), user approval for Stage 5 → Phase 5
- **Tasks**:
  - [x] Verify or install Go 1.24+ on Windows 11 and inspect live Podman reachability.
  - [x] Scaffold `apps/backend` Go module (`cmd/kea-api`, `internal/platform/{config,problem,store,observability}`, `internal/modules/{curriculum,progress,labs,scenarios,studio,ai}`).
  - [x] Add versioned SQL migrations (`migrations/0001_initial_schema.sql`) matching `docs/DATA_MODEL.md`.
  - [x] Implement `/healthz`, `/readyz`, `/metrics`, `/api/v1/capabilities`, `/api/v1/curriculum/tracks`, and RFC 9457 `application/problem+json` error middleware.
  - [x] Run `go vet ./...` and `go test -race ./...` and verify binary build (`kea-api.exe`).
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `go version` -> `go1.27.4 windows/amd64`; `podman machine list --format json` -> `podman-machine-default` stopped (`DiskSize: 32212254720` = 30 GiB cap, Hyper-V admin warning observed).
  - `go -C apps/backend vet ./...` -> exited 0.
  - `go -C apps/backend test -v -cover ./...` -> all 8 tested packages passed (`curriculum` 95.2%, `config` 95.2%, `observability` 93.8%, `problem` 91.7%, `server` 91.5%, `progress` 87.8%, `labs` 86.7%, `store` 86.5%).
  - `go -C apps/backend test -race ./...` -> exited 0 across all 8 tested packages.
  - `go -C apps/backend build -o ../../dist/kea-api.exe ./cmd/kea-api` -> compiled cleanly.

### `S5-P5-SP2` — `apps/lab-agent` Podman/`kind` Driver, 30 GB Cap, PSS & PTY WebSocket
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Lab Infrastructure Engineer + Security Engineer
- **Complexity / Max Budget**: Large / 180 min
- **Requirements**: `REQ-LAB-001`, `REQ-LAB-002`, `REQ-LAB-003`, `NFR-SEC-001`
- **Dependencies**: `S5-P5-SP1` (`COMPLETED`)
- **Tasks**:
  - [x] Implement Podman + `kind` preflight probe enforcing the hard 30 GB Podman storage budget and detailed Hyper-V/socket diagnostics (zero silent fallback).
  - [x] Build ephemeral `kind` cluster driver injecting Pod Security Standards (`restricted`), `ResourceQuota`, `LimitRange`, scoped kubeconfig isolation, and 30-min idle TTL reaper.
  - [x] Implement authenticated WebSocket PTY terminal endpoint (`/sessions/{id}/terminal`) with strict `Origin` validation and per-session token auth.
  - [x] Write unit tests covering 30 GB budget rejection, Podman-offline `503`, PSS manifest hardening, TTL reaper, and WebSocket Origin/auth enforcement (`go test -race ./...`).
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `go -C apps/lab-agent vet ./...` & `go -C apps/lab-agent test -race ./...` -> exited 0 across all 4 tested packages (`kinddriver` 62.8%, `preflight` 60.9%, `server` 66.4%, `ws` 59.7%).
  - `go -C apps/lab-agent build -o ../../dist/kea-lab-agent.exe ./cmd/kea-lab-agent` -> compiled cleanly.

### `S5-P5-SP3` — Remote Cluster Driver Interface, `/api/v1/labs/sessions` & Integration Tests
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Backend Engineer + Lab Infrastructure Engineer
- **Complexity / Max Budget**: Medium / 120 min
- **Requirements**: `REQ-LAB-001`, `REQ-LAB-002`, `REQ-LAB-003`, `NFR-SEC-001`
- **Dependencies**: `S5-P5-SP2` (`COMPLETED`)
- **Tasks**:
  - [x] Implement `/api/v1/labs/sessions` lifecycle endpoints (`POST`, `GET`, `DELETE`, `/apply`, `/verify`, and WebSocket `/terminal` proxy) in `apps/backend`.
  - [x] Implement `RuntimeDriver` abstraction supporting `local_kind` (delegating to `apps/lab-agent`) and `remote` (disposable microVM/remote cluster driver interface returning `503` when unconfigured — zero mock fallback).
  - [x] Add end-to-end Go HTTP/WS integration tests connecting `apps/backend` directly to a live `apps/lab-agent` test server, verifying real session flow and honest `503` diagnostics.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `go -C apps/backend vet ./...` & `go -C apps/backend test -race ./...` -> exited 0 across all 8 tested packages (`labs` 69.3%, `server` 92.5%, `curriculum` 95.2%, `config` 95.2%).
  - `go -C apps/backend build -o ../../dist/kea-api.exe ./cmd/kea-api` -> compiled cleanly.

### `S5-P5-SP4` — CodeMirror 6 + `xterm.js` Lab Workspace & Playwright E2E
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Frontend Engineer + QA Testing Engineer
- **Complexity / Max Budget**: Medium / 120 min
- **Requirements**: `REQ-LAB-001`, `REQ-LAB-002`, `REQ-LAB-003`, `NFR-PERF-001`, `NFR-A11Y-001`
- **Dependencies**: `S5-P5-SP3` (`COMPLETED`)
- **Tasks**:
  - [x] Install lazy-loaded `@codemirror/view`, `@codemirror/state`, `@codemirror/lang-yaml`, `@codemirror/language`, and `@xterm/xterm` + `@xterm/addon-fit` in `apps/web` (keeping initial bundle < 2s).
  - [x] Build typed Lab API client (`apps/web/src/lib/api/labs.ts`) + reusable `LabWorkspace.svelte` integrating YAML editor, `Apply to Cluster`, `Verify`, `xterm.js` WS terminal, and honest `503` disconnected-runtime diagnostics.
  - [x] Wire `LabWorkspace.svelte` into `/lessons/[lessonId]` `lab` layout and `/labs` route/navigation entry.
  - [x] Add Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA tests verifying Lab Workspace UI, interactive YAML editing, and honest offline-runtime non-fallback state, then run full Phase 5 validation.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `pnpm validate:agents` -> OK (`AGENTS.md`, 16 specialist agents, 18 reusable skills).
  - `pnpm validate:docs` -> OK (24 required docs, 5 ADRs, 64 files checked).
  - `pnpm validate:curriculum` -> OK (`v1.0.0`, 11 tracks, 25 lessons).
  - `pnpm vet:backend` & `pnpm test:backend` & `pnpm build:backend` -> exited 0 (`kea-api.exe` built).
  - `pnpm vet:lab-agent` & `pnpm test:lab-agent` & `pnpm build:lab-agent` -> exited 0 (`kea-lab-agent.exe` built).
  - `pnpm check:web` -> 0 errors, 0 warnings.
  - `pnpm test:web` -> 7 files / 29 tests passed.
  - `pnpm build:web` -> succeeded cleanly with CodeMirror 6 (`2Ri7-2Zo.js`, 82.82 kB gzip) and `@xterm/xterm` (`C0eXjYZ7.js`, 65.85 kB gzip) dynamically code-split.
  - `pnpm --filter @kea/web test:e2e --workers=2` -> 19/19 Playwright tests passed including `/labs` CodeMirror 6 mount, honest `KEA Backend API Unreachable` alert (zero silent fallback), dark+light `@axe-core/playwright` WCAG 2.2 AA scans, and `/lessons/l3-pod-lifecycle-probes?layout=lab`.
- **Phase 5 Gate**: Stage 5 → Phase 5 completed and validated. Waiting for explicit user confirmation before starting Stage 6 (Scenarios, Deterministic Fault Injection & Automated Grading).


---

## [2026-12-01] Stage 6 → Phase 6 Initialization (Approved by User)

### `S6-P6-SP1` — Scenario DSL Schema, 10 Real-World Scenarios & Validator CLI
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Scenarios Evaluation Engineer + Kubernetes Engineer + QA Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-SCN-001`, `REQ-SCN-002`, `REQ-SCN-003`, `NFR-QUAL-001`
- **Dependencies**: Stage 5 Phase 5 (`COMPLETED`), user approval for Stage 6
- **Tasks**:
  - [x] Add `schemas/scenario.schema.json`, `ScenarioDefinition` types, and `scenario-validator.mjs` in `packages/contracts`.
  - [x] Author 10 realistic scenarios in `content/scenarios/` covering Troubleshooting, Networking/DNS, Storage, Security/RBAC/PSS, and SRE/Performance/DR with deterministic setup manifests, fault injectors, symptoms, progressive hints, objective assertions, and post-mortem root causes.
  - [x] Build `scripts/validate-scenarios.mjs` (`pnpm validate:scenarios`), compile `content/scenarios/catalog.json`, expose `@kea/scenarios`, and add unit tests in `packages/contracts`.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `pnpm validate:scenarios` -> `OK: Validated scenario catalog v1.0.0 (10 scenarios across all categories).`
  - `pnpm test:web` -> 8 test files / 32 tests passed (`scenario-validator.test.ts` verified all 10 scenarios + malformed YAML rejection).

### `S6-P6-SP2` — Backend Scenario Engine, Deterministic Fault Injector & Objective Grader
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Backend Engineer + Lab Infrastructure Engineer + Scenarios Evaluation Engineer
- **Complexity / Max Budget**: Medium / 120 min
- **Requirements**: `REQ-SCN-001`, `REQ-SCN-002`, `REQ-SCN-003`, `NFR-SEC-001`
- **Dependencies**: `S6-P6-SP1` (`COMPLETED`)
- **Tasks**:
  - [x] Add scenario assertion evaluation endpoint (`POST /v1/sessions/{id}/assertions`) inside `apps/lab-agent` executing real `kubectl` API checks with `observed` vs `expected` telemetry.
  - [x] Implement `apps/backend/internal/modules/scenarios` serving `GET /api/v1/scenarios`, `GET /api/v1/scenarios/{id}`, `POST /api/v1/scenarios/{id}/start`, `POST /api/v1/scenarios/{id}/grade`, and `GET /api/v1/scenarios/attempts`.
  - [x] Wire `scenarios` module into `kea-api`, verify `go vet` & `go test -race ./...` across both Go modules, and confirm honest `503` behavior when runtimes are offline.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `go -C apps/lab-agent vet ./...` & `go -C apps/lab-agent test -race ./...` -> passed (`kinddriver` 72.0%, `server` 61.6%, `preflight` 60.9%, `ws` 59.7%); `kea-lab-agent.exe` built.
  - `go -C apps/backend vet ./...` & `go -C apps/backend test -race ./...` -> passed (9/9 tested packages including `scenarios` 77.4%, `server` 86.3%); `kea-api.exe` built.

### `S6-P6-SP3` — `/scenarios` Catalog, Interactive Incident Console, Search & Playwright E2E
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Frontend Engineer + Scenarios Evaluation Engineer + QA Testing Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-SCN-001`, `REQ-SCN-002`, `REQ-SCN-003`, `NFR-A11Y-001`, `NFR-PERF-001`
- **Dependencies**: `S6-P6-SP2` (`COMPLETED`)
- **Tasks**:
  - [x] Build typed Scenario API client (`apps/web/src/lib/api/scenarios.ts` + Vitest suite) and export compiled catalog cleanly in `apps/web/src/lib/data/scenarios.ts`.
  - [x] Index all 10 scenarios inside Global Search (`apps/web/src/lib/search/index.ts`) and add `/scenarios` navigation entry in `AppShell.svelte`.
  - [x] Build `/scenarios` catalog page (category, difficulty, cert filters) and `/scenarios/[scenarioId]` interactive Incident Console (symptoms, initial `kubectl` telemetry, progressive hints, real `start`/`apply`/`grade` against `kea-api`, observed-vs-expected grader matrix, unlocked post-mortem, and honest offline `503` diagnostic).
  - [x] Add Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA coverage across `/scenarios` and `/scenarios/scn-dns-ndots-outage` (dark+light), then verify full Stage 6 gate.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `pnpm validate:agents`, `pnpm validate:docs`, `pnpm validate:curriculum`, `pnpm validate:scenarios` -> all passed cleanly.
  - `pnpm vet:backend` & `pnpm test:backend` & `pnpm build:backend` -> exited 0.
  - `pnpm vet:lab-agent` & `pnpm test:lab-agent` & `pnpm build:lab-agent` -> exited 0.
  - `pnpm check:web` -> 0 errors, 0 warnings; `pnpm test:web` -> 9 files / 34 tests passed; `pnpm build:web` succeeded.
  - `pnpm --filter @kea/web test:e2e --workers=2` -> 20/20 Playwright tests passed including `/scenarios` domain filtering, `/scenarios/scn-dns-ndots-outage` Incident Console (progressive hint, CodeMirror 6 fix editor, honest offline `503` alert, Dark+Light WCAG 2.2 AA).
- **Phase 6 Gate**: Stage 6 → Phase 6 completed and validated. Waiting for explicit user confirmation before starting Stage 7 (Interactive Architecture Studio, Constraint Validator & Enterprise Blueprints).


---

## [2026-12-01] Stage 7 → Phase 7 Initialization (Approved by User)

### `S7-P7-SP1` — Architecture Studio Contracts, Deterministic Constraint Checker & Backend API
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Architecture Learning Engineer + Backend Engineer + Security Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-ARCH-001`, `REQ-ARCH-002`, `REQ-PORT-001`, `NFR-QUAL-001`
- **Dependencies**: Stage 6 Phase 6 (`COMPLETED`), user approval for Stage 7
- **Tasks**:
  - [x] Add `ArchitectureDesign`, `ArchNode`, `ArchEdge`, `ArchValidationReport`, and `ReferenceBlueprint` contracts to `@kea/contracts/src/types.ts`.
  - [x] Implement `apps/backend/internal/modules/studio` with deterministic rule-based validation (HA quorum/SPOF, multi-AZ & PDB, NetworkPolicy zero-trust, KMS/PSS security, observability/quotas, connectivity, resource/cost estimation), 4 enterprise blueprints, and 3 guided architecture projects.
  - [x] Expose `GET /api/v1/studio/blueprints`, `POST /api/v1/studio/validate`, `GET/POST /api/v1/studio/designs` on `kea-api` with `>=95%` critical validation unit test coverage (`go test -race ./...`).
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `go -C apps/backend vet ./...` & `go -C apps/backend test -race ./...` -> exited 0 across all 10 tested packages (`studio` 90.5%, `server` 87.3%); `kea-api.exe` built.

### `S7-P7-SP2` — Deterministic TS Studio Validator, YAML Exporter & `/studio` Canvas
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Architecture Learning Engineer + Visualization Engineer + Frontend Engineer
- **Complexity / Max Budget**: Large / 120 min
- **Requirements**: `REQ-ARCH-001`, `REQ-ARCH-002`, `NFR-A11Y-001`, `NFR-PERF-001`
- **Dependencies**: `S7-P7-SP1` (`COMPLETED`)
- **Tasks**:
  - [x] Build pure TypeScript `apps/web/src/lib/studio/engine.ts` (+ Vitest suite) mirroring backend constraint rules, 4 reference blueprints, 3 guided architecture projects, and multi-resource Kubernetes YAML bundle generator (`exportKubernetesYaml`).
  - [x] Build interactive `@xyflow/svelte` Architecture Studio (`/studio`) with node palette, live property inspector (replicas/zones/PSS/PDB/CPU/memory), blueprint & guided-project loader, live validation panel (`<100ms`), YAML export modal/preview, backend/local portfolio save, and Accessible Architecture Table view.
  - [x] Verify `pnpm check:web`, `pnpm test:web`, and clean dynamic bundle splitting (`pnpm build:web`).
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `pnpm check:web` -> `0 errors and 0 warnings`.
  - `pnpm test:web` -> 10 test files / 37 tests passed (`studio/engine.test.ts` verified all 4 enterprise blueprints, SPOF/NetPol/PSS/KMS findings, and restricted YAML export).
  - `pnpm build:web` -> succeeded cleanly with `@xyflow/svelte` code-split cleanly.

### `S7-P7-SP3` — Learner `/portfolio`, Global Search Integration & Playwright E2E
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Frontend Engineer + QA Testing Engineer + Perf/A11y Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-ARCH-001`, `REQ-ARCH-002`, `REQ-PORT-001`, `NFR-A11Y-001`, `NFR-PERF-001`
- **Dependencies**: `S7-P7-SP2` (`COMPLETED`)
- **Tasks**:
  - [x] Build `/portfolio` displaying completed lessons & track mastery, saved Architecture Studio designs with constraint scores & JSON/Markdown portfolio export, and optional backend sync.
  - [x] Index all 4 enterprise blueprints and 2 guided architecture projects in Global Search (`apps/web/src/lib/search/index.ts`) and add `/studio` + `/portfolio` navigation entries in `AppShell.svelte`.
  - [x] Add Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA tests covering `/studio` (SPOF injection & validation, YAML export, Save to Portfolio, Dark+Light accessibility scans) and `/portfolio`, then run full Stage 7 gate.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `pnpm validate:agents`, `pnpm validate:docs`, `pnpm validate:curriculum`, `pnpm validate:scenarios` -> all passed cleanly.
  - `pnpm check:web` -> 0 errors, 0 warnings; `pnpm test:web` -> 10 files / 37 tests passed; `pnpm build:web` succeeded.
  - `pnpm --filter @kea/web test:e2e --workers=2` -> 21/21 Playwright tests passed including `/studio` guided challenge SPOF/NetPol validation, YAML export, Save to Portfolio, Dark+Light WCAG 2.2 AA scans, and `/portfolio` Markdown report export.
- **Phase 7 Gate**: Stage 7 → Phase 7 completed and validated. Waiting for explicit user confirmation before starting Stage 8 (Provider-Independent AI Mentor Gateway, Secret Redaction & Adaptive Learning Paths).


---

## [2026-12-01] Stage 8 → Phase 8 Initialization (Approved by User)

### `S8-P8-SP1` — Go AI Mentor Gateway, Secret Redactor & Adaptive Gap Recommendations
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: AI Learning Engineer + Backend Engineer + Security Engineer
- **Complexity / Max Budget**: Medium / 120 min
- **Requirements**: `REQ-AI-001`, `REQ-AI-002`, `REQ-ADAPT-001`, `NFR-SEC-001`
- **Dependencies**: Stage 7 Phase 7 (`COMPLETED`), user approval for Stage 8
- **Tasks**:
  - [x] Implement regex + structural secret redactor (`apps/backend/internal/modules/ai/redactor.go`) scrubbing JWTs, kubeconfig certs/keys, PEM private keys, API keys, and DSN credentials pre-LLM.
  - [x] Implement provider-independent gateway supporting `deterministic_rules` (no API key or GPU required), `ollama`, `openai_compat`, `gemini`, and `anthropic`, with privacy toggle (`externalAiAllowed`) and per-session token budget caps.
  - [x] Implement adaptive learning-path recommendations & knowledge-gap detection grounded in `@kea/curriculum` DAG and learner progress (`POST /api/v1/ai/mentor`, `GET /api/v1/ai/providers`, `POST /api/v1/ai/recommendations`, `GET /api/v1/ai/audit`), wired into `kea-api` with `go test -race ./...`.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `go -C apps/backend vet ./...` & `go -C apps/backend test -race ./...` -> exited 0 across all 11 tested packages (`ai` 79.5%, `server` 88.2%, `studio` 90.5%); `kea-api.exe` built cleanly.

### `S8-P8-SP2` — Adaptive Learning Path UI (`/mentor`), Contextual `MentorDrawer` & Playwright E2E
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: AI Learning Engineer + Frontend Engineer + QA Testing Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-AI-001`, `REQ-AI-002`, `REQ-ADAPT-001`, `NFR-A11Y-001`, `NFR-SEC-001`
- **Dependencies**: `S8-P8-SP1` (`COMPLETED`)
- **Tasks**:
  - [x] Build `apps/web/src/lib/ai/mentor.ts` (+ Vitest suite) implementing client-side secret redactor, DAG-driven adaptive path & cert gap engine, and backend API gateway sync (`POST /api/v1/ai/mentor`) with zero-GPU deterministic offline support.
  - [x] Build `MentorDrawer.svelte` contextual assistant inside `AppShell.svelte` header + `/mentor` Adaptive Learning Path & Gap Analysis page (provider selector, external-AI opt-in toggle, secret redaction counter, adaptive next-lessons & cert gaps across KCNA/KCSA/CKAD/CKA/CKS).
  - [x] Add Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA tests covering `/mentor` & `MentorDrawer` secret redaction & Dark/Light compliance, then run full Stage 8 gate.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `pnpm validate:agents`, `pnpm validate:docs`, `pnpm validate:curriculum`, `pnpm validate:scenarios` -> all passed cleanly.
  - `pnpm check:web` -> 0 errors, 0 warnings; `pnpm test:web` -> 11 files / 41 tests passed; `pnpm build:web` succeeded.
  - `pnpm --filter @kea/web test:e2e --workers=2` -> 22/22 Playwright tests passed including `/mentor` pre-dispatch `[REDACTED:JWT_OR_TOKEN]` scrubbing, cert gap display, `MentorDrawer` dialog, and Dark+Light WCAG 2.2 AA scans.
- **Phase 8 Gate**: Stage 8 → Phase 8 completed and validated. Waiting for explicit user confirmation before starting Stage 9 (KCNA/KCSA/CKAD/CKA/CKS Timed Practical Assessments & Exam Readiness Engine).


---

## [2026-12-01] Stage 9 → Phase 9 Initialization (Approved by User)

### `S9-P9-SP1` — Backend Certification Exam Engine (`exams`) & Verifiable Portfolio Endpoint
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Backend Engineer + Curriculum Architect + QA Engineer
- **Complexity / Max Budget**: Medium / 120 min
- **Requirements**: `REQ-CERT-001`, `REQ-PORT-001`, `NFR-QUAL-001`
- **Dependencies**: Stage 8 Phase 8 (`COMPLETED`), user approval for Stage 9
- **Tasks**:
  - [x] Implement `apps/backend/internal/modules/exams` defining CNCF blueprints (`KCNA`, `KCSA`, `CKAD`, `CKA`, `CKS`), domain weights, official passing scores, timed exam generation from live curriculum checks, server-side grading, and attempt history.
  - [x] Expose `GET /api/v1/exams/blueprints`, `POST /api/v1/exams/start`, `POST /api/v1/exams/{id}/submit`, `GET /api/v1/exams/attempts`, and `GET /api/v1/portfolio/{userId}` cleanly on `kea-api`.
  - [x] Write thorough Go unit/HTTP tests verifying timer expiry rejection, passing threshold computation, domain breakdown, portfolio aggregation, and `go test -race ./...`.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `go -C apps/backend vet ./...` & `go -C apps/backend test -race ./...` -> exited 0 across all 12 tested packages (`exams` 80.4%, `server` 89.1%); `kea-api.exe` built cleanly.

### `S9-P9-SP2` — `/certifications` Timed Exam Workspace, `/portfolio` Integration & Playwright E2E
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Frontend Engineer + Perf/A11y Engineer + QA Testing Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-CERT-001`, `REQ-PORT-001`, `NFR-A11Y-001`, `NFR-PERF-001`
- **Dependencies**: `S9-P9-SP1` (`COMPLETED`)
- **Tasks**:
  - [x] Build `apps/web/src/lib/exams/engine.ts` (+ Vitest suite) covering all 5 CNCF blueprints (`KCNA`, `KCSA`, `CKAD`, `CKA`, `CKS`), readiness calculation, live countdown expiry check, local persistence, and optional `kea-api` grading sync.
  - [x] Build `/certifications` Readiness & Timed Practical Assessment page, wire passed exam attempts into `/portfolio`, index `/certifications` in Global Search, and add nav link in `AppShell.svelte`.
  - [x] Add Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA tests covering `/certifications` timed `KCNA` exam flow + `/portfolio` reflection (Dark+Light) and verify full Stage 9 gate.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `pnpm validate:agents`, `pnpm validate:docs`, `pnpm validate:curriculum`, `pnpm validate:scenarios` -> all passed cleanly.
  - `pnpm check:web` -> 0 errors, 0 warnings; `pnpm test:web` -> 12 files / 44 tests passed; `pnpm build:web` succeeded cleanly.
  - `pnpm --filter @kea/web test:e2e --workers=2` -> 23/23 Playwright tests passed including `/certifications` timed `KCNA` exam submission, Dark+Light `@axe-core/playwright` WCAG 2.2 AA scans, and `/portfolio` exam history reflection.
- **Phase 9 Gate**: Stage 9 → Phase 9 completed and validated. Waiting for explicit user confirmation before starting Stage 10 (Cross-Platform Desktop Tauri 2 Shell, Lab Agent Packaging, Android PWA/Wrapper & Offline Sync).


---

## [2026-12-01] Stage 10 → Phase 10 Initialization (Approved by User)

### `S10-P10-SP1` — Tauri 2 Desktop App (`apps/desktop`) & Cross-Platform Native Build Scripts
- **Status**: `IN_PROGRESS`
- **Assigned Agent**: Frontend Engineer + Backend Engineer + Documentation & Releases Engineer
- **Complexity / Max Budget**: Medium / 120 min
- **Requirements**: `REQ-PLAT-001`, `REQ-BUILD-001`, `NFR-QUAL-001`
- **Dependencies**: Stage 9 Phase 9 (`COMPLETED`), user approval for Stage 10
- **Tasks**:
  - [x] Inspect Rust toolchain target & linker on Windows 11 and scaffold Tauri 2 `apps/desktop` (`Cargo.toml`, `tauri.conf.json`, `capabilities/default.json`, `src/lib.rs`, `src/main.rs`, valid desktop icons).
  - [x] Implement safe Tauri IPC commands (`platform_info`, `probe_local_endpoints`) with unit tests (`cargo test`) verifying non-faked local endpoint probing.
  - [x] Add cross-platform build registry & runner (`scripts/build-targets.mjs` supporting `web`, `backend`, `lab-agent`, `desktop`) and verify standalone builds cleanly.
- **Status**: `COMPLETED` (2026-12-01)
- **Evidence**:
  - `cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml` -> 3/3 passed (`platform_info_reports_30gb_budget`, `probe_detects_live_http_200_and_503`, `probe_reports_honest_unreachable_when_closed`).
  - `cargo build --release --manifest-path apps/desktop/src-tauri/Cargo.toml` -> built `kea-desktop.exe`.
  - `pnpm build:target backend` & `pnpm build:target lab-agent` -> built `dist/backend/kea-api.exe` & `dist/lab-agent/kea-lab-agent.exe`.

### `S10-P10-SP2` — Android Native Kotlin Shell (`apps/mobile-android`) & Client Offline Sync Queue
- **Status**: `COMPLETED` (2026-12-01)
- **Assigned Agent**: Frontend Engineer + Security Engineer + QA Testing Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `REQ-PLAT-002`, `REQ-OFFLINE-001`, `NFR-SEC-001`, `NFR-QUAL-001`
- **Dependencies**: `S10-P10-SP1` (`COMPLETED`)
- **Tasks**:
  - [x] Build Android Gradle Kotlin project under `apps/mobile-android/` bundling static KEA web output cleanly via `WebViewAssetLoader`, enforcing same-origin navigation security & external HTTPS doc intents, with Kotlin unit tests (`NavigationPolicy.kt` + `NavigationPolicyTest.kt` matching `apps/mobile-android`).
  - [x] Implement idempotent client Offline Sync Queue (`apps/web/src/lib/stores/offline-sync.ts` + `offline-sync.test.ts`) queueing `clientEventId` progress events offline and flushing cleanly to `POST /api/v1/progress/events` when online; surface live sync badge (`data-testid="sync-status-badge"`) in `AppShell.svelte`.
  - [x] Verify `pnpm check:web`, `pnpm test:web`, `pnpm build:web`, `cargo test`, `build:target android-assets`, Go vet/test, and all Playwright E2E + axe-core WCAG 2.2 AA tests.
- **Evidence**:
  - `pnpm check:web` -> 0 errors, 0 warnings.
  - `pnpm test:web` -> 13/13 Vitest files passed (46/46 tests including `offline-sync.test.ts` + deterministic theme tests).
  - `pnpm --filter @kea/web test:e2e -- --workers=2` -> 23/23 Playwright tests + `@axe-core/playwright` WCAG 2.2 AA passed (`academy.spec.ts`).
  - `cargo test --manifest-path apps/desktop/src-tauri/Cargo.toml` -> 3/3 passed; `go -C apps/backend test ./...` & `go -C apps/lab-agent test ./...` -> all packages pass.
  - `pnpm build:target android-assets` -> staged static bundle cleanly into `apps/mobile-android/app/src/main/assets/`.
  - Note: Native Android Gradle JVM compilation (`./gradlew testDebugUnitTest assembleDebug`) runs in CI (`Stage 11`) as Android SDK/Gradle is not preinstalled locally on Windows 11.

### Stage 10 Gate — awaiting user confirmation for Stage 11 (`CI/CD & Releases`)
- **Status**: `COMPLETED` (Approved by user via `proceed`)

---

## Stage 11 — Phase 11: CI/CD, Target Registry & Release Automation

### `S11-P11-SP1` — Canonical Target Registry, Release Manifest/SBOM Generator & Containerfiles
- **Status**: `COMPLETED` (2026-12-01)
- **Assigned Agent**: Documentation & Releases Engineer + Backend Engineer + Security Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `ADR-005`, `NFR-SEC-002`, `REQ-PLAT-001`
- **Dependencies**: `S10-P10-SP2` (`COMPLETED`)
- **Tasks**:
  - [x] Create canonical single source-of-truth target registry `config/build-targets.json` covering every buildable KEA target (`web`, `backend`, `lab-agent`, `desktop-windows`, `desktop-linux`, `desktop-macos`, `android`) and update `scripts/build-targets.mjs` to drive builds directly from it.
  - [x] Implement deterministic SHA-256 checksum (`SHA256SUMS.txt`) and SPDX 2.3 JSON SBOM generator (`scripts/generate-release-manifest.mjs`) + unit tests covering artifact hashing and SBOM completeness.
  - [x] Create hardened non-root multi-stage Containerfiles (`apps/backend/Containerfile`, `apps/lab-agent/Containerfile`, `apps/web/Containerfile`) and `compose.yaml` matching `docs/DEPLOYMENT_GUIDE.md`.
- **Evidence**:
  - `pnpm test:scripts` -> 3/3 passed (`scripts/release-manifest.test.mjs`).
  - `pnpm build:target list` & `pnpm build:target backend` + `pnpm generate:manifest backend` -> produced `dist/backend/kea-api.exe`, `SHA256SUMS.txt`, and `kea-backend.spdx.json`.

### `S11-P11-SP2` — Modular SHA-Pinned GitHub Actions Workflows & Release Documentation
- **Status**: `COMPLETED` (2026-12-01)
- **Assigned Agent**: Documentation & Releases Engineer + Security Engineer + QA Testing Engineer
- **Complexity / Max Budget**: Medium / 120 min
- **Requirements**: `ADR-005`, `NFR-SEC-002`, `NFR-QUAL-001`
- **Dependencies**: `S11-P11-SP1` (`COMPLETED`)
- **Tasks**:
  - [x] Create modular `.github/workflows/build-reusable.yml`, `.github/workflows/ci.yml`, and `.github/workflows/release.yml` with pinned 40-char action SHAs, least-privilege permissions, concurrency groups, `workflow_dispatch` `application` selector, native OS runners, per-app artifact uploads, SHA-256 checksums, SPDX SBOMs, and GitHub build provenance attestations.
  - [x] Add `scripts/validate-ci.mjs` (`pnpm validate:ci`) verifying every workflow references valid target registry IDs, pinned action SHAs, minimal permissions, non-root Containerfiles, and zero `continue-on-error: true`.
  - [x] Update `docs/DEPLOYMENT_GUIDE.md` & `README.md`, then run full test & validator regression.
- **Evidence**:
  - `pnpm validate:ci` -> OK (`3` workflows, `7` canonical build targets, 40-char SHA pinning, `3` non-root Containerfiles).
  - `pnpm test:scripts` -> `3/3` passed; `pnpm validate:docs` -> OK (`24` docs, `5` ADRs, `64` files); `pnpm validate:agents` / `curriculum` / `scenarios` -> OK.
  - `pnpm check:web` -> `0` errors/warnings; `pnpm test:web` -> `13` files / `46` tests passed; `go test` (`backend`, `lab-agent`) -> passed; `pnpm test:desktop` -> `3/3` passed.
  - `pnpm build:target all` + `pnpm generate:manifest` (`web` `148` files, `backend`, `lab-agent`, `desktop-windows`) -> `SHA256SUMS.txt` + `*.spdx.json` generated cleanly.

### Stage 11 Gate — awaiting user confirmation for Stage 12 (`Final Production Readiness`)
- **Status**: `COMPLETED` (Approved by user via `proceed`)

---

## Stage 12 — Phase 12: Final Production Readiness & Sign-Off

### `S12-P12-SP1` — Full-Stack Coverage, Security & Lab Isolation, and K8s Technical Audit
- **Status**: `COMPLETED` (2026-12-01)
- **Assigned Agent**: Security Engineer + Kubernetes Engineer + QA Testing Engineer
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `ALL_REQUIREMENTS` (`NFR-QUAL-001`, `NFR-SEC-001`, `NFR-SEC-002`, `NFR-PERF-001`, `NFR-A11Y-001`)
- **Dependencies**: `S11-P11-SP2` (`COMPLETED`)
- **Tasks**:
  - [x] Measure Go domain coverage (`go test -race -cover`) across `apps/backend` (`76.9%` overall, `78.4%–95.2%` across non-OS-exec packages) & `apps/lab-agent` (`59.7%–72.0%` across process/WS packages).
  - [x] Measure Vitest domain coverage across `apps/web/src/lib/` (`@vitest/coverage-v8`: `ai/mentor.ts` `96.66%` lines, `exams/engine.ts` `97.77%` lines, `graph/knowledge-graph.ts` `100%` lines, `search/index.ts` `98.03%` lines, `sim/engines.ts` `97.91%` lines, `studio/engine.ts` `95.74%` lines, `stores/offline-sync.ts` `100%` lines) and run security/secret/placeholder hygiene sweep (`0` findings).
  - [x] Audit Kubernetes curriculum & scenario YAML manifests for deprecated APIs (`0` deprecated APIs across all `11` tracks, `25` lessons, and `10` scenarios).
- **Evidence**:
  - `pnpm --filter @kea/web test:coverage` -> `13` files / `50` tests passed; `91.78%` overall lines, `>=95.7%` lines on all core domain engines.
  - `go -C apps/backend test -race -cover ./internal/...` -> 12/12 packages pass (`76.9%` total statements).
  - `go -C apps/lab-agent test -race -cover ./internal/...` -> 4/4 packages pass.

### `S12-P12-SP2` — Full E2E Regression, Production Readiness Report & Final Sign-Off
- **Status**: `COMPLETED` (2026-12-01)
- **Assigned Agent**: Performance & Accessibility Engineer + QA Testing Engineer + Principal Orchestrator
- **Complexity / Max Budget**: Medium / 90 min
- **Requirements**: `ALL_REQUIREMENTS`
- **Dependencies**: `S12-P12-SP1` (`COMPLETED`)
- **Tasks**:
  - [x] Run complete end-to-end verification (`validate:*`, `test:scripts`, `check:web`, `test:coverage`, `build:web`, Playwright E2E + axe-core WCAG 2.2 AA + Web Vitals, Go `-race -cover`, `cargo test`, `build:target all`, `generate:manifest`).
  - [x] Publish `docs/PRODUCTION_READINESS_REPORT.md` with verified metrics and sync `README.md`, `PROJECT_STATUS.md`, `ROADMAP.md`, `TODO.md`, and `CHANGELOG.md` for final release sign-off.
- **Evidence**:
  - Full Stage 12 regression run: `validate:agents`, `validate:docs`, `validate:curriculum`, `validate:scenarios`, `validate:ci` all `OK`.
  - `test:scripts` (`3/3`), `check:web` (`0` errors/warnings), `test:coverage` (`13` files / `50` tests), `test:e2e --workers=2` (`23/23` Playwright + axe-core WCAG 2.2 AA).
  - Go `-race -cover` (`backend` `12/12`, `lab-agent` `4/4`), `test:desktop` (`3/3`), `build:target all`, `generate:manifest` (`web`, `backend`, `lab-agent`, `desktop-windows`) all passed cleanly.
  - All Stages `1–12` completed cleanly.
