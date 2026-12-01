---
name: go-backend
description: Enforces idiomatic modular Go architecture, context propagation, versioned REST/WebSocket APIs, PostgreSQL migrations, Redis coordination, S3 storage, and Go unit/integration testing. Use for all backend and lab-agent development.
---

# Go Backend Engineering

## Workflow
1. Structure services as a clean API-first modular monolith (`cmd/`, `internal/platform/`, `internal/modules/<domain>/`) with explicit interface boundaries.
2. Always propagate `context.Context` with timeouts; wrap errors with `%w` and return structured RFC 9457 Problem Details (`application/problem+json`) on HTTP APIs.
3. Version every API under `/api/v1/...` with strict request schema validation and parameterized SQL queries (never string-concatenated SQL).
4. Run `go test -race ./...` and `go vet ./...` on every backend change.
