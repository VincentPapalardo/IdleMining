import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'

/** Huit sprites de 32 px, ou les quatre images du foyer de la scène. */
const SHEET_WIDTH = 256

type Manifest = { sprites: Record<string, unknown>; special: Record<string, unknown> }

/**
 * Range les PNG de `overrides/` de gauche à droite, ligne par ligne, dans l'ordre de `sprites.json`.
 * Renvoie la planche et son index TypeScript, sans rien écrire. `yarn sprites:check` contrôle les PNG.
 */
export function buildSheet(dir: string): { sheet: PNG; index: string } {
  const manifest: Manifest = JSON.parse(readFileSync(join(dir, 'sprites.json'), 'utf8'))
  const names = [...Object.keys(manifest.sprites), ...Object.keys(manifest.special)]

  let x = 0
  let y = 0
  let rowHeight = 0
  const placed = names.map((name) => {
    const png = PNG.sync.read(readFileSync(join(dir, 'overrides', `${name}.png`)))
    if (x + png.width > SHEET_WIDTH) {
      x = 0
      y += rowHeight
      rowHeight = 0
    }
    const spot = { name, png, x, y }
    x += png.width
    rowHeight = Math.max(rowHeight, png.height)
    return spot
  })

  const sheet = new PNG({ width: SHEET_WIDTH, height: y + rowHeight })
  sheet.data.fill(0)
  for (const { png, x, y } of placed) PNG.bitblt(png, sheet, 0, 0, png.width, png.height, x, y)

  const entries = placed.map(
    ({ name, png, x, y }) =>
      `  ${name}: { x: ${x}, y: ${y}, width: ${png.width}, height: ${png.height} },\n`,
  )
  const index = `// Généré par \`yarn sprites\`, ne pas modifier.
export const SHEET_WIDTH = ${SHEET_WIDTH}
export const SPRITES = {
${entries.join('')}} as const
export type SpriteName = keyof typeof SPRITES
`
  return { sheet, index }
}
