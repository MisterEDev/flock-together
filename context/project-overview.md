# Flock Together

## Overview

Flock Together is a real-time, multiplayer browser party game inspired by *Herd Mentality*, built for friends, families, and small groups playing on a shared screen and mobile phones. Players try to match the group's most popular answer rather than guess a single "correct" one, eliminating the friction of local servers, app installs, or paid hosting by running as a zero-cost static SPA with Ably real-time messaging and a Host-authoritative client.

## Goals

1. Deliver a shareable, playable end-to-end demo link at **$0** hosting and messaging cost.
2. Support full multiplayer round loops (lobby, question broadcast, hidden submissions, clustering, manual host overrides, scoring, Goose tracking, and tie-breakers) with sub-second state updates over Ably `room-<code>` channels.
3. Keep automated string-matching accurate enough to group common typos while guaranteeing Host manual merge/split control before scores commit.

## Core User Flow

1. User opens the Main Menu (`MAIN_MENU`) and chooses **Host Game**, **Join Game**, or **How to Play**.
2. Host creates a room with a 6-character code (`LOBBY`), enters presence on `room-<code>`, and shares the code/link; players enter the room code and display name to join the live roster.
3. Host starts the game and advances through questions (`QUESTION` → `SUBMISSION`), where players submit hidden answers and see a "Locked In" state.
4. Host reviews candidate answer clusters (`HOST_REVIEW`), manually merging or splitting groups as needed, then commits scores (`SCORES`).
5. Largest cluster(s) earn +1 point (ties both award +1), Goose rules update eligibility, and if the game ends in a 1st–2nd place tie, an all-player tie-breaker triggers with a full-screen color shift before looping or reaching `GAME_OVER`.

## Features

### Room & Presence

- 6-character room code generation and Ably channel/presence tracking (`enter`/`leave`).
- Unified `Lobby` view (`host` vs. `player`) with Host kick controls and start trigger.
- Lightweight `sessionStorage`/`localStorage` reconnect restore for accidental refreshes or mobile screen sleeps.

### Clustering, Scoring & Tie-Breaker

- Tier 1 normalization (trim, lowercase, strip punctuation, collapse spaces) and Tier 2 `fast-levenshtein` grouping.
- Interactive Host override UI to split or merge clusters prior to scoring.
- Flock majority scoring (including tied top clusters), Goose penalty tracking, and sudden-death all-player tie-breaker with a semantic full-screen color shift.

## Scope

### In Scope

- Static Vite 8 + React 19 + TypeScript 6 + Tailwind CSS v4 SPA deployed to a free host (Vercel/Netlify).
- Hardcoded prompt sets, Host-authoritative timers/clustering/scoring, and `canvas-confetti` reveal effects.
- Features 01–05 vertical slices through a playable shareable demo.

### Out of Scope

- User accounts, authentication systems, or external databases.
- Paid Ably tiers, dedicated backend game servers, or persistent cross-session match history.
- Custom user-uploaded media libraries, monetization, or native mobile apps.

## Success Criteria

1. A Host and at least two Players on separate devices/tabs can create a room, join via code, complete multiple rounds, and finish a game via a deployed URL.
2. Host can manually merge and split clustered answers in `HOST_REVIEW` and see those changes reflected in committed scores.
3. Tied largest clusters both award +1, Goose status blocks winning until passed, and a 1st–2nd place endgame tie triggers the all-player tie-breaker color shift cleanly.