# Data Model & Persistence Specification

**Document ID**: `KEA-DATA-001` | **Version**: 1.0.0

---

## 1. Core Relational Schema (PostgreSQL)

All tables use UUIDv7 primary keys, explicit `created_at` / `updated_at` UTC timestamps, and forward-only SQL migrations.

| Table | Purpose | Key Columns |
| --- | --- | --- |
| `users` | Learner identity & preferences | `id`, `email`, `display_name`, `role`, `theme_pref`, `learning_mode_pref` |
| `curriculum_versions` | Published immutable curriculum snapshots | `id`, `semver`, `k8s_version`, `manifest_sha256`, `published_at` |
| `lesson_progress` | Per-user lesson completion & mode history | `user_id`, `lesson_id`, `curriculum_version`, `mode`, `status`, `score`, `completed_at` |
| `skill_mastery` | Computed mastery per topic & cert domain | `user_id`, `topic_id`, `mastery_score`, `verified_labs_count`, `last_verified_at` |
| `lab_sessions` | Ephemeral local/remote lab lifecycle | `id`, `user_id`, `lab_id`, `runtime_kind` (`local_kind`/`remote`), `cluster_name`, `status`, `expires_at`, `storage_bytes` |
| `scenario_attempts` | Graded scenario runs & diagnostics | `id`, `user_id`, `scenario_id`, `lab_session_id`, `passed`, `checks_json`, `duration_sec` |
| `architecture_designs` | Saved Architecture Studio graphs & reviews | `id`, `user_id`, `title`, `graph_json`, `validation_report_json`, `is_portfolio_public` |
| `exam_attempts` | Timed KCNA/CKA/CKAD/CKS/KCSA practical exams | `id`, `user_id`, `cert_code`, `started_at`, `ends_at`, `score`, `passed`, `evidence_s3_key` |
| `ai_audit_logs` | Metadata-only AI usage/cost telemetry (redacted) | `id`, `user_id`, `provider`, `model`, `prompt_tokens`, `completion_tokens`, `redacted_count` |

---

## 2. Client Offline Storage (IndexedDB)

When offline (PWA / Desktop), the client caches:
- Active `curriculum_bundle` (tracks, lessons, SVG diagram configs, search index).
- `pending_progress_queue` (optimistic lesson completion & local notes synced idempotently via `client_event_id` when back online).
- **Never stored in IndexedDB/localStorage**: kubeconfigs, bearer tokens, API keys, or cluster secrets.
