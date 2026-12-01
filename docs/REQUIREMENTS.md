# Functional & Non-Functional Requirements Specification

**Document ID**: `KEA-REQ-001` | **Version**: 1.0.0

---

## 1. Functional Requirements

| ID | Category | Requirement | Verification Method | Target Stage |
| --- | --- | --- | --- | --- |
| `REQ-UX-001` | Learning UX | Adaptive layouts for mobile (`<640px`), tablet (`640–1023px`), laptop (`1024–1439px`), desktop (`1440–1919px`), ultrawide (`>=1920px`) without horizontal overflow or shrunk desktop cloning. | Playwright multi-viewport visual & layout assertions | Stage 2 |
| `REQ-UX-002` | Learning UX | Light and dark themes with persisted user preference, system-theme respect, and zero FOUC on initial load. | Unit + Playwright theme persistence test | Stage 2 |
| `REQ-UX-003` | Workspace | Flexible lesson layouts: Narrative, Diagram Focus, Split-Screen (Concept + Visual), and Lab Workspace (Instructions + YAML Editor + Terminal). | Playwright workspace mode switching E2E | Stage 2, 5 |
| `REQ-UX-004` | Search | Global indexed search (`Ctrl/Cmd+K`) across lessons, concepts, `kubectl` commands, YAML snippets, diagrams, labs, and scenarios in `< 300ms`. | Unit benchmark + Playwright search E2E | Stage 2 |
| `REQ-UX-005` | Modes | Per-lesson and global switching across **Guided**, **Explore**, and **Challenge** learning modes. | Unit + Playwright E2E | Stage 2, 3 |
| `REQ-CUR-001` | Curriculum | Versioned JSON/YAML curriculum schema with prerequisite DAG validation (cycle detection, broken reference check). | Schema & DAG validator CLI + unit tests | Stage 3 |
| `REQ-CUR-002` | Curriculum | Complete beginner-to-professional tracks (Linux, Networking, Containers, K8s Fundamentals, Workloads, Networking/DNS, Storage, Admin, Security, Observability/SRE, GitOps/Helm/Kustomize, Operators/Platform, Cloud/Multi-Cluster/Edge, Internals). | Curriculum coverage audit + official ref checks | Stage 3 |
| `REQ-VIS-001` | Visuals | Interactive step-through visualizations (Svelte Flow + D3) for architecture, Pod lifecycle, workloads, scheduling, networking/DNS, storage, RBAC, scaling, rollouts, and failure recovery. | Unit state-machine tests + Playwright SVG/DOM tests | Stage 4 |
| `REQ-VIS-002` | Visuals | Every simulation is explicitly labeled *"Interactive Simulation"* and never misrepresented as live cluster output. | Accessibility & UI assertion tests | Stage 4 |
| `REQ-LAB-001` | Real Labs | Real local (`kind`/`k3d` over Podman) and isolated remote disposable Kubernetes cluster lifecycle (provision, kubeconfig scoping, exec/logs/apply, TTL teardown). | Go integration tests against real `kind` cluster | Stage 5 |
| `REQ-LAB-002` | Real Labs | Zero silent simulation fallback: if container runtime or cluster fails, surface structured diagnostic error and remediation steps. | Faulted-runtime integration + E2E tests | Stage 5 |
| `REQ-LAB-003` | Host Cap | Enforce Windows 11 **30 GB maximum Podman storage** cap via preflight disk check, shared base images, and idle cluster/image pruning. | Unit + integration quota enforcement tests | Stage 5 |
| `REQ-LAB-004` | Isolation | Untrusted workloads must never rely solely on Kubernetes Namespaces; isolate via ephemeral VM/cluster boundaries, PSS `restricted`, NetworkPolicies, and non-root scoped tokens. | Security audit + negative escape/RBAC tests | Stage 5, 12 |
| `REQ-SCN-001` | Scenarios | Fault-injected scenarios across troubleshooting, networking, storage, security, SRE, performance, DR, and multi-cluster with deterministic cluster-state grading. | Scenario integration test suite | Stage 6 |
| `REQ-ARC-001` | Studio | Interactive Architecture Studio supporting component placement, edge wiring, SPOF/security/capacity rule validation, reference blueprints, and portfolio export. | Validator unit tests + Playwright E2E | Stage 7 |
| `REQ-AI-001` | AI Mentor | Provider-independent AI gateway (Ollama, OpenAI-compatible, Gemini/Anthropic, plus deterministic non-LLM fallback) with secret redaction and cost guardrails. | Gateway unit/contract tests + redaction tests | Stage 8 |
| `REQ-PRO-001` | Mastery | KCNA, CKA, CKAD, CKS, KCSA domain mapping, timed practical exam engine, skill mastery graph, and verifiable portfolio export. | Exam engine integration + E2E tests | Stage 9 |
| `REQ-XPL-001` | Platforms | Offline-capable PWA, Tauri 2 desktop (Windows/Linux/macOS), local lab agent, and Android app wrapper with session continuity. | Multi-platform build & smoke verification | Stage 10 |
| `REQ-CICD-001` | CI/CD | GitHub Actions supporting push/PR/release + manual `workflow_dispatch` app selector (`all` or single app), separate downloadable artifacts per app, checksums, and SBOMs. | Actionlint + workflow dispatch matrix validation | Stage 11 |

---

## 2. Non-Functional Requirements & Measurable Budgets

| ID | Metric / Standard | Target | Measurement Method |
| --- | --- | --- | --- |
| `NFR-PERF-001` | Useful initial content render | `< 2.0s` | Lighthouse / Playwright trace on baseline profile |
| `NFR-PERF-002` | Local route navigation | `< 150ms` | Playwright performance marks |
| `NFR-PERF-003` | Interactive UI feedback | `< 100ms` | Playwright INP / event timing |
| `NFR-PERF-004` | Global indexed search latency | `< 300ms` | Search benchmark across full curriculum corpus |
| `NFR-PERF-005` | Core Web Vitals | `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1` | Lighthouse CI & Playwright Web Vitals |
| `NFR-PERF-006` | Animation frame rate | `60 FPS` target during diagram pan/zoom/step | Chrome DevTools / FPS telemetry test |
| `NFR-A11Y-001` | Accessibility | **WCAG 2.2 Level AA**, zero axe-core critical/serious violations | `@axe-core/playwright` + keyboard-only E2E |
| `NFR-SEC-001` | Security | Zero unresolved Critical/High vulnerabilities; no committed secrets; RFC 9457 error hygiene | `gosec`, `npm audit`, trivy/grype, secret scan |
| `NFR-QUAL-001` | Test Coverage | `>= 95%` meaningful coverage on critical domain logic; 100% release-blocking pass rate | `vitest --coverage`, `go test -cover`, Playwright |
| `NFR-OFF-001` | Offline Support | Curriculum, diagrams, search index, and saved progress usable offline via PWA Service Worker + IndexedDB | Playwright offline mode E2E |
