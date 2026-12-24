import { createInitialState, lastQuality, type QualityId } from '@forge/game'
import { expect, type Page, test } from '@playwright/test'
import { mines, openGame, pixelFontLoaded } from './save.ts'

test.use({ locale: 'fr-FR' })

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })
const income = async (page: Page) =>
  Number((await page.getByText(/écus\/s$/).textContent())?.replace(/\D/g, ''))

/** Forge automatisée qui ne manque de rien, avec de quoi acheter. */
const rich = {
  coins: 90_000,
  totalEarned: 90_000,
  materials: mines(20, 30, 20),
  stations: [{ weapon: 'sword' as const, batch: null }],
  employees: { seller: true, apprentice: true },
}

test('a new player harvests, forges and sells a first dagger', async ({ page }) => {
  await page.goto('/')
  await expect(button(page, 'Rien à vendre')).toBeDisabled()
  for (const material of [/Bois/, /Fer/]) {
    await button(page, material).click()
    // Sans attendre : le joueur doit voir l'effet de son clic aussitôt.
    expect(await button(page, material).textContent()).toContain('0,4')
    for (let i = 0; i < 2; i++) await button(page, material).click()
    await expect(button(page, material)).toContainText('1,2')
  }
  await button(page, 'Dague').click()
  await expect(page.getByRole('progressbar')).toBeVisible()
  await expect(button(page, /Bois/)).toContainText('0,2')
  await button(page, /Vendre 1 arme/).click()
  // Le prix dépend de la qualité tirée.
  await expect(page.getByRole('banner')).toContainText(/^(6|9|18|48)écus/)
  await expect(button(page, 'Rien à vendre')).toBeDisabled()
})

test('a mastery level announces its effect, then adds it to the income', async ({ page }) => {
  await openGame(page, rich)
  const row = page.getByRole('listitem').filter({ hasText: 'Épée' })
  await expect(row).toContainText('niv. 1')
  const gain = Number((await row.getByText(/^\+/).textContent())?.replace(/\D/g, ''))
  const before = await income(page)
  expect(gain).toBeGreaterThan(0)
  await button(page, /^Améliorer : Épée/).click()
  await expect(row).toContainText('niv. 2')
  expect(Math.abs((await income(page)) - before - gain)).toBeLessThanOrEqual(1)
})

test('locked content shows its price in earned coins, one step ahead', async ({ page }) => {
  await page.goto('/')
  await expect(button(page, /Charbon/)).toBeDisabled()
  await expect(button(page, /Charbon/)).toContainText('60')
  const axe = page.getByRole('listitem').filter({ hasText: 'Hache' })
  await expect(axe).toContainText('à 300 écus gagnés')
  await expect(axe.getByRole('button')).toHaveCount(0)
  await expect(page.getByText('Épée')).toHaveCount(0)
})

test('an upgrade the player cannot afford is disabled', async ({ page }) => {
  await openGame(page, { coins: 104, materials: mines(0, 0, 0) })
  await expect(button(page, /^Améliorer : Dague/)).toBeDisabled()
  await openGame(page, { coins: 105 })
  await expect(button(page, /^Améliorer : Dague/)).toBeEnabled()
})

test('the chosen weapon shows its recipe and what is missing', async ({ page }) => {
  await openGame(page, { totalEarned: 300 })
  await button(page, 'Hache').click()
  await expect(button(page, 'Hache')).toHaveAttribute('aria-pressed', 'true')
  const row = page.getByRole('listitem').filter({ hasText: 'Hache' })
  await expect(row).toContainText('0/3 bois, 0/3 fer, 0/1 charbon')
  for (let i = 0; i < 3; i++) await button(page, /Charbon/).click()
  await expect(row).toContainText('0/3 bois, 0/3 fer, 1 charbon')
})

test('a seller replaces the sell button', async ({ page }) => {
  await openGame(page, rich)
  await expect(page.getByRole('progressbar')).toBeVisible()
  await expect(button(page, /vendre/i)).toHaveCount(0)
})

