import { createInitialState, type GameState } from '@forge/game'
import type { Page } from '@playwright/test'

export const SAVE_KEY = 'forge-idle.save'

/** Ouvre le jeu avec ce contenu dans le stockage du navigateur. */
export async function openWithSave(page: Page, save: string) {
  await openBlankPage(page)
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [SAVE_KEY, save] as const)
  await page.goto('/')
}

/** Page de même origine que le jeu, mais qui ne le lance pas. */
export async function openBlankPage(page: Page) {
  await page.route('**/blank', (route) => route.fulfill({ body: '' }))
  await page.goto('/blank')
}

export async function openGame(page: Page, changes: Partial<GameState>, savedAt = Date.now()) {
  await openWithSave(
    page,
    JSON.stringify({ savedAt, state: { ...createInitialState(1), ...changes } }),
  )
}

export const mines = (wood: number, iron: number, coal: number): GameState['materials'] => ({
  wood: { stock: 0, mineLevel: wood },
  iron: { stock: 0, mineLevel: iron },
  coal: { stock: 0, mineLevel: coal },
})

/** À attendre avant de mesurer un texte : la police de secours est plus large que Jersey 10. */
export async function pixelFontLoaded(page: Page) {
  const loaded = await page.evaluate(
    async () => (await document.fonts.load('28px "Jersey 10"')).length,
  )
  if (loaded === 0) throw new Error('Jersey 10 is missing')
}
