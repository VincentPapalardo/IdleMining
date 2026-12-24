import { expect, test } from '@playwright/test'
import reference from '../../../packages/game/fixtures/reference-game.json' with { type: 'json' }

// Le bundle du serveur, exécuté par chaque navigateur : même journal, même état au bit près.
test('the reference game ends in the recorded state in this browser', async ({ page }) => {
  await page.route('**/game.js', (route) =>
    route.fulfill({ path: 'supabase/functions/_shared/game.js' }),
  )
  await page.goto('/')
  const final = await page.evaluate(async ({ seed, steps }) => {
    const url = '/game.js'
    const { advance, applyAction, createInitialState } = await import(url)
    let state = createInitialState(seed)
    for (const step of steps) {
      state = typeof step === 'number' ? advance(state, step) : applyAction(state, step)
    }
    return JSON.stringify(state)
  }, reference)
  expect(final).toBe(JSON.stringify(reference.final))
})
