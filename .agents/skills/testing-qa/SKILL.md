---
name: testing-qa
description: Enforces >=95% meaningful coverage on critical domain logic, unit/integration/contract tests, Playwright E2E critical-path verification, and anti-mocking quality gates. Use for test authoring and verification.
---

# QA & Verification Standards

## Workflow
1. Write unit tests for pure domain logic (knowledge graph, scenario grader, architecture validator, API schemas), integration tests for Go API + DB/Redis/lab drivers, and Playwright E2E tests for critical learner flows.
2. Never mark tests as passing with skipped assertions, mocked-out core logic under test, or relaxed thresholds.
3. Verify both happy-path and error/offline/disconnected-lab paths in E2E suites.
4. Record exact commands run, pass/fail counts, and coverage numbers in `PROJECT_STATUS.md` and `TODO.md`.
