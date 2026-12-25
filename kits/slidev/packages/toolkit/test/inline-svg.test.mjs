// Excalidraw diagrams are inlined into one document, so two of them must not share the
// id of an arrow's label mask. Inlined, an SVG without a size of its own is not drawn.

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

const root = (attributes) => inlineSvgMarkup(`<svg ${attributes}><path stroke-width="2"/></svg>`, 'a').match(/<svg[^>]*>/)[0]

test('an SVG with only a viewBox gets a size in the ratio of the viewBox', () => {
  assert.equal(root('viewBox="0 0 41 41"'), '<svg width="980" height="980" viewBox="0 0 41 41">')
  assert.equal(root('viewBox="0,0,200,100"'), '<svg width="980" height="490" viewBox="0,0,200,100">')
  assert.equal(root("viewBox='-5 -5 100 200'"), "<svg width=\"490\" height=\"980\" viewBox='-5 -5 100 200'>")
  assert.match(root('stroke-width="2" viewBox="0 0 41 41"'), /^<svg width="980" height="980"/)
})

test('an SVG that names a width or a height keeps its root', () => {
  for (const size of ['width="290" height="290"', 'width="290"', 'height="290"', 'width="100%" height="100%"']) {
    assert.equal(root(`${size} viewBox="0 0 41 41"`), `<svg ${size} viewBox="0 0 41 41">`)
  }
})

test('an SVG without a usable viewBox keeps its root', () => {
  assert.equal(root('fill="none"'), '<svg fill="none">')
  assert.equal(root('viewBox="0 0 0 0"'), '<svg viewBox="0 0 0 0">')
})
