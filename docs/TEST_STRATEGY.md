# Test & Quality Verification Strategy

**Document ID**: `KEA-TEST-001` | **Coverage Target**: `>= 95%` Critical Domain Logic

---

## 1. Test Pyramid

| Layer | Tools | Scope | Gate Policy |
| --- | --- | --- | --- |
| **Static & Schema Validation** | TypeScript `tsc`, `svelte-check`, `go vet`, `golangci-lint`, `validate-agents.mjs`, `validate-docs.mjs`, `actionlint` | Types, curriculum DAG, agent/skill schemas, workflow YAML | Release-blocking (100% pass) |
| **Unit Tests** | Vitest + Go `testing -race` | Knowledge graph DAG, Architecture Studio SPOF/security validator, secret redactor, API error mapping, scenario rule parser | `>= 95%` coverage on critical domain packages |
| **Integration Tests** | Go `testing` + Ephemeral PostgreSQL/Redis + real `kind` cluster | API `/api/v1` endpoints, migrations, Podman/kind lifecycle & 30 GB preflight, real scenario grading | 100% pass (real `kind` suite in dedicated CI/local runner) |
| **End-to-End & Accessibility** | Playwright + `@axe-core/playwright` | Critical learner journeys (search, lesson modes, interactive visuals, workspace switching, offline PWA, light/dark, 5 viewports) | 100% pass; 0 critical/serious axe violations |
| **Performance & Security** | Lighthouse CI, Playwright Web Vitals, `gosec`, `npm audit` | `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`, search `< 300ms`, nav `< 150ms` | No unwaived budget or high/critical CVE regression |

---

## 2. Anti-Mocking Verification Rule

- Never stub away the subsystem under test in integration or E2E verification.
- Lab tests must explicitly verify **both** real cluster success and honest `503` failure reporting when Podman/kind is absent.
