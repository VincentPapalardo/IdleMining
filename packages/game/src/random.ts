import { QUALITIES, QUALITY_IDS, type QualityId } from './content/qualities.ts'
import type { WeaponId } from './content/weapons.ts'

/** Finaliseur de MurmurHash3 : change un bit en entrée, la moitié des bits changent en sortie. */
function mix(hash: number): number {
  let h = hash
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return h ^ (h >>> 16)
}

/** Nombre dans [0, 1[ qui ne dépend que de ses arguments, jamais des tirages précédents. */
function roll(seed: number, stream: string, index: number): number {
  let hash = seed | 0
  for (let i = 0; i < stream.length; i++) {
    hash = Math.imul(hash ^ stream.charCodeAt(i), 0x01000193)
  }
  return (mix(mix(hash) ^ index) >>> 0) / 0x1_0000_0000
}

export function drawQuality(seed: number, weapon: WeaponId, batchNumber: number): QualityId {
  let remaining = roll(seed, `quality:${weapon}`, batchNumber) * 1000
  for (const id of QUALITY_IDS) {
    remaining -= QUALITIES[id].weight
    if (remaining < 0) return id
  }
  throw new Error('quality weights must add up to 1000')
}
