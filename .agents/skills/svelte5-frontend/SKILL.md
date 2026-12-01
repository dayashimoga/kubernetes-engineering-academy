---
name: svelte5-frontend
description: Guides SvelteKit + Svelte 5 (runes), TypeScript strict mode, Tailwind CSS design tokens, accessible components, code splitting, and offline PWA patterns. Use for all frontend UI work.
---

# Svelte 5 & SvelteKit Engineering

## Workflow
1. Use Svelte 5 runes (`$state`, `$derived`, `$effect`, `$props`) cleanly; avoid legacy Svelte 4 `$:` reactive statements in new code.
2. Keep components focused, typed with strict TypeScript, and styled via semantic CSS custom properties + Tailwind utilities supporting light and dark themes.
3. Lazy-load heavy editors (Monaco/CodeMirror), `xterm.js`, and large visualization modules via dynamic imports so initial route bundles stay fast (`LCP <= 2.5s`, local nav `< 150ms`).
4. Adapt layouts genuinely across mobile (`<640px`), tablet (`640–1023px`), laptop (`1024–1439px`), desktop (`1440–1919px`), and ultrawide (`>=1920px`).
