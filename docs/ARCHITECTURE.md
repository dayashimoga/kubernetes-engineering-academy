# System Architecture — Kubernetes Engineering Academy

**Document ID**: `KEA-ARCH-001` | **Version**: 1.0.0

---

## 1. Architectural Style: API-First Modular Monolith + Isolated Lab Execution Plane

KEA separates **Core Learning & Control Plane** from **Lab Execution Plane**:

1. **Web / Desktop / Mobile Clients**:
   - **Web / PWA (`apps/web`)**: SvelteKit + Svelte 5 + TypeScript + Tailwind CSS, offline-ready Service Worker + IndexedDB cache for curriculum, visualizations, and progress sync.
   - **Desktop (`apps/desktop`)**: Tauri 2 shell wrapping the built web client and connecting securely over loopback mTLS/token to the local `lab-agent`.
   - **Android (`apps/android`)**: Capacitor/TWA/native-shell wrapper around the responsive offline-capable PWA (defined in Stage 10).
2. **Backend Modular Monolith (`apps/backend`, Go)**:
   - Internal domain modules with strict package boundaries:
     - `curriculum`: Versioned lesson/knowledge-graph registry & search indexer.
     - `progress`: Learner mastery, streaks, exam attempts, and portfolio exports.
     - `labs`: Session orchestration, state machine, TTL reaper, quota gate, and remote/local driver dispatch.
     - `scenarios`: Fault injection specs & deterministic Kubernetes API state graders.
     - `studio`: Architecture topology graph persistence & rule/SPOF/security validator.
     - `ai`: Provider-independent AI mentor gateway, PII/secret redactor, and deterministic rule fallback.
   - Persistence: **PostgreSQL** (primary relational/JSONB store), **Redis** (ephemeral lab locks, rate limiting, WS pub/sub), **S3-compatible storage** (MinIO locally / S3 in cloud for portfolio bundles, logs, and exam evidence).
3. **Lab Execution Plane (`apps/lab-agent` + Remote Provisioner)**:
   - **Local Lab Agent (Go)**: Lightweight daemon/CLI running on the learner's host (Windows 11 / Linux / macOS) managing Podman + `kind`/`k3d` clusters under a hard **30 GB storage budget**, streaming PTY (`xterm.js` over WebSocket) and Kubernetes API queries strictly via scoped ephemeral kubeconfigs.
   - **Remote Isolated Provisioner**: Provisions per-session disposable clusters/microVMs for heavy, multi-node, or untrusted security scenarios.

---

## 2. High-Level Component Diagram

```text
+-------------------------------------------------------------------+
| Clients: Web/PWA (SvelteKit 5) | Desktop (Tauri 2) | Android PWA  |
+-------------------+---------------------------+-------------------+
                    | HTTPS / REST (/api/v1)    | WSS (Terminal/Events)
                    v                           v
+-------------------------------------------------------------------+
| Go Backend Modular Monolith (apps/backend)                        |
| [curriculum] [progress] [labs] [scenarios] [studio] [ai-gateway]  |
+----------+------------------+------------------+------------------+
           |                  |                  |
           v                  v                  v
     PostgreSQL             Redis          S3 / MinIO
           |
           +---> Local Lab Agent (loopback/authenticated) ---> Podman + kind (<=30GB)
           +---> Remote Cluster Provisioner -----------------> Isolated MicroVM / Cluster
```

---

## 3. Monorepo Directory Layout (Target Structure)

```text
kea/
├── apps/
│   ├── web/            # SvelteKit + Svelte 5 + Tailwind + Svelte Flow + Monaco + xterm.js
│   ├── backend/        # Go API-first modular monolith + OpenAPI + migrations
│   ├── lab-agent/      # Go local lab agent (Podman/kind/kubectl PTY & quota guard)
│   ├── desktop/        # Tauri 2 desktop wrapper (Windows/Linux/macOS)
│   └── android/        # Android build target (Stage 10)
├── content/            # Versioned curriculum tracks, lessons, diagrams, scenarios, blueprints
├── packages/           # Shared schemas/contracts (OpenAPI, JSON Schemas, TS types)
├── deploy/             # Compose / Helm / Podman dev stack definitions
├── docs/               # Technical specs & ADRs
└── scripts/            # Validation, build target registry & CI helpers
```

---

## 4. Non-Negotiable Architectural Invariants

1. **Simulation vs. Real Execution**: Every client visualization runs deterministic state machines explicitly badged *Interactive Simulation*. Real lab sessions never fall back to mocks on runtime errors.
2. **Isolation First**: Namespace isolation alone is rejected for untrusted scenarios.
3. **Clean Contract Versioning**: All client-server contracts live in `packages/contracts` (OpenAPI 3.1 + JSON Schema) and serve under `/api/v1`.
