import { createInitialState } from '@forge/game'
import { expect, type Page, test } from '@playwright/test'

const KEY = 'forge-idle.save'
const HOUR = 3_600_000

test.use({ locale: 'fr-FR' })

/** Une mine de bois au niveau 1 (0,5 bois/s), quittée il y a une heure. */
function openAfterOneHour(page: Page) {
  const state = createInitialState(1)
  const materials = { ...state.materials, wood: { stock: 0, mineLevel: 1 } }
  const save = { savedAt: Date.now() - HOUR, state: { ...state, coins: 77, materials } }
  return openWith(page, JSON.stringify(save))
}

async function openWith(page: Page, save: string) {
  // La page d'erreur a la même origine que le jeu, mais ne le lance pas.
  await page.route('**/seed', (route) => route.fulfill({ body: '' }))
  await page.goto('/seed')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, save] as const)
  await page.goto('/')
}

const savedTick = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.tick, KEY)

const wood = (page: Page) => page.getByRole('listitem').filter({ hasText: 'Bois' })
const elsewhere = (page: Page) => page.getByRole('heading', { name: 'Partie ouverte ailleurs' })

test('the time spent away is played on return, then the game goes on', async ({ page }) => {
  await openAfterOneHour(page)
  await expect(page.getByText('77', { exact: true })).toBeVisible()
  await expect(wood(page)).toContainText(/1\s80\d/)
  await expect(wood(page)).toContainText('0,5/s')
  const before = await wood(page).textContent()
  await expect(wood(page)).not.toHaveText(before ?? '')
})

test('leaving the page saves at once', async ({ page }) => {
  await openAfterOneHour(page)
  await expect(wood(page)).toContainText(/1\s80\d/)
  const before = await savedTick(page)
  await page.waitForTimeout(1_500)
  await page.goto('/seed')
  expect(await savedTick(page)).toBeGreaterThan(before)
})

test('only one tab plays, and the next one takes over when it closes', async ({ context }) => {
  const [first, second] = [await context.newPage(), await context.newPage()]
  await openAfterOneHour(first)
  await expect(wood(first)).toBeVisible()
  await second.goto('/')
  await expect(elsewhere(second)).toBeVisible()
  await expect(wood(second)).toBeHidden()
  await first.close()
  await expect(elsewhere(second)).toBeHidden()
  await expect(wood(second)).toContainText(/1\s80\d/)
})

test('a page restored by the back button reloads the save', async ({ page }) => {
  await openAfterOneHour(page)
  await expect(wood(page)).toBeVisible()
  const reloaded = page.waitForEvent('load')
  await page.evaluate(() => {
    dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
  })
  await reloaded
})

test('an unreadable save is announced and kept', async ({ page }) => {
  await openWith(page, 'garbage')
  await expect(page.getByRole('heading', { name: 'Sauvegarde illisible' })).toBeVisible()
  await page.goto('/seed')
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe('garbage')
})

test('the player is warned when saving is impossible', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Sauvegarde impossible', { timeout: 10_000 })
})
