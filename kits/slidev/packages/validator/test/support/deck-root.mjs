import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const KIT_ROOT = fileURLToPath(new URL('../../../..', import.meta.url))

export const fixture = (name) => fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url))

/** Run `fn` with the validator rooted at `root`, restoring the env after. */
export async function withRoot(root, fn) {
  const previousRoot = process.env.SLIDEV_VALIDATOR_ROOT
  process.env.SLIDEV_VALIDATOR_ROOT = root
  try {
    return await fn()
  } finally {
    if (previousRoot === undefined) delete process.env.SLIDEV_VALIDATOR_ROOT
    else process.env.SLIDEV_VALIDATOR_ROOT = previousRoot
  }
}

/** Run `fn(root)` with the validator rooted at a temporary deck made of `files` (path → content). */
export async function withDeck(files, fn) {
  const root = mkdtempSync(join(tmpdir(), 'validator-deck-'))
  try {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true })
      writeFileSync(join(root, path), content)
    }
    return await withRoot(root, () => fn(root))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

/** What a source rule finds on a deck of one slide file. */
export const checkSlides = (rule, markdown) => withDeck({ 'deck/slides.md': markdown }, (root) => rule.check({ sourceFiles: [join(root, 'deck/slides.md')] }))

/** The result of one rule after `validate()` ran on a temporary deck, with the recommended preset plus `config`. */
export const validateDeck = (ruleId, files, config = {}) =>
  withDeck({ 'slidev-validator.config.mjs': `export default ${JSON.stringify({ extends: ['@miragon/slidev-validator/recommended'], ...config })}`, ...files }, async () => {
    const { validate } = await import('../../src/index.mjs')
    const { results } = await validate()
    return results.find((result) => result.rule.id === ruleId)
  })
