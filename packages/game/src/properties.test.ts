import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { MATERIAL_IDS } from './content/materials.ts'
import { WEAPON_IDS } from './content/weapons.ts'
import {
  type Action,
  advance,
  applyAction,
  createInitialState,
  type GameState,
  InvalidActionError,
  restoreState,
} from './index.ts'

const material = fc.constantFrom(...MATERIAL_IDS)
const weapon = fc.constantFrom(...WEAPON_IDS)
const action: fc.Arbitrary<Action> = fc.oneof(
  fc.record({ type: fc.constant('mine'), material, clicks: fc.integer({ min: 1, max: 20 }) }),
  fc.record({ type: fc.constant('forge'), station: fc.nat({ max: 4 }), weapon }),
  fc.record({ type: fc.constant('sell') }),
  fc.record({
    type: fc.constant('buy'),
    purchase: fc.oneof(
      fc.record({ kind: fc.constant('mine'), material }),
      fc.record({ kind: fc.constant('mastery'), weapon }),
      fc.record({ kind: fc.constantFrom('anvil', 'station', 'seller', 'apprentice') }),
    ),
  }),
)

function replay(state: GameState, steps: (Action | number)[]): GameState {
  return steps.reduce<GameState>((current, step) => {
    if (typeof step === 'number') return advance(current, step)
    try {
      return applyAction(current, step)
    } catch (error) {
      if (error instanceof InvalidActionError) return current
      throw error
    }
  }, state)
}

/** Un état quelconque atteint en jouant, avec ou sans fortune de départ. */
const reachable = fc
  .record({
    seed: fc.nat(),
    coins: fc.constantFrom(0, 1e3, 1e6, 1e10),
    steps: fc.array(fc.oneof(action, fc.nat({ max: 60 })), { maxLength: 60 }),
  })
  .map(({ seed, coins, steps }) =>
    replay({ ...createInitialState(seed), coins, totalEarned: coins }, steps),
  )

test('advance composes: a + b ticks equals a ticks then b ticks', () => {
  const ticks = fc.nat({ max: 300 })
  fc.assert(
    fc.property(reachable, ticks, ticks, (state, a, b) => {
      expect(advance(state, a + b)).toEqual(advance(advance(state, a), b))
    }),
  )
})

test('no stock is ever negative, and coins stay whole', () => {
  fc.assert(
    fc.property(reachable, (state) => {
      for (const id of MATERIAL_IDS) expect(state.materials[id].stock).toBeGreaterThanOrEqual(0)
      expect(state.coins).toBeGreaterThanOrEqual(0)
      expect(Number.isSafeInteger(state.coins)).toBe(true)
    }),
  )
})

test('state survives a JSON round trip', () => {
  fc.assert(
    fc.property(reachable, (state) => {
      expect(JSON.parse(JSON.stringify(state))).toStrictEqual(state)
      expect(restoreState(JSON.parse(JSON.stringify(state)))).toStrictEqual(state)
    }),
  )
})

test('neither advance nor applyAction mutates the state it receives', () => {
  fc.assert(
    fc.property(reachable, action, (state, next) => {
      const before = JSON.stringify(state)
      replay(state, [next, 20])
      expect(JSON.stringify(state)).toBe(before)
    }),
  )
})

test.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])('advance rejects %s ticks', (n) => {
  expect(() => advance(createInitialState(0), n)).toThrow(RangeError)
})
