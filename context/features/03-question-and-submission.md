# Feature 03 — Question & Submission Loop

## Goal

Implement the core playable round loop for **Flock Together**: a hardcoded prompt bank, Host-authoritative question broadcast and countdown timer, hidden mobile-first Player answer submissions, live submission progress tracking, and a clean transition into `HOST_REVIEW` once everyone locks in or the timer expires.

## Scope

### In Scope

- Hardcoded starter prompt bank in `src/data/prompts.ts` (avoiding repeats within a single game session).
- Host-authoritative timer and round transition logic (`LOBBY` → `QUESTION` → `SUBMISSION` → `HOST_REVIEW`) using `GameContext` and the existing `02a` Ably hooks.
- **Host View (`QUESTION` / `SUBMISSION`):** Current prompt card, round number, countdown timer bar/display, live **locked-in progress** (e.g., `3 / 5 Locked In` with player chips updating without revealing answer text), and a manual **Close Submissions Early** control.
- **Player View (`QUESTION` / `SUBMISSION`):** Current prompt display, single-line text input with character limit and submit button, and a full-bleed **"Locked In"** waiting state that prevents duplicate edits after submission.
- Basic answer sanitization on submit (trim whitespace, reject empty strings) while preserving `rawAnswer` alongside `normalizedAnswer` (`trim` + `lowercase`).

### Out of Scope

- Tier 2 fuzzy clustering (`fast-levenshtein`), manual Host merge/split override UI, or `HOST_REVIEW` screen layout (Feature 04).
- Score calculation, leaderboard reveals, `canvas-confetti`, Goose reassignment, or tie-breaker rounds (Feature 05).
- User-submitted custom prompts or external prompt databases.

## File Targets

- `src/data/prompts.ts`
- `src/components/host/HostRoundView.tsx`
- `src/components/player/PlayerSubmitView.tsx`
- `src/components/shared/TimerBadge.tsx`
- `src/context/GameContext.tsx` *(extend with `SUBMIT_ANSWER`, `ADVANCE_PHASE`, and timer tick handling)*
- `src/App.tsx` *(wire `QUESTION` and `SUBMISSION` phase routing)*

## State & Event Contracts

- **Client -> Host (`SUBMIT_ANSWER`):** `{ type: 'SUBMIT_ANSWER', playerId, rawAnswer, submittedAt }`.
- **Host -> Room (`PHASE_CHANGE` / `STATE_SYNC`):** Updates `phase`, `roundNumber`, `prompt`, `timeRemaining`, and the list of `playerIds` who have locked in.
- **Privacy Invariant:** Until `HOST_REVIEW`, the Host must **never** broadcast `rawAnswer` or `normalizedAnswer` values back to Players—only lock-in status (`submittedPlayerIds`).

## Invariants & Edge Cases

- No hardcoded hex values; use the pond palette CSS custom properties from `src/index.css` (`--bg-base`, `--bg-surface`, `--bg-header`, `--bg-bar`, `--bg-highlight`, `--text-primary`, `--text-muted`, `--accent-primary`, `--accent-gold`, `--border-default`, `--state-success`, `--state-error`).
- **One submission per player per round:** Ignore duplicate `SUBMIT_ANSWER` events from the same `playerId` once locked in.
- **Late / disconnected players:** When the timer hits `0` (or all currently connected players lock in), automatically transition to `HOST_REVIEW` with whatever submissions arrived.
- **Refresh recovery:** If a player refreshes after locking in during the same round, restore their "Locked In" state from the Host's `STATE_SYNC` so they aren't asked to resubmit.
- **No raw Ably calls in UI components:** Route all sends/subscriptions through `GameContext` and `useAblyRoom`.

## Verification Steps

1. Host starts a game from `LOBBY` and confirms `QUESTION` / `SUBMISSION` broadcasts the prompt and countdown timer to all connected Player tabs.
2. Players submit answers and immediately see the **"Locked In"** state; verify Host sees the locked-in counter increment without exposing answer text to other Players.
3. Test early close by Host, natural timer expiration (`0`), and a full-room lock-in—all three must transition cleanly to `HOST_REVIEW`.
4. Confirm empty/whitespace-only answers are blocked inline and duplicate submissions from the same player are ignored.
5. Run `npm run build` and verify zero TypeScript 6 strict-mode errors, then update `context/progress-tracker.md`.