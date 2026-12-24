import { expect, test } from 'vitest'
import en from './en.json'
import fr from './fr.json'
import { pickLanguage } from './index.ts'

function keys(node: object, prefix = ''): string[] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' ? keys(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  )
}

test('French and English define the same keys', () => {
  expect(keys(fr).sort()).toEqual(keys(en).sort())
})

test('pickLanguage takes the first supported language, English otherwise', () => {
  expect(pickLanguage(['de-DE', 'fr-CA', 'en'])).toBe('fr')
  expect(pickLanguage(['ja'])).toBe('en')
})
