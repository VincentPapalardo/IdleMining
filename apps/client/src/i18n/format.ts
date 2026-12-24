/** `narrow` : emplacement étroit, l'unité est collée au nombre. */
const STYLES = {
  /** Compteur principal. Un grand nombre est tronqué : jamais plus que ce que le joueur possède. */
  number: { compactFrom: 100_000, digits: 3, roundingMode: 'floor', narrow: false },
  short: { compactFrom: 10_000, digits: 3, roundingMode: 'floor', narrow: false },
  stock: { compactFrom: 10_000, digits: 2, roundingMode: 'floor', narrow: true },
  rate: { compactFrom: 1_000, digits: 2, roundingMode: 'floor', narrow: true },
  /** Un prix abrégé est arrondi vers le haut : jamais moins que ce qu'il faut payer. */
  price: { compactFrom: 10_000, digits: 3, roundingMode: 'ceil', narrow: false },
} as const

export type NumberStyle = keyof typeof STYLES
export const NUMBER_STYLES = Object.keys(STYLES) as NumberStyle[]

export function formatNumber(style: NumberStyle) {
  const { compactFrom, digits, roundingMode, narrow } = STYLES[style]
  return (language: string | undefined) => {
    const small = new Intl.NumberFormat(language, { maximumFractionDigits: 1 })
    const whole = new Intl.NumberFormat(language, { maximumFractionDigits: 0, roundingMode })
    const compact = new Intl.NumberFormat(language, {
      notation: 'compact',
      maximumSignificantDigits: digits,
      roundingMode,
    })
    return (value: number) => {
      if (narrow && value >= compactFrom) return compact.format(value).replaceAll(/\s/g, '')
      const format = value < 100 ? small : value < compactFrom ? whole : compact
      // L'espace fine des milliers est presque invisible dans Jersey 10.
      return format.format(value).replaceAll('\u202f', '\u00a0')
    }
  }
}
