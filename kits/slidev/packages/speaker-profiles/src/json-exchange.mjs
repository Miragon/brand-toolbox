const MAX_BODY_LENGTH = 1_000_000

/** One HTTP request that is answered with JSON. */
export class JsonExchange {
  #req
  #res

  constructor(req, res) {
    this.#req = req
    this.#res = res
  }

  get method() {
    return this.#req.method
  }

  answer(status, body) {
    this.#res.statusCode = status
    this.#res.setHeader('content-type', 'application/json')
    this.#res.setHeader('cache-control', 'no-store')
    this.#res.end(JSON.stringify(body))
  }

  /** The parsed body of the request. */
  async payload() {
    return JSON.parse(await this.#body())
  }

  #body() {
    return new Promise((resolve, reject) => {
      let body = ''
      this.#req.on('data', (chunk) => {
        body += chunk
        if (body.length > MAX_BODY_LENGTH)
          reject(new Error('payload too large'))
      })
      this.#req.on('end', () => resolve(body))
      this.#req.on('error', reject)
    })
  }
}
