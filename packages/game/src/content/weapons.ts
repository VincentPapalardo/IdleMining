import type { MaterialId } from './materials.ts'

export type WeaponDef = {
  /** Matériaux pour une arme. */
  recipe: Partial<Record<MaterialId, number>>
  /** Durée d'une fournée, en ticks. */
  duration: number
  basePrice: number
  /** Écus gagnés au total pour débloquer l'arme. */
  unlockAt: number
}

const weapons = {
  dagger: { recipe: { wood: 1, iron: 1 }, duration: 3, basePrice: 6, unlockAt: 0 },
  axe: { recipe: { wood: 3, iron: 3, coal: 1 }, duration: 6, basePrice: 30, unlockAt: 300 },
  sword: { recipe: { wood: 1, iron: 6, coal: 4 }, duration: 10, basePrice: 110, unlockAt: 4_000 },
} satisfies Record<string, WeaponDef>

export type WeaponId = keyof typeof weapons
export const WEAPONS: Record<WeaponId, WeaponDef> = weapons
export const WEAPON_IDS = Object.keys(weapons) as WeaponId[]

export function recipeOf(weapon: WeaponId): [MaterialId, number][] {
  return Object.entries(WEAPONS[weapon].recipe) as [MaterialId, number][]
}
