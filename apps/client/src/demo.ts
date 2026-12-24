import type { ForgeView } from './features/forge/ForgeScreen.tsx'

/** Valeurs de docs/art/ecran-reference.png, en attendant que le moteur alimente l'écran. */
export const DEMO: ForgeView & { coins: number; income: number } = {
  coins: 12_480,
  income: 86,
  materials: [
    { id: 'wood', stock: 342, rate: 2.5 },
    { id: 'iron', stock: 118, rate: 1.8 },
    { id: 'coal', stock: 57, rate: 0.8 },
  ],
  weapons: [
    { id: 'dagger', level: 24, gain: 9, cost: 96 },
    { id: 'axe', level: 18, gain: 31, cost: 840 },
    { id: 'sword', level: 6, gain: 46, cost: 4_200 },
  ],
}
