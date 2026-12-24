import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { WEAPON_IDS } from '@forge/game'
import { checkBounds } from './bounds.ts'
import { SCENARIOS, simulate } from './scenarios.ts'

/** Plusieurs graines : la chance aux qualités change le début de partie. */
const SEEDS = [1, 2, 3, 4, 5]

function formatDuration(seconds: number): string {
  const [value, unit] =
    seconds < 120
      ? [seconds, 's']
      : seconds < 7200
        ? [seconds / 60, 'min']
        : seconds < 172_800
          ? [seconds / 3600, 'h']
          : [seconds / 86_400, 'j']
  return `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${unit}`
}

/** Partie courte rejouée par les tests sous Node, Chromium et WebKit. */
function recordReferenceGame(): void {
  const { steps, state } = simulate(
    [
      { duration: 240, play: { clicks: 5, every: 1 } },
      { duration: 28_800 },
      { duration: 300, play: { clicks: 0, every: 10 } },
      { duration: 86_400 },
    ],
    1,
  )
  const lines = steps.map((step) => JSON.stringify(step)).join(',\n')
  const json = `{"seed":1,"steps":[\n${lines}\n],"final":${JSON.stringify(state)}}\n`
  const file = join(import.meta.dirname, '../../packages/game/fixtures/reference-game.json')
  writeFileSync(file, json)
  console.log(`Partie de référence enregistrée : ${steps.length} étapes.`)
}

function report(): boolean {
  let success = true
  for (const [name, phases] of Object.entries(SCENARIOS)) {
    const sessions = SEEDS.map((seed) => simulate(phases, seed))
    console.log(`\n## ${name}\n\n| Étape | Médiane | Plus rapide | Plus lent |\n|---|---|---|---|`)
    for (const novelty of sessions[0]?.novelties.keys() ?? []) {
      const ticks = sessions.map((s) => s.novelties.get(novelty) ?? Number.POSITIVE_INFINITY)
      const sorted = ticks.sort((a, b) => a - b)
      const cells = [2, 0, 4].map((rank) => formatDuration(sorted[rank] ?? 0))
      if (sorted[0] !== 0) console.log(`| ${novelty} | ${cells.join(' | ')} |`)
    }
    const richest = Math.max(...sessions.map((s) => s.state.totalEarned))
    console.log(`\nÉcus gagnés en 3 jours, au plus : ${richest.toExponential(1)}`)

    const forged = WEAPON_IDS.map((id) => {
      const batches = sessions.map((s) => s.state.weapons[id].batchesStarted)
      return `${id} ${Math.round(batches.reduce((sum, count) => sum + count, 0) / SEEDS.length)}`
    })
    console.log(`Fournées lancées en moyenne : ${forged.join(', ')}\n`)

    const checks = sessions.map((s) => checkBounds(s.novelties))
    checks[0]?.forEach(({ name: bound, ok }, i) => {
      const failed = SEEDS.filter((_, run) => checks[run]?.[i]?.ok === false)
      if (failed.length > 0) success = false
      const status = ok === null ? '– non vérifiable (phase 2)' : failed.length > 0 ? '✗' : '✓'
      const seeds = failed.length > 0 ? `, graines ${failed.join(', ')}` : ''
      console.log(`${status} ${bound}${seeds}`)
    })
  }
  return success
}

if (process.argv.includes('--record')) recordReferenceGame()
else if (!report()) process.exitCode = 1
