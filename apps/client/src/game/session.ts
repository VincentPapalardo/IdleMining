import {
  type Action,
  advance,
  applyAction,
  createInitialState,
  type GameState,
  MAX_CATCH_UP_TICKS,
  restoreState,
} from '@forge/game'
import { createStore } from 'zustand'
import type { Storage } from '../platform/storage.ts'

const SAVE_KEY = 'forge-idle.save'
const TICK_MS = 1_000
const TICKS_BETWEEN_SAVES = 5

export type Session = {
  /** `elsewhere` : un autre onglet joue déjà. `unreadable` : sauvegarde gardée telle quelle. */
  status: 'loading' | 'elsewhere' | 'unreadable' | 'playing'
  /** `null` tant que `status` ne vaut pas `playing` : c'est ce qui interdit toute écriture. */
  game: GameState | null
  /** Dernier passage du temps. Distingue ce qu'il a rapporté de l'effet des actions du joueur. */
  lastAdvance: { before: GameState; after: GameState } | null
  saveFailed: boolean
}

/** Partie en cours : la charge, la fait avancer avec l'horloge et la sauvegarde. */
export function createSession(storage: Storage) {
  const store = createStore<Session>(() => ({
    status: 'loading',
    game: null,
    lastAdvance: null,
    saveFailed: false,
  }))
  /** Instant du dernier tick joué. La fraction de seconde écoulée depuis n'est jamais perdue. */
  let lastTickAt = 0
  let savedTick = 0

  async function start(): Promise<void> {
    try {
      const text = await storage.read(SAVE_KEY)
      const save = text === null ? newSave() : JSON.parse(text)
      const game = restoreState(save.state)
      const { ticks, at } = elapse(save.savedAt, Date.now())
      lastTickAt = at
      savedTick = game.tick
      store.setState({ status: 'playing', game: advance(game, ticks) })
    } catch (error) {
      console.error(error)
      store.setState({ status: 'unreadable' })
      return
    }
    loop()
  }

  function loop(): void {
    wake()
    setTimeout(loop, lastTickAt + TICK_MS - Date.now())
  }

  /** Rattrape le temps écoulé, quel que soit le retard du minuteur. */
  function wake(): void {
    const { game } = store.getState()
    if (!game) return
    const { ticks, at } = elapse(lastTickAt, Date.now())
    lastTickAt = at
    if (ticks === 0) return
    const after = advance(game, ticks)
    store.setState({ game: after, lastAdvance: { before: game, after } })
    if (after.tick - savedTick >= TICKS_BETWEEN_SAVES) save()
  }

  /** Rattrape d'abord le temps écoulé : l'action s'applique au présent, comme chez le serveur. */
  function dispatch(action: Action): void {
    wake()
    const { game } = store.getState()
    if (game) store.setState({ game: applyAction(game, action) })
  }

  function save(): void {
    const { game } = store.getState()
    if (!game) return
    savedTick = game.tick
    storage.write(SAVE_KEY, JSON.stringify({ savedAt: lastTickAt, state: game })).then(
      () => store.setState({ saveFailed: false }),
      () => store.setState({ saveFailed: true }),
    )
  }

  return { store, start, wake, save, dispatch }
}

function newSave() {
  const [seed = 0] = crypto.getRandomValues(new Uint32Array(1))
  return { savedAt: Date.now(), state: createInitialState(seed) }
}

/** Ticks écoulés depuis `since`, et instant du dernier d'entre eux. */
function elapse(since: number, now: number): { ticks: number; at: number } {
  const ticks = Math.floor((now - since) / TICK_MS)
  if (ticks >= 0 && ticks <= MAX_CATCH_UP_TICKS) return { ticks, at: since + ticks * TICK_MS }
  // Absence trop longue, ou horloge reculée : attendre l'ancienne heure figerait la partie.
  return { ticks: ticks > MAX_CATCH_UP_TICKS ? MAX_CATCH_UP_TICKS : 0, at: now }
}
