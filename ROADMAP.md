# Kubernetes Engineering Academy — Master Roadmap

Organized strictly into **Stages → Phases → Subphases**. Execution advances one subphase at a time within an approved phase, with explicit user confirmation required before starting each new phase.

## Stage Overview

| Stage | Name | Primary Outcome | Target Phases |
| --- | --- | --- | --- |
| **Stage 1** | Discovery & Foundation | Environment audit, Antigravity multi-agent setup, governance, PRD, curriculum blueprint, architecture, ADRs | Phase 1 |
| **Stage 2** | Learning-First UX | Design system, responsive adaptive shell, dashboard, global search, lesson workspace, WCAG 2.2 AA & perf budgets | Phases 2–3 |
| **Stage 3** | Curriculum Engine | Versioned content schemas, knowledge graph, validation CLI, beginner-to-enterprise curriculum modules | Phases 4–5 |
| **Stage 4** | Visual Learning | Interactive visualization engine, cluster architecture, Pod/workload, scheduler, CNI/DNS, storage, RBAC, autoscaling, failure recovery | Phases 6–7 |
| **Stage 5** | Hands-On Practice | Go backend API, lab lifecycle controller, local Podman/kind integration (<=30 GB cap), Monaco/xterm workspace, cleanup & validation | Phases 8–9 |
| **Stage 6** | Scenarios | Scenario DSL, fault injection, troubleshooting/networking/storage/security/SRE/DR/multi-cluster challenges, automated grading | Phases 10–11 |
| **Stage 7** | Architecture Studio | Interactive architecture graph/model, constraint validator, reference architectures, guided/independent projects, portfolio | Phase 12 |
| **Stage 8** | AI Mentor | Provider-independent AI gateway, contextual explanations, adaptive recommendations, gap detection, cost/privacy controls | Phase 13 |
| **Stage 9** | Professional Readiness | KCNA/CKA/CKAD/CKS/KCSA mapping, timed practical exam engine, mastery scoring, portfolio & readiness report | Phase 14 |
| **Stage 10** | Cross-Platform | Tauri 2 desktop (Win/Linux/macOS), local lab agent, Android wrapper/PWA, offline sync, cross-platform testing | Phase 15 |
| **Stage 11** | CI/CD & Releases | Target registry, reusable GitHub Actions workflows, `workflow_dispatch` app selector, native runners, separate artifacts, SBOM | Phase 16 |
| **Stage 12** | Final Production Readiness | End-to-end regression, security audit, performance & a11y benchmarks, curriculum accuracy audit, onboarding & release sign-off | Phase 17 |

## Stage 1 → Phase 1 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S1-P1-SP1` | Environment & GitHub auth audit, local Git init, governance & persistent tracking bootstrap | Principal Orchestrator + Documentation & Releases | Small | 30 min |
| `S1-P1-SP2` | Antigravity multi-agent system: 16 specialist agents, 18 reusable skills, engineering contract rules | Principal Orchestrator | Small-Medium | 60 min |
| `S1-P1-SP3` | Product requirements (`PRD.md`, `REQUIREMENTS.md`), UX/Design System (`UX_AND_DESIGN_SYSTEM.md`), Curriculum & Coverage (`CURRICULUM.md`, `CURRICULUM_COVERAGE.md`) | Requirements/Product + UX/Design + Curriculum | Medium | 90 min |
| `S1-P1-SP4` | Architecture, Tech Stack, Data Model, API Spec, Security/Threat Model, Lab/Scenario/Test Specs, Guides & ADRs | Principal Architect + Security + Lab + Backend/Frontend | Medium | 120 min |

