/**
 * Contrôle de la direction artistique « Nuit de forge ».
 *
 *   node tools/sprites/check.ts                 contrôle tools/sprites/overrides
 *   node tools/sprites/check.ts dossierA dossierB   contrôle plusieurs dossiers
 *
 * Les règles et leurs raisons sont dans docs/ART_DIRECTION.md.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { PNG } from 'pngjs'

interface Palette {
  maxColors: number
  colors: string[]
  outline: string[]
  ember: string
  halo: string
}

interface Manifest {
  size: number
  sprites: Record<string, { category: string; ember: boolean }>
  special: Record<string, { width: number; height: number }>
}

const EMBER_MIN_PIXELS = 3
const MAX_REPORTED_PIXELS = 3
const here = import.meta.dirname

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(here, name), 'utf8')) as T
}

const palette = readJson<Palette>('palette.json')
const manifest = readJson<Manifest>('sprites.json')
const allowed = new Set(palette.colors)
const outline = new Set(palette.outline)

/** Couleur hexadécimale du pixel, ou null s'il est transparent ou hors de l'image. */
function colorAt(png: PNG, x: number, y: number): string | null {
  if (x < 0 || y < 0 || x >= png.width || y >= png.height) return null
  const i = (y * png.width + x) * 4
  if (png.data[i + 3] === 0) return null
  return `#${png.data.subarray(i, i + 3).toString('hex')}`
}

function summarize(rule: string, pixels: string[]): string[] {
  if (pixels.length === 0) return []
  const shown = pixels.slice(0, MAX_REPORTED_PIXELS).join(', ')
  const more = pixels.length > MAX_REPORTED_PIXELS ? '…' : ''
  return [`${rule} : ${pixels.length} px (${shown}${more})`]
}

function checkSprite(file: string): string[] {
  const id = basename(file, '.png')
  const sprite = manifest.sprites[id]
  const special = manifest.special[id]
  if (!sprite && !special) return ['nom absent de sprites.json']

  const png = PNG.sync.read(readFileSync(file))
  const width = special?.width ?? manifest.size
  const height = special?.height ?? manifest.size
  if (png.width !== width || png.height !== height) {
    return [`taille ${png.width}×${png.height}, attendu ${width}×${height}`]
  }

  const translucent: string[] = []
  const offPalette: string[] = []
  const bareEdge: string[] = []
  let emberPixels = 0
  let haloPixels = 0
  const isLegendary = sprite?.category === 'legendary'

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = png.data[(y * width + x) * 4 + 3] ?? 0
      if (alpha > 0 && alpha < 255) translucent.push(`${x},${y}`)

      const color = colorAt(png, x, y)
      if (color === null) continue
      if (!allowed.has(color)) offPalette.push(`${x},${y} ${color}`)
      if (color === palette.halo) haloPixels++

      const right = colorAt(png, x + 1, y)
      if (color === palette.ember && right !== null && outline.has(right)) {
        emberPixels++
      }

      // Un pixel qui touche le vide doit être un contour, ou le halo d'une légendaire.
      const touchesVoid =
        right === null ||
        colorAt(png, x - 1, y) === null ||
        colorAt(png, x, y + 1) === null ||
        colorAt(png, x, y - 1) === null
      const isEdgeColor = outline.has(color) || (isLegendary && color === palette.halo)
      if (touchesVoid && !isEdgeColor) bareEdge.push(`${x},${y}`)
    }
  }

  const errors = [
    ...summarize('semi-transparence', translucent),
    ...summarize('couleur hors palette', offPalette),
  ]
  // Les décors et pièces de scène n'ont ni contour ni liseré imposés.
  if (!sprite) return errors

  errors.push(...summarize('contour manquant', bareEdge))
  if (sprite.ember && emberPixels < EMBER_MIN_PIXELS) {
    errors.push(`liseré de braise absent à droite (${emberPixels} px, minimum ${EMBER_MIN_PIXELS})`)
  }
  if (isLegendary && haloPixels === 0) errors.push('halo légendaire absent')
  return errors
}

const args = process.argv.slice(2)
const dirs = args.length > 0 ? args : [join(here, 'overrides')]
const found = new Set<string>()
let failures = 0

if (palette.colors.length > palette.maxColors) {
  console.error(`✗ palette.json : ${palette.colors.length} couleurs, maximum ${palette.maxColors}`)
  failures++
}

for (const dir of dirs) {
  if (!existsSync(dir)) {
    console.error(`✗ dossier introuvable : ${dir}`)
    failures++
    continue
  }
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith('.png')) continue
    found.add(basename(name, '.png'))
    const errors = checkSprite(join(dir, name))
    if (errors.length === 0) continue
    failures++
    console.error(`✗ ${name}`)
    for (const error of errors) console.error(`    ${error}`)
  }
}

const expected = [...Object.keys(manifest.sprites), ...Object.keys(manifest.special)]
const missing = expected.filter((id) => !found.has(id))
if (missing.length > 0) {
  console.error(`✗ sprites manquants : ${missing.join(', ')}`)
  failures++
}

if (failures > 0) {
  console.error(`\n${failures} problème(s). Règles : docs/ART_DIRECTION.md`)
  process.exit(1)
}
console.log(`✓ ${found.size} sprites conformes à la direction artistique`)
