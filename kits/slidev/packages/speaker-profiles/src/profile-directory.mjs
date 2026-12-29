import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { SpeakerProfile } from './speaker-profile.mjs'

export const PROFILE_DIR = '.slidev-profiles'

const MAX_LEVELS_UP = 6

/** The `.slidev-profiles` folder below a root, which may not exist yet. One file per speaker. */
export class ProfileDirectory {
  #path

  /** The nearest one from the deck root upwards, else the one the repo root would have. */
  static nearestTo(startDir) {
    const holds = name => ProfileDirectory.#upwardsFrom(startDir).find(dir => existsSync(join(dir, name)))
    return new ProfileDirectory(holds(PROFILE_DIR) ?? holds('.git') ?? startDir)
  }

  static #upwardsFrom(startDir) {
    const dirs = [startDir]
    while (dirs.length < MAX_LEVELS_UP && dirname(dirs.at(-1)) !== dirs.at(-1))
      dirs.push(dirname(dirs.at(-1)))
    return dirs
  }

  constructor(root) {
    this.root = root
    this.#path = join(root, PROFILE_DIR)
  }

  get exists() {
    return existsSync(this.#path)
  }

  /** The names of the speakers who have a profile. */
  get speakers() {
    if (!this.exists)
      return []
    return readdirSync(this.#path)
      .filter(file => file.endsWith('.json'))
      .map(file => file.slice(0, -'.json'.length))
      .sort()
  }

  /** Every slide id some profile refers to, also of a slide that is gone from the deck. */
  get slideIds() {
    return this.speakers.flatMap(speaker => this.read(speaker).slideIds)
  }

  /** Is there a .current that we are deliberately ignoring? Used for a clear log line. */
  get hasCurrentFile() {
    return existsSync(this.#currentFile)
  }

  /**
   * Which speaker are we? `SLIDEV_PROFILE` wins so CI and one-off builds can be
   * explicit. Otherwise a local, gitignored `.slidev-profiles/.current`.
   * Deliberately NOT `git config user.name`: that is a GitHub handle here and it
   * differs per machine.
   */
  currentSpeaker({ allowCurrentFile = true } = {}) {
    const fromEnv = process.env.SLIDEV_PROFILE?.trim()
    // `none` switches the addon off for tools that drive the deck slide by slide
    // (the validator, screenshot runs): the skip logic would navigate away from
    // the slide they are waiting for and they would time out.
    if (fromEnv === 'none')
      return undefined
    if (fromEnv)
      return fromEnv
    if (!allowCurrentFile || !this.hasCurrentFile)
      return undefined
    return readFileSync(this.#currentFile, 'utf-8').trim() || undefined
  }

  fileOf(speaker) {
    return join(this.#path, `${speaker}.json`)
  }

  /** The speaker's profile, an empty one when they have none. */
  read(speaker) {
    const file = this.fileOf(speaker)
    return new SpeakerProfile(speaker, existsSync(file) ? JSON.parse(readFileSync(file, 'utf-8')) : {})
  }

  /** Save what the speaker chose, and return the profile as it is on disk now. */
  write(speaker, selection) {
    const profile = SpeakerProfile.choosing(speaker, selection)
    if (!this.exists)
      mkdirSync(this.#path, { recursive: true })
    writeFileSync(this.fileOf(speaker), `${JSON.stringify(profile, null, 2)}\n`, 'utf-8')
    return profile
  }

  get #currentFile() {
    return join(this.#path, '.current')
  }
}
