import { expect, test } from 'vitest'
import { spriteCssSize } from './display.ts'

test.each([1, 1.25, 1.5, 2, 2.625, 2.75, 3, 3.5])(
  'at density %d a sprite pixel covers a whole number of physical pixels',
  (dpr) => {
    const physical = spriteCssSize(32, dpr) * (dpr / 32)
    expect(physical).toBeCloseTo(Math.round(physical), 10)
    expect(spriteCssSize(32, dpr) / 32).toBeGreaterThan(1.7)
    expect(spriteCssSize(32, dpr) / 32).toBeLessThan(2.5)
  },
)
