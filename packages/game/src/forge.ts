import type { MaterialId } from './content/materials.ts'
import { QUALITY_IDS, type QualityId } from './content/qualities.ts'
import { recipeOf, WEAPON_IDS, WEAPONS, type WeaponId } from './content/weapons.ts'
import { weaponPrice } from './economy.ts'
import { drawQuality } from './random.ts'
import type { Draft, GameState, Station } from './state.ts'

/** Arrondi au centième : sans lui, dix fois 0,4 donne 3,9999… et il manque une unité à la forge. */
export function addStock(state: Draft, material: MaterialId, amount: number): void {
  const entry = state.materials[material]
  entry.stock = Math.round((entry.stock + amount) * 100) / 100
}

/** Lance l'arme choisie si le poste est libre et qu'il y a de quoi en forger au moins une. */
export function tryStartBatch(state: Draft, station: Station): void {
  const { weapon } = station
  if (!weapon || station.batch) return

  const needs = recipeOf(weapon)
  const quantity = needs.reduce(
    (max, [id, need]) => Math.min(max, Math.floor(state.materials[id].stock / need)),
    state.anvilLevel,
  )
  if (quantity === 0) return

  for (const [id, need] of needs) addStock(state, id, -need * quantity)
  const number = state.weapons[weapon].batchesStarted++
  station.batch = { weapon, number, quantity, ticksLeft: WEAPONS[weapon].duration }
}

export function advanceBatch(state: Draft, station: Station): void {
  const { batch } = station
  if (!batch) return
  batch.ticksLeft -= 1
  if (batch.ticksLeft > 0) return
  const quality = drawQuality(state.seed, batch.weapon, batch.number)
  state.weapons[batch.weapon].inventory[quality] += batch.quantity
  station.batch = null
}

/** Qualité de la dernière fournée terminée de cette arme, ou `null` s'il n'y en a pas encore. */
export function lastQuality(state: GameState, weapon: WeaponId): QualityId | null {
  const inProgress = new Set(
    state.stations.flatMap(({ batch }) => (batch?.weapon === weapon ? [batch.number] : [])),
  )
  // Même durée pour toutes : les fournées d'une arme finissent dans l'ordre de leurs numéros.
  let number = state.weapons[weapon].batchesStarted - 1
  while (inProgress.has(number)) number--
  return number < 0 ? null : drawQuality(state.seed, weapon, number)
}

export function inventoryValue(state: GameState): number {
  let value = 0
  for (const weapon of WEAPON_IDS) {
    const { inventory, mastery } = state.weapons[weapon]
    for (const quality of QUALITY_IDS) {
      value += inventory[quality] * weaponPrice(weapon, mastery, quality)
    }
  }
  return value
}

export function sellInventory(state: Draft): void {
  const income = inventoryValue(state)
  state.coins += income
  state.totalEarned += income
  for (const weapon of WEAPON_IDS) {
    for (const quality of QUALITY_IDS) state.weapons[weapon].inventory[quality] = 0
  }
}
