const LOCK = 'forge-idle.player'

/**
 * Appelle `play` quand aucun autre onglet ne joue, et garde la place jusqu'à la fermeture de la
 * page. Deux onglets actifs écraseraient la sauvegarde l'un de l'autre.
 */
export async function whenAlone(play: () => void, onElsewhere: () => void): Promise<void> {
  const holdForever = () => {
    play()
    return new Promise<never>(() => {})
  }
  await navigator.locks.request(LOCK, { ifAvailable: true }, (lock) => lock && holdForever())
  onElsewhere()
  await navigator.locks.request(LOCK, holdForever)
}
