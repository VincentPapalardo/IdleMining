import { WEAPON_IDS } from '@forge/game'

const MINUTE = 60
const HOUR = 3600

/** `ok` vaut `null` si le contenu nécessaire n'existe pas encore. */
export type Check = { name: string; ok: boolean | null }

/** Les bornes de GAME_DESIGN.md, section « Résultats de simulation ». */
export function checkBounds(
  novelties: ReadonlyMap<string, number>,
  weapons: readonly string[] = WEAPON_IDS,
): Check[] {
  const at = (name: string) => novelties.get(name) ?? Number.POSITIVE_INFINITY

  const automation = Math.min(at('vendeur'), at('apprenti'))

  const horizon = 30 * MINUTE
  const dates = [...novelties.values()].filter((tick) => tick < horizon).sort((a, b) => a - b)
  const waits = [...dates, horizon].map((tick, i) => tick - (dates[i - 1] ?? 0))

  const last = at('runeblade')
  return [
    {
      name: 'première automatisation entre 1 et 5 min',
      ok: automation >= MINUTE && automation <= 5 * MINUTE,
    },
    {
      name: 'jamais plus de 15 min sans nouveauté pendant les 30 premières minutes',
      ok: Math.max(...waits) <= 15 * MINUTE,
    },
    {
      name: 'lame runique entre 12 h et 3 jours',
      ok: weapons.includes('runeblade') ? last >= 12 * HOUR && last <= 72 * HOUR : null,
    },
  ]
}
