import { MATERIAL_IDS } from './content/materials.ts'
import { mineRate } from './economy.ts'
import { addStock, advanceBatch, sellInventory, tryStartBatch } from './forge.ts'
import { type Draft, type GameState, toDraft } from './state.ts'

/** Au plus 24 h de progression pour une absence, sur l'appareil comme sur le serveur. */
export const MAX_CATCH_UP_TICKS = 86_400

export function advance(state: GameState, ticks: number): GameState {
  if (!Number.isSafeInteger(ticks) || ticks < 0) {
    throw new RangeError(`ticks must be a non-negative integer, got ${ticks}`)
  }
  const draft = toDraft(state)
  for (let i = 0; i < ticks; i++) step(draft)
  return draft
}

/** L'ordre compte : une fournée finie est vendue puis relancée dans le même tick. */
function step(state: Draft): void {
  state.tick += 1
  state.clicksThisTick = 0
  for (const id of MATERIAL_IDS) addStock(state, id, mineRate(id, state.materials[id].mineLevel))
  for (const station of state.stations) advanceBatch(state, station)
  if (state.employees.seller) sellInventory(state)
  if (state.employees.apprentice) {
    for (const station of state.stations) tryStartBatch(state, station)
  }
}
