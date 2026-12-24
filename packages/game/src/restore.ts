import { WEAPON_IDS } from './content/weapons.ts'
import { createInitialState, type GameState, SCHEMA_VERSION } from './state.ts'

/** Sauvegarde abîmée, ou écrite par une version plus récente du jeu : ne jamais l'écraser. */
export class UnreadableSaveError extends Error {
  constructor(path: string) {
    super(`Unreadable save: ${path}`)
  }
}

/** Seuls ces objets gagnent des entrées quand du contenu est ajouté au jeu. */
const GROWING_PATHS = /\.(materials|weapons|inventory)$/

/**
 * Relit un état sauvegardé, en ajoutant le contenu apparu depuis. Toute autre donnée absente est
 * refusée : la remplacer par sa valeur de départ effacerait la progression sans prévenir.
 */
export function restoreState(saved: unknown): GameState {
  if (!isRecord(saved) || saved.schemaVersion !== SCHEMA_VERSION) {
    throw new UnreadableSaveError('schemaVersion')
  }
  const { stations } = saved
  if (!Array.isArray(stations) || stations.length === 0 || !stations.every(isStation)) {
    throw new UnreadableSaveError('stations')
  }
  return complete({ ...createInitialState(0), stations }, saved, 'state') as GameState
}

function complete(model: unknown, saved: unknown, path: string): unknown {
  if (isRecord(model)) {
    if (!isRecord(saved)) throw new UnreadableSaveError(path)
    const result = { ...saved }
    for (const [key, value] of Object.entries(model)) {
      const isNew = !Object.hasOwn(saved, key) && GROWING_PATHS.test(path)
      result[key] = isNew ? value : complete(value, saved[key], `${path}.${key}`)
    }
    return result
  }
  if (typeof saved !== typeof model) throw new UnreadableSaveError(path)
  if (typeof saved === 'number' && !isAmount(saved)) throw new UnreadableSaveError(path)
  return saved
}

function isStation(value: unknown): boolean {
  if (!isRecord(value)) return false
  const { weapon, batch } = value
  if (weapon !== null && !isWeapon(weapon)) return false
  if (batch === null) return true
  return (
    isRecord(batch) &&
    isWeapon(batch.weapon) &&
    [batch.number, batch.quantity, batch.ticksLeft].every(isAmount)
  )
}

function isWeapon(value: unknown): boolean {
  return (WEAPON_IDS as unknown[]).includes(value)
}

function isAmount(value: unknown): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
