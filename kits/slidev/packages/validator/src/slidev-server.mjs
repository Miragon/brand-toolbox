import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const START_TIMEOUT_MS = 120_000

/**
 * The Slidev dev server for a rendered run, started as one child process: the
 * deck's own `@slidev/cli` run by node, not through `npx`. `npx` would put slidev
 * one level further down, where stopping `npx` leaves it running on the port and
 * the next deck validated on that port gets measured against this one (issue #375).
 */
export class SlidevServer {
  #root
  #entry
  #port
  #log
  #child
  #exited

  constructor({ root, entry, port, log = () => {} }) {
    this.#root = root
    this.#entry = entry
    this.#port = port
    this.#log = log
  }

  get url() {
    return `http://localhost:${this.#port}`
  }

  /** Launch Slidev unless a server already answers at the URL, and resolve once it answers. */
  async start() {
    if (await this.#answersWithin(1500)) {
      this.#log(`Reusing dev server at ${this.url}`)
      return
    }
    this.#log(`Starting Slidev at ${this.url} ...`)
    this.launch()
    if (await this.#answersWithin(START_TIMEOUT_MS)) return
    await this.stop()
    throw new Error(`Slidev dev server did not come up at ${this.url} within ${START_TIMEOUT_MS / 1000}s.`)
  }

  launch() {
    this.#child = spawn(process.execPath, [this.#executable(), this.#entry, '--port', String(this.#port)], {
      cwd: this.#root,
      stdio: 'ignore',
      env: process.env,
    })
    this.#exited = once(this.#child, 'exit')
  }

  /** Resolves once the server has exited. A server it did not launch keeps running. */
  async stop() {
    this.#child?.kill('SIGTERM')
    await this.#exited
  }

  /** The `slidev` executable of the @slidev/cli installed for the root. */
  #executable() {
    let manifestPath
    try {
      manifestPath = createRequire(join(this.#root, 'package.json')).resolve('@slidev/cli/package.json')
    } catch {
      throw new Error(`Slidev is not installed in ${this.#root}: add @slidev/cli to the deck's devDependencies and run npm install.`)
    }
    const { bin } = JSON.parse(readFileSync(manifestPath, 'utf8'))
    return join(dirname(manifestPath), typeof bin === 'string' ? bin : bin.slidev)
  }

  async #answersWithin(timeoutMs) {
    const deadline = Date.now() + timeoutMs
    while (Date.now() < deadline) {
      const response = await fetch(this.url).catch(() => null)
      if (response?.ok) return true
      await sleep(400)
    }
    return false
  }
}
