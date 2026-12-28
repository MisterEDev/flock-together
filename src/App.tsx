import { useState } from 'react'
import MainMenu from './components/MainMenu'
import type { Role } from './types/game'

type EntryScreen = { kind: 'menu' } | { kind: 'lobby'; role: Role }

interface PlaceholderLobbyProps {
  role: Role
  onBack: () => void
}

function PlaceholderLobby({ role, onBack }: PlaceholderLobbyProps) {
  const isHost = role === 'host'

  return (
    <div className="flex min-h-svh items-center justify-center bg-base px-4 py-10 font-display text-ink">
      <main className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 text-center shadow-xl sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">
          {isHost ? 'Host lobby' : 'Player lobby'}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
          {isHost ? 'Host Game' : 'Join Game'}
        </h1>
        <p className="mt-3 text-sm text-muted">
          {isHost
            ? 'Room code generation, live presence, and player kick controls arrive in the next feature.'
            : 'Room code entry, display name, and live roster join arrive in the next feature.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 min-h-11 rounded-2xl border border-line bg-accent px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-line"
        >
          Back to Menu
        </button>
      </main>
    </div>
  )
}

function App() {
  const [screen, setScreen] = useState<EntryScreen>({ kind: 'menu' })

  if (screen.kind === 'menu') {
    return (
      <MainMenu
        onHostGame={() => setScreen({ kind: 'lobby', role: 'host' })}
        onJoinGame={() => setScreen({ kind: 'lobby', role: 'player' })}
      />
    )
  }

  return (
    <PlaceholderLobby
      role={screen.role}
      onBack={() => setScreen({ kind: 'menu' })}
    />
  )
}

export default App
