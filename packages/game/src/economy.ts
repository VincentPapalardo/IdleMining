import { MATERIALS, type MaterialId } from './content/materials.ts'
import { QUALITIES, type QualityId } from './content/qualities.ts'
import { MANUAL_MINING, MILESTONES } from './content/upgrades.ts'
import { WEAPONS, type WeaponId } from './content/weapons.ts'

const powerTables = new Map<number, number[]>()

/** `growth ^ exponent` par multiplications successives : `**` varie selon le moteur JS. */
function power(growth: number, exponent: number): number {
  const table = powerTables.get(growth) ?? [1]
  powerTables.set(growth, table)
  let last = table.at(-1) ?? 1
  while (table.length <= exponent) {
    last *= growth
    table.push(last)
  }
  return table[exponent] ?? 1
}

/** Arrondi à l'écu : le solde reste un entier, donc exact et identique à ce qui est affiché. */
export function scaledCost(base: number, growth: number, exponent: number): number {
  return Math.round(base * power(growth, exponent))
}

export function milestoneMultiplier(level: number): number {
  return MILESTONES.reduce((multiplier, step) => (level >= step ? multiplier * 2 : multiplier), 1)
}

export function mineRate(material: MaterialId, level: number): number {
  return MATERIALS[material].baseRate * level * milestoneMultiplier(level)
}

export function clickYield(level: number): number {
  return MANUAL_MINING.yield * (1 + MANUAL_MINING.bonusPerLevel * level)
}

export function weaponPrice(weapon: WeaponId, mastery: number, quality: QualityId): number {
  const { basePrice } = WEAPONS[weapon]
  return basePrice * mastery * milestoneMultiplier(mastery) * QUALITIES[quality].priceMultiplier
}
