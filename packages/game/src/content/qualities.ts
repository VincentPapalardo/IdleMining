/** `weight` : chances sur 1000. */
export type QualityDef = { weight: number; priceMultiplier: number }

const qualities = {
  common: { weight: 700, priceMultiplier: 1 },
  fine: { weight: 220, priceMultiplier: 1.5 },
  rare: { weight: 65, priceMultiplier: 3 },
  epic: { weight: 15, priceMultiplier: 8 },
} satisfies Record<string, QualityDef>

export type QualityId = keyof typeof qualities
export const QUALITIES: Record<QualityId, QualityDef> = qualities
export const QUALITY_IDS = Object.keys(qualities) as QualityId[]
