import { JsonExchange } from './json-exchange.mjs'
import { ProfileDirectory } from './profile-directory.mjs'
import { SpeakerProfile } from './speaker-profile.mjs'

/** What the editor overlay may read and write. Nothing is written unless editing is unlocked. */
export class ProfileEndpoints {
  #profiles
  #editable

  constructor({ profilesRoot, editable }) {
    this.#profiles = new ProfileDirectory(profilesRoot)
    this.#editable = editable
  }

  sendState(req, res) {
    const speaker = this.#profiles.currentSpeaker()
    new JsonExchange(req, res).answer(200, {
      editable: this.#editable,
      speaker: speaker ?? null,
      profiles: this.#profiles.speakers,
      profile: speaker ? this.#profiles.read(speaker) : null,
    })
  }

  async save(req, res) {
    const exchange = new JsonExchange(req, res)
    if (exchange.method !== 'POST')
      return exchange.answer(405, { error: 'POST only' })
    if (!this.#editable)
      return exchange.answer(403, { error: 'editing is locked. Restart with SLIDEV_PROFILE_EDIT=1' })
    try {
      const payload = await exchange.payload()
      const speaker = String(payload.speaker ?? '').trim()
      if (!SpeakerProfile.isValidName(speaker))
        return exchange.answer(400, { error: `invalid profile name "${speaker}"` })
      return exchange.answer(200, { ok: true, profile: this.#write(speaker, payload) })
    }
    catch (error) {
      return exchange.answer(400, { error: String(error?.message ?? error) })
    }
  }

  #write(speaker, payload) {
    const profile = this.#profiles.write(speaker, payload)
    console.log(`[speaker-profiles] saved ${speaker}.json (${profile.hidden.length} off)`)
    return profile
  }
}
