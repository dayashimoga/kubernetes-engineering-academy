# UX & Design System Specification

**Document ID**: `KEA-UX-001` | **Target Accessibility**: WCAG 2.2 AA

---

## 1. Visual Identity & Learning-First Philosophy

KEA uses a **precision engineering studio** aesthetic—clean, high-contrast, calm, futuristic without visual noise—designed to maximize comprehension and flow state.

### Design Pillars
1. **Spatial Clarity Over Chrome**: Maximum viewport area dedicated to active explanation, interactive diagram, or code/terminal workspace.
2. **Honest Status Semantics**: Clear visual distinction between **Interactive Simulation** (`--badge-sim`: indigo/violet) and **Live Cluster** (`--badge-live`: emerald/teal).
3. **Zero Layout Shift (`CLS <= 0.1`)**: Reserve skeleton dimensions for lazy-loaded Monaco/xterm/Svelte Flow panes.

---

## 2. Semantic Design Tokens (Light & Dark Themes)

All styling uses CSS custom properties mapped cleanly into Tailwind CSS v4 utilities:

| Token Role | Light Theme (`data-theme="light"`) | Dark Theme (`data-theme="dark"`) | Contrast Purpose |
| --- | --- | --- | --- |
| `--bg-canvas` | `#F8FAFC` | `#090D16` | Primary reading/studio surface |
| `--bg-surface` | `#FFFFFF` | `#111827` | Cards, panels, inspector drawers |
| `--bg-elevated` | `#F1F5F9` | `#1E293B` | Hover states, secondary panes |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Body copy (`>= 12:1` contrast) |
| `--text-secondary` | `#475569` | `#CBD5E1` | Metadata, captions (`>= 4.5:1`) |
| `--accent-primary` | `#2563EB` | `#38BDF8` | Primary CTAs, active nodes, focus ring |
| `--status-success` | `#047857` | `#34D399` | Verified cluster/lab pass |
| `--status-warn` | `#B45309` | `#FBBF24` | PodPending, capacity warning |
| `--status-error` | `#B91C1C` | `#F87171` | CrashLoopBackOff, failed check |
| `--status-sim` | `#6D28D9` | `#A78BFA` | Simulation-only badge & borders |
| `--border-subtle` | `#E2E8F0` | `#1F2937` | 1px crisp structural dividers |

**Typography**:
- Sans / UI: `Inter`, system-ui fallback (`clamp` fluid scale, `16px` base, `1.6` reading line-height, `68ch` max prose measure).
- Mono / YAML / Terminal: `JetBrains Mono`, `Cascadia Code`, monospace fallback with ligatures disabled inside terminal/diff contexts for character precision.

---

## 3. Adaptive Responsive Viewport Strategy

Layouts adapt structurally across 5 breakpoints—**never** by shrinking desktop panels:

| Breakpoint | Width | Navigation | Lesson Workspace Layout |
| --- | --- | --- | --- |
| **Mobile** | `< 640px` | Bottom action bar + slide-over curriculum drawer | Single-pane tabbed switcher (`Learn` / `Visual` / `Lab`) with touch-friendly 44x44px targets |
| **Tablet** | `640–1023px` | Collapsible rail + top search trigger | Stacked or 2-pane toggleable split with collapsible inspector |
| **Laptop** | `1024–1439px` | Compact icon+label rail (`240px` collapsible) | 2-column split (Concept + Visual/Lab) |
| **Desktop** | `1440–1919px` | Persistent contextual sidebar + breadcrumb header | 3-zone flexible workspace (Guide, Interactive Diagram/Editor, Terminal/Inspector) |
| **Ultrawide** | `>= 1920px` | Bounded max-width reading column (`70ch`) + expanded canvas | Side-by-side multi-pane studio (Concept + Full Architecture Canvas + Live YAML + Terminal) |

---

## 4. Accessibility & Interaction Standards (WCAG 2.2 AA)

1. **Keyboard First**:
   - `Ctrl/Cmd+K`: Global search & command palette.
   - `Alt+1/2/3`: Switch Guided / Explore / Challenge mode.
   - `ArrowLeft` / `ArrowRight` / `Space`: Step backward/forward/play-pause inside interactive visualizations.
   - Skip-to-content link as first focusable element; `2px solid var(--accent-primary)` `:focus-visible` outlines.
2. **Screen Reader Equivalence**:
   - Every Svelte Flow/D3 diagram exposes an `aria-live="polite"` step narrator and a toggleable structured **Accessible State Table** view.
3. **Motion Safety**:
   - Honor `@media (prefers-reduced-motion: reduce)` by disabling particle/pulse animations while preserving discrete state transitions.
