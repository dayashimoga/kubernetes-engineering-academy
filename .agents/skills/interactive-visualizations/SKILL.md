---
name: interactive-visualizations
description: Designs 60 FPS interactive visualizations using Svelte Flow and D3 with deterministic state machines, step-by-step playback, inspection panels, and accessible alternatives. Use when building visual learning modules or Architecture Studio.
---

# Interactive Visualizations

## Workflow
1. Drive every visualization from an explicit deterministic state machine or event timeline—never random uninspectable animations.
2. Provide play/pause/step-forward/step-back/reset controls, speed adjustment, and node/edge click inspection showing live YAML/JSON state deltas.
3. Respect `prefers-reduced-motion`, provide full keyboard navigation + text/table state summaries for screen readers, and keep transforms GPU-composited (`transform`, `opacity`) for 60 FPS.
4. Display a clear **"Interactive Simulation"** badge whenever showing modeled behavior vs. live cluster telemetry.
