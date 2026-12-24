import { expect, test } from 'vitest'
import { checkBounds } from './bounds.ts'

const MINUTE = 60
const HOUR = 3600
/** Une partie qui respecte toutes les bornes. */
const good = {
  vendeur: 2 * MINUTE,
  apprenti: 3 * MINUTE,
  sword: 5 * MINUTE,
  'poste 2': 16 * MINUTE,
  runeblade: 20 * HOUR,
}
const results = (changes: Record<string, number | undefined>, weapons = ['runeblade']) => {
  const novelties = Object.entries({ ...good, ...changes }).filter(([, tick]) => tick !== undefined)
  return checkBounds(new Map(novelties as [string, number][]), weapons).map(({ ok }) => ok)
}

test('a game within every bound passes', () => {
  expect(results({})).toEqual([true, true, true])
})

test('the first employee, whichever it is, must come between 1 and 5 minutes', () => {
  expect(results({ apprenti: 59 })[0]).toBe(false)
  expect(results({ vendeur: 301, apprenti: 300 })[0]).toBe(true)
  expect(results({ vendeur: 301, apprenti: 302 })[0]).toBe(false)
  expect(results({ vendeur: undefined, apprenti: undefined })[0]).toBe(false)
})

test('no more than 15 minutes without novelty during the first 30 minutes', () => {
  expect(results({ 'poste 2': 21 * MINUTE })[1]).toBe(false)
  // Rien entre 14 et 30 min : l'attente en fin de période compte aussi.
  expect(results({ 'poste 2': 14 * MINUTE })[1]).toBe(false)
})

test('the runeblade must come between 12 hours and 3 days', () => {
  expect(results({ runeblade: 11 * HOUR })[2]).toBe(false)
  expect(results({ runeblade: 73 * HOUR })[2]).toBe(false)
  expect(results({ runeblade: undefined })[2]).toBe(false)
})

test('the runeblade bound is not checked while the weapon does not exist', () => {
  expect(results({ runeblade: undefined }, ['dagger'])[2]).toBeNull()
})
