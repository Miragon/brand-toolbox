// Slidev puts a theme's `slidev.defaults` into every deck's config, so the
// toolkit's `favicon` default gives each deck the Miragon komet without a file
// of its own. A data URI, because a path would break on decks built under a
// base path. This test keeps it equal to assets/favicon.svg.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const TOOLKIT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SVG_DATA_URI_PREFIX = 'data:image/svg+xml;base64,'

test('the default favicon is assets/favicon.svg', () => {
  const { favicon } = JSON.parse(readFileSync(join(TOOLKIT, 'package.json'), 'utf8')).slidev.defaults
  assert.ok(favicon.startsWith(SVG_DATA_URI_PREFIX), `favicon is not an SVG data URI: ${favicon.slice(0, 40)}…`)
  const faviconSvg = Buffer.from(favicon.slice(SVG_DATA_URI_PREFIX.length), 'base64')
  assert.deepEqual(faviconSvg, readFileSync(join(TOOLKIT, 'assets', 'favicon.svg')))
})
