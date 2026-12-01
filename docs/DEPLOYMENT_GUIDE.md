# Deployment Guide

**Document ID**: `KEA-OPS-001` | **Version**: 1.0.0

> **Implementation**: Non-root multi-stage Containerfiles, `compose.yaml`, canonical `config/build-targets.json`, release checksum/SPDX SBOM scripts, and pinned GitHub Actions workflows are active across Stages 2, 5, 10, and 11.

---

## 1. Deployment Modes

1. **Local Developer / Solo Learner Mode (Windows 11 / Linux / macOS)**:
   - Runs SvelteKit static/SSR web app (or Tauri 2 desktop), Go backend, PostgreSQL, Redis, MinIO, and local `lab-agent` talking to Podman + `kind`.
   - Enforces **<= 30 GB total Podman disk usage** via automated cleanup and preflight checks.
2. **Self-Hosted Team / University Mode**:
   - Web frontend + Go backend deployed on Kubernetes or containers behind TLS reverse proxy.
   - PostgreSQL + Redis + S3-compatible storage + **Remote Isolated Lab Provisioner** (per-session microVM/ephemeral clusters).
3. **Offline PWA / Desktop Mode**:
   - Web client precaches curriculum, diagrams, and search index in Service Worker + IndexedDB.
   - Visual learning and Guided/Explore curriculum remain fully functional offline; real remote labs show clear offline state.

---

## 2. Container & Compose Stack

- Multi-stage non-root images:
  - [Backend Containerfile](../apps/backend/Containerfile) (`distroless/static-debian12:nonroot`, `USER 65532:65532`, port `8080`)
  - [Lab Agent Containerfile](../apps/lab-agent/Containerfile) (`alpine:3.21`, `USER 10001:10001`, port `8090`)
  - [Web Academy Containerfile](../apps/web/Containerfile) (`nginxinc/nginx-unprivileged:1.27-alpine`, `USER 101:101`, port `8080`)
- Self-hosted stack: [compose.yaml](../compose.yaml) paired with [.env.example](../.env.example) (`postgres:17-alpine`, `redis:7-alpine`, `backend`, `web`). Copy `.env.example` to `.env` and set `KEA_DB_PASSWORD` before running `podman compose up --build` or `docker compose up --build`.

---

## 3. Multi-Target Release Artifacts & CI/CD (ADR-005)

- **Canonical Target Registry**: [build-targets.json](../config/build-targets.json) defines every buildable deliverable (`web`, `backend`, `lab-agent`, `desktop-windows`, `desktop-linux`, `desktop-macos`, `android`).
- **GitHub Actions Workflows** (all third-party actions pinned to 40-char commit SHAs with minimal `permissions` and `workflow_dispatch` `application` selection):
  - [ci.yml](../.github/workflows/ci.yml) — Pull request, `main` push, and manual per-app builds + tests.
  - [release.yml](../.github/workflows/release.yml) — Attested standalone artifacts per app (`kea-web`, `kea-backend`, `kea-lab-agent`, `kea-desktop-windows`, `kea-desktop-linux`, `kea-desktop-macos`, `kea-android`), `SHA256SUMS.txt`, SPDX 2.3 SBOMs (`*.spdx.json`), and GitHub Release asset uploads.
  - [validate-ci.mjs](../scripts/validate-ci.mjs) (`pnpm validate:ci`) — Fails loudly on unpinned SHAs, `continue-on-error: true`, missing permissions, missing artifacts, or root container users.
