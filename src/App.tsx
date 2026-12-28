import { useCallback, useState } from 'react'
import HostRoundView from './components/host/HostRoundView'
import Lobby from './components/Lobby'
import MainMenu from './components/MainMenu'
import PlayerSubmitView from './components/player/PlayerSubmitView'
import { useGame } from './context/useGame'
import type { GamePhase, Role } from './types/game'

type AppScreen = { kind: 'menu' } | { kind: 'lobby'; view: Role }

interface PhasePlaceholderProps {
  phase: GamePhase
  roomCode: string | null
  onExit: () => void
}

function PhasePlaceholder({
  phase,
  roomCode,
  onExit,
}: PhasePlaceholderProps) {
  const heading =
    phase === 'HOST_REVIEW'
      ? 'Submissions locked'
      : phase === 'SCORES'
        ? 'Scores'
        : phase === 'TIE_BREAKER'
          ? 'Tie-breaker'
          : phase === 'GAME_OVER'
            ? 'Game over'
            : phase
  const detail =
    phase === 'HOST_REVIEW'
      ? 'The host is reviewing the flock\u2019s answers. Cluster review and scoring arrive in the next feature.'
      : 'This phase is ready for the next feature.'

  return (
    <div
      data-phase={phase}
      className="flex min-h-svh items-center justify-center bg-base px-4 py-10 font-display text-ink"
    >
      <main className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 text-center shadow-xl sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
          {roomCode ? `Room ${roomCode}` : 'Flock Together'}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
          {heading}
        </h1>
        <p className="mt-3 text-sm text-muted">{detail}</p>
        <button
          type="button"
          onClick={onExit}
          className="mt-6 min-h-11 rounded-2xl border border-line bg-accent px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
        >
          Back to Menu
        </button>
      </main>
    </div>
  )
}

function App() {
  const {
    role,
    roomCode,
    inviteRoomCode,
    phase,
    createRoom,
    leaveRoom,
  } = useGame()

  const [screen, setScreen] = useState<AppScreen>(() => {
    if (role && roomCode) return { kind: 'lobby', view: role }
    if (inviteRoomCode) return { kind: 'lobby', view: 'player' }
    return { kind: 'menu' }
  })

  const handleExitToMenu = useCallback(() => {
    leaveRoom()
    setScreen({ kind: 'menu' })
  }, [leaveRoom])

  function handleHostGame() {
    const result = createRoom()
    if (!result.ok) return

    setScreen({ kind: 'lobby', view: 'host' })
  }

  function handleJoinGame() {
    setScreen({ kind: 'lobby', view: 'player' })
  }

  if (screen.kind === 'menu') {
    return (
      <MainMenu onHostGame={handleHostGame} onJoinGame={handleJoinGame} />
    )
  }

  if (phase === 'QUESTION' || phase === 'SUBMISSION') {
    if (role === 'host') {
      return <HostRoundView onExit={handleExitToMenu} />
    }

    return <PlayerSubmitView onExit={handleExitToMenu} />
  }

  if (phase !== 'LOBBY') {
    return (
      <PhasePlaceholder
        phase={phase}
        roomCode={roomCode}
        onExit={handleExitToMenu}
      />
    )
  }

  return (
    <Lobby
      view={screen.view}
      onExit={handleExitToMenu}
    />
  )
}

export default App
