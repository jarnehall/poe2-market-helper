import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import type { Game } from '../types'

interface GameContextValue {
  game: Game
}

const GameContext = createContext<GameContextValue | null>(null)

// The app only covers POE2 now, but `game` is still threaded through as
// the backend's ?game= value and the localStorage key prefix ("poe2:..."),
// so existing users keep their saved settings.
export function GameProvider({ children }: { children: ReactNode }) {
  const game: Game = 'poe2'

  return <GameContext.Provider value={{ game }}>{children}</GameContext.Provider>
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext)
  if (!context) {
    throw new Error('useGame must be used within a GameProvider')
  }
  return context
}
