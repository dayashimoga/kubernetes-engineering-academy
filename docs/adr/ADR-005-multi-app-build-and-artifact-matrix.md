# ADR-005: Target Registry & Independent Per-Application GitHub Actions Artifacts

- **Status**: Accepted
- **Date**: 2026-12-01
- **Context**: KEA spans multiple deployable applications (web, backend, lab-agent, Windows/Linux/macOS desktop, Android) that must be selectively or collectively buildable and individually downloadable.
- **Decision**: Define a canonical build target registry powering reusable GitHub Actions workflows with `workflow_dispatch` `application` selection (`all` or single target), native OS runners, SHA-256 checksums, SBOMs, and one standalone artifact per application.
- **Consequences**: Clean selective CI runs, zero nested-zip bloat, and verifiable standalone deliverables.
