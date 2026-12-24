import { expect, test } from 'vitest'
import reference from '../fixtures/reference-game.json' with { type: 'json' }
import { type Action, advance, applyAction, createInitialState, type GameState } from './index.ts'

// Si ce test casse, une règle ou un chiffre a changé pour les parties existantes. Si c'est voulu :
// `yarn sim --record`. Le même journal est rejoué sous Chromium et WebKit dans apps/client/e2e.
test('the reference game always ends in the same state', () => {
  const steps = reference.steps as (Action | number)[]
  const final = steps.reduce<GameState>(
    (state, step) => (typeof step === 'number' ? advance(state, step) : applyAction(state, step)),
    createInitialState(reference.seed),
  )
  expect(final).toEqual(reference.final)
})
