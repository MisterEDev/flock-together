# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Feature 03 — Question & Submission Loop (complete)

## Current Goal

- Next: Feature 04 — Host answer clustering, manual merge/split review, and `HOST_REVIEW` screen.

## Completed

- Feature 01 — Main Menu & Foundation:
  - `src/types/game.ts`: canonical interfaces/unions (`GamePhase`, `Role`, `Player`, `Submission`, `AnswerCluster`, `TieBreakerState`, `GameState`, `SessionSnapshot`) plus discriminated `ClientEvent` / `HostEvent` unions and unknown-input type guards (`isGameState`, `isClientEvent`, `isHostEvent`, `isSessionSnapshot`, etc.).
  - `src/index.css`: shoreline/pondside CSS custom property tokens, `[data-theme="tiebreaker"]` semantic overrides, and Tailwind v4 `@theme inline` token utilities (no `tailwind.config.js`).
  - `src/components/MainMenu.tsx`: responsive shoreline/pondside hero with decorative lily pads, Host Game / Join Game / How to Play actions, and accessible How to Play modal covering Flock majority, Goose penalty, and all-player tie-breaker color shift.
  - `src/App.tsx`: minimal shell switching between `MAIN_MENU` and Host/Player lobby placeholders with Back to Menu.
  - `tsconfig.app.json`: explicit `"strict": true`.
  - Verified `npm run build` (TypeScript 6 strict + Vite 8) and `npm run lint` pass cleanly.
- Feature 02a — Ably Transport, Room Codes & Presence:
  - `src/utils/roomCode.ts`: 6-digit room code generation (preserving leading zeroes), normalization/validation, quick-join query/path parsing (`?room=`, `?code=`, `/join/<code>`), and shareable URL builder.
  - `api/ably-token.ts` + `vite.config.ts`: server-side `/api/ably-token` handler (Vercel or local Vite dev middleware) using `@ably/pubsub-server` to issue short-lived tokens scoped to `publish`/`subscribe`/`presence` on the exact `room-<code>` channel (plus legacy `room-*`) from server-only `ABLY_API_KEY`; root key never bundled into client code.
  - `src/hooks/useAblyRoom.ts`: isolated `@ably/pubsub-device` transport adapter for `room-<code>` with connection-status mapping, validated directional `ClientEvent` / `HostEvent` dispatch, Host-only send guard, echo suppression, and Strict Mode-safe cleanup.
  - `src/hooks/usePresence.ts`: presence `enter`/`leave` binding, validated presence member payloads, existing-member reconciliation, and Strict Mode-safe listener/client cleanup.
  - `src/context/GameContext.tsx` + `src/context/useGame.ts`: `GameProvider`/`useGame` holding `role`, `roomCode`, `playerId`, `playerName`, `connectionStatus`, presence roster, URL invite code, create/join/leave room actions, and validated `sessionStorage`/`localStorage` reconnect snapshots; `src/main.tsx` wrapped with `GameProvider`.
  - `.env.example`: documented server-side `ABLY_API_KEY` reference without secrets.
  - Verified `npm run build` (TypeScript 6 strict + Vite 8) and `npm run lint` pass cleanly with no `any` leaks in hooks/context; smoke-tested `/api/ably-token` plus two-client connect, presence roster, directional publish/receive, and refresh with persisted `playerId`/`name`.
  - Tab-scoped `localStorage` fallback snapshots so a separately opened tab starts fresh instead of inheriting another tab's session.
- Feature 02b — Unified Lobby UI & Roster Controls:
  - `src/components/shared/PlayerChip.tsx`: reusable roster chip with host/you badges and role-gated kick action.
  - `src/components/shared/ConfirmDialog.tsx`: accessible modal confirmation with Escape/backdrop dismissal, busy state, and inline error presentation.
  - `src/components/shared/RoomCodeBadge.tsx`: monospace room-code display with copyable state and feedback.
  - `src/components/Lobby.tsx`: unified `view: 'host' | 'player'` lobby consuming only `useGame()` (no raw Ably access); Host room-code card with quick-join link copy, live deduplicated roster grid, kick confirmation + `PLAYER_KICKED` handling, minimum 2-player start guard, and `PHASE_CHANGE` to `QUESTION`; Player join form with room-code/name validation and `inviteRoomCode` prefill, duplicate-name rejection, reconnect status indicator, presence roster, kicked notice, and mobile-first waiting state.
  - `src/App.tsx`: `MAIN_MENU` → `LOBBY` routing for Host/Player views, restoring sessions from context, listening for Host `PHASE_CHANGE`, and rendering the `QUESTION` placeholder after start.
  - Verified `npm run build` and `npm run lint` pass cleanly; all colors use CSS custom property tokens, host controls gated by `role === 'host'`, and components consume `GameContext` only.
