export const SCHEMA_VERSION = 1

const RE_SAFE_NAME = /^[a-z0-9][a-z0-9_-]*$/i
const MAX_NAME_LENGTH = 64

/** Which slides one speaker switched off, and which ones they have already seen. */
export class SpeakerProfile {
  /** May this be the name of a profile, and so of a file? */
  static isValidName(name) {
    return typeof name === 'string' && RE_SAFE_NAME.test(name) && name.length <= MAX_NAME_LENGTH
  }

  /** A profile to be written: ids sorted and without duplicates, so diffs stay minimal. */
  static choosing(speaker, { hidden, order, knownIds }) {
    return new SpeakerProfile(speaker, { hidden: SpeakerProfile.#sorted(hidden), order, knownIds: SpeakerProfile.#sorted(knownIds) })
  }

  static #sorted(ids) {
    return [...new Set(ids ?? [])].sort()
  }

  /** `raw` is what the file says. Whatever is missing or malformed in it counts as empty. */
  constructor(speaker, raw) {
    this.schemaVersion = raw.schemaVersion ?? SCHEMA_VERSION
    this.speaker = speaker
    this.hidden = Array.isArray(raw.hidden) ? raw.hidden : []
    this.order = raw.order ?? null
    this.knownIds = Array.isArray(raw.knownIds) ? raw.knownIds : []
  }

  /** Every id it refers to. */
  get slideIds() {
    return [...this.hidden, ...this.knownIds]
  }
}
