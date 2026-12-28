# Code Standards

## General

- Keep modules small and single-purpose; separate pure game logic from React rendering and Ably transport.
- Fix root causes rather than layering workarounds (especially around React Strict Mode double-mounts or reconnects).
- Do not mix unrelated concerns in one component (for example, keep raw Ably subscriptions out of UI components).

## TypeScript

- Strict mode is required throughout the project (compatible with TypeScript 6).
- Avoid `any` — use explicit interfaces, union types, or narrowly scoped types from `src/types/game.ts`.
- Validate unknown external input at system boundaries (Ably message payloads, `sessionStorage`/`localStorage` restores, and URL room codes) before trusting it.

## React 19 & Vite 8

- Prefer pure, deterministic state transitions (such as a `gameReducer`) for timers, clustering, scoring, Goose assignment, and tie-breaker triggers.
- Clean up every Ably channel listener, presence subscription, and timer interval on unmount or room change to prevent duplicate events in Strict Mode.
- Keep `Lobby.tsx` unified by `view: 'host' | 'player'`, and keep Host-only controls strictly gated by role checks.

## Styling (Tailwind CSS v4)

- Use Tailwind v4 utilities and CSS custom property tokens in `src/index.css` (`@import "tailwindcss";`) — do not reintroduce `tailwind.config.js`.
- Drive the sudden-death tie-breaker color shift through a single semantic theme state/attribute (for example, `data-theme="tiebreaker"`) so both Host and Player views update consistently.
- Build mobile-first layouts for player phones while keeping the Host dashboard readable on a shared screen.

## Ably Messages & Boundaries

- Validate and discriminate event payloads by `type` before mutating state.
- Enforce Host authority on state-changing events (cluster merges/splits, score commits, kicks, round advances, and tie-breaker starts).
- Keep payloads minimal (action events and compact state diffs) and use consistent naming (`room-<code>` channels).

## Data and Storage

- Keep authoritative room state, raw submissions, candidate clusters, and scores in Host memory during a session.
- Store only lightweight reconnect metadata (`roomCode`, `playerId`, `name`, `role`) in `sessionStorage` or `localStorage`.
- Keep hardcoded prompt sets in static JSON/TS modules; do not introduce external databases or large client-side blobs.

## File Organization

- `src/components/host/` — Host dashboard, lobby host view, clustering/override UI, scoreboard, and tie-breaker controls.
- `src/components/player/` — Mobile-first join flow, answer input, "Locked In" state, and tie-breaker view.
- `src/components/shared/` — Reusable UI primitives (timer badges, answer cards, player chips, dialogs, theme wrappers).
- `src/hooks/` — `useAblyRoom`, `usePresence`, and `useGameState` orchestration hooks.
- `src/context/` — `GameContext` provider and role/room/connection state.
- `src/utils/` — Pure `normalization.ts`, `similarity.ts`, and scoring/tie-breaker helpers.
- `src/types/` — Canonical `game.ts` types for phases, players, clusters, and Ably events.
- `context/` — Living project specs (`ai-workflow-rules.md`, `architecture-context.md`, `code-standards.md`, `progress-tracker.md`).