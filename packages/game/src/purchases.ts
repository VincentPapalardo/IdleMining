import { MATERIALS, type MaterialId } from './content/materials.ts'
import { ANVIL, EMPLOYEE_COSTS, EXTRA_STATION_COSTS, MASTERY } from './content/upgrades.ts'
import { WEAPONS, type WeaponId } from './content/weapons.ts'
import { scaledCost } from './economy.ts'
import type { Draft, GameState } from './state.ts'

export type Purchase =
  | { kind: 'mine'; material: MaterialId }
  | { kind: 'mastery'; weapon: WeaponId }
  | { kind: 'anvil' | 'station' | 'seller' | 'apprentice' }

/** Coût du prochain niveau, ou `null` si l'achat est verrouillé ou déjà au maximum. */
export function purchaseCost(state: GameState, purchase: Purchase): number | null {
  switch (purchase.kind) {
    case 'mine': {
      const { baseCost, costGrowth, unlockAt } = MATERIALS[purchase.material]
      if (state.totalEarned < unlockAt) return null
      return scaledCost(baseCost, costGrowth, state.materials[purchase.material].mineLevel)
    }
    case 'mastery': {
      const { basePrice, unlockAt } = WEAPONS[purchase.weapon]
      if (state.totalEarned < unlockAt) return null
      const { mastery } = state.weapons[purchase.weapon]
      return scaledCost(basePrice * MASTERY.priceFactor, MASTERY.costGrowth, mastery)
    }
    case 'anvil':
      return scaledCost(ANVIL.baseCost, ANVIL.costGrowth, state.anvilLevel - 1)
    case 'station':
      return EXTRA_STATION_COSTS[state.stations.length - 1] ?? null
    default:
      return state.employees[purchase.kind] ? null : EMPLOYEE_COSTS[purchase.kind]
  }
}

export function applyPurchase(state: Draft, purchase: Purchase): void {
  switch (purchase.kind) {
    case 'mine':
      state.materials[purchase.material].mineLevel += 1
      break
    case 'mastery':
      state.weapons[purchase.weapon].mastery += 1
      break
    case 'anvil':
      state.anvilLevel += 1
      break
    case 'station':
      // Même arme que le premier poste : un achat ne doit jamais sembler sans effet.
      state.stations.push({ weapon: state.stations[0]?.weapon ?? null, batch: null })
      break
    default:
      state.employees[purchase.kind] = true
  }
}
