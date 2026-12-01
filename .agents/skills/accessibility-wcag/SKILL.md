---
name: accessibility-wcag
description: Audits and enforces WCAG 2.2 AA compliance, semantic HTML, ARIA patterns, focus management, keyboard-only navigation, color contrast, and reduced-motion support. Use for all UI components and reviews.
---

# Accessibility (WCAG 2.2 AA)

## Workflow
1. Enforce semantic landmarks (`header`, `nav`, `main`, `aside`), visible focus indicators (`:focus-visible`), logical tab order, and keyboard shortcuts that do not conflict with assistive tech.
2. Verify contrast ratios (`>= 4.5:1` normal text, `>= 3:1` large text/UI components) in both light and dark themes.
3. Provide accessible text/table equivalents and keyboard step controls for every interactive diagram, topology studio, and terminal/editor workspace.
4. Run automated axe-core checks inside Playwright E2E tests on every primary route and viewport.