test('counters move between two ticks', async ({ page }) => {
  await openGame(page, { materials: mines(100, 0, 0) })
  const seen = await page.evaluate(async () => {
    const texts = new Set<string | null | undefined>()
    for (let i = 0; i < 40; i++) {
      texts.add(document.querySelector('main li')?.textContent)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }
    return texts.size
  })
  // Deux secondes ne donneraient que deux ou trois valeurs sans interpolation.
  expect(seen).toBeGreaterThan(8)
})

test('large numbers stay inside their panel', async ({ page }) => {
  const weapon = (mastery: number) => ({
    mastery,
    batchesStarted: 0,
    inventory: { common: 0, fine: 0, rare: 0, epic: 0 },
  })
  await openGame(page, {
    coins: 123_456_789_012,
    totalEarned: 2e11,
    materials: {
      wood: { stock: 1_234_567, mineLevel: 160 },
      iron: { stock: 645_678, mineLevel: 210 },
      coal: { stock: 9_999, mineLevel: 340 },
    },
    weapons: { dagger: weapon(124), axe: weapon(131), sword: weapon(158) },
    anvilLevel: 24,
  })
  await expect(page.getByRole('heading', { name: 'Épée' })).toBeVisible()
  await pixelFontLoaded(page)
  const problems = await page.evaluate(() => {
    const textBox = (element: Element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      return range.getBoundingClientRect()
    }
    const cards = [...document.querySelectorAll('main ul:first-of-type li button')].flatMap(
      (card) => {
        // Le texte, au premier plan, peut mordre un peu sur le bord du dessin, pas davantage.
        const sprite = (card.firstElementChild as Element).getBoundingClientRect()
        const limit = sprite.left + (sprite.width * 25) / 32
        return [...card.querySelectorAll(':scope > span:not([aria-hidden], .sr-only)')]
          .filter((text) => {
            const { left, right } = textBox(text)
            return left < limit || right > card.getBoundingClientRect().right
          })
          .map((text) => text.textContent)
      },
    )
    const rows = [...document.querySelectorAll('main ul:last-of-type li')].flatMap((row) => {
      const [, buy] = row.querySelectorAll('button')
      const stats = row.querySelector('p')
      if (!buy || !stats) return ['missing']
      const box = buy.getBoundingClientRect()
      const overflows = [...buy.querySelectorAll(':scope > span:not(.sr-only)')]
        .map((part) => part.getBoundingClientRect())
        .some((part) => part.left < box.left || part.right > box.right)
      const wraps = textBox(stats).height > 40 || textBox(stats).right > box.left
      return [...(overflows ? [buy.textContent] : []), ...(wraps ? [stats.textContent] : [])]
    })
    return [...cards, ...rows]
  })
  expect(problems).toEqual([])
})

const twoSwords = {
  ...rich,
  stations: [
    { weapon: 'sword' as const, batch: null },
    { weapon: 'sword' as const, batch: null },
  ],
}
const row = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })

test('each station can make its own weapon', async ({ page }) => {
  await openGame(page, twoSwords)
  await expect(page.getByText('Arme pour tous les postes')).toBeVisible()
  await button(page, 'Poste 2 : Épée').click()
  await expect(page.getByText('Arme pour le poste 2')).toBeVisible()
  await button(page, 'Hache').click()
  await expect(button(page, 'Poste 1 : Épée')).toHaveAttribute('aria-pressed', 'false')
  await expect(button(page, 'Poste 2 : Hache')).toHaveAttribute('aria-pressed', 'true')
  // La recette suit le poste choisi.
  await expect(row(page, 'Hache')).toContainText('charbon')
  // Le poste 2 finit d'abord l'épée en cours s'il l'a commencée, puis chacun forge son arme.
  await expect(row(page, 'Hache').getByRole('progressbar')).toHaveCount(1, { timeout: 12_000 })
  await expect(row(page, 'Épée').getByRole('progressbar')).toHaveCount(1)
})

