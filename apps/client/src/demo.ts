import type { ForgeView } from './features/forge/ForgeScreen.tsx'

/** Valeurs de docs/art/ecran-reference.png, en attendant que le moteur les fournisse. */
export const DEMO: ForgeView & { income: number } = {
  income: 86,
  weapons: [
    { id: 'dagger', level: 24, gain: 9, cost: 96 },
    { id: 'axe', level: 18, gain: 31, cost: 840 },
    { id: 'sword', level: 6, gain: 46, cost: 4_200 },
  ],
}