- Feature 03 — Question & Submission Loop:
  - `src/data/prompts.ts`: 40-prompt hardcoded starter bank with `drawUnusedPrompt` random selection that tracks used prompts per Host session to avoid repeats.
  - `src/utils/answers.ts` + `src/utils/gameRound.ts`: pure answer validation/sanitization (`rawAnswer` trimmed, `normalizedAnswer` trim + lowercase, 80-char cap, empty rejection) and pure round state helpers (`createInitialGameState`, `addSubmission`, `buildPlayersFromRoster`, `beginRound`, `transitionPhase`, `tickRoundTimer`, `getSubmittedPlayerIds`, `toPublicGameState`).
  - `src/types/game.ts` + `src/context/useGame.ts`: explicitly synced `PHASE_CHANGE` / `STATE_SYNC` payloads with `submittedPlayerIds`; extended context with `phase`, `roundNumber`, `prompt`, `timeRemaining`, `submittedPlayerIds`, Host-only `submissions`, `advancePhase`, and `submitAnswer`.
  - `src/context/GameContext.tsx`: Host-authoritative round state and 60-second timer, `QUESTION` → `SUBMISSION` auto-reveal transition, timer-expiry / early-close / all-connected-locked-in transitions to `HOST_REVIEW`, duplicate-submission rejection, prompt draw on round start, Host `REQUEST_SYNC` → sanitized `STATE_SYNC` recovery, and privacy-safe broadcasts that strip `submissions`/`clusters` and only expose lock-in player IDs.
  - `src/components/shared/TimerBadge.tsx`: reusable monospace countdown display + progress bar with default/inverse tones using pond CSS tokens.
  - `src/components/host/HostRoundView.tsx`: shared-screen prompt card, round header, timer, live locked-in counter and player chips (no answer text), and manual `Close Submissions Early` control.
  - `src/components/player/PlayerSubmitView.tsx`: mobile-first prompt + timer + single-line answer form with char counter, inline empty/error validation, and full-bleed "Locked In" waiting state that persists across refresh via Host sync.
  - `src/components/Lobby.tsx` + `src/App.tsx`: start-game now routes through `advancePhase('QUESTION')`; `QUESTION`/`SUBMISSION` route to Host/Player round views and other post-lobby phases retain a phase placeholder.
  - Verified `npm run build` and `npm run lint` pass with zero errors/warnings.

## In Progress

- None.

## Next Up

- Feature 04 — Host review clustering and manual merge/split override UI.

## Open Questions

- N/A

## Architecture Decisions

- **Ably on the $0 Free Tier:** Kept Ably because its free tier covers up to 6M messages/month and 500 MAUs without requiring a backend server or risking free-database pause behavior. Browser clients use `@ably/pubsub-device` and server token issuance uses `@ably/pubsub-server` (required for MAU-priced accounts; the legacy `ably` v2 package is rejected with error 40168).
- **Static SPA + Host Authority:** Kept the client-only Host-authoritative architecture on Vite 8 + React 19 + TypeScript 6 + Tailwind CSS v4 (`@tailwindcss/vite`) to preserve the $0 hosting budget and avoid cold-start delays.
- **Isolated Transport & Pure State:** Keep Ably channel/presence bindings inside hooks/services and drive clustering, scoring, and phase transitions through pure TypeScript logic.
- **Tied Majority & Tie-Breaker Theme:** Tied largest clusters both award points, and a 1st–2nd place tie at game end enters an all-player tie-breaker with a full-screen color shift.

- **Tie-breaker scoring:** Sudden-death round(s) with no `+1` points awarded; all players participate under the shifted tie-breaker theme, and the first contender in the largest cluster wins immediately. If contenders tie again or none match the largest cluster, run another tie-breaker question.
- **Goose & tie-breakers:** Players holding the Goose may enter and play in a tie-breaker to keep the social pressure alive, but they cannot claim victory while holding the Goose.
- **3+ way & Goose ties:** All players tied for the highest score at or past the target score enter the tie-breaker. The Goose is only assigned when there is a single unambiguous odd-one-out / minority answer—no one receives the Goose on a tie.

## Session Notes

- Features 02a, 02b, and 03 are complete; `npm run build` and `npm run lint` pass with zero errors/warnings.
- Local dev and Vercel both obtain Ably tokens through `/api/ably-token`; configure `ABLY_API_KEY` server-side only (see `.env.example`). The Vite middleware also accepts existing `VITE_ABLY_*` aliases locally, but they are never referenced by client code.
- Privacy boundary for Feature 04: Host `GameState.submissions` remains authoritative in memory only; all Host broadcasts currently pass through `toPublicGameState` (strips `submissions`/`clusters`) and expose only `submittedPlayerIds` until `HOST_REVIEW` answer reveal is explicitly implemented.
- Preserve the boundary validators in `src/types/game.ts` for Ably payloads and `SessionSnapshot` storage restores, keep all raw Ably access inside `src/hooks/` and `GameContext`, and keep all colors on CSS custom property tokens. The optional lobby quick-join QR code was intentionally deferred; the shareable quick-join link is implemented.
