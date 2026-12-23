// Excalidraw diagrams are inlined into one document, so two of them must not share the
// id of an arrow's label mask.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inlineSvgMarkup } from '../utils/inlineSvgMarkup.ts'

const svg =
  '<svg><g mask="url(#mask-arr)"/><mask id="mask-arr"><rect fill="#fff"/><rect fill="#1D1D1D"/></mask>' +
  '<symbol id="image-1"/><use href="#image-1"/><a href="#elsewhere"/></svg>'

test('ids and their references are scoped to one diagram', () => {
  const out = inlineSvgMarkup(svg, 'a')
  assert.match(out, /mask="url\(#a-mask-arr\)"/)
  assert.match(out, /<mask id="a-mask-arr">/)
  assert.match(out, /<symbol id="a-image-1"\/><use href="#a-image-1"\/>/)
  assert.notEqual(out, inlineSvgMarkup(svg, 'b'))
})

test('a link to something outside the diagram stays as it is', () => {
  assert.match(inlineSvgMarkup(svg, 'a'), /<a href="#elsewhere"\/>/)
})

test('the cut-out of a mask hides the line completely', () => {
  assert.match(inlineSvgMarkup(svg, 'a'), /<rect fill="#fff"\/><rect fill="#000"\/>/)
})
