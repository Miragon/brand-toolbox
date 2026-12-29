import process from 'node:process'
import { Deck } from './deck.mjs'

/**
 * Give the slides that have none an id, once, when the server starts.
 *
 * Deliberately quiet about the cases where it must not act:
 *
 * - `SLIDEV_PROFILE=none` switches the addon off, and tools that boot a dev
 *   server to drive the deck (the validator, a screenshot run) set it. They must
 *   not come back to a modified working tree.
 * - `SLIDEV_SPEAKER_PROFILES_NO_STAMP=1` is the opt-out for anyone who wants the
 *   dev server to keep its hands off the sources. `slide-ids --stamp` still does
 *   it on demand.
 * - No `.slidev-profiles/` directory means nobody is using profiles here.
 *
 * It never throws. A read-only checkout or a lost race is worth a warning, not a
 * dev server that refuses to start - and `slide-ids --check` in CI is what
 * actually guarantees the deck on main is stamped.
 *
 * The ids land a moment after the first parse, so Vite reloads once. That only
 * happens when there is something to stamp, which is the run right after
 * somebody wrote a slide.
 */
export class StartupStamping {
  #entry
  #profiles

  constructor({ entry, profiles }) {
    this.#entry = entry
    this.#profiles = profiles
  }

  async run() {
    if (!this.#isAllowed)
      return
    try {
      this.#report(await new Deck({ entry: this.#entry }).stamp())
    }
    catch (error) {
      console.warn(`[speaker-profiles] could not stamp slide ids: ${error?.message ?? error}`)
    }
  }

  get #isAllowed() {
    return process.env.SLIDEV_PROFILE?.trim() !== 'none'
      && process.env.SLIDEV_SPEAKER_PROFILES_NO_STAMP !== '1'
      && this.#profiles.exists
  }

  #report({ stamped, unwritable, skipped }) {
    if (unwritable.length)
      console.warn(`[speaker-profiles] ${unwritable.length} slide(s) have no writable frontmatter block and stay unstamped`)
    else if (stamped.length)
      console.log(`[speaker-profiles] stamped ${stamped.length} new slide(s) with an id`)
    else if (skipped)
      console.log('[speaker-profiles] another run is stamping, skipped')
  }
}
