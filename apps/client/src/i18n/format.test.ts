import { expect, test } from 'vitest'
import { formatNumber } from './format.ts'

const plain = (text: string) => text.replaceAll('\u00a0', ' ')

test.each([
  [0.4, '0,4'],
  [2.69, '2,7'],
  [12_480, '12 480'],
  [99_999.9, '99 999'],
  [123_999, '123 k'],
  [1_239_999, '1,23 M'],
  [45_678_000_000, '45,6 Md'],
])('a counter shows %d as %s, never rounding a large one up', (value, text) => {
  expect(plain(formatNumber('number')('fr')(value))).toBe(text)
})

test.each([
  [96, '96'],
  [4_200, '4 200'],
  [12_310, '12,4 k'],
  [1_231_000, '1,24 M'],
])('a price shows %d as %s, never less than it costs', (value, text) => {
  expect(plain(formatNumber('price')('fr')(value))).toBe(text)
})

test.each([
  [2.69, '2.7'],
  [123.4, '123'],
  [12_345, '12.3K'],
])('a short number shows %d as %s', (value, text) => {
  expect(formatNumber('short')('en')(value)).toBe(text)
})

test.each([
  ['stock', 57, '57'],
  ['stock', 1_801, '1 801'],
  ['stock', 645_678, '640k'],
  ['rate', 0.8, '0,8'],
  ['rate', 999.9, '999'],
  ['rate', 1_290, '1,2k'],
] as const)('in a narrow spot, the %s %d is shown as %s', (style, value, text) => {
  expect(plain(formatNumber(style)('fr')(value))).toBe(text)
})

test('the thin space of French thousands is widened, as Jersey 10 hardly shows it', () => {
  expect(formatNumber('number')('fr')(12_480)).toBe('12\u00a0480')
})
