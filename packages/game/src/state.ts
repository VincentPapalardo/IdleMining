export const SCHEMA_VERSION = 1

export type GameState = {
  readonly schemaVersion: typeof SCHEMA_VERSION
  /** Nombre de ticks (1 tick = 1 seconde) simulés depuis le début de la partie. */
  readonly tick: number
}

export function createInitialState(): GameState {
  return { schemaVersion: SCHEMA_VERSION, tick: 0 }
}