## Stage 2 → Phase 2 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S2-P2-SP1` | Apache-2.0 `LICENSE`, GitHub remote setup, `apps/web` SvelteKit + Svelte 5 + Tailwind v4 + Vitest/Playwright scaffold & design tokens | Docs/Releases + UX/Design + Frontend | Small-Medium | 60 min |
| `S2-P2-SP2` | Adaptive 5-breakpoint learning shell, contextual navigation, light/dark toggle, and learner dashboard | UX/Design + Frontend | Medium | 90 min |
| `S2-P2-SP3` | Global indexed search (`Ctrl/Cmd+K`, `< 300ms`) & flexible lesson workspace (Narrative, Diagram, Split, Lab-ready + Guided/Explore/Challenge modes) | Frontend + Curriculum | Medium | 90 min |
| `S2-P2-SP4` | Offline PWA Service Worker + IndexedDB sync, Playwright multi-viewport E2E, `@axe-core/playwright` WCAG 2.2 AA audit, & Web Vitals budgets | Perf/A11y + QA/Testing | Medium | 90 min |

## Stage 3 → Phase 3 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S3-P3-SP1` | Versioned curriculum schemas (`packages/contracts`), modular `content/curriculum/v1/` single source of truth, YAML & DAG validator CLI | Curriculum + Kubernetes + Backend/QA | Medium | 90 min |
| `S3-P3-SP2` | Interactive Prerequisite Knowledge Graph (`/graph`) with DAG inspection, cert path highlighting, and accessible table view | Visualization + Frontend + UX | Medium | 90 min |
| `S3-P3-SP3` | Expand Foundation & Core Kubernetes Curriculum (`T0`–`T5`) with interactive Knowledge Checks inside Lesson Workspace | Curriculum + Kubernetes + Frontend | Medium | 120 min |
| `S3-P3-SP4` | Expand Admin, Security, SRE, GitOps, Operators & Multi-Cluster Curriculum (`T6`–`T10`), technical accuracy audit & Playwright E2E | Curriculum + Kubernetes + Security + QA | Medium | 120 min |

## Stage 4 → Phase 4 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S4-P4-SP1` | Visualization framework (`@xyflow/svelte` + `d3`), deterministic simulation engines (`src/lib/sim/`), unit tests & `/visuals` hub | Visualization + Frontend | Medium | 90 min |
| `S4-P4-SP2` | Interactive Cluster Architecture, Pod/Probes Lifecycle, and `kube-scheduler` Filter & Score simulators | Visualization + Kubernetes | Medium | 120 min |
| `S4-P4-SP3` | Interactive CoreDNS/NetworkPolicy Tracer, CSI Storage, RBAC/PSS Evaluator, and HPA/Rollout Failure Recovery simulators | Visualization + Kubernetes + Security | Medium | 120 min |
| `S4-P4-SP4` | Integrate simulators with Lesson Workspace & Global Search, verify bundle splitting, 60 FPS, WCAG 2.2 AA & Playwright E2E | Perf/A11y + QA | Medium | 90 min |

## Stage 5 → Phase 5 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S5-P5-SP1` | Go toolchain setup, `apps/backend` modular monolith (`/healthz`, `/readyz`, `/api/v1/capabilities`, RFC 9457, SQL migrations, unit tests) | Backend Engineer | Medium | 120 min |
| `S5-P5-SP2` | `apps/lab-agent` Go daemon: Podman/kind driver, Windows 11 <=30 GB storage gate, PSS/RBAC scoping, TTL reaper & PTY WebSocket | Lab Infra + Security | Large | 180 min |
| `S5-P5-SP3` | Remote isolated cluster driver interface + Backend `/api/v1/labs/sessions` orchestration & real/unavailability integration tests | Backend + Lab Infra | Medium | 120 min |
| `S5-P5-SP4` | Frontend Lab Workspace upgrade (lazy-loaded CodeMirror 6 YAML editor + `xterm.js` PTY + honest `503` runtime diagnostics) & E2E | Frontend + QA | Medium | 120 min |

## Stage 6 → Phase 6 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S6-P6-SP1` | Scenario DSL schema (`@kea/contracts`), 10 real-world scenario suites (`content/scenarios/`), compiled catalog & validator CLI | Scenarios + Kubernetes + QA | Medium | 90 min |
| `S6-P6-SP2` | Backend `scenarios` module: deterministic fault injection lifecycle, server-side cluster-state grader (`observed` vs `expected`), attempt history & Go tests | Backend + Lab Infra + Scenarios | Medium | 120 min |
| `S6-P6-SP3` | Frontend `/scenarios` catalog, interactive `/scenarios/[scenarioId]` Incident Console, Global Search indexing & Playwright WCAG 2.2 AA E2E | Frontend + Scenarios + QA | Medium | 90 min |

