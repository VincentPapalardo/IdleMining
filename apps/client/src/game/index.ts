import type { GameState, WeaponId } from '@forge/game'
import { useStore } from 'zustand'
import { whenAlone } from '../platform/single-tab.ts'
import { webStorage } from '../platform/storage.ts'
import { createSession, type Session } from './session.ts'

const { store, start, wake, save, dispatch } = createSession(webStorage)

export { dispatch }

/** Donne cette arme à forger à un poste, ou à tous si `target` est `null`. */
export function forgeWeapon(weapon: WeaponId, target: number | null): void {
  store.getState().game?.stations.forEach((_, station) => {
    if (target === null || target === station) dispatch({ type: 'forge', station, weapon })
  })
}

/** Lancé une seule fois, hors de React : la partie dure autant que la page. */
export function startGame(): void {
  document.addEventListener('visibilitychange', () => (document.hidden ? save() : wake()))
  addEventListener('pagehide', save)
  // Page ressortie du cache du navigateur : un autre onglet a pu jouer entre-temps.
  addEventListener('pageshow', (event) => {
    if (event.persisted) location.reload()
  })
  void whenAlone(start, () => store.setState({ status: 'elsewhere' }))
}

export function useSession<T>(selector: (session: Session) => T): T {
  return useStore(store, selector)
}

/** Réservé aux composants affichés quand `status` vaut `playing`. */
export function useGame<T>(selector: (game: GameState) => T): T {
  return useStore(store, ({ game }) => {
    if (!game) throw new Error('useGame needs a running game')
    return selector(game)
  })
}
