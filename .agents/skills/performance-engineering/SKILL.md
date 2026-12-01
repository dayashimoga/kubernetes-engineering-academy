---
name: performance-engineering
description: Measures and optimizes Core Web Vitals (LCP <= 2.5s, INP <= 200ms, CLS <= 0.1), initial render (<2s), navigation (<150ms), indexed search (<300ms), and 60 FPS animations. Use for frontend and API performance work.
---

# Performance Engineering

## Workflow
1. Enforce strict performance budgets: initial useful content `< 2s`, local route navigation `< 150ms`, interactive UI feedback `< 100ms`, indexed search `< 300ms`, `60 FPS` visuals, `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`.
2. Use route-level code splitting, dynamic imports for Monaco/`xterm.js`/D3 heavy modules, list virtualization for large catalogs, and Web Workers/indexed search caches where appropriate.
3. Measure continuously on documented baseline hardware/throttled profiles via Lighthouse/Playwright performance traces—never compromise correctness or accessibility for synthetic benchmarks.