test('without a chosen station, a weapon goes to all of them', async ({ page }) => {
  await openGame(page, twoSwords)
  // Toucher deux fois un poste revient à tous les postes.
  await button(page, 'Poste 2 : Épée').click()
  await button(page, 'Poste 2 : Épée').click()
  await button(page, 'Dague').click()
  await expect(button(page, 'Poste 1 : Dague')).toBeVisible()
  await expect(button(page, 'Poste 2 : Dague')).toBeVisible()
})

test('there is nothing to choose with a single station', async ({ page }) => {
  await openGame(page, rich)
  await expect(button(page, 'Épée')).toBeVisible()
  await expect(button(page, /^Poste/)).toHaveCount(0)
})

/** Partie au repos dont la dernière fournée d'épées a la qualité voulue. */
function afterSwords(quality: QualityId) {
  const { weapons } = createInitialState(1)
  for (let batchesStarted = 1; batchesStarted < 1_000; batchesStarted++) {
    const changes = {
      ...twoSwords,
      employees: { seller: false, apprentice: false },
      weapons: { ...weapons, sword: { ...weapons.sword, mastery: 124, batchesStarted } },
    }
    if (lastQuality({ ...createInitialState(1), ...changes }, 'sword') === quality) return changes
  }
  throw new Error(`no ${quality} sword`)
}

for (const { quality, name, dots, multiplier } of [
  { quality: 'common', name: 'commune', dots: 1, multiplier: null },
  { quality: 'fine', name: 'soignée', dots: 2, multiplier: '×1,5' },
  { quality: 'rare', name: 'rare', dots: 3, multiplier: '×3' },
  { quality: 'epic', name: 'épique', dots: 4, multiplier: '×8' },
] as const) {
  test(`a weapon shows that its last batch was ${quality}`, async ({ page }) => {
    await openGame(page, afterSwords(quality))
    const sword = row(page, 'Épée')
    await expect(sword.getByText(`Dernière fournée : ${name}`)).toBeAttached()
    // Le nombre de points distingue les qualités sans la couleur.
    await expect(sword.locator('[data-quality] > span')).toHaveCount(dots)
    if (multiplier) await expect(sword.getByText(multiplier, { exact: true })).toBeVisible()
    else await expect(sword.getByText(/×/)).toHaveCount(0)
    await expect(row(page, 'Dague').getByText('Dernière fournée')).toHaveCount(0)
  })
}

test('the quality appears when the batch ends, not before', async ({ page }) => {
  await openGame(page, {
    materials: {
      ...mines(0, 0, 0),
      wood: { stock: 5, mineLevel: 0 },
      iron: { stock: 5, mineLevel: 0 },
    },
  })
  await button(page, 'Dague').click()
  await expect(page.getByRole('progressbar')).toBeVisible()
  await expect(page.getByText('Dernière fournée')).toHaveCount(0)
  await expect(page.getByText('Dernière fournée')).toHaveCount(1)
  await expect(page.getByRole('progressbar')).toHaveCount(0)
})

for (const locale of ['fr-FR', 'en-GB']) {
  test.describe(locale, () => {
    test.use({ locale })
    test('the quality fits between the name and the buy button', async ({ page }) => {
      await openGame(page, afterSwords('fine'))
      const heading = page.getByRole('heading', { name: /Épée|Sword/ })
      await expect(heading.getByText(/×1/)).toBeVisible()
      await pixelFontLoaded(page)
      const { lines, right, limit } = await heading.evaluate((element) => {
        const range = document.createRange()
        range.selectNodeContents(element)
        const box = range.getBoundingClientRect()
        const buy = element.closest('li')?.querySelector(':scope > button')
        return {
          lines: box.height / 37.33,
          right: box.right,
          limit: buy?.getBoundingClientRect().left,
        }
      })
      expect(lines).toBeLessThan(1.5)
      expect(right).toBeLessThan(limit ?? 0)
    })
  })
}
