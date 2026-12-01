# DESIGN.md — Calma WorkSpace

> Design system specification for **Calma WorkSpace**, synthesized from the product brief and the installed `unslop` craft methodology (CC BY 4.0, Damir Sokolovsky / `@heydamir`). Where the brief and `unslop` conflicted, `unslop` rules took precedence and are documented below.

---

## 1. Direction (5-Line Foundation)

- **Product:** A calm room-booking web application for students, secondary-school learners, developers, and entrepreneurs needing quiet spaces for individual study, team meetings, and group training.
- **Character:** Quiet, precise, warm.
- **World:** Night library with a brass desk lamp—deep pine-slate shadow, warm parchment paper ink, and measured amber light.
- **Moments:**
  1. **Live Booking Hero Panel & Interactive Day Timeline:** Real seeded room availability, horizontal slot strip with hatched *temps de battement* zones, and ticket-style price calculation.
  2. **Perforated Official Payment Receipt & SVG Occupancy Analytics:** Physical A5-printable ticket (`REC-YYYY-NNNN`) and custom SVG occupancy bars + weekly heatmap.
- **Signature Detail:** A 1px warm amber hairline marker (`--accent`) on active navigation, focus rings, key tabular figures, and the single emphasized word in display headlines.

---

## 2. Skill vs. Brief Conflict Resolutions (`unslop` Wins)

| Topic | Brief Proposal | `unslop` Rule Applied |
| :--- | :--- | :--- |
| Headline emphasis | One *italic* accent word | No italic for emphasis (`SKILL.md §5`); emphasize the single keyword via `--accent` color upright (`font-style: normal`). |
| Hero eyebrow pill | Eyebrow pill above headline | No decorative pill above the headline (`signs.md`); replaced by quiet muted monospace metadata computed from real seed data (room count & opening hours). |
| Hero hover motion | Subtle parallax tilt on hover | No parallax or hover tilt (`SKILL.md §9`); static grounded panel with crisp hairline borders and purposeful transitions only (`transform`, `opacity`, `colors`). |
| Hero radial glow | 12% radial amber glow behind hero | No radial color washes or colored glows (`SKILL.md §2`); depth comes strictly from surface elevation (`--bg`, `--surface`, `--surface-2`) and 1px hairlines. |
| Sticky glass nav & noise | Sticky glass nav + <4% SVG grain | No glassmorphism or synthetic grain/noise (`SKILL.md §Do not`, `signs.md`); solid palette surface header with 1px `--border` hairline. |
| Equal card grids | Identical 4-card / 3-card grids | Varied editorial rhythm: 2×2 asymmetric showcase, full-width alternating feature/diagram rows, numbered 3-step horizontal strip, and asymmetric dashboard proportions. |
| Type weights & periods | Heavy bold headings & trailing periods | Weights `400` and `500` (max `600` for primary actions/rare emphasis), no `700–900` headings, and no trailing periods on headlines, subheads, labels, or buttons. |
| WCAG AA contrast fix | `--danger: #E0735F` & `--text-muted: #9AA8A2` | Automated contrast verification against `--surface-2` (`#27403A`): adjusted `--text-muted` to `#A7B4AE` (5.05:1) and `--danger` to `#EE8D7B` (4.65:1) so every pair passes WCAG AA `>= 4.5:1`. |

---

## 3. Design Tokens (`src/styles/tokens.css`)

### Color Palette (60 / 30 / 10)
| Token | Value | Role | Contrast vs `--bg` / `--surface` / `--surface-2` |
| :--- | :--- | :--- | :--- |
| `--bg` | `#0D1412` | Deepest canvas / page background (60%) | Base |
| `--surface` | `#1E302B` | Primary raised cards, sidebar, drawers (30%) | Surface step 1 |
| `--surface-2` | `#27403A` | Interactive rows, inputs, elevated panels | Surface step 2 |
| `--text` | `#ECE7DB` | Primary warm parchment ink | 14.9:1 / 11.1:1 / 9.1:1 (AAA) |
| `--text-muted` | `#A7B4AE` | Secondary/muted labels, meta, icons | 8.3:1 / 6.2:1 / 5.0:1 (AA+) |
| `--accent` | `#E9B872` | Primary CTA fill, active bar, focus ring, key numbers (10%) | 9.9:1 with `#0D1412` ink; 6.0:1 text on `--surface-2` |
| `--accent-hover` | `#F2C888` | Hover state for primary CTA | 11.4:1 with `#0D1412` ink |
| `--border` | `rgba(236, 231, 219, 0.08)` | Quiet 1px structural hairlines | — |
| `--border-strong` | `rgba(236, 231, 219, 0.16)` | Input & interactive control borders | — |
| `--success` | `#6FCF9F` | Paid / available / valid states | 6.0:1 on `--surface-2` (AA+) |
| `--warning` | `#D9A441` | Pending payment / caution states | 4.8:1 on `--surface-2` (AA) |
| `--danger` | `#EE8D7B` | Errors / conflicts / disabled states | 4.65:1 on `--surface-2` (AA) |

