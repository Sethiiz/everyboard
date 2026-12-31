import { createContext, useContext, useSyncExternalStore } from 'react'
import type { Board } from './board'

export const BoardCtx = createContext<Board | null>(null)

export function useBoard() {
  const b = useContext(BoardCtx)
  if (!b) throw new Error('useBoard precisa de um BoardCtx')
  useSyncExternalStore(b.subscribe, b.snapshot)
  return b
}
