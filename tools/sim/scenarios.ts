import { Robot } from './robot.ts'
import { Session } from './session.ts'

const MINUTE = 60
const HOUR = 3600

/** `play` : clics par seconde et secondes entre deux décisions. Sans `play`, le joueur est absent. */
export type Phase = { duration: number; play?: { clicks: number; every: number } }

const ACTIVE = { clicks: 5, every: 1 }
const DAYS = 3

/** Les deux profils de GAME_DESIGN.md. */
export const SCENARIOS: Record<string, Phase[]> = {
  '1 h active puis 6 × 4 min par jour': [
    { duration: HOUR, play: ACTIVE },
    ...Array.from({ length: 6 * DAYS }, () => [
      { duration: 4 * HOUR - 4 * MINUTE },
      { duration: 4 * MINUTE, play: ACTIVE },
    ]).flat(),
  ],
  // Il clique pour lancer sa partie, puis jette un œil toutes les 10 s sans plus cliquer.
  'Second écran 6 h par jour': Array.from({ length: DAYS }, (_, day): Phase[] => [
    ...(day === 0 ? [{ duration: 10 * MINUTE, play: ACTIVE }] : []),
    { duration: 6 * HOUR, play: { clicks: 0, every: 10 } },
    { duration: 18 * HOUR },
  ]).flat(),
}

export function simulate(phases: readonly Phase[], seed: number): Session {
  const session = new Session(seed)
  const robot = new Robot(session)
  for (const { duration, play } of phases) {
    if (!play) {
      robot.play(0)
      session.wait(duration)
      continue
    }
    for (let elapsed = 0; elapsed < duration; elapsed += play.every) {
      robot.play(play.clicks)
      session.wait(play.every)
    }
  }
  return session
}
