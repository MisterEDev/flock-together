# Feature 02b — Unified Lobby UI & Roster Controls

## Goal

Build the unified `Lobby` component (`view: 'host' | 'player'`) using the pond color tokens from `src/index.css`, giving Hosts room-sharing/kick/start controls and Players a mobile-first waiting experience.

## Scope

### In Scope

- `src/components/Lobby.tsx` supporting `view: 'host' | 'player'`.
- **Host Lobby:** Room code card (copyable + optional quick-join QR code), live player chip grid, kick action per player, minimum-player check, and **Start Game** button transitioning to `QUESTION`.
- **Player Lobby:** Room code & display name join form (when not yet joined), live roster count/chips, reconnect status indicator, and waiting state message.
- Shared reusable primitives in `src/components/shared/` (e.g., player chip, room code badge, kick confirmation dialog) styled strictly via CSS custom properties.

### Out of Scope

- Raw Ably channel/presence wiring inside `Lobby.tsx` (must consume `GameContext` and `02a` hooks).
- Question prompts, answer inputs, clustering overrides, or scoring (Features 03–05).

## File Targets

- `src/components/Lobby.tsx`
- `src/components/shared/PlayerChip.tsx`
- `src/components/shared/ConfirmDialog.tsx`
- `src/App.tsx` *(wire `LOBBY` phase routing)*

## Invariants & Edge Cases

- No hardcoded hex colors; use the pond palette tokens in `src/index.css` (`--bg-base`, `--bg-surface`, `--bg-header`, `--bg-bar`, `--bg-highlight`, `--text-primary`, `--text-muted`, `--accent-primary`, `--accent-gold`, `--border-default`).
- Host-only controls (kick, Start Game) must be strictly gated by `role === 'host'`.
- Handle duplicate display names or empty submissions gracefully with inline validation.5

## Verification Steps

1. Render both Host and Player views in the browser and verify mobile-first responsiveness on Player view.
2. Test kicking a player from the Host lobby and confirm the kicked player exits the roster cleanly.
3. Verify `npm run build` passes and update `context/progress-tracker.md`.