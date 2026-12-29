/**
 * The Slidev dev server for a rendered run, started as one child process: the
 * deck's own `@slidev/cli` run by node, not through `npx`. `npx` would put slidev
 * one level further down, where stopping `npx` leaves it running on the port and
 * the next deck validated on that port gets measured against this one (issue #375).
 */

import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

/** The `slidev` executable of the @slidev/cli installed for `root`. */
function slidevBin(root) {
  let manifestPath
  try {
    manifestPath = createRequire(join(root, 'package.json')).resolve('@slidev/cli/package.json')
  } catch {
    throw new Error(`Slidev is not installed in ${root}: add @slidev/cli to the deck's devDependencies and run npm install.`)
  }
  const { bin } = JSON.parse(readFileSync(manifestPath, 'utf8'))
  return join(dirname(manifestPath), typeof bin === 'string' ? bin : bin.slidev)
}

/** Start Slidev for `entry` on `port`. Returns { stop }, which resolves once the server has exited. */
export function startSlidevServer({ root, entry, port }) {
  const child = spawn(process.execPath, [slidevBin(root), entry, '--port', String(port)], {
    cwd: root,
    stdio: 'ignore',
    env: process.env,
  })
  const exited = once(child, 'exit')
  return {
    async stop() {
      child.kill('SIGTERM')
      await exited
    },
  }
}

/** Resolve true when the URL answers, false on timeout. */
async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { method: 'GET' })
      if (res.ok || res.status === 200) return true
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  return false
}

/** Start Slidev unless a server already answers at the URL. Stopping a reused server leaves it running. */
export async function ensureSlidevServer({ root, entry, port, url, log }) {
  if (await waitForServer(url, 1500)) {
    log(`Reusing dev server at ${url}`)
    return { async stop() {} }
  }
  log(`Starting Slidev at ${url} ...`)
  const server = startSlidevServer({ root, entry, port })
  if (await waitForServer(url, 120_000)) return server
  await server.stop()
  throw new Error(`Slidev dev server did not come up at ${url} within 120s.`)
}
