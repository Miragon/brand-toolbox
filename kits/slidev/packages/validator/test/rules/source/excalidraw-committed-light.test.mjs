import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'

import { ruleById } from '../../../src/rules/index.mjs'
import { withDeck } from '../../support/deck-root.mjs'

const DIAGRAM = 'deck/chapter/01-intro/resources/flow.excalidraw.svg'

const diagram = ({ attributes = '', background = '' }) => `<svg xmlns="http://www.w3.org/2000/svg" ${attributes} width="400" height="200">${background}<text>flow</text></svg>`
const backgroundOf = (fill) => `<rect x="0" y="0" width="400" height="200" fill="${fill}"></rect>`

const reasonsAgainst = (svg) =>
  withDeck({ [DIAGRAM]: svg }, (root) =>
    ruleById('excalidraw-committed-light')
      .check({ excalidrawFiles: [join(root, DIAGRAM)] })
      .map(({ file, message }) => {
        assert.equal(file, DIAGRAM)
        return message
      }),
  )

test('a diagram with a light full-canvas background passes', async () => {
  for (const fill of ['#F9F7F7', '#ffffff']) assert.deepEqual(await reasonsAgainst(diagram({ background: backgroundOf(fill) })), [])
})

test('a dark filter, a dark background and a missing one are reported', async () => {
  const [filter, ...others] = await reasonsAgainst(diagram({ attributes: 'filter="invert(1)"', background: backgroundOf('#ffffff') }))
  assert.match(filter, /^dark-mode filter/)
  assert.deepEqual(others, [])
  assert.deepEqual(await reasonsAgainst(diagram({ background: backgroundOf('#121212') })), ['background #121212 is not light (must be #F9F7F7 or #FFFFFF)'])
  assert.match((await reasonsAgainst(diagram({})))[0], /^no full-canvas background rect/)
})
