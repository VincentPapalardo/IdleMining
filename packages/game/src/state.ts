import { MATERIAL_IDS, type MaterialId } from './content/materials.ts'
import { QUALITY_IDS, type QualityId } from './content/qualities.ts'
import { WEAPON_IDS, type WeaponId } from './content/weapons.ts'

export const SCHEMA_VERSION = 1

export type Batch = {
  weapon: WeaponId
  /** Numéro de la fournée pour cette arme : il fixe le tirage de la qualité dès le lancement. */
  number: number
  quantity: number
  ticksLeft: number
}

/** `weapon` est l'arme choisie pour la prochaine fournée, pas forcément celle en cours. */
export type Station = { weapon: WeaponId | null; batch: Batch | null }

/** Copie de travail, modifiable uniquement à l'intérieur de `advance` et `applyAction`. */
export type Draft = {
  schemaVersion: typeof SCHEMA_VERSION
  /** Graine des tirages du joueur : un entier de 32 bits. */
  seed: number
  /** Ticks (1 tick = 1 seconde) simulés depuis le début de la partie. */
  tick: number
  coins: number
  /** Écus gagnés depuis le début, dépenses non déduites. Décide des déblocages. */
  totalEarned: number
  clicksThisTick: number
  materials: Record<MaterialId, { stock: number; mineLevel: number }>
  weapons: Record<
    WeaponId,
    { mastery: number; batchesStarted: number; inventory: Record<QualityId, number> }
  >
  anvilLevel: number
  stations: Station[]
  employees: { seller: boolean; apprentice: boolean }
}

type DeepReadonly<T> = { readonly [K in keyof T]: DeepReadonly<T[K]> }
export type GameState = DeepReadonly<Draft>

export function createInitialState(seed: number): GameState {
  const fill = <K extends string, V>(ids: readonly K[], value: () => V) =>
    Object.fromEntries(ids.map((id) => [id, value()])) as Record<K, V>
  return {
    schemaVersion: SCHEMA_VERSION,
    seed,
    tick: 0,
    coins: 0,
    totalEarned: 0,
    clicksThisTick: 0,
    materials: fill(MATERIAL_IDS, () => ({ stock: 0, mineLevel: 0 })),
    weapons: fill(WEAPON_IDS, () => ({
      mastery: 1,
      batchesStarted: 0,
      inventory: fill(QUALITY_IDS, () => 0),
    })),
    anvilLevel: 1,
    stations: [{ weapon: null, batch: null }],
    employees: { seller: false, apprentice: false },
  }
}

/** L'état est du JSON pur : l'aller-retour en fait une copie complète et exacte. */
export function toDraft(state: GameState): Draft {
  return JSON.parse(JSON.stringify(state))
}
