import process from 'node:process'

/** The profile that decides what one parse of the deck shows. */
export class ActiveProfile {
  #profiles
  #isDev

  /**
   * A local `.current` picks the profile while working on the deck, but it must
   * never quietly filter a build: someone would deploy a deck with slides
   * missing and not notice. Build and export take SLIDEV_PROFILE and nothing
   * else, so filtering a release is always a deliberate act.
   */
  constructor(profiles, { isDev }) {
    this.#profiles = profiles
    this.#isDev = isDev
    this.speaker = profiles.currentSpeaker({ allowCurrentFile: isDev })
    this.hiddenIds = new Set(this.speaker ? profiles.read(this.speaker).hidden : [])
  }

  /** Dev keeps every slide so the editor can show them. Build and export drop them. */
  get removesHidden() {
    return process.env.SLIDEV_PROFILE_HIDE === '1' || !this.#isDev
  }

  announce() {
    if (this.speaker) {
      console.log(`[speaker-profiles] profile "${this.speaker}": ${this.hiddenIds.size} slide(s) off, ${this.removesHidden ? 'removed from this build' : 'skipped at runtime'}`)
      return
    }
    if (!this.#isDev && this.#profiles.hasCurrentFile)
      console.log('[speaker-profiles] .slidev-profiles/.current is ignored outside dev - pass SLIDEV_PROFILE=<name> to filter a build')
    console.log(`[speaker-profiles] no profile selected (${this.#isDev ? 'set SLIDEV_PROFILE or .slidev-profiles/.current' : 'set SLIDEV_PROFILE'}) - showing the full deck`)
  }
}
