import type { MaterialId } from './content/materials.ts'
import { QUALITY_IDS } from './content/qualities.ts'
import { WEAPON_IDS, WEAPONS } from './content/weapons.ts'
import { weaponPrice } from './economy.ts'
import { drawQuality } from './random.ts'
import type { Draft, Station } from './state.ts'

/** Arrondi au centième : sans lui, dix fois 0,4 donne 3,9999… et il manque une unité à la forge. */
export function addStock(state: Draft, material: MaterialId, amount: number): void {
  const entry = state.materials[material]
  entry.stock = Math.round((entry.stock + amount) * 100) / 100
}

/** Lance l'arme choisie si le poste est libre et qu'il y a de quoi en forger au moins une. */
export function tryStartBatch(state: Draft, station: Station): void {
  const { weapon } = station
  if (!weapon || station.batch) return

  const { recipe, duration } = WEAPONS[weapon]
  const needs = Object.entries(recipe) as [MaterialId, number][]
  const quantity = needs.reduce(
    (max, [id, need]) => Math.min(max, Math.floor(state.materials[id].stock / need)),
    state.anvilLevel,
  )
  if (quantity === 0) return

  for (const [id, need] of needs) addStock(state, id, -need * quantity)
  const number = state.weapons[weapon].batchesStarted++
  station.batch = { weapon, number, quantity, ticksLeft: duration }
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

export function sellInventory(state: Draft): void {
  for (const weapon of WEAPON_IDS) {
    const { inventory, mastery } = state.weapons[weapon]
    for (const quality of QUALITY_IDS) {
      const income = inventory[quality] * weaponPrice(weapon, mastery, quality)
      state.coins += income
      state.totalEarned += income
      inventory[quality] = 0
    }
  }
}
