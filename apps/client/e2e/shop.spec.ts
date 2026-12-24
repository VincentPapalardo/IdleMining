import type { WeaponId } from '@forge/game'
import { expect, type Page, test } from '@playwright/test'
import { mines, openGame } from './save.ts'

test.use({ locale: 'fr-FR' })

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })
const row = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) })
const banner = (page: Page) => page.getByRole('banner')
const amount = async (text: Promise<string | null>) => Number((await text)?.replace(/\D/g, ''))
const stations = (...weapons: WeaponId[]) => weapons.map((weapon) => ({ weapon, batch: null }))

test('a seller and an apprentice run the forge without a click', async ({ page }) => {
  await openGame(page, { coins: 420, materials: mines(5, 5, 0), stations: stations('dagger') })
  await button(page, 'Boutique').click()
  await button(page, /^Engager : Vendeur/).click()
  await button(page, /^Engager : Apprenti/).click()
  for (const name of ['Vendeur', 'Apprenti']) {
    await expect(row(page, name)).toContainText('Engagé')
    await expect(row(page, name).getByRole('button')).toHaveCount(0)
  }
  await expect(banner(page)).toContainText(/^0écus/)
  // Une dague prend 3 secondes, puis se vend seule.
  await expect(banner(page)).not.toContainText(/^0écus/, { timeout: 8_000 })
  await button(page, 'Forge').click()
  await expect(page.getByRole('progressbar')).toBeVisible()
  await expect(button(page, /vendre/i)).toHaveCount(0)
})

for (const [name, before, after] of [
  ['Enclume', 'niv. 2', 'niv. 3'],
  ['Poste', '1 sur 5', '2 sur 5'],
] as const) {
  test(`${name}: the announced income is what the purchase adds`, async ({ page }) => {
    await openGame(page, {
      coins: 25_000,
      materials: mines(50, 100, 90),
      stations: stations('sword'),
      anvilLevel: 2,
    })
    await button(page, 'Boutique').click()
    await expect(row(page, name)).toContainText(before)
    const income = banner(page).getByText(/écus\/s/)
    const gain = await amount(
      row(page, name)
        .getByText(/écus\/s/)
        .textContent(),
    )
    const start = await amount(income.textContent())
    expect(gain).toBeGreaterThan(0)
    await button(page, new RegExp(`^Améliorer : ${name}`)).click()
    await expect(row(page, name)).toContainText(after)
    // Les deux nombres ont une décimale au plus : un dixième d'écart vient de l'arrondi.
    expect(Math.abs((await amount(income.textContent())) - start - gain)).toBeLessThanOrEqual(1)
  })
}

test('the shop warns when the mines cannot follow', async ({ page }) => {
  await openGame(page, { materials: mines(1, 1, 1), stations: stations('sword') })
  await button(page, 'Boutique').click()
  await expect(row(page, 'Enclume')).toContainText('Tes mines ne suivent pas')
  await expect(row(page, 'Enclume')).not.toContainText('écus/s')
})

test('the last station cannot be exceeded', async ({ page }) => {
  await openGame(page, {
    coins: 1e14,
    stations: stations('sword', 'sword', 'sword', 'sword', 'sword'),
  })
  await button(page, 'Boutique').click()
  await expect(row(page, 'Poste')).toContainText('5 sur 5')
  await expect(row(page, 'Poste')).toContainText('Maximum')
  await expect(row(page, 'Poste').getByRole('button')).toHaveCount(0)
})
