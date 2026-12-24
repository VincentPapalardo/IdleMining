/** Niveaux où le multiplicateur d'une mine ou d'une maîtrise double. */
export const MILESTONES = [25, 50, 100, 200, 300, 400]

export const MANUAL_MINING = { yield: 0.4, bonusPerLevel: 0.05, maxClicksPerTick: 10 }

/** Coût d'une maîtrise : `prix de base × priceFactor × costGrowth ^ niveau`. */
export const MASTERY = { priceFactor: 15, costGrowth: 1.17 }
export const ANVIL = { baseCost: 400, costGrowth: 1.9 }
/** Le premier poste est offert : ces coûts sont ceux des postes 2, 3, 4 et 5. */
export const EXTRA_STATION_COSTS = [25_000, 5e6, 5e9, 1e13]
export const MAX_STATIONS = EXTRA_STATION_COSTS.length + 1
export const EMPLOYEE_COSTS = { seller: 120, apprentice: 300 }
