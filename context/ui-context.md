# UI Context

## Theme

Playful shoreline/pondside party-game aesthetic designed for both shared-screen Host displays and mobile-first Player phones. Bright, legible daylight surfaces anchor normal rounds, while a sudden-death all-player tie-breaker flips the entire viewport via `data-theme="tiebreaker"` into a high-contrast warning/ember palette so everyone at the table immediately feels the stakes.

## Colors

All components must reference these CSS custom properties (defined in `src/index.css`) rather than hardcoded hex values.

| Role                | CSS Variable       | Value     |
| ------------------- | ------------------ | --------- |
| Page background     | `--bg-base`        | `#cdeeff` |
| Surface (cards)     | `--bg-surface`     | `#ffffff` |
| Pond / Header green | `--bg-header`      | `#6ea87d` |
| Dark pine bar       | `--bg-bar`         | `#1f4232` |
| Highlight card      | `--bg-highlight`   | `#c3ecd0` |
| Primary text        | `--text-primary`   | `#152e23` |
| Muted text          | `--text-muted`     | `#456958` |
| Primary accent (sand) | `--accent-primary` | `#ffd782` |
| Accent hover / gold | `--accent-gold`    | `#eab308` |
| Border              | `--border-default` | `#1f4232` |
| Error               | `--state-error`    | `#dc2626` |
| Success             | `--state-success`  | `#16a34a` |

Tie-breaker override (`[data-theme="tiebreaker"]`):
- `--bg-base`: `#1b0b12`
- `--bg-surface`: `#2d111b`
- `--text-primary`: `#fff1f2`
- `--text-muted`: `#fda4af`
- `--accent-primary`: `#f97316`
- `--border-default`: `#fb7185`

## Typography

| Role      | Font         | Variable      |
| --------- | ------------ | ------------- |
| UI text   | Plus Jakarta Sans (system sans fallback) | `--font-sans` |
| Code/mono | JetBrains Mono (for 6-char room codes & timers) | `--font-mono` |

## Border Radius

| Context           | Class         |
| ----------------- | ------------- |
| Inline / small UI | `rounded-lg`  |
| Cards / panels    | `rounded-2xl` |
| Modals / overlays | `rounded-3xl` |

## Component Library

Custom Tailwind CSS v4 components in `src/components/shared/`, `src/components/host/`, and `src/components/player/` built around semantic tokens and shared primitives (no external heavy UI kit).

## Layout Patterns

- **Main Menu:** Centered pondside hero card with Host Game, Join Game, and How to Play actions plus decorative lily-pad accents.
- **Host Dashboard:** Wide shared-screen layout with a compact room-code/timer header, live player chip roster, main phase stage (clustering/override cards or leaderboard), and score-commit bar.
- **Player View:** Single-column mobile-first viewport with large touch targets, room/name join form, answer input, and full-bleed "Locked In" waiting state.
- **Dialogs & Overlays:** Centered modal overlay with backdrop blur for How to Play, kick confirmation, and tie-breaker announcements.

## Icons

Stroke-based icons (e.g., Lucide React) paired with minimal flock/Goose badges. Sizes: `h-4 w-4` for inline chips and metadata, `h-5 w-5` for standard buttons, `h-6 w-6` for phase headers.