# QuietSolve Design System Master Spec

Generated and synthesized using the Top 3 UI/UX & Design Engineering skills:
1. **UI/UX Pro Max (`ui-ux-pro-max`)**: WCAG AA contrast, 44x44px touch targets, semantic tokens, SVG-only iconography, safe-area compliance.
2. **Emil Design Engineering (`emil-design-eng`)**: Custom easing curves, sub-300ms transitions, tactile `:active` press scale, no `scale(0)` or `transition: all`, pointer-captured bottom sheet physics, `@media (hover: hover)` gating, `prefers-reduced-motion`.
3. **Frontend Design Direction + Make Interfaces Feel Better (`taste` / `frontend-design`)**: "Quiet Study Desk" library aesthetic, concentric radius math (`outer = inner + padding`), optical alignment, `text-wrap: balance/pretty`, `tabular-nums`, neutral inset image outlines.

---

## 1. Visual Direction ("Quiet Study Desk")
- **Context**: University/public library, low ambient noise, long focus sessions. Zero audio shutter, zero harsh white flash, calm low-glare typography.
- **Default Theme**: Quiet Library Obsidian (Dark Mode) — reduces screen glare in dim study rooms.
- **Secondary Theme**: Warm Study Paper (Light Mode) — crisp ink on archival cream paper for sunlit desks.

## 2. Semantic Color Tokens & Contrast (WCAG AA >= 4.5:1)

| Token | Dark Mode (Default) | Light Mode | Role |
| --- | --- | --- | --- |
| `--bg-canvas` | `#111315` | `#FAF8F4` | App background |
| `--bg-surface` | `#191C1F` | `#FFFFFF` | Primary cards, sheet surface |
| `--bg-elevated` | `#22262A` | `#F3EFE7` | Nested containers, inputs, step preview |
| `--text-primary` | `#F2F0EB` | `#18181B` | Headings, formulas, primary body (>= 12:1 contrast) |
| `--text-secondary` | `#A4A8B0` | `#52525B` | Subtitles, step hints, metadata (>= 4.8:1 contrast) |
| `--text-muted` | `#7D828C` | `#71717A` | Placeholders, disabled captions |
| `--border-subtle` | `rgba(255, 255, 255, 0.09)` | `rgba(24, 24, 27, 0.10)` | Card borders, hairlines |
| `--border-strong` | `rgba(255, 255, 255, 0.18)` | `rgba(24, 24, 27, 0.20)` | Focus/active edges |
| `--accent-wolfram` | `#2DD4BF` | `#0F766E` | Silent capture, Wolfram computation, verified answer |
| `--accent-hydrogen` | `#F59E0B` | `#B45309` | Hydrogen tutor drawer, active step highlight |
| `--danger` | `#F87171` | `#DC2626` | Error states |

## 3. Typography & Rhythm
- **Sans UI**: `'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Math**: KaTeX (`KaTeX_Main`, `KaTeX_Math`)
- **Monospace**: `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace`
- **Wrapping**: `text-wrap: balance` on headings/titles; `text-wrap: pretty` on short descriptions and step summaries.
- **Numbers**: `font-variant-numeric: tabular-nums` on step badges (`01`, `02`), timers, and counters.
- **Spacing**: Strict 4/8px rhythm (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`).

## 4. Concentric Radius Math
- Outer card (`16px` / `rounded-2xl`) with `12px` padding -> inner surface (`8px` / `rounded-lg`) or `16px` padding -> `20px` outer + `12px` inner.
- Bottom sheet top corners: `24px` (`rounded-t-3xl`) with `16px` header padding -> `12px` inner step preview card.

## 5. Motion & Interaction Rules (`emil-design-eng`)
- **Custom Easing**:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (entrances, taps, popovers)
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` (on-screen position/morphing)
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` (Vaul-style sheet settle)
- **Durations**:
  - Button press: `140ms` (`scale(0.97)` on `:active`)
  - Step card press: `150ms` (`scale(0.985)` on `:active`)
  - Modal/sheet enter: `260ms`, exit: `180ms` (exit always faster than enter)
  - Staggered steps: `40ms` per item, capped at `240ms`, non-blocking
- **Forbidden**: `transition: all`, `will-change: all`, `scale(0)` entrances, `ease-in` on UI entrances, keyboard-triggered animations.
- **Hover Gating**: Always wrap hover styles in `@media (hover: hover) and (pointer: fine)` so touch devices in libraries never stick on hover.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` removes transform motion while keeping subtle opacity/color transitions.

## 6. Touch & Mobile Ergonomics
- Minimum `44x44px` hit areas on all interactive buttons, crop handles, close buttons, and chips.
- `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` padding on sticky header, shutter bar, and bottom sheet.
- Image surfaces use neutral `outline: 1px solid rgba(0, 0, 0, 0.1)` (light) / `rgba(255, 255, 255, 0.1)` (dark) with `outline-offset: -1px`.
