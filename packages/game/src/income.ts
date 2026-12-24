import { MATERIAL_IDS } from './content/materials.ts'
import { QUALITIES, QUALITY_IDS } from './content/qualities.ts'
import { recipeOf, WEAPONS, type WeaponId } from './content/weapons.ts'
import { mineRate, weaponPrice } from './economy.ts'
import type { GameState } from './state.ts'

/** Ce que la qualité ajoute au prix, en moyenne sur les tirages. */
export const AVERAGE_QUALITY = QUALITY_IDS.reduce(
  (sum, id) => sum + (QUALITIES[id].weight / 1000) * QUALITIES[id].priceMultiplier,
  0,
)

/**
 * Écus par seconde quand les postes tournent sans arrêt et que tout est vendu, avec les mines pour
 * seule source de matériaux. `weapons` : l'arme de chaque poste, par défaut celle choisie.
 *
 * Un matériau qui manque ralentit d'autant toutes les armes qui l'utilisent. Avec des armes
 * différentes, le vrai revenu peut être un peu plus haut, jamais plus bas.
 */
export function incomePerSecond(
  state: GameState,
  weapons: readonly (WeaponId | null)[] = state.stations.map(({ weapon }) => weapon),
): number {
  const forging = weapons.filter((weapon) => weapon !== null)
  const perSecond = (weapon: WeaponId) => state.anvilLevel / WEAPONS[weapon].duration

  const needs = new Map(MATERIAL_IDS.map((id) => [id, 0]))
  for (const weapon of forging) {
    for (const [id, need] of recipeOf(weapon)) {
      needs.set(id, (needs.get(id) ?? 0) + need * perSecond(weapon))
    }
  }
  return forging.reduce((income, weapon) => {
    const supply = recipeOf(weapon).map(
      ([id]) => mineRate(id, state.materials[id].mineLevel) / (needs.get(id) ?? 0),
    )
    const price = weaponPrice(weapon, state.weapons[weapon].mastery, 'common') * AVERAGE_QUALITY
    return income + Math.min(1, ...supply) * perSecond(weapon) * price
  }, 0)
}

/** Revenu ajouté par le prochain niveau de maîtrise, si tous les postes forgent cette arme. */
export function masteryGain(state: GameState, weapon: WeaponId): number {
  const { mastery } = state.weapons[weapon]
  const priceRatio =
    weaponPrice(weapon, mastery + 1, 'common') / weaponPrice(weapon, mastery, 'common')
  const weapons = state.stations.map(() => weapon)
  return incomePerSecond(state, weapons) * (priceRatio - 1)
}
