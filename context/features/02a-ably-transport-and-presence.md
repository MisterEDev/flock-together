# Feature 02a — Ably Transport, Room Codes & Presence

## Goal

Wire up Ably pub/sub messaging and presence on `room-<code>` channels behind an isolated hook/adapter layer, with room-code generation, lightweight session persistence, and strict Host-authority payload validation.

## Scope

### In Scope

- Room code generator producing unique 6-character codes (e.g., `016525`) and URL/query parsing for quick-join links.
- Token/auth client setup using `/api/ably-token` on deployed environments (with a clearly documented local dev fallback only if needed—never exposing the root key in production bundles).
- `src/hooks/useAblyRoom.ts` and `src/hooks/usePresence.ts` managing channel connect/disconnect, Strict Mode cleanup, `presence.enter` / `presence.leave`, and typed `ClientEvent` / `HostEvent` dispatch.
- `src/context/GameContext.tsx` holding `role` (`'host' | 'player'`), `roomCode`, `playerId`, `playerName`, `connectionStatus`, and `sessionStorage` / `localStorage` reconnect snapshots.

### Out of Scope

- Host or Player Lobby UI layouts, chip grids, or kick dialogs (Feature 02b).
- Question broadcasting, answer submission, clustering, scoring, Goose rules, or tie-breaker mechanics (Features 03–05).

## File Targets

- `src/utils/roomCode.ts`
- `src/hooks/useAblyRoom.ts`
- `src/hooks/usePresence.ts`
- `src/context/GameContext.tsx`
- `api/ably-token.ts` *(optional if not yet created for Vercel)*

## Room & Event Contracts

- **Channel:** `room-<code>` (matches Ably key capability `publish`, `subscribe`, `presence` on `room-*`).
- **Client -> Host:** `JOIN_ROOM`, `SUBMIT_ANSWER`, `REQUEST_SYNC`.
- **Host -> Room:** `STATE_SYNC`, `PHASE_CHANGE`, `CLUSTERS_UPDATED`, `PLAYER_KICKED`, `GAME_OVER`.
- **Session Snapshot:** `{ roomCode, playerId, name, role }` validated before restoring after refresh or mobile screen sleep.

## Invariants & Edge Cases

- No raw Ably subscriptions inside React components.
- Clean up every channel listener, presence binding, and client reference on unmount/room switch to prevent React 19 Strict Mode duplicates.
- Validate and discriminate incoming Ably payloads by `type`; ignore malformed messages and enforce Host-only authority on state mutations.
- Keep payloads minimal (action events and compact state diffs).

## Verification Steps

1. Confirm TypeScript 6 strict mode compiles with zero `any` leaks across hooks and `GameContext`.
2. Verify Host creates `room-<code>` and a second tab/device joins, appears in presence, and survives a refresh without wiping `playerId`/`name`.
3. Confirm `npm run build` passes and update `context/progress-tracker.md`.