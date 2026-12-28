import { useCallback, useEffect, useState } from 'react'
import Lobby from './components/Lobby'
import MainMenu from './components/MainMenu'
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
          {phase === 'QUESTION' ? 'Question time' : phase}
        </h1>
        <p className="mt-3 text-sm text-muted">
          The lobby is ready. Question prompts and answer submission arrive in
          the next feature.
        </p>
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
    createRoom,
    leaveRoom,
    subscribeHostEvents,
  } = useGame()

  const [screen, setScreen] = useState<AppScreen>(() => {
    if (role && roomCode) return { kind: 'lobby', view: role }
    if (inviteRoomCode) return { kind: 'lobby', view: 'player' }
    return { kind: 'menu' }
  })
  const [phase, setPhase] = useState<GamePhase>('LOBBY')

  useEffect(() => {
    if (role !== 'player') return

    return subscribeHostEvents((event) => {
      if (event.type === 'PHASE_CHANGE') {
        setPhase(event.payload.phase)
      }
    })
  }, [role, subscribeHostEvents])

  const handleExitToMenu = useCallback(() => {
    leaveRoom()
    setPhase('LOBBY')
    setScreen({ kind: 'menu' })
  }, [leaveRoom])

  function handleHostGame() {
    const result = createRoom()
    if (!result.ok) return

    setPhase('LOBBY')
    setScreen({ kind: 'lobby', view: 'host' })
  }

  function handleJoinGame() {
    setPhase('LOBBY')
    setScreen({ kind: 'lobby', view: 'player' })
  }

  if (screen.kind === 'menu') {
    return (
      <MainMenu onHostGame={handleHostGame} onJoinGame={handleJoinGame} />
    )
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
      onStartGame={() => setPhase('QUESTION')}
    />
  )
}

export default App
