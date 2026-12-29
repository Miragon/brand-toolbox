/**
 * Loads the central safe-area model from the toolkit (global/safe-areas.json).
 *
 * Reading the config from the TOOLKIT — never from the deck — is what stops a
 * presentation from quietly switching the global protection off: a deck can add
 * per-slide exceptions, but it cannot edit this file.
 */

import { readFileSync, existsSync } from 'node:fs'
import { Deck } from '../../../deck.mjs'
import { Toolkit } from '../../../toolkit.mjs'

let cached = null

/** Returns { canvas, overlays } or null when the toolkit ships no config. */
export function loadSafeAreaConfig() {
  if (cached) return cached
  const path = new Toolkit(Deck.current()).safeAreasFile
  if (!existsSync(path)) return null
  const raw = JSON.parse(readFileSync(path, 'utf8'))
  cached = { canvas: raw.canvas, overlays: raw.overlays }
  return cached
}
