# Changelog — Append-Only History

> **STRICT POLICY**: This file is **strictly append-only**. Never overwrite or delete existing entries. Append new dated entries chronologically.

All notable changes to **Kubernetes Engineering Academy** are documented in this file. Format inspired by [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [2026-12-01] — Stage 1 / Phase 1 / S1-P1-SP1
### Added
- Initialized local Git repository on `main` with `.gitignore` and `.gitattributes`.
- Added repository governance files: `.github/CODEOWNERS`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/{config.yml,bug_report.yml,feature_request.yml}`, `CONTRIBUTING.md`, and `SECURITY.md`.
- Initialized core project and tracking documentation: `README.md`, `ROADMAP.md`, `PROJECT_STATUS.md`, `TODO.md` (append-only), and `CHANGELOG.md` (append-only).
- Recorded verified local Windows 11 environment audit (`node v25.8.2`, `pnpm 12.23.0`, `rustc 1.99.1`, `podman 6.1.4`, `kind 0.32.0`, `kubectl v1.37.1`, `uv 0.9.5`; `go` and `gh` not yet installed; GitHub SSH auth verified for `dayashimoga` and `dayahere918`).

## [2026-12-01] — Stage 1 / Phase 1 / S1-P1-SP2
### Added
- Created workspace engineering contract rule in `AGENTS.md` (size < 24 KB, zero frontmatter per Antigravity specification).
- Created 16 Antigravity-native specialist subagents in `.agents/agents/*.md` covering orchestration, requirements, UX, frontend, backend, Kubernetes, curriculum, visualizations, lab infra, scenarios, architecture learning, AI learning, security, QA, performance/a11y, and docs/releases.
- Created 18 reusable Antigravity skills in `.agents/skills/*/SKILL.md` covering all required technical, pedagogical, security, testing, CI/CD, and governance domains.
- Added and verified `scripts/validate-agents.mjs` validating frontmatter, verified tool names, skill references, and rule compliance.

## [2026-12-01] — Stage 1 / Phase 1 / S1-P1-SP3
### Added
- Authored `docs/PRD.md` defining personas, learning modes (Guided/Explore/Challenge), and honest MVP vs. full mastery boundaries.
- Authored `docs/REQUIREMENTS.md` with traceable `REQ-*` and `NFR-*` specifications and measurable performance/accessibility/quality budgets.
- Authored `docs/UX_AND_DESIGN_SYSTEM.md` defining light/dark semantic tokens, adaptive mobile-to-ultrawide layouts, and WCAG 2.2 AA standards.
- Authored `docs/CURRICULUM.md` (Tracks T0–T10 DAG) and `docs/CURRICULUM_COVERAGE.md` (KCNA, KCSA, CKAD, CKA, CKS mapping & verification protocol).

## [2026-12-01] — Stage 1 / Phase 1 / S1-P1-SP4
### Added
- Authored core engineering specifications: `docs/ARCHITECTURE.md`, `docs/TECH_STACK.md`, `docs/DATA_MODEL.md`, `docs/API_SPECIFICATION.md`, `docs/SECURITY_AND_THREAT_MODEL.md`, `docs/LAB_ARCHITECTURE.md`, `docs/SCENARIO_SPECIFICATION.md`, `docs/TEST_STRATEGY.md`.
- Authored operational & user guides: `docs/DEPLOYMENT_GUIDE.md`, `docs/USER_GUIDE.md`, `docs/DEVELOPER_GUIDE.md`.
- Recorded Architecture Decision Records `ADR-001` through `ADR-005` under `docs/adr/`.
- Added `scripts/validate-docs.mjs` verifying presence and non-broken relative links across all required documentation.

## [2026-12-01] — Stage 2 / Phase 2 / S2-P2-SP1
### Added
- Added Apache-2.0 `LICENSE` per user confirmation and updated `README.md`, `ROADMAP.md`, and `PROJECT_STATUS.md`.
- Created GitHub repository `dayashimoga/kubernetes-engineering-academy` and connected `origin` remote.
- Scaffolded `apps/web` with SvelteKit 3, Svelte 5.59, Tailwind CSS v4, TypeScript strict mode, Vitest, and Playwright + `@axe-core/playwright`.
- Implemented zero-FOUC light/dark semantic CSS design tokens (`src/app.css`, `src/app.html`) and reactive Svelte 5 `themeState` store with unit tests.

## [2026-12-01] — Stage 2 / Phase 2 / S2-P2-SP2
### Added
- Built adaptive 5-breakpoint `AppShell` supporting mobile bottom bar + drawer, tablet rail, laptop/desktop contextual sidebar, and ultrawide layout bounds.
- Added structured curriculum dataset across Tracks T0–T10 with verified prerequisite DAG and Svelte 5 `learningState` store.
- Implemented learning-first Dashboard (`/`), Curriculum Explorer (`/tracks`), Track Detail (`/tracks/[trackId]`), and initial Lesson reader (`/lessons/[lessonId]`).

## [2026-12-01] — Stage 2 / Phase 2 / S2-P2-SP3
### Added
- Built client-side global indexed search (`Ctrl/Cmd+K`) across tracks, lessons, concepts, commands, YAML snippets, and diagrams (`< 300ms` verified).
- Implemented `InteractiveDiagram` with deterministic step-through playback, keyboard controls, `aria-live` step narration, Accessible State Table view, and explicit *Interactive Simulation* badge.
- Upgraded `/lessons/[lessonId]` to a 4-layout Flexible Lesson Workspace (`Narrative`, `Diagram`, `Split View`, `Lab & YAML`) with Guided/Explore/Challenge modes and prerequisite advisories.

## [2026-12-01] — Stage 2 / Phase 2 / S2-P2-SP4
### Added
- Added offline PWA capabilities: `manifest.webmanifest`, vector app icon, SvelteKit 3 `$app/service-worker` precache/offline fallback, and IndexedDB progress snapshot persistence (`offline.ts`).
- Added comprehensive Playwright E2E suite (`academy.spec.ts`) covering 5 adaptive viewports, `@axe-core/playwright` WCAG 2.2 AA audits in light/dark themes, keyboard search latency, workspace flows, and initial load/navigation latency.
### Fixed
- Fixed WCAG 2.2 AA contrast tokens (`--accent-fg`, `--status-success-fg`, light `#1d4ed8` primary accent), Search button accessible label alignment (WCAG 2.5.3), and removed contrast-diluting opacity on inactive diagram nodes.

## [2026-12-01] — Stage 3 / Phase 3 / S3-P3-SP1
### Added
- Created `@kea/contracts` (`packages/contracts`) with Draft 2020-12 JSON Schema, shared TypeScript types, and deterministic curriculum/YAML/DAG validator.
- Migrated curriculum source of truth to modular track files under `content/curriculum/v1/tracks/*.json` (`@kea/curriculum/v1`).
- Added `scripts/validate-curriculum.mjs` CLI (`pnpm validate:curriculum`) and unit tests covering cycle detection and malformed Kubernetes YAML detection.

## [2026-12-01] — Stage 3 / Phase 3 / S3-P3-SP2
### Added
- Built deterministic topological Knowledge Graph solver (`knowledge-graph.ts`) with unit tests verifying strict prerequisite layer ordering and transitive upstream/downstream queries.
- Implemented interactive `/graph` Prerequisite Knowledge Graph Explorer with certification path highlighting (`KCNA`, `KCSA`, `CKAD`, `CKA`, `CKS`), inspector panel, and accessible dependency table toggle.

## [2026-12-01] — Stage 3 / Phase 3 / S3-P3-SP3
### Added
- Built `KnowledgeCheck.svelte` inside the Lesson Workspace for immediate-feedback multiple-choice checks with technical explanations.
- Expanded Tracks `T0`–`T5` to 15 deeply structured lessons (total 20 lessons across `T0`–`T10`) covering TLS/mTLS diagnostics, Podman storage/OOM hygiene, etcd Raft & kubeconfig, StatefulSets/DaemonSets/Jobs, kube-scheduler filtering/scoring, Gateway API, and CSI VolumeSnapshots.

## [2026-12-01] — Stage 3 / Phase 3 / S3-P3-SP4
### Added
- Expanded Tracks `T6`–`T10` to reach 25 fully validated lessons across all 11 tracks (`T0`–`T10`) covering Helm/GitOps/CI-CD, supply-chain CEL admission & KMSv2, Prometheus/OTel/PDBs, admission webhooks/IDPs, and multi-cluster/edge/cloud architectures.
- Enforced mandatory per-lesson Knowledge Checks across all 25 lessons in unit tests (`curriculum-validator.test.ts`).
- Expanded Playwright E2E and `@axe-core/playwright` WCAG 2.2 AA verification to cover `/graph` and inline `KnowledgeCheck` feedback (15/15 passing).

## [2026-12-01] — Stage 4 / Phase 4 / S4-P4-SP1
### Added
- Installed `@xyflow/svelte` (`2.0.3`), `d3-scale`, and `d3-shape` in `@kea/web`.
- Built 8 pure deterministic Kubernetes simulation engines (`src/lib/sim/engines.ts`) with unit tests (`engines.test.ts`) covering Control Plane, Pod/Probes/OOM, Scheduler, CoreDNS/NetPol, CSI Storage, RBAC/PSS, HPA, and Rollout Recovery.
- Implemented reusable `SimulationCanvas.svelte` + `SimNodeCard.svelte` with *Interactive Simulation* badge, event log console, playback toolbar, and Accessible State Table view, plus the `/visuals` hub.

## [2026-12-01] — Stage 4 / Phase 4 / S4-P4-SP2
### Added
- Built `/visuals/[simId]` interactive simulator workspace and `D3BarGauge` (`d3-scale`) capacity visualizations for Control Plane Reconciliation, Pod Lifecycle/OOMKilled, and `kube-scheduler` Filter/Score.

## [2026-12-01] — Stage 4 / Phase 4 / S4-P4-SP3
### Added
- Completed interactive controls, fault-injection toggles, and D3 utilization/capacity gauges across all 8 Kubernetes visual simulators (`networking-dns`, `csi-storage`, `rbac-pss`, `hpa-autoscaling`, `rollout-recovery`, `control-plane`, `pod-lifecycle`, `scheduler`).

## [2026-12-01] — Stage 4 / Phase 4 / S4-P4-SP4
### Added
- Indexed all 8 interactive simulators in Global Search (`Ctrl/Cmd+K`) and added direct *Launch Simulator* links inside paired Lessons.
- Expanded Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA verification to `/visuals`, `/visuals/scheduler`, and `/visuals/pod-lifecycle` OOM fault injection (18/18 passing).


## [2026-12-01] — Stage 5 / Phase 5 / S5-P5-SP1
### Added
- Installed Go `go1.27.4 windows/amd64` natively on Windows 11 and audited live Podman (`podman-machine-default`, 30 GiB Hyper-V machine, currently stopped / requires Hyper-V admin rights).
- Scaffolded `apps/backend` Go modular monolith (`cmd/kea-api`, `internal/platform/{config,problem,observability,store}`, `internal/modules/{curriculum,progress,labs}`, `internal/server`).
- Added forward-only embedded SQL schema migration `apps/backend/migrations/0001_initial_schema.sql` matching `docs/DATA_MODEL.md`.
- Implemented `/healthz`, `/readyz`, `/metrics`, `/api/v1/capabilities`, `/api/v1/curriculum/tracks`, `/api/v1/curriculum/lessons/{id}`, `/api/v1/search`, `/api/v1/progress`, `/api/v1/progress/events`, RFC 9457 `application/problem+json` errors, and root `package.json` backend test/vet/build scripts.
- Verified `go -C apps/backend vet ./...`, `go -C apps/backend test -race ./...`, and `kea-api.exe` build.


## [2026-12-01] — Stage 5 / Phase 5 / S5-P5-SP2
### Added
- Created `apps/lab-agent` Go module (`cmd/kea-lab-agent`, `internal/preflight`, `internal/kinddriver`, `internal/ws`, `internal/server`).
- Implemented strict Windows 11 Podman/`kind`/`kubectl` preflight diagnostics (`PODMAN_HYPERV_PERMISSION`, `PODMAN_SOCKET_UNREACHABLE`, `PODMAN_STORAGE_BUDGET_EXCEEDED` at >=26 GiB / 30 GiB cap).
- Implemented ephemeral `kind` session manager applying Pod Security Standards (`restricted`), `ResourceQuota`, `LimitRange`, scoped temporary kubeconfigs, unsafe manifest blocker (`privileged`/`hostPID`/`hostNetwork`/`hostPath`), and 30-minute idle TTL reaper.
- Implemented pure-stdlib RFC 6455 WebSocket PTY terminal endpoint enforcing strict `Origin` allowlisting, constant-time session token checks, and isolated allowlisted `kubectl` execution without invoking host shells.
- Added `test:lab-agent`, `vet:lab-agent`, `build:lab-agent` scripts in `package.json`; verified `go vet`, `go test -race ./...`, and `kea-lab-agent.exe`.


## [2026-12-01] — Stage 5 / Phase 5 / S5-P5-SP3
### Added
- Implemented `RuntimeDriver` (`LocalAgentDriver` and `RemoteProvisionerDriver`) and `SessionsHandler` in `apps/backend/internal/modules/labs/`.
- Mounted `/api/v1/labs/sessions` (`POST`, `GET`, `DELETE`), `/apply`, `/verify`, and WebSocket `/terminal` reverse proxy on `apps/backend/internal/server/server.go`.
- Added HTTP + WebSocket integration tests in `apps/backend/internal/modules/labs/sessions_test.go` verifying both live session orchestration and strict non-fallback `503` Problem Details when runtimes are offline/unconfigured.
- Verified `go -C apps/backend vet ./...`, `go -C apps/backend test -race ./...`, and `kea-api.exe` build.


## [2026-12-01] — Stage 5 / Phase 5 / S5-P5-SP4
### Added
- Installed lazy-loaded CodeMirror 6 (`@codemirror/view`, `@codemirror/state`, `@codemirror/lang-yaml`, `@codemirror/language`, `@codemirror/commands`) and `@xterm/xterm` + `@xterm/addon-fit` in `apps/web`.
- Built typed Lab API client (`apps/web/src/lib/api/labs.ts` + Vitest suite `labs.test.ts`) parsing RFC 9457 Problem Details and honest `API_UNREACHABLE` diagnostics with zero silent simulation fallback.
- Built `YamlEditor.svelte`, `LabTerminal.svelte`, and `LabWorkspace.svelte` components cleanly code-split via dynamic `import()`.
- Added dedicated `/labs` interactive Kubernetes Lab Sandbox page, updated `AppShell.svelte` navigation across tablet/desktop/mobile drawer, and upgraded `/lessons/[lessonId]` `lab` layout to lazy-load `LabWorkspace.svelte`.
- Expanded Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA verification to `/labs` and `/lessons/l3-pod-lifecycle-probes?layout=lab` (19/19 passing).


## [2026-12-01] — Stage 6 / Phase 6 / S6-P6-SP1
### Added
- Extended `@kea/contracts` with `schemas/scenario.schema.json`, `ScenarioDefinition` TypeScript contracts, and `validateScenarioCatalog` validator (`src/scenario-validator.mjs`).
- Created `@kea/scenarios` workspace package with 10 realistic scenarios across Troubleshooting, Networking/DNS, Storage, Security/RBAC, SRE, Performance, and DR/Multi-Cluster (`content/scenarios/suites/*.json` compiled to `catalog.json`).
- Added `scripts/validate-scenarios.mjs` (`pnpm validate:scenarios`) and `apps/web/src/lib/data/scenario-validator.test.ts` (32/32 Vitest tests passing).


## [2026-12-01] — Stage 6 / Phase 6 / S6-P6-SP2
### Added
- Implemented 6 objective Kubernetes API assertion evaluators (`kubernetes_endpoints_nonempty`, `kubernetes_pods_ready`, `kubernetes_pvc_bound`, `kubernetes_rbac_can_i`, `kubernetes_object_exists`, `pod_http_probe`) in `apps/lab-agent/internal/kinddriver/assertions.go` and `POST /v1/sessions/{id}/assertions`.
- Added `ProvisionWithManifests` and `EvaluateAssertions` methods on `apps/backend/internal/modules/labs`.
- Built `apps/backend/internal/modules/scenarios` serving `GET /api/v1/scenarios`, `GET /api/v1/scenarios/{id}`, `POST /api/v1/scenarios/{id}/start`, `POST /api/v1/scenarios/{id}/grade`, and `GET /api/v1/scenarios/attempts` with deterministic setup/fault injection, `observed` vs `expected` assertion reports, gated post-mortem unlock, and strict `503` non-fallback error handling.
- Verified `go vet ./...`, `go test -race ./...`, and executable builds across both `apps/lab-agent` and `apps/backend`.


## [2026-12-01] — Stage 6 / Phase 6 / S6-P6-SP3
### Added
- Built typed Scenarios API client (`apps/web/src/lib/api/scenarios.ts` + `scenarios.test.ts`) and catalog accessors (`apps/web/src/lib/data/scenarios.ts`).
- Extended `SearchDocument` and Global Search (`apps/web/src/lib/search/index.ts`, `SearchModal.svelte`) with a `Scenarios` filter indexing all 10 realistic fault-injection scenarios.
- Built `/scenarios` domain/certification catalog and `/scenarios/[scenarioId]` Interactive Incident Console (symptoms, telemetry clues, progressive hints, live fault-injected session start, CodeMirror 6 fix manifest editor, `xterm.js` cluster terminal, server-side `observed` vs `expected` assertion matrix, unlocked post-mortem, and strict offline `503` diagnostics).
- Expanded Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA verification across `/scenarios` and `/scenarios/scn-dns-ndots-outage` (20/20 passing).


## [2026-12-01] — Stage 7 / Phase 7 / S7-P7-SP1
### Added
- Extended `@kea/contracts/src/types.ts` with `ArchitectureDesign`, `ArchNode`, `ArchEdge`, `ArchValidationReport`, `ReferenceBlueprint`, and `GuidedArchitectureProject`.
- Implemented `apps/backend/internal/modules/studio` with deterministic rule-based architecture validation (control-plane quorum/SPOF, Multi-AZ & PDB resilience, NetworkPolicy zero-trust, KMSv2 secret encryption, PSS restricted checks, orphan node detection, and CPU/RAM/monthly cost sizing), 4 enterprise blueprints (`saas-ha-multiaz`, `fintech-zero-trust-cks`, `gitops-platform-idp`, `edge-retail-k3s`), and `/api/v1/studio/*` REST endpoints (`go test -race ./...` passing, 90.5% coverage).


## [2026-12-01] — Stage 7 / Phase 7 / S7-P7-SP2
### Added
- Implemented deterministic client-side constraint validator, resource/monthly cost estimator, 4 reference enterprise blueprints, 2 guided architecture projects, and multi-document Kubernetes YAML generator (`exportKubernetesYaml`) in `apps/web/src/lib/studio/engine.ts` (+ Vitest suite `engine.test.ts`).
- Built Portfolio sync client (`apps/web/src/lib/api/studio.ts`) and custom `@xyflow/svelte` node card (`ArchNodeCard.svelte`).
- Built `/studio` Interactive Architecture Studio with node palette, keyboard-accessible inspector (replicas, AZs, PSS profile, PDB, flow links), live validation scorecard, YAML export view, and Accessible Topology Table toggle (`check:web` 0 warnings, 37/37 Vitest, `build:web` OK).


## [2026-12-01] — Stage 7 / Phase 7 / S7-P7-SP3
### Added
- Built `/portfolio` verifiable engineering portfolio view (`apps/web/src/routes/portfolio/+page.svelte`) aggregating Track `T0`–`T10` completion mastery, server-graded scenario attempts, saved Architecture Studio blueprints, and Markdown summary report generation.
- Extended Global Search (`apps/web/src/lib/search/index.ts`, `SearchModal.svelte`) with a `Studio` filter indexing all 4 reference blueprints and 2 guided architecture projects, and added `/studio` and `/portfolio` navigation links to `AppShell.svelte`.
- Expanded Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA test coverage across `/studio` and `/portfolio` (21/21 passing).


## [2026-12-01] — Stage 8 / Phase 8 / S8-P8-SP1
### Added
- Created `apps/backend/internal/modules/ai` (`redactor.go`, `mentor.go`, `redactor_test.go`, `mentor_test.go`).
- Implemented pre-LLM secret redaction scrubbing PEM private keys, kubeconfig credentials, JWT/Bearer tokens, cloud/API keys, and DSN passwords before any outbound prompt or audit log.
- Implemented provider-independent AI gateway supporting `deterministic_rules` (zero API key/GPU), local `ollama`, `openai_compat`, `gemini`, and `anthropic` with `externalAiAllowed` privacy enforcement, session token budget guardrails, metadata-only `/api/v1/ai/audit`, and DAG-driven `/api/v1/ai/recommendations` (`go test -race ./...` passing across all 11 backend packages).


## [2026-12-01] — Stage 8 / Phase 8 / S8-P8-SP2
### Added
- Built client AI mentor, pre-send secret redactor (`redactSecretsClient`), and DAG-driven adaptive readiness/gap engine (`computeAdaptivePlan`) in `apps/web/src/lib/ai/mentor.ts` (+ `mentor.test.ts`).
- Built contextual `MentorDrawer.svelte` accessible slide-over inside `AppShell.svelte` header and dedicated `/mentor` Adaptive Learning Path & Gap Analysis page supporting zero-GPU `deterministic_rules`, local Ollama, and opt-in external LLMs with live secret redaction telemetry.
- Fixed light-mode badge contrast (`>= 4.5:1`) caught by `@axe-core/playwright` and verified 22/22 Playwright E2E + WCAG 2.2 AA tests passing (`check:web` 0 warnings, 41/41 Vitest).


## [2026-12-01] — Stage 9 / Phase 9 / S9-P9-SP1
### Added
- Created `apps/backend/internal/modules/exams` (`exams.go`, `exams_test.go`) implementing all 5 CNCF certification blueprints (`KCNA`, `KCSA`, `CKAD`, `CKA`, `CKS`), domain weights, official passing thresholds, timed exam `/start` & `/submit` with strict expiry enforcement (`409 EXAM_EXPIRED`), and `/api/v1/portfolio/{userId}` aggregation (`go test -race ./...` passing across all 12 backend packages).


## [2026-12-01] — Stage 9 / Phase 9 / S9-P9-SP2
### Added
- Built client CNCF certification engine (`apps/web/src/lib/exams/engine.ts` + `engine.test.ts`) covering `KCNA`, `KCSA`, `CKAD`, `CKA`, and `CKS` official weights/thresholds, readiness calculation, countdown grading, and backend sync (`kea-api`).
- Built `/certifications` Readiness & Timed Practice Assessment workspace (`apps/web/src/routes/certifications/+page.svelte`), updated `/portfolio` to track passed exam attempts, indexed certifications in Global Search, and added `/certifications` nav link in `AppShell.svelte`.
- Expanded Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA verification across `/certifications` timed exams and `/portfolio` (23/23 passing; 44/44 Vitest; `check:web` 0 errors, 0 warnings).


## [2026-12-01] — Stage 10 / Phase 10 / S10-P10-SP1
### Added
- Scaffolded Tauri 2 desktop application (`apps/desktop/src-tauri`) configured with `dev.kea.academy` identifier, least-privilege capabilities, strict CSP, generated valid PNG/ICO icons, and pure-Rust IPC runtime probes (`platform_info`, `probe_local_endpoints`).
- Added cross-platform target builder `scripts/build-targets.mjs` and root scripts (`test:desktop`, `build:desktop`, `build:target`).
- Verified `cargo test` (3/3 passing), release `kea-desktop.exe` build, `dist/backend/kea-api.exe`, and `dist/lab-agent/kea-lab-agent.exe` on Windows 11 (`x86_64-pc-windows-gnullvm`).


## [2026-12-01] — Stage 10 / Phase 10 / S10-P10-SP2
### Added
- Created Android Gradle Kotlin project under `apps/mobile-android/` (`WebViewAssetLoader` local bundle hosting, strict same-origin `NavigationPolicy.kt` allowing HTTPS external intents and blocking `file://`/`javascript:`/`content://` schemes, plus `NavigationPolicyTest.kt`).
- Extended `scripts/build-targets.mjs` with `android-assets` target cleanly staging `@kea/web` static output into `apps/mobile-android/app/src/main/assets/` and wrapped `pnpm` invocations via `cmd.exe /c` on Windows.
- Implemented idempotent client Offline Sync Queue (`apps/web/src/lib/stores/offline-sync.ts`, `offline-sync.test.ts`), wired online/offline listeners and `syncPendingQueue()` into `learning.svelte.ts`, and surfaced a live accessible `sync-status-badge` in `AppShell.svelte`.
- Hardened theme toggle assertion in `apps/web/tests/e2e/academy.spec.ts` across OS light/dark defaults and verified 23/23 Playwright E2E + `@axe-core/playwright` WCAG 2.2 AA passes, 46/46 Vitest, 0 `svelte-check` errors/warnings, Go vet/test, and `cargo test` 3/3 passing.


## [2026-12-01] — Stage 11 / Phase 11 / S11-P11-SP1
### Added
- Created canonical build target registry `config/build-targets.json` covering all 7 deliverable targets (`web`, `backend`, `lab-agent`, `desktop-windows`, `desktop-linux`, `desktop-macos`, `android`) and updated `scripts/build-targets.mjs` to drive builds from it.
- Implemented deterministic SHA-256 checksum (`SHA256SUMS.txt`) and SPDX 2.3 JSON SBOM generator (`scripts/generate-release-manifest.mjs`) with Node test coverage (`scripts/release-manifest.test.mjs`, 3/3 passing).
- Added non-root multi-stage Containerfiles (`apps/backend/Containerfile`, `apps/lab-agent/Containerfile`, `apps/web/Containerfile`, `apps/web/nginx.conf`), `.env.example`, and `compose.yaml`.


## [2026-12-01] — Stage 11 / Phase 11 / S11-P11-SP2
### Added
- Created modular SHA-pinned GitHub Actions workflows (`.github/workflows/build-reusable.yml`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`) with least-privilege permissions, concurrency cancellation, `workflow_dispatch` `application` selection (`all` or any single target), native Win/Linux/macOS/Android jobs, per-app artifact uploads, SHA-256 checksums, SPDX 2.3 SBOMs, and GitHub build provenance attestations.
- Added automated CI & Containerfile policy validator (`scripts/validate-ci.mjs`, `pnpm validate:ci`) verifying 40-char SHA pinning, target registry alignment, non-root `USER`, and zero `continue-on-error: true`.
- Updated `docs/DEPLOYMENT_GUIDE.md` and `README.md` with accurate build/release documentation and passed all workspace checks and manifest generation suites.


## [2026-12-01] — Stage 12 / Phase 12 / S12-P12-SP1
### Added
- Installed `@vitest/coverage-v8` (`5.1.2`) enabling working `pnpm --filter @kea/web test:coverage` reporting across `@kea/web`.
- Expanded unit test suites (`apps/web/src/lib/exams/engine.test.ts`, `offline-sync.test.ts`, `ai/mentor.test.ts`), lifting Vitest line coverage across all core domain engines (`ai/mentor.ts` `96.66%`, `exams/engine.ts` `97.77%`, `graph/knowledge-graph.ts` `100%`, `search/index.ts` `98.03%`, `sim/engines.ts` `97.91%`, `studio/engine.ts` `95.74%`, `stores/offline-sync.ts` `100%`; `50/50` tests passing).
- Completed static security, secret/placeholder hygiene, and Kubernetes manifest deprecation audits (`0` findings across `11` tracks, `25` lessons, `10` scenarios, and Go/TS/Rust/Kotlin modules).


## [2026-12-01] — Stage 12 / Phase 12 / S12-P12-SP2
### Added
- Published [docs/PRODUCTION_READINESS_REPORT.md](docs/PRODUCTION_READINESS_REPORT.md) documenting verified coverage, security/lab-isolation guarantees, WCAG 2.2 AA compliance, and multi-target build verification.
- Completed final end-to-end regression (`validate:agents`, `validate:docs`, `validate:curriculum`, `validate:scenarios`, `validate:ci`, `test:scripts` 3/3, `check:web` 0 errors, `test:coverage` 50/50, Playwright E2E + axe-core 23/23, Go `-race -cover` 16/16 packages, `cargo test` 3/3, `build:target all`, and SHA-256 + SPDX SBOM manifest generation).
- Synchronized `README.md`, `ROADMAP.md`, `PROJECT_STATUS.md`, and `TODO.md` marking Stages 1–12 `COMPLETED`.


## [v0.1.0] — 2026-12-01 — Release Tag
### Release
- Enabled `v*` tag push trigger and automatic GitHub Release creation in `.github/workflows/release.yml` and published tag `v0.1.0`.
- Added `GH_REPO` environment binding in `release.yml` (`publish-assets`) so `gh release create/upload` works cleanly without checking out `.git`.
