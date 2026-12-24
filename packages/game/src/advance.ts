import type { GameState } from './state.ts'

export function advance(state: GameState, ticks: number): GameState {
  if (!Number.isSafeInteger(ticks) || ticks < 0) {
    throw new RangeError(`ticks must be a non-negative integer, got ${ticks}`)
  }
  return { ...state, tick: state.tick + ticks }
}
