# Developer Guide

**Document ID**: `KEA-DEV-001` | **Version**: 1.0.0

---

## 1. Local Environment Setup (Windows 11 / Linux / macOS)

### Verified Baseline Tools
- **Node.js 25+** & **pnpm 12+** (Frontend, Playwright, validation scripts)
- **Go 1.24+** (Backend API & Lab Agent — install via `winget install GoLang.Go` on Windows 11 before Stage 5)
- **Podman 6+** + **kind 0.32+** + **kubectl 1.37+** (Local real Kubernetes labs)
- **Rust 1.99+** (Tauri 2 desktop builds in Stage 10+)

### Windows 11 Podman 30 GB Storage Hygiene
- Keep `podman-machine-default` disk cap at `30 GiB`.
- Note: Hyper-V Podman management requires membership in Windows `Hyper-V Administrators` (or WSL2 Podman provider).
- Inspect storage usage anytime with `podman system df` and prune dangling lab layers with `podman system prune -f`.

## 2. Repository Validation Scripts (Stage 1)

```powershell
# Validate Antigravity agents, skills, and root AGENTS.md contract
node scripts/validate-agents.mjs

# Validate required documentation & internal markdown links
node scripts/validate-docs.mjs
```

## 3. Subphase Workflow

1. Check `PROJECT_STATUS.md` and `TODO.md` for the active subphase.
2. Read relevant `.agents/skills/*/SKILL.md` and `AGENTS.md`.
3. Implement strictly within approved subphase scope, run tests, append `TODO.md` and `CHANGELOG.md`, update `PROJECT_STATUS.md`, and commit cleanly.
