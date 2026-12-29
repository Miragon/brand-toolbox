/**
 * Giving slides their ids: the part the CLI and the dev server share.
 *
 * A profile addresses slides by the `id:` in their frontmatter, so the id has
 * to hold still. An id derived from a slide's title or position moves the
 * moment somebody retitles a slide, inserts one above it or renumbers a chapter
 * file, and the speaker's selection then points at a slide they never chose.
 *
 * `bin/slide-ids.mjs` calls this from a script; `setup/vite-plugins.ts` calls it
 * once when a dev server starts, so that a deck needs no npm wiring at all to
 * keep new slides stamped - which matters for the decks that have one dev script
 * per chapter, where a `predev` hook would have to be repeated eight times and
 * would be forgotten once.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { PROFILE_DIR, listProfiles, readProfile } from './profiles.mjs'
import { collectSlides } from './src/deck-slides.mjs'
import { SlideIdPool } from './src/slide-id-pool.mjs'
import { StampLock } from './src/stamp-lock.mjs'

export { collectSlides }
export { globToRegExp } from './src/glob.mjs'
export { ID_PREFIX } from './src/slide-id-pool.mjs'
export const RE_ID = /^s-[0-9a-f]{8}$/

/**
 * Ids already spoken for. The deck is the obvious half; the profiles are the
 * other one. A slide that was deleted still lives on in some speaker's `hidden`
 * list (deliberately, it may come back on another branch), and handing its id to
 * a new slide would switch that slide off for them out of nowhere.
 */
function takenIds(rows, profilesRoot) {
  const taken = new Set(rows.map(row => row.id).filter(Boolean))
  for (const speaker of listProfiles(profilesRoot)) {
    const profile = readProfile(profilesRoot, speaker)
    for (const id of [...profile.hidden, ...profile.knownIds])
      taken.add(id)
  }
  return taken
}

/** Bottom up: every insertion shifts the line numbers below it. */
function stampFile(file, slides, pool) {
  const raw = readFileSync(file, 'utf-8')
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const lines = raw.split(/\r?\n/)
  for (const row of slides.toSorted((a, b) => b.start - a.start)) {
    row.id = pool.mint()
    lines.splice(row.start + 1, 0, `id: ${row.id}`)
  }
  writeFileSync(file, lines.join(eol), 'utf-8')
}

/**
 * Write an id into every slide that has none.
 *
 * Returns what it did rather than printing, so the CLI can be chatty and the dev
 * server can be a single line.
 */
export async function stampSlides({ entry, also = [] }) {
  const { rows, profilesRoot } = await collectSlides({ entry, also })
  const todo = rows.filter(row => !row.id)
  const unwritable = todo.filter(row => row.style !== 'frontmatter')
  if (unwritable.length || !todo.length)
    return { rows, stamped: [], unwritable, total: rows.length }

  const lock = new StampLock(profilesRoot)
  const refusal = lock.take()
  if (refusal)
    return { rows, stamped: [], unwritable, total: 0, skipped: true, reason: refusal }
  try {
    const pool = new SlideIdPool(takenIds(rows, profilesRoot))
    const byFile = Map.groupBy(todo, row => row.file)
    for (const [file, slides] of byFile)
      stampFile(file, slides, pool)
    return { rows, stamped: todo, unwritable, total: rows.length, skipped: false, files: byFile.size }
  }
  finally {
    lock.release()
  }
}

/** Is there a profile directory at all? Nothing here makes sense without one. */
export function hasProfilesDir(profilesRoot) {
  return existsSync(path.join(profilesRoot, PROFILE_DIR))
}
