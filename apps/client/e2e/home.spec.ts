import { expect, test } from '@playwright/test'

for (const [locale, text] of [
  ['fr-FR', 'La forge ouvre bientôt.'],
  ['en-US', 'The forge opens soon.'],
] as const) {
  test.describe(locale, () => {
    test.use({ locale })
    test('home page is translated and loads without error', async ({ page }) => {
      const errors: Error[] = []
      page.on('pageerror', (error) => errors.push(error))
      await page.goto('/')
      await expect(page.getByText(text)).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', locale.slice(0, 2))
      expect(errors).toEqual([])
    })
  })
}
