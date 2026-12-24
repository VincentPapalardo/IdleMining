import { expect, test } from 'vitest'
import {
  advance,
  applyAction,
  createInitialState,
  type GameState,
  incomePerSecond,
  inventoryValue,
  type Purchase,
  purchaseGain,
  type WeaponId,
} from './index.ts'

/** Partie entièrement automatisée : ce que le moteur gagne vraiment sert de référence. */
function automated(mines: [number, number, number], weapons: WeaponId[], anvilLevel = 1) {
  const [wood, iron, coal] = mines.map((mineLevel) => ({ stock: 0, mineLevel }))
  return {
    ...createInitialState(3),
    totalEarned: 1e6,
    materials: { wood, iron, coal },
    anvilLevel,
    stations: weapons.map((weapon) => ({ weapon, batch: null })),
    employees: { seller: true, apprentice: true },
  } as GameState
}

const TICKS = 40_000
const earned = (state: GameState) => (advance(state, TICKS).totalEarned - state.totalEarned) / TICKS

test.each<[string, GameState]>([
  ['with plenty of materials', automated([10, 10, 10], ['dagger'])],
  ['short of coal', automated([20, 40, 3], ['sword'], 4)],
  ['with three stations sharing too little iron', automated([9, 4, 9], ['axe', 'axe', 'axe'], 2)],
])('the estimated income is what a forge really earns, %s', (_, state) => {
  const ratio = incomePerSecond(state) / earned(state)
  expect(ratio).toBeGreaterThan(0.97)
  expect(ratio).toBeLessThan(1.03)
})

test('stations forging different weapons are never overestimated', () => {
  const state = automated([5, 8, 2], ['dagger', 'sword'], 2)
  expect(incomePerSecond(state)).toBeLessThan(1.03 * earned(state))
  expect(incomePerSecond(state)).toBeGreaterThan(0)
})

test('there is no income without a weapon or without the mines it needs', () => {
  expect(incomePerSecond(createInitialState(0))).toBe(0)
  expect(incomePerSecond(automated([5, 5, 0], ['axe']))).toBe(0)
})

test.each([1, 24])('the gain of mastery level %i + 1 is what the purchase adds', (mastery) => {
  const base = automated([20, 40, 3], ['sword', 'sword'], 4)
  const sword = { ...base.weapons.sword, mastery }
  const state = { ...base, coins: 1e9, weapons: { ...base.weapons, sword } }
  const purchase = { kind: 'mastery', weapon: 'sword' } as const
  const after = applyAction(state, { type: 'buy', purchase })
  expect(purchaseGain(state, purchase)).toBeCloseTo(incomePerSecond(after) - incomePerSecond(state))
  // Une arme pas encore choisie est évaluée comme si on la forgeait : le niveau 2 double son prix.
  expect(purchaseGain(state, { kind: 'mastery', weapon: 'dagger' })).toBeCloseTo(
    incomePerSecond(state, ['dagger', 'dagger']),
  )
})

test.each(['anvil', 'station'] as const)('buying one more %s adds the announced income', (kind) => {
  const state = { ...automated([50, 100, 90], ['sword'], 2), coins: 1e9 }
  const after = applyAction(state, { type: 'buy', purchase: { kind } })
  expect(purchaseGain(state, { kind })).toBeGreaterThan(0)
  expect(incomePerSecond(after)).toBeCloseTo(incomePerSecond(state) + purchaseGain(state, { kind }))
  const ratio = incomePerSecond(after) / earned(after)
  expect(Math.abs(ratio - 1)).toBeLessThan(0.03)
})

test('only the mine that slows the forge down adds income', () => {
  const state = automated([20, 40, 3], ['sword'], 4)
  const gain = (purchase: Purchase) => purchaseGain(state, purchase)
  // Le charbon passe de 3 à 4 niveaux : un tiers de revenu en plus.
  expect(gain({ kind: 'mine', material: 'coal' })).toBeCloseTo(incomePerSecond(state) / 3)
  expect(gain({ kind: 'mine', material: 'wood' })).toBe(0)
  expect(gain({ kind: 'mine', material: 'iron' })).toBe(0)
})

test('the inventory is worth what selling it pays', () => {
  const state = { ...automated([50, 50, 50], ['dagger', 'axe', 'sword'], 5) }
  const stocked = advance({ ...state, employees: { seller: false, apprentice: true } }, 2_000)
  expect(inventoryValue(stocked)).toBeGreaterThan(0)
  const sold = applyAction(stocked, { type: 'sell' })
  expect(sold.coins - stocked.coins).toBe(inventoryValue(stocked))
  expect(inventoryValue(sold)).toBe(0)
})
