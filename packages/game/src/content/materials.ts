export type MaterialDef = {
  baseCost: number
  costGrowth: number
  /** Unités par seconde et par niveau de mine. */
  baseRate: number
  /** Écus gagnés au total pour débloquer la mine. */
  unlockAt: number
}

const materials = {
  wood: { baseCost: 15, costGrowth: 1.13, baseRate: 0.5, unlockAt: 0 },
  iron: { baseCost: 25, costGrowth: 1.13, baseRate: 0.5, unlockAt: 0 },
  coal: { baseCost: 40, costGrowth: 1.13, baseRate: 0.4, unlockAt: 60 },
} satisfies Record<string, MaterialDef>

export type MaterialId = keyof typeof materials
export const MATERIALS: Record<MaterialId, MaterialDef> = materials
export const MATERIAL_IDS = Object.keys(materials) as MaterialId[]
