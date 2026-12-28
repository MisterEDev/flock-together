# Progress Tracker

Update this file after every meaningful implementation
change.

## Current Phase

- Not started (spec scaffolding only)

## Current Goal

- Finalize the starter context files and `src/types/game.ts` contracts before building Feature 01 (Main Menu).

## Completed

- None yet.

## In Progress

- None yet.

## Next Up

- Feature 01 — Main Menu (`src/components/MainMenu.tsx`) with shoreline/pondside theme, Host Game / Join Game / How to Play entry points, and clean `npm run build` verification.

## Open Questions

- **Ably Auth for Demo Deployment:** Use a restricted client key in Vite env vars for initial testing, or add a free serverless token endpoint (e.g., Vercel/Netlify function) before public sharing?
- **Tie-Breaker Mechanics:** In the 1st–2nd place tie-breaker round, do all players still earn +1 for the largest cluster (or sudden-death elimination/win on a single round), and can a player holding the Goose still win or trigger the tie-breaker?
- **Multi-Way Ties:** How should 3+ way ties at the top of the leaderboard or ties on the Goose penalty be handled?
- **Host Refresh Recovery:** Should the Host persist light room snapshots in `sessionStorage` to recover from accidental reloads, or keep strict in-memory authority for the first playable demo?

## Architecture Decisions

- **Ably on the $0 Free Tier:** Kept Ably (`ably` / `ably/react`) because its free tier covers up to 6M messages/month and 500 MAUs without requiring a backend server or risking free-database pause behavior.
- **Static SPA + Host Authority:** Kept the client-only Host-authoritative architecture on Vite 8 + React 19 + TypeScript 6 + Tailwind CSS v4 (`@tailwindcss/vite`) to preserve the $0 hosting budget and avoid cold-start delays.
- **Isolated Transport & Pure State:** Keep Ably channel/presence bindings inside hooks/services and drive clustering, scoring, and phase transitions through pure TypeScript logic.
- **Tied Majority & Tie-Breaker Theme:** Tied largest clusters both award points, and a 1st–2nd place tie at game end enters an all-player tie-breaker with a full-screen color shift.

## Session Notes

- Starter repo is currently blank/unbuilt (specs only; no application code or vertical slices implemented yet).
- Next session should start with Feature 01 only after confirming `src/types/game.ts` and checking that `npm run build` passes cleanly.