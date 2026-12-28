# AI Workflow Rules

## Approach

Build **Flock Together** incrementally using a spec-driven, vertical-slice workflow toward a shareable, playable demo at **$0** cost. Context files in `context/` (and `src/types/game.ts`) define what to build, how to build it, and the current completion state. Always implement against these specs rather than inferring new mechanics, adding backend servers, or rewriting working layers from scratch. Keep the game state reducer pure and isolate Ably networking inside a dedicated transport/hook layer (`src/hooks/useAblyRoom.ts` or `src/services/transport.ts`) so UI components never subscribe to raw WebSocket events directly.

## Scoping Rules

- Work on one vertical feature unit at a time (Main Menu -> Lobby -> Question/Submission -> Host Review & Clustering -> Scoring, Goose & Tie-Breaker -> Replay/Game Over)
- Prefer small, verifiable increments over large speculative changes
- Do not combine unrelated system boundaries in a single implementation step
- Keep Ably payloads minimal (light state diffs and action events only)
- Treat the Host client as the single authoritative source of truth for timers, answer clustering, Goose assignment, tie-breaker triggers, and scores

## When to Split Work

Split an implementation step if it combines:

- UI layout/styling changes and Ably channel/presence wiring
- Automated string-matching/clustering logic and automatic score commitment (automated groups must never bypass host review/override)
- Core game-loop mechanics and polish extras (QR codes, Framer Motion transitions, confetti, sound effects)
- Behavior or edge cases not yet locked in `context/` (including tied-majority scoring and the all-player tie-breaker color-shift state)

If a change cannot be verified end to end quickly (e.g., across Host and Player views), the scope is too broad — split it.

## Handling Missing Requirements

- Do not invent product behavior not defined in the context files
- If a requirement is ambiguous, resolve it in the relevant context file before implementing
- If a requirement is missing, add it as an open question in `progress-tracker.md` before continuing

## Protected Files

Do not modify the following unless explicitly instructed:

- `src/index.css` Tailwind v4 entry setup (`@import "tailwindcss";` — do not reintroduce `tailwind.config.js`)
- `src/types/game.ts` shared state, cluster, and event contracts (update only via explicit spec sync)
- Reusable/foundation primitives under `src/components/shared/` once stabilized
- Third-party library internals and generated build/lock artifacts

## Keeping Docs in Sync

Update the relevant context file whenever implementation changes:

- System architecture or boundaries (`context/architecture-context.md`)
- Storage model, reconnection, or Ably token/auth decisions (`context/architecture-context.md`)
- Scoring, Goose, or tie-breaker theme rules (`context/game-rules.md` / `design.md`)
- Code conventions, folder structure, or feature scope (`context/progress-tracker.md`)

## Before Moving to the Next Unit

1. The current unit works end to end within its defined scope (verified across Host and Player flows where applicable)
2. No invariant defined in `architecture.md` / `architecture-context.md` was violated (Host authority, manual override before scoring, minimal Ably payloads)
3. `progress-tracker.md` reflects the completed work and any remaining open questions
4. `npm run build` passes with zero TypeScript 6 or Vite 8 errors