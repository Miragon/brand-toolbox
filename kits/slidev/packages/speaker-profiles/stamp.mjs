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
import { Deck } from './src/deck.mjs'
import { Glob } from './src/glob.mjs'
import { ProfileDirectory } from './src/profile-directory.mjs'

export { ID_PREFIX, RE_ID } from './src/slide-id-pool.mjs'

export function globToRegExp(pattern) {
  return new Glob(pattern).regExp
}

/** Every slide of the deck, anchored to where it really lives. See `Deck.slides`. */
export async function collectSlides(options) {
  const deck = new Deck(options)
  return { rows: await deck.slides(), userRoot: deck.root, profilesRoot: deck.profiles.root }
}

/** Write an id into every slide that has none. See `Deck.stamp`. */
export async function stampSlides(options) {
  return new Deck(options).stamp()
}

/** Is there a profile directory at all? Nothing here makes sense without one. */
export function hasProfilesDir(profilesRoot) {
  return new ProfileDirectory(profilesRoot).exists
}
