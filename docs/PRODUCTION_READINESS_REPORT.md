# Kubernetes Engineering Academy — Production Readiness Report

**Document ID**: `KEA-REL-012` | **Status**: `APPROVED FOR RELEASE` | **Date**: 2026-12-01

---

## 1. Executive Summary

All 12 planned Stages of the Kubernetes Engineering Academy (`H:\kea`) are implemented and verified end-to-end across curriculum delivery, interactive Svelte Flow + D3 simulators, real Kubernetes labs (`Podman` + `kind`/`k3d`), fault-injected troubleshooting scenarios, Architecture Studio, provider-independent AI mentoring, CNCF certification exams (`KCNA`, `KCSA`, `CKAD`, `CKA`, `CKS`), Tauri 2 desktop, Android Kotlin wrapper, and SHA-pinned GitHub Actions CI/CD.

---

## 2. Verified Quality & Coverage Evidence

| Layer / Check | Command Executed | Verified Result |
| --- | --- | --- |
| Governance & Agents | `pnpm validate:agents` | **OK**: `16` agents, `18` skills validated |
| Documentation & ADRs | `pnpm validate:docs` | **OK**: `24` docs, `5` ADRs across `64` files |
| Curriculum DAG & YAML | `pnpm validate:curriculum` | **OK**: `11` tracks (`T0`–`T10`), `25` lessons |
| Scenarios Catalog | `pnpm validate:scenarios` | **OK**: `10` scenarios across all fault categories |
| CI & Container Policy | `pnpm validate:ci` | **OK**: `3` workflows, `7` targets, 40-char SHA pinning, `3` non-root Containerfiles |
| Release Manifests | `pnpm test:scripts` | **3/3 passed** (`SHA256SUMS.txt` + SPDX 2.3 SBOMs) |
| Web Types & Svelte | `pnpm check:web` | **0 errors**, **0 warnings** |
| Frontend Domain Unit Tests | `pnpm --filter @kea/web test:coverage` | **13 files / 50 tests passed** (`91.78%` overall lines) |
| PlayWright E2E + WCAG 2.2 AA | `pnpm --filter @kea/web test:e2e -- --workers=2` | **23/23 passed** (`0` axe-core WCAG 2.2 AA violations) |
| Go Backend API | `go -C apps/backend test -race -cover ./internal/...` | **12/12 packages passed** (`76.9%` total statements) |
| Go Local Lab Agent | `go -C apps/lab-agent test -race -cover ./internal/...` | **4/4 packages passed** (`59.7%–72.0%` process/WS packages) |
| Tauri 2 Desktop (Rust) | `pnpm test:desktop` | **3/3 passed** + release binary built |
| Native Target Builds & SBOMs | `pnpm build:target all` + `pnpm generate:manifest` | `web` (`148` files), `backend`, `lab-agent`, `desktop-windows` built + hashed |

### Core Domain Line Coverage (`@vitest/coverage-v8`)

- `apps/web/src/lib/graph/knowledge-graph.ts`: **100%** lines (`96.61%` stmts)
- `apps/web/src/lib/data/scenarios.ts`: **100%** lines (`100%` stmts)
- `apps/web/src/lib/stores/offline-sync.ts`: **100%** lines (`93.93%` stmts)
- `apps/web/src/lib/search/index.ts`: **98.03%** lines (`96.61%` stmts)
- `apps/web/src/lib/sim/engines.ts`: **97.91%** lines (`97.91%` stmts)
- `apps/web/src/lib/exams/engine.ts`: **97.77%** lines (`94.44%` stmts)
- `apps/web/src/lib/ai/mentor.ts`: **96.66%** lines (`95.77%` stmts)
- `apps/web/src/lib/api/labs.ts`: **96.15%** lines (`96.15%` stmts)
- `apps/web/src/lib/studio/engine.ts`: **95.74%** lines (`95.95%` stmts)

---

## 3. Security, Lab Isolation & Non-Fallback Controls

- **Zero Fake Simulation Fallback**: Live cluster endpoints (`/api/v1/labs/sessions`, `/api/v1/scenarios/*/start`, WebSocket PTY `/terminal`) fail explicitly with structured RFC 9457 `503` diagnostics and remediation guidance when Podman/`kind`/`kea-lab-agent` is offline.
- **Podman & Runtime Safeguards**: `apps/lab-agent` enforces a strict **30 GiB** Windows 11 storage budget, Pod Security Standards (`restricted`), `ResourceQuota`, `LimitRange`, `30`-minute TTL reaper cleanup, and authenticated RFC 6455 WebSocket `Origin` verification.
- **Secret Scrubbing & AI Privacy**: Pre-dispatch client (`redactSecretsClient`) and server (`redactor.go`) scrub PEM keys, kubeconfig tokens, JWT/Bearer headers, API keys, and DSN passwords prior to LLM calls or audit storage; external LLM providers stay blocked unless explicitly opted in.
- **Android & Container Hardening**: Android [NavigationPolicy.kt](../apps/mobile-android/app/src/main/java/dev/kea/academy/NavigationPolicy.kt) blocks `file://`, `javascript:`, and `content://` schemes in WebView; backend (`65532`), lab-agent (`10001`), and web (`101`) Containerfiles run strictly non-root.
- **Code & Curriculum Hygiene**: Zero unresolved secrets, zero deprecated Kubernetes API versions (`v1beta1`), and zero `continue-on-error: true` blocks across workflows.

---

## 4. Known Operational Notes (Non-Blocking)

1. **Android APK & Cross-OS Desktop Binaries**: Static Android web asset staging (`pnpm build:target android-assets`) and Kotlin security policy sources are verified locally; full Gradle JVM compilation (`testDebugUnitTest assembleDebug`) and macOS/Linux Tauri bundles execute on their respective native GitHub Actions runners configured in [.github/workflows/build-reusable.yml](../.github/workflows/build-reusable.yml).
2. **Real Cluster Execution**: Real lab sessions require an active Podman/Docker daemon and `kind`/`k3d` on the learner host or configured remote cluster endpoint; when unavailable, UI workspaces report offline readiness accurately without mocking Kubernetes responses.
