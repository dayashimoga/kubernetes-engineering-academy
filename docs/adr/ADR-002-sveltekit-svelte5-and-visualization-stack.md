# ADR-002: SvelteKit + Svelte 5 + Svelte Flow + D3 Frontend Stack

- **Status**: Accepted
- **Date**: 2026-12-01
- **Context**: KEA requires <2s useful initial render, <150ms local navigation, 60 FPS interactive visualizations, WCAG 2.2 AA accessibility, and offline PWA + Tauri 2 desktop compatibility.
- **Decision**: Standardize on SvelteKit with Svelte 5 runes, TypeScript strict mode, Tailwind CSS v4 tokens, Svelte Flow + D3 for interactive topology/animations, and lazy-loaded Monaco/CodeMirror + `xterm.js`.
- **Consequences**: Minimal client JS runtime overhead, deterministic fine-grained state updates, and one shared UI codebase across Web/PWA, Tauri Desktop, and Android.
