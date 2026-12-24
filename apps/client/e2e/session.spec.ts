import { expect, type Page, test } from '@playwright/test'
import { mines, openBlankPage, openGame, openWithSave, SAVE_KEY } from './save.ts'

const HOUR = 3_600_000

test.use({ locale: 'fr-FR' })

/** Une mine de bois au niveau 1 (0,5 bois/s), quittée il y a une heure. */
const openAfterOneHour = (page: Page) =>
  openGame(page, { coins: 77, materials: mines(1, 0, 0) }, Date.now() - HOUR)

const savedTick = (page: Page) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').state?.tick, SAVE_KEY)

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
  await openBlankPage(page)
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
  await openWithSave(page, 'garbage')
  await expect(page.getByRole('heading', { name: 'Sauvegarde illisible' })).toBeVisible()
  await openBlankPage(page)
  expect(await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)).toBe('garbage')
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
