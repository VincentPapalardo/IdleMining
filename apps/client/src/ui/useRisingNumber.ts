import type { GameState } from '@forge/game'
import { useEffect, useState } from 'react'
import { useGame, useSession } from '../game/index.ts'

const STEPS_PER_TICK = 10

/**
 * Étale sur le tick suivant ce que le temps a rapporté, au lieu d'un saut par seconde. Seul
 * l'affichage est interpolé. L'effet d'une action du joueur, lui, se voit tout de suite.
 */
export function useRisingNumber(select: (game: GameState) => number): number {
  const value = useGame(select)
  const lastAdvance = useSession((session) => session.lastAdvance)
  const [animation, setAnimation] = useState({ advance: lastAdvance, step: STEPS_PER_TICK })
  useEffect(() => {
    let step = 0
    const timer = setInterval(() => {
      step += 1
      setAnimation({ advance: lastAdvance, step })
      if (step === STEPS_PER_TICK) clearInterval(timer)
    }, 1_000 / STEPS_PER_TICK)
    return () => clearInterval(timer)
  }, [lastAdvance])

  if (!lastAdvance) return value
  const gain = Math.max(0, select(lastAdvance.after) - select(lastAdvance.before))
  const step = animation.advance === lastAdvance ? animation.step : 0
  return Math.max(0, value - gain * (1 - step / STEPS_PER_TICK))
}
