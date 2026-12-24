import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'

const SIZE = 32
const COLUMNS = 8
const MAX_COLORS = 32
const TRANSPARENT = '.'

type Palette = Record<string, string>

export function parseGrid(name: string, text: string, palette: Palette): PNG {
  const rows = text.trimEnd().split(/\r?\n/)
  if (rows.length !== SIZE || rows.some((row) => row.length !== SIZE)) {
    throw new Error(`${name}: a grid must be ${SIZE} lines of ${SIZE} characters`)
  }
  const png = new PNG({ width: SIZE, height: SIZE })
  png.data.fill(0)
  for (const [i, char] of [...rows.join('')].entries()) {
    if (char === TRANSPARENT) continue
    const color = palette[char]
    if (!color) throw new Error(`${name}: "${char}" is not in the palette`)
    png.data.writeUInt32BE(Number.parseInt(`${color.slice(1)}ff`, 16), i * 4)
  }
  return png
}

/** Lit les sources dans `dir` et renvoie la planche et son index TypeScript, sans rien écrire. */
export function buildSheet(dir: string): { sheet: PNG; index: string } {
  const palette: Palette = JSON.parse(readFileSync(join(dir, 'palette.json'), 'utf8'))
  if (Object.keys(palette).length > MAX_COLORS) throw new Error(`palette: ${MAX_COLORS} colors max`)

  const list = (folder: string, ext: string) =>
    readdirSync(join(dir, folder)).flatMap((f) =>
      f.endsWith(ext) ? [f.slice(0, -ext.length)] : [],
    )
  const names = [...new Set([...list('grids', '.txt'), ...list('overrides', '.png')])].sort()

  const height = Math.ceil(names.length / COLUMNS) * SIZE
  const sheet = new PNG({ width: COLUMNS * SIZE, height })
  sheet.data.fill(0)
  const entries = names.map((name, i) => {
    const override = join(dir, 'overrides', `${name}.png`)
    const sprite = existsSync(override)
      ? PNG.sync.read(readFileSync(override))
      : parseGrid(name, readFileSync(join(dir, 'grids', `${name}.txt`), 'utf8'), palette)
    if (sprite.width !== SIZE || sprite.height !== SIZE) {
      throw new Error(`${name}: an override must be ${SIZE} × ${SIZE} pixels`)
    }
    const x = (i % COLUMNS) * SIZE
    const y = Math.floor(i / COLUMNS) * SIZE
    PNG.bitblt(sprite, sheet, 0, 0, SIZE, SIZE, x, y)
    return `  '${name}': { x: ${x}, y: ${y} },\n`
  })

  const index = `// Généré par \`yarn sprites\`, ne pas modifier.
export const SHEET = { width: ${sheet.width}, height: ${sheet.height} } as const
export const SPRITES = {
${entries.join('')}} as const
export type SpriteName = keyof typeof SPRITES
`
  return { sheet, index }
}
