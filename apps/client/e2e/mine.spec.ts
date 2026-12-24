import { expect, type Page, test } from '@playwright/test'
import { mines, openGame } from './save.ts'

test.use({ locale: 'fr-FR' })

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })
/** La ligne d'une mine : les cartes de matériaux n'ont pas de titre. */
const row = (page: Page, name: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) })

test('two first mines make the forge earn without a click', async ({ page }) => {
  await openGame(page, { coins: 40, stations: [{ weapon: 'dagger', batch: null }] })
  await expect(page.getByRole('banner')).toContainText('+0 écus/s')
  await button(page, 'Mine').click()
  await expect(button(page, 'Mine')).toHaveAttribute('aria-current', 'page')
  await expect(row(page, 'Bois')).toContainText('niv. 0+0,5/s')

  // Le bois seul ne suffit pas à forger : seule la mine de fer annonce un revenu.
  await button(page, /^Améliorer : Bois/).click()
  await expect(row(page, 'Bois')).toContainText('niv. 1')
  await expect(row(page, 'Bois')).not.toContainText('écus/s')
  await expect(row(page, 'Fer')).toContainText('+2,7 écus/s')
  await button(page, /^Améliorer : Fer/).click()
  await expect(page.getByRole('banner')).toContainText('+2,7 écus/s')
  await expect(page.getByRole('banner')).toContainText(/^0écus/)

  await button(page, 'Forge').click()
  await expect(button(page, 'Dague')).toBeVisible()
  await expect(button(page, /^Récolter : Bois/)).toContainText('0,5/s')
})

test('a mine announces its next level and when its output doubles', async ({ page }) => {
  await openGame(page, { coins: 1e6, materials: mines(24, 400, 0) })
  await button(page, 'Mine').click()
  await expect(row(page, 'Bois')).toContainText('niv. 24+13/s')
  await expect(row(page, 'Bois')).toContainText('×2 au niv. 25')
  await button(page, /^Améliorer : Bois/).click()
  await expect(row(page, 'Bois')).toContainText('niv. 25')
  await expect(row(page, 'Bois')).toContainText('×2 au niv. 50')
  // Le dernier palier est passé.
  await expect(row(page, 'Fer')).not.toContainText('×2')
})

test('a locked mine shows what to earn, and hand harvesting still works', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Mine').click()
  await expect(row(page, 'Charbon')).toContainText('à 60 écus gagnés')
  await expect(row(page, 'Charbon').getByRole('button')).toHaveCount(0)
  await expect(button(page, /^Améliorer : Bois/)).toBeDisabled()
  await button(page, /^Récolter : Bois/).click()
  await expect(button(page, /^Récolter : Bois/)).toContainText('0,4')
})
