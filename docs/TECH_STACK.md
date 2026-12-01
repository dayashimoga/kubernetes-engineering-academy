# Technology Stack & Rationale

**Document ID**: `KEA-STACK-001` | **Version**: 1.0.0

---

## 1. Approved Stack Matrix

| Layer | Selected Technology | Justification | Alternatives Rejected |
| --- | --- | --- | --- |
| **Frontend Framework** | SvelteKit + Svelte 5 (Runes) + TypeScript | Minimal runtime overhead, fine-grained reactivity for 60 FPS visuals, fast bundle sizes (`LCP <= 2.5s`) | React/Next.js (heavier hydration & VDOM overhead) |
| **Styling & A11y** | Tailwind CSS v4 + Semantic CSS Tokens + Bits UI / Melt primitives | Accessible keyboard/ARIA behavior, deterministic light/dark theming, zero runtime CSS-in-JS | Heavy UI suites with opaque overrides |
| **Visualizations** | Svelte Flow (`@xyflow/svelte`) + D3 (`d3-scale`, `d3-hierarchy`, `d3-force`) + SVG/Canvas | Composable node/edge topology studio + custom mathematical packet/scheduler animations | Pure Canvas (harder accessibility) |
| **Code & Terminal** | Monaco Editor (YAML + K8s JSON schema) / CodeMirror 6 (light mobile) + `xterm.js` | Industry-standard YAML validation/autocomplete and real PTY ANSI terminal fidelity | Custom textarea editors |
| **Backend & Lab Agent** | Go 1.24+ (stdlib `net/http` / `chi`, `sqlc`/`pgx`, `client-go`) | Native single-binary cross-compilation (Win/Linux/macOS), official K8s `client-go` ecosystem, low RAM | Node/Python backends (heavier runtime, weaker K8s SDK) |
| **Primary Persistence** | PostgreSQL 17 | ACID reliability, JSONB for versioned DAG/studio topologies, full-text + indexed search backing | SQLite (insufficient for multi-user remote mode) |
| **Transient Coordination** | Redis 7 / Valkey | Lab lease locks, WebSocket event fan-out, rate limiting, ephemeral OTP/session tokens | In-memory maps (breaks horizontal scaling) |
| **Object Storage** | S3-compatible (MinIO dev / S3 prod) | Immutable exam artifacts, lab diagnostic bundles, portfolio exports | Local disk blobs |
| **Local K8s Labs** | Podman 6+ + `kind` 0.32+ (or `k3d`) + `kubectl` | Rootless/container-first on Windows 11, strict 30 GB disk budget manageable via Podman machine | Full Docker Desktop / heavy multi-VM Vagrant |
| **Desktop & Mobile** | Tauri 2 (Rust 1.99+) + Responsive PWA / Android TWA-Capacitor | Tiny native installers (~10–20 MB), safe IPC bridge to local `lab-agent`, shared SvelteKit UI | Electron (~150+ MB overhead) |
| **Testing & Quality** | Vitest, Testing Library, Go `testing` + `-race`, Playwright + `@axe-core/playwright`, Lighthouse CI | End-to-end verification across unit, API contract, real cluster, a11y, and Web Vitals | Manual QA |

---

## 2. Host Tooling Alignment (Verified on `H:\kea` Windows 11)

- **Ready now**: Node `v25.8.2`, `pnpm 12.23.0`, Rust `1.99.1`, Podman `6.1.4` (30 GiB machine), `kind 0.32.0`, `kubectl v1.37.1`.
- **Action needed before Stage 5 (Backend/Lab implementation)**: Install Go `1.24+` on Windows 11 (or build inside a container image; native Go recommended for fast local `go test -race`).
- **Podman Hyper-V note**: Running `podman machine` cleanly requires membership in Windows `Hyper-V Administrators` (or WSL2 backend), documented in `docs/DEVELOPER_GUIDE.md`.
