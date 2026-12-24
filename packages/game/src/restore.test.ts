import { expect, test } from 'vitest'
import { advance, createInitialState, restoreState, UnreadableSaveError } from './index.ts'

/** Figée : une sauvegarde de la version 1, d'avant l'ajout du charbon, de l'épée et de l'épique. */
const OLD_SAVE = {
  schemaVersion: 1,
  seed: 7,
  tick: 5_000,
  coins: 250,
  totalEarned: 4_200,
  clicksThisTick: 0,
  materials: { wood: { stock: 12.5, mineLevel: 4 }, iron: { stock: 3, mineLevel: 2 } },
  weapons: {
    dagger: { mastery: 6, batchesStarted: 90, inventory: { common: 2, fine: 1, rare: 0 } },
    axe: { mastery: 1, batchesStarted: 0, inventory: { common: 0, fine: 0, rare: 0 } },
  },
  anvilLevel: 2,
  stations: [
    { weapon: 'dagger', batch: { weapon: 'dagger', number: 89, quantity: 2, ticksLeft: 1 } },
  ],
  employees: { seller: true, apprentice: false },
}

test('content added since the save starts from scratch, the rest is untouched', () => {
  const restored = restoreState(OLD_SAVE)
  expect(restored).toMatchObject(OLD_SAVE)
  expect(restored.materials.coal).toEqual({ stock: 0, mineLevel: 0 })
  expect(restored.weapons.sword).toEqual(createInitialState(0).weapons.sword)
  expect(restored.weapons.dagger.inventory.epic).toBe(0)
  expect(advance(restored, 1).coins).toBeGreaterThan(250)
})

test.each<[string, unknown]>([
  ['not an object', null],
  ['a newer version', { ...OLD_SAVE, schemaVersion: 2 }],
  ['lost coins', { ...OLD_SAVE, coins: undefined }],
  ['coins that were NaN', { ...OLD_SAVE, coins: Number.NaN }],
  ['a negative stock', { ...OLD_SAVE, materials: { wood: { stock: -1, mineLevel: 4 } } }],
  ['a lost mine level', { ...OLD_SAVE, materials: { wood: { stock: 1 } } }],
  ['lost materials', { ...OLD_SAVE, materials: undefined }],
  ['no station', { ...OLD_SAVE, stations: [] }],
  ['an unknown weapon', { ...OLD_SAVE, stations: [{ weapon: 'bow', batch: null }] }],
  ['a broken batch', { ...OLD_SAVE, stations: [{ weapon: null, batch: { weapon: 'axe' } }] }],
])('refuses %s instead of guessing', (_, save) => {
  // Passer par le JSON fait disparaître les champs `undefined`, comme dans une vraie sauvegarde.
  expect(() => restoreState(JSON.parse(JSON.stringify(save)))).toThrow(UnreadableSaveError)
})
