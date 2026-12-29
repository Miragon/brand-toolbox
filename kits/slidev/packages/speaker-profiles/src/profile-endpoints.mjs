import { isValidName, listProfiles, readProfile, resolveSpeaker, writeProfile } from '../profiles.mjs'
import { readBody, sendJson } from './json-http.mjs'

/** What the editor overlay may read and write. Nothing is written unless editing is unlocked. */
export class ProfileEndpoints {
  #profilesRoot
  #editable

  constructor({ profilesRoot, editable }) {
    this.#profilesRoot = profilesRoot
    this.#editable = editable
  }

  sendState(res) {
    const speaker = resolveSpeaker(this.#profilesRoot)
    sendJson(res, 200, {
      editable: this.#editable,
      speaker: speaker ?? null,
      profiles: listProfiles(this.#profilesRoot),
      profile: speaker ? readProfile(this.#profilesRoot, speaker) : null,
    })
  }

  async save(req, res) {
    if (req.method !== 'POST')
      return sendJson(res, 405, { error: 'POST only' })
    if (!this.#editable)
      return sendJson(res, 403, { error: 'editing is locked. Restart with SLIDEV_PROFILE_EDIT=1' })
    try {
      const payload = JSON.parse(await readBody(req))
      const speaker = String(payload.speaker ?? '').trim()
      if (!isValidName(speaker))
        return sendJson(res, 400, { error: `invalid profile name "${speaker}"` })
      return sendJson(res, 200, { ok: true, profile: this.#write(speaker, payload) })
    }
    catch (error) {
      return sendJson(res, 400, { error: String(error?.message ?? error) })
    }
  }

  #write(speaker, { hidden, order, knownIds }) {
    const written = writeProfile(this.#profilesRoot, speaker, {
      hidden: hidden ?? [],
      order: order ?? null,
      knownIds: knownIds ?? [],
    })
    console.log(`[speaker-profiles] saved ${speaker}.json (${written.hidden.length} off)`)
    return written
  }
}
