import { expect, test } from 'vitest'
import {
  type Action,
  advance,
  applyAction,
  createInitialState,
  type GameState,
  lastQuality,
  QUALITY_IDS,
} from './index.ts'

const click = (material: 'wood' | 'iron' | 'coal', clicks: number): Action => ({
  type: 'mine',
  material,
  clicks,
})
const forge = (weapon: 'dagger' | 'axe' | 'sword', station = 0): Action => ({
  type: 'forge',
  station,
  weapon,
})
const hire = (kind: 'seller' | 'apprentice'): Action => ({ type: 'buy', purchase: { kind } })
const sell: Action = { type: 'sell' }

/** Rejoue une partie : un nombre avance le temps, le reste est une action. */
const play = (state: GameState, ...steps: (Action | number)[]) =>
  steps.reduce<GameState>((s, step) => {
    return typeof step === 'number' ? advance(s, step) : applyAction(s, step)
  }, state)

const start = createInitialState(1)
const rich: GameState = { ...start, coins: 1e6, totalEarned: 1e6 }
const stocked: GameState = {
  ...rich,
  materials: {
    wood: { stock: 1000, mineLevel: 0 },
    iron: { stock: 1000, mineLevel: 0 },
    coal: { stock: 1000, mineLevel: 0 },
  },
}
const inventory = (state: GameState, weapon: 'dagger' | 'axe' | 'sword') =>
  Object.values(state.weapons[weapon].inventory).reduce((sum, count) => sum + count, 0)

test('the first dagger can be sold within 4 seconds', () => {
  const state = play(start, click('wood', 5), click('iron', 5), forge('dagger'), 3, sell)
  expect(state.coins).toBeGreaterThanOrEqual(6)
  expect(state.totalEarned).toBe(state.coins)
})

test('clicks are capped at 10 per tick, all mines combined', () => {
  const state = play(start, click('wood', 8), click('iron', 8))
  expect(state.materials.wood.stock).toBe(3.2)
  expect(state.materials.iron.stock).toBe(0.8)
  expect(play(state, 1, click('iron', 1)).materials.iron.stock).toBe(1.2)
})

test('stocks do not drift: ten times 0.4 is exactly 4', () => {
  const state = play(rich, { type: 'buy', purchase: { kind: 'mine', material: 'coal' } }, 10)
  expect(state.materials.coal.stock).toBe(4)
})

test('a batch makes as many weapons as the anvil level', () => {
  const state = play({ ...stocked, anvilLevel: 5 }, forge('axe'))
  expect(state.materials.wood.stock).toBe(985)
  expect(state.materials.coal.stock).toBe(995)
  expect(inventory(play(state, 5), 'axe')).toBe(0)
  expect(inventory(play(state, 6), 'axe')).toBe(5)
})

test('a batch is smaller when materials run short', () => {
  const materials = { ...stocked.materials, iron: { stock: 2.5, mineLevel: 0 } }
  const state = play({ ...stocked, anvilLevel: 5, materials }, forge('dagger'), 3)
  expect(inventory(state, 'dagger')).toBe(2)
  expect(state.materials.iron.stock).toBe(0.5)
})

test('choosing another weapon does not cancel the current batch', () => {
  const state = play(stocked, forge('sword'), 1, forge('dagger'), 9)
  expect(inventory(state, 'sword')).toBe(1)
  expect(inventory(state, 'dagger')).toBe(0)
})

test('the forge stops after a batch without an apprentice', () => {
  expect(inventory(play(stocked, forge('dagger'), 30), 'dagger')).toBe(1)
})

test('the apprentice restarts the forge, and the seller sells', () => {
  const working = play(stocked, hire('apprentice'), forge('dagger'), 30)
  expect(inventory(working, 'dagger')).toBe(10)
  const selling = play(working, hire('seller'), 1)
  expect(inventory(selling, 'dagger')).toBe(0)
  expect(selling.coins).toBeGreaterThanOrEqual(working.coins - 120 + 60)
})

test('the apprentice waits for materials', () => {
  const state = play(rich, hire('apprentice'), forge('dagger'), 10, click('wood', 5))
  expect(inventory(play(state, click('iron', 5), 4), 'dagger')).toBe(1)
})

