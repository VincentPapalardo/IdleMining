import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { expect, test } from 'vitest'
import { SPRITES } from '../../apps/client/src/generated/sprites.ts'
import { buildSheet } from './sheet.ts'

const source = import.meta.dirname
const generated = join(source, '../../apps/client/src/generated')
const committed = PNG.sync.read(readFileSync(join(generated, 'sprites.png')))

// Compare les pixels et non les octets : la compression PNG varie selon la version de Node.
test('the committed sheet is up to date (otherwise run yarn sprites)', () => {
  const { sheet, index } = buildSheet(source)
  expect(readFileSync(join(generated, 'sprites.ts'), 'utf8')).toBe(index)
  expect(committed.data.equals(sheet.data)).toBe(true)
})

test('the index gives the exact pixels of every PNG', () => {
  const files = readdirSync(join(source, 'overrides'))
  expect(Object.keys(SPRITES).sort()).toEqual(files.map((file) => file.replace('.png', '')).sort())
  for (const [name, { x, y, width, height }] of Object.entries(SPRITES)) {
    const original = PNG.sync.read(readFileSync(join(source, 'overrides', `${name}.png`)))
    const cut = new PNG({ width, height })
    PNG.bitblt(committed, cut, x, y, width, height, 0, 0)
    expect(cut.data.equals(original.data), name).toBe(true)
  }
})