## Stage 7 → Phase 7 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S7-P7-SP1` | Architecture Studio contracts (`@kea/contracts`), Go `studio` module (constraint checker, 4 enterprise blueprints, 3 guided projects, `/api/v1/studio/*`) & Go tests | Architecture + Backend + Security | Medium | 90 min |
| `S7-P7-SP2` | Deterministic TS constraint & YAML export engine (`src/lib/studio/`), interactive `@xyflow/svelte` Architecture Studio (`/studio`) & accessible graph view | Architecture + Visualization + Frontend | Large | 120 min |
| `S7-P7-SP3` | Learner `/portfolio` view (mastery, scenarios, saved architectures, export), Global Search indexing & Playwright WCAG 2.2 AA E2E | Frontend + QA + Perf/A11y | Medium | 90 min |

## Stage 8 → Phase 8 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S8-P8-SP1` | Provider-independent Go AI gateway (`deterministic_rules`, `ollama`, `openai_compat`, `gemini`, `anthropic`), secret redactor, adaptive gap recommendations, cost/privacy guardrails & tests | AI Learning + Backend + Security | Medium | 120 min |
| `S8-P8-SP2` | Frontend Adaptive Learning Path & Gap view (`/mentor`), contextual `MentorDrawer`, client redactor, Global Search & Playwright WCAG 2.2 AA E2E | AI Learning + Frontend + QA | Medium | 90 min |

## Stage 9 → Phase 9 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S9-P9-SP1` | Backend `exams` module (`KCNA`/`KCSA`/`CKAD`/`CKA`/`CKS` blueprints, timed `/start` & `/submit`, `/api/v1/portfolio/{userId}`) & Go `-race` tests | Backend + Curriculum + QA | Medium | 120 min |
| `S9-P9-SP2` | Frontend `/certifications` timed exam & readiness workspace, `/portfolio` exam integration, Global Search & Playwright WCAG 2.2 AA E2E | Frontend + Perf/A11y + QA | Medium | 90 min |

## Stage 10 → Phase 10 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S10-P10-SP1` | Tauri 2 Desktop App (`apps/desktop`), Rust IPC runtime probes & cross-platform Go target builds (`web`, `backend`, `lab-agent`, `desktop`) | Frontend + Backend + Docs/Releases | Medium | 120 min |
| `S10-P10-SP2` | Android Gradle Kotlin shell (`apps/mobile-android`), client idempotent Offline Sync Queue (`offline-sync.ts`) & cross-platform E2E tests | Frontend + Security + QA | Medium | 90 min |

## Stage 11 → Phase 11 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S11-P11-SP1` | Single source-of-truth build target registry, SHA-256 checksum & SPDX SBOM generator, multi-stage Containerfiles, `compose.yaml` & registry validator | Documentation/Releases + Backend + Lab Infra | Medium | 90 min |
| `S11-P11-SP2` | Modular SHA-pinned GitHub Actions CI & Release workflows (`workflow_dispatch` app selector, native Win/Linux/macOS/Android jobs, separate artifacts) & release guide | Documentation/Releases + Security + QA | Medium | 120 min |

## Stage 12 → Phase 12 Breakdown (`COMPLETED`)

| Subphase ID | Objective | Assigned Agent(s) | Complexity | Max Budget |
| --- | --- | --- | --- | --- |
| `S12-P12-SP1` | Full-stack Go (`-race -cover`) & Vitest coverage audit, security/isolation & secret-hygiene sweep, and Kubernetes manifest accuracy check | Security + Kubernetes + QA Testing | Medium | 90 min |
| `S12-P12-SP2` | Full E2E Playwright WCAG 2.2 AA & Core Web Vitals regression, production readiness report, doc sync & final release sign-off | Perf/A11y + QA + Principal Orchestrator | Medium | 90 min |