### Typography (Self-hosted via `@fontsource`)
- **Display Serif:** `Instrument Serif` (weights `400`, fallback `Georgia, serif`) — reserved strictly for large hero & section display titles (`h1`, `h2`).
- **UI Sans:** `Instrument Sans` (weights `400`, `500`, `600`, fallback `system-ui, sans-serif`) — all UI copy, labels, navigation, controls.
- **Monospace:** `JetBrains Mono` (weights `400`, `500`) — receipt numbers (`REC-YYYY-NNNN`), keycaps (`Ctrl K`), time slots, tabular figures (`font-variant-numeric: tabular-nums`).
- **Fluid Scale (`clamp`):**
  - Hero `h1`: `clamp(3.25rem, 6vw, 5.75rem)` (`52px–92px`), `line-height: 1.05`, `letter-spacing: -0.025em`
  - Section `h2`: `clamp(2.25rem, 4vw, 3.5rem)` (`36px–56px`), `line-height: 1.08`, `letter-spacing: -0.02em`
  - App Page `h1`: `clamp(1.75rem, 2.5vw, 2.25rem)` (`28px–36px`), `line-height: 1.15`
  - Body: `clamp(1rem, 0.4vw + 0.9rem, 1.0625rem)` (`16px–17px`), `line-height: 1.6`, `letter-spacing: 0`

### Spacing, Radii, Shadows & Motion
- **Spacing Scale:** `4px` base (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128`).
- **Radii (Nested Math: `inner = outer - padding`):**
  - `--radius-sm: 8px` (buttons, inputs, chips, table rows)
  - `--radius-md: 14px` (cards, drawers, modals)
  - `--radius-lg: 22px` (hero panel, receipt ticket, showcase frames)
- **Elevation:** Surface steps + 1px hairlines (`--border`). Floating modals/drawers use dark-tinted layered shadow `0 18px 44px rgba(4, 8, 7, 0.45)`.
- **Motion:** Single easing curve `--ease: cubic-bezier(0.22, 1, 0.36, 1)`.
  - Micro-interactions (hover/focus/press): `150ms–220ms`
  - Drawers, modals, scroll reveals: `320ms–600ms`
  - `prefers-reduced-motion: reduce`: disables all transitions, reveals, and animations.

---

## 4. Component Inventory (`src/components/ui/`)

1. **`Button`**: `primary | secondary | ghost | danger`, `sm | md | lg`, `loading` state, min `44px` touch height on primary/mobile controls, amber `2px` `focus-visible` ring.
2. **`Input`, `Select`, `SegmentedControl`, `Toggle`**: Labelled form controls (`FormField`), inline `aria-live` errors, password visibility toggle & strength meter support.
3. **`Card`**: Surface-step container with `1px` hairline border and `14px` radius.
4. **`Chip` & `Badge`**: Pill equipment filters (`Chip`) and semantic status indicators (`Badge` with icon/dot + text so color is never the sole signal).
5. **`Table`**: Sticky header, no zebra striping, subtle `--surface-2` row hover, automatically transforms into stacked mobile cards under `768px`.
6. **`Modal` & `Drawer`**: Accessible dialog/slide-over (`Escape` close, backdrop click close, focus containment).
7. **`Toast`**: Calm bottom-center notification stack (`aria-live="polite"` / `role="alert"`).
8. **`Tooltip`**: Lightweight hover/focus tooltip.
9. **`Skeleton`**: Slow opacity shimmer placeholder matching content geometry.
10. **`EmptyState`**: Custom inline SVG illustration + clear French message + optional next-step action button.
11. **`Tabs` & `Accordion`**: Keyboard-navigable (`ArrowLeft/Right`, `aria-expanded`, `aria-controls`) tabs and FAQ accordion.
12. **`Timeline` & `BookingTimeline`**: Horizontal day slot visualizer (showing existing bookings + hatched *temps de battement* zones + live conflict feedback) and vertical hour-grouped daily schedule with `"maintenant"` marker.
13. **`CommandPalette`**: `Ctrl+K` / `Cmd+K` quick jumper to navigate role screens and search rooms offline.
14. **`BrandMark`**: Custom inline SVG crescent/leaf emblem + `calma` wordmark (`Instrument Sans` 500).
