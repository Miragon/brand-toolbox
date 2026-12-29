import { existsSync, readFileSync } from 'node:fs'
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { downloadTemplate } from 'giget'

const REPO = 'Miragon/brand-toolbox'

// Paths copied verbatim from the fetched skeleton into the new deck, as
// source in the brand-toolbox repo → target in the deck. Anything not listed
// (kits/*/packages/, kits/slidev/plugin/ [the skills ship as that plugin],
// shared/, release-please*, pr-title.yml, LICENSE, netlify.toml) is intentionally
// left out — that is the whole point of the scaffold. `.claude/` is NOT copied: its
// only deck-facing content is the generated settings.json (generated-files.mjs) that wires the
// plugin marketplace.
const SLIDEV_KIT = 'kits/slidev'
const COPIED_PATHS = {
  [`${SLIDEV_KIT}/deck`]: 'deck',
  // Seeds the per-speaker slide selection: a README and the .gitignore that
  // keeps `.current` (which profile THIS machine uses) out of the repo.
  [`${SLIDEV_KIT}/.slidev-profiles`]: '.slidev-profiles',
  [`${SLIDEV_KIT}/AGENTS.md`]: 'AGENTS.md',
  [`${SLIDEV_KIT}/CLAUDE.md`]: 'CLAUDE.md',
  [`${SLIDEV_KIT}/.github/workflows/ci.yml`]: '.github/workflows/ci.yml',
  '.npmrc': '.npmrc',
  '.gitignore': '.gitignore',
  '.github/workflows/pin-check.yml': '.github/workflows/pin-check.yml',
}

/** The reference deck's manifest: read to derive the generated package.json, never part of a deck. */
const DECK_MANIFEST = `${SLIDEV_KIT}/deck/package.json`
const COPIED_DECK_MANIFEST = 'deck/package.json'

const isNotInstalled = (path) => basename(path) !== 'node_modules'

/** The reference deck at one ref of the template repo, in a scratch folder. */
export class Skeleton {
  #dir
  #ref

  /** Where `fetch` takes the skeleton from. CREATE_DECK_SKELETON names a local checkout. */
  static sourceOf(ref) {
    return process.env.CREATE_DECK_SKELETON ? 'local checkout' : `${REPO}#${ref}`
  }

  static async fetch(ref) {
    const local = process.env.CREATE_DECK_SKELETON
    const dir = await mkdtemp(join(tmpdir(), 'create-slidev-deck-'))
    const skeleton = new Skeleton(dir, ref)
    if (local) await skeleton.#copyCheckout(resolve(local))
    else await downloadTemplate(`github:${REPO}#${ref}`, { dir, force: true })
    return skeleton
  }

  constructor(dir, ref) {
    this.#dir = dir
    this.#ref = ref
  }

  get deckManifest() {
    return JSON.parse(readFileSync(join(this.#dir, DECK_MANIFEST), 'utf8'))
  }

  /** Copy every path a deck takes over unchanged. */
  async copyInto(target) {
    for (const [source, destination] of Object.entries(COPIED_PATHS)) {
      const from = join(this.#dir, source)
      if (!existsSync(from)) throw new Error(`Skeleton is missing ${source} (ref ${this.#ref}).`)
      await target.copyFrom(from, destination)
    }
    await target.remove(COPIED_DECK_MANIFEST)
  }

  async discard() {
    await rm(this.#dir, { recursive: true, force: true })
  }

  async #copyCheckout(checkout) {
    for (const path of Object.keys(COPIED_PATHS)) {
      const from = join(checkout, path)
      if (!existsSync(from)) continue
      await mkdir(dirname(join(this.#dir, path)), { recursive: true })
      await cp(from, join(this.#dir, path), { recursive: true, filter: isNotInstalled })
    }
  }
}