test('a new station makes the same weapon as the first one', () => {
  const buyStation: Action = { type: 'buy', purchase: { kind: 'station' } }
  expect(play(stocked, forge('axe'), buyStation).stations[1]).toEqual({
    weapon: 'axe',
    batch: null,
  })
  expect(play(stocked, buyStation).stations[1]).toEqual({ weapon: null, batch: null })
})

test('stations forge in parallel', () => {
  const state = play(stocked, { type: 'buy', purchase: { kind: 'station' } })
  expect(state.coins).toBe(1e6 - 25_000)
  expect(inventory(play(state, forge('dagger'), forge('dagger', 1), 3), 'dagger')).toBe(2)
})

test.each<[string, Action, (s: GameState) => number, number]>([
  [
    'mine',
    { type: 'buy', purchase: { kind: 'mine', material: 'wood' } },
    (s) => s.materials.wood.mineLevel,
    15,
  ],
  [
    'mastery',
    { type: 'buy', purchase: { kind: 'mastery', weapon: 'dagger' } },
    (s) => s.weapons.dagger.mastery,
    105,
  ],
  ['anvil', { type: 'buy', purchase: { kind: 'anvil' } }, (s) => s.anvilLevel, 400],
])('buying a %s level costs its price and adds one level', (_, action, level, cost) => {
  const state = play(rich, action)
  expect(level(state)).toBe(level(rich) + 1)
  expect(state.coins).toBe(1e6 - cost)
})

test.each<[string, GameState, Action]>([
  ['a purchase without enough coins', start, hire('seller')],
  ['hiring the same employee twice', play(rich, hire('seller')), hire('seller')],
  ['a locked mine', start, click('coal', 1)],
  ['a locked weapon', start, forge('axe')],
  ['a locked mastery', start, { type: 'buy', purchase: { kind: 'mastery', weapon: 'axe' } }],
  ['a missing station', rich, forge('dagger', 1)],
  ['a negative number of clicks', start, click('wood', -5)],
  ['a fractional number of clicks', start, click('wood', 1.5)],
])('%s is rejected', (_, state, action) => {
  expect(() => applyAction(state, action)).toThrow('Invalid action')
})

test('the last quality is the one that just entered the stock', () => {
  let state = play(stocked, forge('dagger'))
  // La fournée en cours a déjà son tirage : l'annoncer gâcherait la surprise.
  expect(lastQuality(state, 'dagger')).toBeNull()
  const seen = new Set<string | null>()
  for (let i = 0; i < 200; i++) {
    const before = state.weapons.dagger.inventory
    state = play(state, 3)
    const after = state.weapons.dagger.inventory
    const made = QUALITY_IDS.find((id) => after[id] > before[id])
    expect(lastQuality(state, 'dagger')).toBe(made)
    seen.add(lastQuality(state, 'dagger'))
    state = play(state, forge('dagger'))
    expect(lastQuality(state, 'dagger')).toBe(made)
  }
  expect(seen.size).toBeGreaterThanOrEqual(3)
  expect(lastQuality(state, 'axe')).toBeNull()
})

test('with several stations, the last quality ignores the batches still in progress', () => {
  const twoStations = play(stocked, { type: 'buy', purchase: { kind: 'station' } })
  const state = play(twoStations, forge('dagger'), 1, forge('dagger', 1), 2)
  const made = QUALITY_IDS.find((id) => state.weapons.dagger.inventory[id] > 0)
  expect(state.stations.map(({ batch }) => batch?.number)).toEqual([undefined, 1])
  expect(lastQuality(state, 'dagger')).toBe(made)
  // Vendre ne change pas ce qui a été forgé.
  expect(lastQuality(play(state, sell), 'dagger')).toBe(made)
})

test('the order of actions never changes a draw', () => {
  const forgeAll = (order: ('dagger' | 'axe')[]) =>
    order.reduce((state, weapon) => play(state, forge(weapon), 6), stocked).weapons
  const daggers = Array<'dagger'>(50).fill('dagger')
  const axes = Array<'axe'>(50).fill('axe')
  expect(forgeAll([...daggers, ...axes])).toEqual(forgeAll([...axes, ...daggers]))
})
