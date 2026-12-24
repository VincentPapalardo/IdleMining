import { useGame } from '../game/index.ts'

/** Contenus débloqués, plus le suivant comme objectif. `ids` est rangé par ordre de déblocage. */
export function useVisible<T extends string>(ids: T[], content: Record<T, { unlockAt: number }>) {
  const unlocked = useGame(
    ({ totalEarned }) => ids.filter((id) => totalEarned >= content[id].unlockAt).length,
  )
  return ids.slice(0, unlocked + 1).map((id, i) => ({ id, locked: i >= unlocked }))
}
