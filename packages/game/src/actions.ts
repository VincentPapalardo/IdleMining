import { MATERIALS, type MaterialId } from './content/materials.ts'
import { MANUAL_MINING } from './content/upgrades.ts'
import { WEAPONS, type WeaponId } from './content/weapons.ts'
import { clickYield } from './economy.ts'
import { addStock, sellInventory, tryStartBatch } from './forge.ts'
import { applyPurchase, type Purchase, purchaseCost } from './purchases.ts'
import { type GameState, toDraft } from './state.ts'

export type Action =
  | { type: 'mine'; material: MaterialId; clicks: number }
  /** Choisit l'arme d'un poste et lance la fournée si c'est possible tout de suite. */
  | { type: 'forge'; station: number; weapon: WeaponId }
  /** Vend toutes les armes en stock. */
  | { type: 'sell' }
  | { type: 'buy'; purchase: Purchase }

/** Action impossible dans cet état : bug du client ou journal falsifié. */
export class InvalidActionError extends Error {
  constructor(action: Action, reason: string) {
    super(`Invalid action, ${reason}: ${JSON.stringify(action)}`)
  }
}

export function applyAction(state: GameState, action: Action): GameState {
  const draft = toDraft(state)
  switch (action.type) {
    case 'mine': {
      const { material, clicks } = action
      if (!Number.isSafeInteger(clicks) || clicks <= 0)
        throw new InvalidActionError(action, 'clicks')
      if (state.totalEarned < MATERIALS[material].unlockAt) {
        throw new InvalidActionError(action, 'locked')
      }
      const counted = Math.min(clicks, MANUAL_MINING.maxClicksPerTick - state.clicksThisTick)
      draft.clicksThisTick += counted
      addStock(draft, material, counted * clickYield(state.materials[material].mineLevel))
      break
    }
    case 'forge': {
      const station = draft.stations[action.station]
      if (!station) throw new InvalidActionError(action, 'no such station')
      if (state.totalEarned < WEAPONS[action.weapon].unlockAt) {
        throw new InvalidActionError(action, 'locked')
      }
      station.weapon = action.weapon
      tryStartBatch(draft, station)
      break
    }
    case 'sell':
      sellInventory(draft)
      break
    case 'buy': {
      const cost = purchaseCost(state, action.purchase)
      if (cost === null) throw new InvalidActionError(action, 'unavailable')
      if (cost > state.coins) throw new InvalidActionError(action, 'not enough coins')
      draft.coins -= cost
      applyPurchase(draft, action.purchase)
    }
  }
  return draft
}
