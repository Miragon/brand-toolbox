const NODE_ENGINE = '>=26'

const SCRIPTS = {
  dev: 'portless',
  // Every slide needs a stable `id:` for the speaker profiles, and nobody
  // has to think about it: the addon stamps the ones that have none when a
  // dev server starts, whichever script started it. `check:ids` guards
  // verify and CI; `stamp:ids` is there for the deck that parks files no
  // entry imports. A build never stamps - it must not mutate its sources.
  'dev:app': 'slidev deck/slides.md --port ${PORT:-3030} --remote --bind 127.0.0.1',
  'dev:profile': 'SLIDEV_PROFILE_EDIT=1 npm run dev:app',
  build: 'slidev build deck/slides.md --out ../dist',
  export: 'slidev export deck/slides.md',
  'stamp:ids': 'slide-ids --stamp --entry deck/slides.md',
  'check:ids': 'slide-ids --check --entry deck/slides.md',
  // The validator ships as its own bin; rendered mode boots Slidev + Chromium
  // (pulled transitively via the validator), source mode is fast and CI-safe.
  // SLIDEV_PROFILE=none: anything that drives the deck slide by slide must
  // see the whole deck, or the skip logic navigates away from the slide it
  // is waiting for.
  preverify: 'npm run check:ids',
  verify: 'SLIDEV_PROFILE=none slidev-validator --rendered',
  'preverify:ci': 'npm run check:ids',
  'verify:ci': 'SLIDEV_PROFILE=none slidev-validator --rendered',
  'preverify:source': 'npm run check:ids',
  'verify:source': 'SLIDEV_PROFILE=none slidev-validator',
}

/** The manifest of a standalone deck, derived from the reference deck's own. */
export class DeckManifest {
  #name
  #versions
  #reference

  constructor({ name, versions, reference }) {
    this.#name = name
    this.#versions = versions
    this.#reference = reference
  }

  toJSON() {
    return {
      name: this.#name,
      type: 'module',
      private: true,
      engines: { node: NODE_ENGINE },
      scripts: SCRIPTS,
      dependencies: {
        '@miragon/slidev-toolkit': this.#versions.toolkit,
        '@miragon/slidev-speaker-profiles': this.#versions.speakerProfiles,
        ...this.#reference.dependencies,
      },
      devDependencies: {
        '@miragon/slidev-validator': this.#versions.validator,
        portless: this.#portless,
      },
      ...this.#overrides,
    }
  }

  get #portless() {
    const portless = this.#reference.devDependencies?.portless
    if (!portless) throw new Error('Reference kits/slidev/deck/package.json is missing devDependency portless')
    return portless
  }

  // npm `overrides` only take effect in a root manifest. The deck's overrides are
  // kept in the reference deck's manifest (inert there, mirrored in the monorepo
  // root) so that overrides other kits need at the root never reach a deck. They
  // hold back a transitive release that breaks the deck build until upstream
  // fixes it (e.g. magic-string 1.4.3 misplaces UnoCSS @apply output, and
  // lightningcss then rejects the CSS). Empty object → no key in the output.
  get #overrides() {
    const { overrides = {} } = this.#reference
    return Object.keys(overrides).length ? { overrides } : {}
  }
}
