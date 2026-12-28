# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Feature 01 — Main Menu & Foundation (complete)

## Current Goal

- Feature 02 — Lobby & Ably Room/Presence (`src/components/Lobby.tsx`, `useAblyRoom`, `usePresence`, room-code generation, roster, and host kick controls).

## Completed

- Feature 01 — Main Menu & Foundation:
  - `src/types/game.ts`: canonical interfaces/unions (`GamePhase`, `Role`, `Player`, `Submission`, `AnswerCluster`, `TieBreakerState`, `GameState`, `SessionSnapshot`) plus discriminated `ClientEvent` / `HostEvent` unions and unknown-input type guards (`isGameState`, `isClientEvent`, `isHostEvent`, `isSessionSnapshot`, etc.).
  - `src/index.css`: shoreline/pondside CSS custom property tokens, `[data-theme="tiebreaker"]` semantic overrides, and Tailwind v4 `@theme inline` token utilities (no `tailwind.config.js`).
  - `src/components/MainMenu.tsx`: responsive shoreline/pondside hero with decorative lily pads, Host Game / Join Game / How to Play actions, and accessible How to Play modal covering Flock majority, Goose penalty, and all-player tie-breaker color shift.
  - `src/App.tsx`: minimal shell switching between `MAIN_MENU` and Host/Player lobby placeholders with Back to Menu.
  - `tsconfig.app.json`: explicit `"strict": true`.
  - Verified `npm run build` (TypeScript 6 strict + Vite 8) and `npm run lint` pass cleanly.

## In Progress

- None.

## Next Up

- Feature 02 — Lobby and Ably room/presence integration (6-character code generation, unified Host/Player `Lobby`, join form, roster, reconnect metadata, host kick controls; keep Ably listeners isolated in `src/hooks/`).

## Open Questions

- N/A

## Architecture Decisions

- **Ably on the $0 Free Tier:** Kept Ably (`ably` / `ably/react`) because its free tier covers up to 6M messages/month and 500 MAUs without requiring a backend server or risking free-database pause behavior.
- **Static SPA + Host Authority:** Kept the client-only Host-authoritative architecture on Vite 8 + React 19 + TypeScript 6 + Tailwind CSS v4 (`@tailwindcss/vite`) to preserve the $0 hosting budget and avoid cold-start delays.
- **Isolated Transport & Pure State:** Keep Ably channel/presence bindings inside hooks/services and drive clustering, scoring, and phase transitions through pure TypeScript logic.
- **Tied Majority & Tie-Breaker Theme:** Tied largest clusters both award points, and a 1st–2nd place tie at game end enters an all-player tie-breaker with a full-screen color shift.

- **Tie-breaker scoring:** Sudden-death round(s) with no `+1` points awarded; all players participate under the shifted tie-breaker theme, and the first contender in the largest cluster wins immediately. If contenders tie again or none match the largest cluster, run another tie-breaker question.
- **Goose & tie-breakers:** Players holding the Goose may enter and play in a tie-breaker to keep the social pressure alive, but they cannot claim victory while holding the Goose.
- **3+ way & Goose ties:** All players tied for the highest score at or past the target score enter the tie-breaker. The Goose is only assigned when there is a single unambiguous odd-one-out / minority answer—no one receives the Goose on a tie.

## Session Notes

- Feature 01 is complete; `npm run build` and `npm run lint` pass with zero errors.
- Feature 01 UI synced to the updated shoreline palette tokens (`--bg-header`, `--bg-bar`, `--bg-highlight`, `--accent-gold`) with no hardcoded colors in components.
- Before Feature 02, preserve the boundary validators in `src/types/game.ts` for Ably payloads and `SessionSnapshot` storage restores, and keep all colors on CSS custom property tokens.
