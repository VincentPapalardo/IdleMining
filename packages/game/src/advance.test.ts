import * as fc from 'fast-check'
import { expect, test } from 'vitest'
import { advance, createInitialState } from './index.ts'

const ticks = fc.nat({ max: 86_400 })

test('advance composes: a + b ticks equals a ticks then b ticks', () => {
  fc.assert(
    fc.property(ticks, ticks, (a, b) => {
      const initial = createInitialState()
      expect(advance(initial, a + b)).toEqual(advance(advance(initial, a), b))
    }),
  )
})

test('state survives a JSON round trip', () => {
  fc.assert(
    fc.property(ticks, (n) => {
      const state = advance(createInitialState(), n)
      expect(JSON.parse(JSON.stringify(state))).toEqual(state)
    }),
  )
})

test('advance never mutates the state it receives', () => {
  const initial = Object.freeze(createInitialState())
  expect(advance(initial, 5).tick).toBe(5)
  expect(initial.tick).toBe(0)
})

test.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])('advance rejects %s ticks', (n) => {
  expect(() => advance(createInitialState(), n)).toThrow(RangeError)
})
