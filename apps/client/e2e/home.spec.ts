import { expect, test } from '@playwright/test'

for (const [locale, weapon, income] of [
  ['fr-FR', 'Dague', '+0 écus/s'],
  ['en-US', 'Dagger', '+0 coins/s'],
] as const) {
  test.describe(locale, () => {
    test.use({ locale })
    test('forge screen is translated, fits in 360 px and loads without error', async ({ page }) => {
      const errors: Error[] = []
      page.on('pageerror', (error) => errors.push(error))
      await page.goto('/')
      await expect(page.getByRole('heading', { name: weapon })).toBeVisible()
      await expect(page.getByText(income)).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', locale.slice(0, 2))
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
      expect(errors).toEqual([])
    })
  })
}

test.describe('without the pixel font', () => {
  test.use({ locale: 'fr-FR' })
  test('the page still fits in 360 px', async ({ page }) => {
    await page.route('**/*.woff*', (route) => route.abort())
    await page.goto('/')
    await expect(page.getByRole('heading').first()).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  })
})

test.describe('scene animations', () => {
  const states = () => document.getAnimations().map((animation) => animation.playState)

  test('pause when the tab is hidden', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading').first()).toBeVisible()
    expect(new Set(await page.evaluate(states))).toEqual(new Set(['running']))
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    expect(new Set(await page.evaluate(states))).toEqual(new Set(['paused']))
  })

  test('do not run with prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.getByRole('heading').first()).toBeVisible()
    expect(await page.evaluate(states)).toEqual([])
  })
})
