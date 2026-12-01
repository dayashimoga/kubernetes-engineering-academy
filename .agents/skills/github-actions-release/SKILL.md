---
name: github-actions-release
description: Builds modular GitHub Actions workflows with pinned action SHAs, least-privilege permissions, workflow_dispatch app selectors, native runners, checksums, SBOMs, and separate downloadable artifacts per app. Use for CI/CD and release engineering.
---

# GitHub Actions & Release Automation

## Workflow
1. Maintain a single source-of-truth target registry listing every actually buildable application (`web`, `backend`, `desktop-windows`, `desktop-linux`, `desktop-macos`, `lab-agent`, `android`)—never advertise nonexistent targets.
2. Support `push`, `pull_request`, `release`, and manual `workflow_dispatch` with an `application` selector (`all` or any individual target).
3. Pin third-party actions to full commit SHAs, declare minimal `permissions`, configure `concurrency` cancellation, and upload **each application as a separate, independently downloadable artifact** with SHA-256 checksums and SBOM/provenance where supported.
4. Fail loudly on broken builds, missing artifacts, or failed tests; never bury errors behind `continue-on-error: true`.
