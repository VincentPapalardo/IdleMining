import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './en.json'
import fr from './fr.json'

export type Language = 'fr' | 'en'

export function pickLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    if (base === 'fr' || base === 'en') return base
  }
  return 'en'
}

export async function initI18n(preferred: readonly string[]) {
  const lng = pickLanguage(preferred)
  document.documentElement.lang = lng
  await i18next.use(initReactI18next).init({
    lng,
    fallbackLng: 'en',
    resources: { fr: { translation: fr }, en: { translation: en } },
    interpolation: { escapeValue: false },
  })
  // L'espace fine des milliers est presque invisible dans Jersey 10.
  i18next.services.formatter?.addCached('number', (language) => {
    const format = new Intl.NumberFormat(language)
    return (value: number) => format.format(value).replaceAll('\u202f', '\u00a0')
  })
}
