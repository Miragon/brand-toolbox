import { fileURLToPath } from 'node:url'
import { DeckManifest } from './deck-manifest.mjs'
import { CLAUDE_SETTINGS, STARTER_VALIDATOR_CONFIG } from './generated-files.mjs'
import { HubTemplate } from './hub-template.mjs'
import { Skeleton } from './skeleton.mjs'

const README = fileURLToPath(new URL('../templates/README.md', import.meta.url))

/**
 * Scaffold a lean Miragon Slidev deck.
 *
 * Emits ONLY what a deck needs: the shared skeleton (deck/, AGENTS.md, CLAUDE.md, .npmrc,
 * .gitignore, the two CI workflows) plus a generated overlay (a standalone
 * package.json + a starter validator config + a `.claude/settings.json` that wires the
 * Miragon plugin marketplace + a deck-focused README). Neither the toolkit NOR the
 * validator is vendored: both are added as exact-pinned npm dependencies. The deck
 * consumes the toolkit via the theme and runs the validator via its `slidev-validator`
 * bin, so central guardrail improvements reach the deck over a controlled `npm update`
 * instead of a frozen copy of verify/.
 *
 * The AI authoring capabilities (the `slides` + `excalidraw` skills) are likewise NOT
 * vendored: instead of a frozen copy under .claude/skills/, they ship as the
 * `miragon-slidev` Claude Code plugin. The generated .claude/settings.json registers
 * the template repo as a plugin marketplace (autoUpdate on) and enables the plugin, so
 * the skills update in place instead of drifting from a scaffold-time snapshot.
 *
 * The generated package.json is DERIVED from the fetched skeleton's own manifests
 * (deck/package.json for the Slidev runtime deps), so the deck's versions are
 * whatever the reference deck currently pins — kept current by the monorepo's
 * Dependabot. The toolkit AND validator versions come from THIS package's own
 * pinned devDependencies (the reference deck resolves both via workspace symlinks,
 * so it has no versions to read).
 *
 * Reproducibility: the skeleton is fetched from this template repo pinned to the
 * tag that matches THIS package's version, so a given create-slidev-deck version
 * always emits an identical deck. `--ref`, `--toolkit-version` and
 * `--validator-version` override. The hub (`--hub`) is the exception: it comes from
 * `hub-template init` of the latest @miragon/hub-template, which is released on
 * its own.
 */
export class Scaffold {
  #ref
  #name
  #versions
  #hub

  /** `hub` holds the slug, title and locale of the hub; without it the deck comes alone. */
  constructor({ ref, name, versions, hub }) {
    this.#ref = ref
    this.#name = name
    this.#versions = versions
    this.#hub = hub
  }

  /**
   * Write the deck into `target`, and the hub next to it. Leaves nothing behind when a
   * step fails. Returns the hub's next steps.
   */
  async into(target) {
    const skeleton = await Skeleton.fetch(this.#ref)
    try {
      await this.#layDownDeck(skeleton, target)
      // The hub's own checks live in .github/workflows/hub.yml; the deck's ci.yml
      // keeps running next to it.
      return this.#hub ? new HubTemplate().init(target.path, this.#hub) : ''
    } catch (err) {
      await target.rollback()
      throw err
    } finally {
      await skeleton.discard()
    }
  }

  async #layDownDeck(skeleton, target) {
    await skeleton.copyInto(target)
    await target.writeJson('package.json', new DeckManifest({ name: this.#name, versions: this.#versions, reference: skeleton.deckManifest }))
    await target.writeJson('portless.json', { name: this.#name, script: 'dev:app' })
    await target.write('slidev-validator.config.mjs', STARTER_VALIDATOR_CONFIG)
    await target.writeJson('.claude/settings.json', CLAUDE_SETTINGS)
    await target.copyFrom(README, 'README.md')
  }
}
