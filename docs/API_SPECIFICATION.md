# API Specification (Contract Overview)

**Document ID**: `KEA-API-001` | **Base Path**: `/api/v1` | **Error Format**: RFC 9457 (`application/problem+json`)

---

## 1. Endpoint Groups

### Health & Metadata
- `GET /healthz` — Liveness probe (`200 OK`).
- `GET /readyz` — Readiness probe verifying PostgreSQL & Redis connectivity (`200` / `503`).
- `GET /api/v1/capabilities` — Reports enabled lab runtimes (`local_kind`, `remote`), AI providers, and curriculum version.

### Curriculum & Search
- `GET /api/v1/curriculum/tracks` — List tracks with prerequisite DAG metadata.
- `GET /api/v1/curriculum/lessons/{id}` — Retrieve full versioned lesson payload (`guided`, `explore`, `challenge`, `visualizations`, `officialRefs`).
- `GET /api/v1/search?q=...&type=...` — Indexed search across lessons, concepts, commands, YAML snippets, diagrams, labs, and scenarios (`< 300ms`).

### Progress, Mastery & Portfolio
- `GET /api/v1/progress` — Learner progress summary & mastery graph.
- `POST /api/v1/progress/events` — Idempotent progress sync (`client_event_id`).
- `GET /api/v1/portfolio/{userId}` — Signed verifiable portfolio summary (passed labs, scenarios, architecture blueprints).

### Labs & Scenarios (Real Execution Only)
- `POST /api/v1/labs/sessions` — Provision real ephemeral lab (`runtime`: `local_kind` | `remote`). Returns `503` with structured diagnostics if runtime unavailable—**never mocks**.
- `GET /api/v1/labs/sessions/{id}` — Inspect cluster readiness, TTL remaining, and Podman storage usage.
- `POST /api/v1/labs/sessions/{id}/apply` — Validate and apply learner YAML manifest to scoped cluster namespace/context.
- `POST /api/v1/labs/sessions/{id}/verify` — Run objective cluster-state grader checks (`pods`, `services`, `rbac`, `http`).
- `DELETE /api/v1/labs/sessions/{id}` — Immediate teardown & Podman/cluster cleanup.
- `WS /api/v1/labs/sessions/{id}/terminal` — Authenticated PTY WebSocket (`xterm.js`) scoped strictly to the session's ephemeral context.

### Architecture Studio
- `POST /api/v1/studio/validate` — Run deterministic topology validation (SPOF, NetworkPolicy, PSS, resource sizing).
- `GET/POST /api/v1/studio/designs` — Persist and export Architecture Studio blueprints.

### AI Mentor Gateway
- `POST /api/v1/ai/mentor` — Contextual explanation/hint request; runs secret redaction before dispatching to configured provider (`ollama`, `openai_compat`, `gemini`, `anthropic`, or `deterministic_rules`).
