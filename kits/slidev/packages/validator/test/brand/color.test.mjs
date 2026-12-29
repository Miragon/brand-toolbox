import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Color } from '../../src/brand/color.mjs'

const { parseHex, parseRgb: parseRgbFn } = Color
const toHex = (color) => color.hex

test('palette: short hex forms expand and compare case-insensitively', () => {
  assert.equal(toHex(parseHex('#FFF')), '#ffffff')
  assert.equal(toHex(parseHex('#0f8')), '#00ff88')
  assert.equal(toHex(parseHex('#335de5')), '#335de5')
  assert.equal(parseHex('#12345'), null) // 5 digits is not a CSS colour
  assert.equal(parseHex('#FFFFFF80').a.toFixed(2), '0.50')
})

test('palette: rgb() parses both the comma and the space/slash notation', () => {
  assert.equal(toHex(parseRgbFn('51, 93, 229')), '#335de5')
  assert.equal(toHex(parseRgbFn('51 93 229 / 40%')), '#335de5')
  assert.equal(toHex(parseRgbFn('100% 100% 100%')), '#ffffff')
  assert.equal(parseRgbFn('var(--x)'), null)
})
