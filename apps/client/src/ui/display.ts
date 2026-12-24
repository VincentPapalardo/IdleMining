/**
 * Taille CSS d'un sprite dont la largeur native est `base` : proche de × 2, avec un nombre entier
 * de pixels physiques par pixel de sprite. Voir « Affichage » dans docs/ART_DIRECTION.md.
 */
export function spriteCssSize(base: number, dpr = window.devicePixelRatio): number {
  return (base * Math.max(1, Math.round(2 * dpr))) / dpr
}

/** Tient à jour `--px`, la taille d'un pixel de sprite, si la densité change (zoom, autre écran). */
export function trackSpriteScale(): void {
  document.documentElement.style.setProperty('--px', `${spriteCssSize(1)}px`)
  matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener(
    'change',
    trackSpriteScale,
    { once: true },
  )
}

export function pauseAnimationsWhenHidden(): void {
  document.addEventListener('visibilitychange', () => {
    document.documentElement.toggleAttribute('data-hidden', document.hidden)
  })
}
