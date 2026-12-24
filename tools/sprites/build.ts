import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import { buildSheet } from './sheet.ts'

const out = join(import.meta.dirname, '../../apps/client/src/generated')
const { sheet, index } = buildSheet(import.meta.dirname)
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'sprites.png'), PNG.sync.write(sheet))
writeFileSync(join(out, 'sprites.ts'), index)
