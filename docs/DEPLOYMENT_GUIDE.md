# Deployment Guide

**Document ID**: `KEA-OPS-001` | **Version**: 1.0.0

> **Note**: Concrete containerfiles, Helm charts, and Compose manifests are implemented alongside the applications in Stages 2, 5, and 11. This guide establishes the target deployment topology and constraints.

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
