import { expect, test } from 'vitest'
import { QUALITIES, QUALITY_IDS } from './content/qualities.ts'
import { clickYield, milestoneMultiplier, mineRate, scaledCost, weaponPrice } from './economy.ts'
import { drawQuality } from './random.ts'

test.each([
  [0, 1],
  [24, 1],
  [25, 2],
  [50, 4],
  [100, 8],
  [400, 64],
  [1000, 64],
])('milestone multiplier at level %i is %i', (level, expected) => {
  expect(milestoneMultiplier(level)).toBe(expected)
})

test('a cost grows exponentially and is rounded to a whole number of coins', () => {
  expect(scaledCost(15, 1.13, 0)).toBe(15)
  expect(scaledCost(15, 1.13, 1)).toBe(17) // 16,95
  expect(scaledCost(400, 1.9, 2)).toBe(1444)
  expect(scaledCost(15, 1.13, 100)).toBe(3_047_443)
})

test('a mine rate depends on its level and milestones', () => {
  expect(mineRate('wood', 0)).toBe(0)
  expect(mineRate('coal', 10)).toBe(4)
  expect(mineRate('wood', 25)).toBe(25)
})

test('each mine level adds 5% to a click', () => {
  expect(clickYield(0)).toBeCloseTo(0.4)
  expect(clickYield(10)).toBeCloseTo(0.6)
})

test('a weapon price depends on mastery, milestones and quality', () => {
  expect(weaponPrice('dagger', 1, 'common')).toBe(6)
  expect(weaponPrice('dagger', 2, 'fine')).toBe(18)
  expect(weaponPrice('sword', 25, 'epic')).toBe(110 * 25 * 2 * 8)
})

test('quality weights add up to 1000', () => {
  expect(QUALITY_IDS.reduce((sum, id) => sum + QUALITIES[id].weight, 0)).toBe(1000)
})

test('quality draws follow the published odds', () => {
  const draws = 200_000
  const counts = { common: 0, fine: 0, rare: 0, epic: 0 }
  for (let batch = 0; batch < draws; batch++) counts[drawQuality(42, 'dagger', batch)]++
  for (const id of QUALITY_IDS) {
    expect(counts[id] / draws).toBeCloseTo(QUALITIES[id].weight / 1000, 2)
  }
})

test('draws differ between players and between weapons', () => {
  const sequence = (seed: number, weapon: 'dagger' | 'axe') =>
    Array.from({ length: 100 }, (_, batch) => drawQuality(seed, weapon, batch)).join()
  expect(sequence(1, 'dagger')).not.toBe(sequence(2, 'dagger'))
  expect(sequence(1, 'dagger')).not.toBe(sequence(1, 'axe'))
})

// Si ce test casse, les tirages à venir des parties existantes changent aussi.
test('the draw algorithm is frozen', () => {
  const draws = Array.from({ length: 30 }, (_, batch) => drawQuality(1, 'dagger', batch))
  expect(draws.map((quality) => quality[0]).join('')).toBe('rrccccccrcccccrcfcccfcccccrfrr')
})
