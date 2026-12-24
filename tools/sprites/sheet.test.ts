import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { expect, onTestFinished, test } from 'vitest'
import { buildSheet, parseGrid } from './sheet.ts'

const source = import.meta.dirname
const generated = join(source, '../../apps/client/src/generated')

// Compare les pixels et non les octets : la compression PNG varie selon la version de Node.
test('the committed sheet is up to date (otherwise run yarn sprites)', () => {
  const { sheet, index } = buildSheet(source)
  const committed = PNG.sync.read(readFileSync(join(generated, 'sprites.png')))
  expect(readFileSync(join(generated, 'sprites.ts'), 'utf8')).toBe(index)
  expect(committed.data.equals(sheet.data)).toBe(true)
})

test('an override replaces the grid with the same name', () => {
  const dir = mkdtempSync(join(tmpdir(), 'sprites-'))
  onTestFinished(() => rmSync(dir, { recursive: true }))
  for (const entry of ['palette.json', 'grids']) {
    cpSync(join(source, entry), join(dir, entry), { recursive: true })
  }
  const red = new PNG({ width: 32, height: 32 })
  for (let i = 0; i < red.data.length; i += 4) red.data.writeUInt32BE(0xff0000ff, i)
  cpSync(join(source, 'overrides'), join(dir, 'overrides'), { recursive: true })
  writeFileSync(join(dir, 'overrides/anvil.png'), PNG.sync.write(red))
  expect(buildSheet(dir).sheet.data.readUInt32BE(0)).toBe(0xff0000ff)
})

test('a malformed grid is rejected', () => {
  expect(() => parseGrid('bad', '..', {})).toThrow('32 lines')
  expect(() => parseGrid('bad', `${'z'.repeat(32)}\n`.repeat(32), {})).toThrow('palette')
})
