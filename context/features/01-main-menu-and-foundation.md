# Feature 01 — Main Menu & Foundation

## Goal

Establish the single-source-of-truth TypeScript types, CSS custom property tokens, and the shoreline/pondside Main Menu screen for **Flock Together** on the blank Vite 8 + React 19 + TypeScript 6 + Tailwind v4 starter, without wiring Ably networking hooks yet.

## Scope

### In Scope

- Canonical TypeScript interfaces and union types in `src/types/game.ts` (`GamePhase`, `Role`, `Player`, `Submission`, `AnswerCluster`, `GameState`, `TieBreakerState`, `SessionSnapshot`, and discriminated `ClientEvent` / `HostEvent` payloads).
- CSS custom property tokens and semantic `[data-theme="tiebreaker"]` override wiring in `src/index.css` (using `@import "tailwindcss";`, no `tailwind.config.js`).
- `src/components/MainMenu.tsx` with the shoreline/pondside theme, decorative lily pads, and **Host Game**, **Join Game**, and **How to Play** actions.
- Lightweight `How to Play` modal covering Flock majority, the Goose penalty, and the all-player tie-breaker color shift.
- Minimal `src/App.tsx` shell switching cleanly between `MAIN_MENU` and placeholder entry states for Host/Player lobby flows.

### Out of Scope

- Ably channel/presence hooks (`useAblyRoom`, `usePresence`) or `/api/ably-token` serverless handler.
- Lobby room-code generation, player roster, or kick controls (Feature 02).
- Question/Submission loop, clustering utils, scoring reducer, or tie-breaker gameplay logic (Features 03–05).

## File Targets

- `src/types/game.ts`
- `src/index.css`
- `src/components/MainMenu.tsx`
- `src/App.tsx`

## Data & Event Contracts (`src/types/game.ts`)

- **`GamePhase`**: `'MAIN_MENU' | 'LOBBY' | 'QUESTION' | 'SUBMISSION' | 'HOST_REVIEW' | 'SCORES' | 'TIE_BREAKER' | 'GAME_OVER'`
- **`Role`**: `'host' | 'player'`
- **`Player`**: `id`, `name`, `score`, `hasGoose`, `connected`, `joinedAt`
- **`Submission`**: `id`, `playerId`, `rawAnswer`, `normalizedAnswer`, `submittedAt`
- **`AnswerCluster`**: `id`, `canonicalLabel`, `submissionIds`, `playerIds`, `isMajority`, `isGooseCandidate`
- **`TieBreakerState`**: `active`, `contenderIds`, `round`, `maxRounds`, `winnerId`
- **`GameState`**: `roomCode`, `phase`, `targetScore`, `roundNumber`, `prompt`, `timeRemaining`, `players`, `submissions`, `clusters`, `gooseHolderId`, `tieBreaker`, `winnerIds`
- **Ably Events (discriminated unions)**:
  - Client -> Host: `JOIN_ROOM`, `SUBMIT_ANSWER`, `REQUEST_SYNC`
  - Host -> Room: `STATE_SYNC`, `PHASE_CHANGE`, `CLUSTERS_UPDATED`, `PLAYER_KICKED`, `GAME_OVER`

## Invariants & Edge Cases

- No `any` types; validate unknown incoming Ably payloads and storage snapshots by discriminating `type` and required fields.
- All UI colors reference CSS custom property tokens from `src/index.css` — no hardcoded hex values in components.
- Goose eligibility rules remain represented in state (`gooseHolderId` blocks victory claims, while contenders may still enter `TIE_BREAKER`).

## Verification Steps

1. Confirm `src/types/game.ts` compiles under TypeScript 6 strict mode with zero errors.
2. Confirm `src/index.css` defines all base tokens and `[data-theme="tiebreaker"]` overrides.
3. Verify `MainMenu.tsx` renders cleanly on desktop and mobile viewports, and **How to Play** opens/closes properly.
4. Run `npm run build` and verify clean Vite 8 bundling.
5. Update `context/progress-tracker.md` once complete.