# Architecture Context

## Stack

| Layer               | Technology                                  | Role                                                                         |
| ------------------- | ------------------------------------------- | ---------------------------------------------------------------------------- |
| Bundler & Framework | Vite 8 + React 19 + TypeScript 6            | Client SPA bundling, typed state/contracts, and Host/Player UI views         |
| UI & Styling        | Tailwind CSS v4 (`@tailwindcss/vite`)       | Utility styling via `@import "tailwindcss";` (including tie-breaker theme)   |
| Real-Time Transport | Ably (`@ably/pubsub-device`, `@ably/pubsub-server`) | Pub/sub WebSockets (`room-<code>`) and presence (`enter`/`leave`) at $0 tier |
| Matching & FX       | `fast-levenshtein` + `canvas-confetti`      | Client-side answer clustering helpers and reveal/win celebrations             |
| Hosting & Auth      | Static host (Vercel/Netlify) + Ephemeral ID | Zero-cost static demo deployment; no accounts or database auth required        |

## System Boundaries

- `src/components/Lobby.tsx` — Unified `view: 'host' | 'player'` lobby UI consuming `GameContext` for room sharing, join/roster, kick confirmation, and start-game trigger
- `src/components/host` — Host-only screens (future): timer management, answer clustering, manual split/merge override UI, scoreboard, and tie-breaker trigger
- `src/components/player` — Mobile-first player views (future): answer input, "Locked In" waiting state, and tie-breaker participation UI
- `src/components/shared` — Reusable UI primitives: timer badges, answer cards, player chips, room-code badges, dialogs, and full-screen theme wrappers
- `src/hooks` — Ably channel/presence bindings (`useAblyRoom`, `usePresence`) and game state orchestration (`useGameState`)
- `src/context` — `GameContext` holding role (`'host' | 'player'`), room code, player profile, and connection status
- `src/utils` — Pure text normalization (`normalization.ts`), similarity clustering (`similarity.ts`), and scoring/tie-breaker helpers
- `src/types` — Single-source-of-truth TypeScript types for `GameState`, `Player`, `Cluster`, phases, and Ably event payloads
- `context/` — Project specs (`ai-workflow-rules.md`, `architecture-context.md`, `progress-tracker.md`, and feature specs)

## Storage Model

- **In-Memory Host State**: Authoritative room state, round timers, raw submissions, candidate clusters, scores, Goose holder, and tie-breaker status live in the Host client's memory during a session.
- **Client Session / Ephemeral Storage**: Room code, player ID, display name, and role are persisted lightly on the client (`sessionStorage` preferred, `localStorage` fallback under one snapshot key tagged with a per-tab ID so separate tabs do not inherit each other's session) and re-validated with `isSessionSnapshot` before restoring after accidental refreshes or mobile screen sleeps without a backend database.
- **Static Assets & Prompts**: Hardcoded JSON prompt lists and UI assets are bundled directly into the static build; no external database or blob storage is used.

## Auth and Access Model

- **No Account Auth**: Players and Hosts do not sign up or log in; sessions are scoped by a 6-character room code (`room-<code>`) and a client-generated player/session ID.
- **Single-Host Ownership**: The room creator is the sole Host authority. Only the Host can advance phases, mutate clusters, apply manual overrides, commit scores, kick players, or start a tie-breaker.
- **Token Auth & Channel Scope**: `api/ably-token.ts` (Vercel function, mirrored by a local-only Vite dev middleware) uses `@ably/pubsub-server` with the server-side `ABLY_API_KEY` to issue short-lived Ably tokens for the browser's generated `clientId`. Each client sends its 6-digit `roomCode`; tokens grant `publish`, `subscribe`, and `presence` on the exact `room-<code>` channel (plus the legacy `room-*` resource for compatibility). Ably wildcard expressions only match whole `:`-delimited segments, so exact per-room grants are required for the hyphenated `room-<code>` channel names. The root key is never exposed to client bundles, and browser clients use `@ably/pubsub-device` (required by Ably's MAU pricing model).
- **Channel Scope & Payloads**: Clients connect with `authUrl: '/api/ably-token'` and only exchange validated, discriminated `ClientEvent` / `HostEvent` payloads on `room-<code>`, sending light state diffs and action events rather than full raw dumps. Host clients only receive `ClientEvent`s; Player clients only receive `HostEvent`s.

## Invariants

1. The Host client is the sole source of truth for timers, clustering, Goose assignment, tie-breaker activation, and scores.
2. Automated string-matching clusters never commit directly to scores without Host review and manual merge/split override capability.
3. Tied largest clusters both award the majority point, and a 1st–2nd place tie at game end triggers a sudden-death tie-breaker with full-screen color shift where all players participate.
4. Ably payloads stay minimal (action events and compact state diffs), and raw Ably listeners stay isolated in hooks/services rather than inside UI components.