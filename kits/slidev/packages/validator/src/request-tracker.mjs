import { setTimeout as sleep } from 'node:timers/promises'

/** Requests that stay open by design and never finish. */
const LONG_LIVED = new Set(['websocket', 'eventsource'])

const POLL_MS = 50

/** The requests a page has in flight. Create it before the page loads anything. */
export class RequestTracker {
  #inFlight = new Set()

  constructor(page) {
    page.on('request', (request) => {
      if (!LONG_LIVED.has(request.resourceType())) this.#inFlight.add(request)
    })
    page.on('requestfinished', (request) => this.#inFlight.delete(request))
    page.on('requestfailed', (request) => this.#inFlight.delete(request))
  }

  get isQuiet() {
    return this.#inFlight.size === 0
  }

  /**
   * Resolve true once the page has had no request in flight for `quietMs`, or false at
   * the deadline. A response often starts the next request (an inline SVG with an
   * image in it), so a short quiet period beats a single empty moment.
   */
  async waitUntilQuiet({ quietMs = 0, deadline }) {
    let quietSince = null
    while (Date.now() < deadline) {
      if (!this.isQuiet) quietSince = null
      else quietSince ??= Date.now()
      if (quietSince !== null && Date.now() - quietSince >= quietMs) return true
      await sleep(POLL_MS)
    }
    return false
  }
}
