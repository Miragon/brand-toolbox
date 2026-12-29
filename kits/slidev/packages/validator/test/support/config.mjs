import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadConfig } from '../../src/config.mjs'

/** Write a temp config file and load it (explicit path — no deck needed). */
export async function withConfig(body) {
  const dir = mkdtempSync(join(tmpdir(), 'validator-cfg-'))
  const p = join(dir, 'slidev-validator.config.mjs')
  writeFileSync(p, body)
  try {
    return await loadConfig(p)
  } finally {
    // keep the file for import() caching safety; clean the dir at process exit
    process.on('exit', () => rmSync(dir, { recursive: true, force: true }))
  }
}
