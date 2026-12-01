---
name: documentation-governance
description: Maintains synchronized technical documentation, ADRs, strictly append-only TODO.md and CHANGELOG.md ledgers, and subphase traceability. Use across all stages for documentation and status hygiene.
---

# Documentation & Persistent Tracking Governance

## Workflow
1. Keep `TODO.md` and `CHANGELOG.md` **strictly append-only**—never edit, reorder, or delete prior entries.
2. Synchronize `PROJECT_STATUS.md` after every subphase with exact status (`NOT_STARTED / IN_PROGRESS / BLOCKED / IMPLEMENTED / VALIDATING / COMPLETED / DEFERRED`), changed files, and verified test evidence.
3. Record significant architectural or technology decisions as numbered ADRs under `docs/adr/ADR-NNN-<slug>.md`.
4. Verify all relative markdown links and ensure docs reflect actual implemented behavior rather than aspirational claims.
