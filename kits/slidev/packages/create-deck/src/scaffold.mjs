import { fileURLToPath } from 'node:url'
import { addHub } from './add-hub.mjs'
import { deckManifest } from './deck-manifest.mjs'
import { CLAUDE_SETTINGS, STARTER_VALIDATOR_CONFIG } from './generated-files.mjs'
import { Skeleton } from './skeleton.mjs'

// Scaffold a lean Miragon Slidev deck.
//
// Emits ONLY what a deck needs: the shared skeleton (deck/, AGENTS.md, CLAUDE.md, .npmrc,
// .gitignore, the two CI workflows) plus a generated overlay (a standalone
// package.json + a starter validator config + a `.claude/settings.json` that wires the
// Miragon plugin marketplace + a deck-focused README). Neither the toolkit NOR the
// validator is vendored: both are added as exact-pinned npm dependencies. The deck
// consumes the toolkit via the theme and runs the validator via its `slidev-validator`
// bin, so central guardrail improvements reach the deck over a controlled `npm update`
// instead of a frozen copy of verify/.
//
// The AI authoring capabilities (the `slides` + `excalidraw` skills) are likewise NOT
// vendored: instead of a frozen copy under .claude/skills/, they ship as the
// `miragon-slidev` Claude Code plugin. The generated .claude/settings.json registers
// the template repo as a plugin marketplace (autoUpdate on) and enables the plugin, so
// the skills update in place instead of drifting from a scaffold-time snapshot.
//
// The generated package.json is DERIVED from the fetched skeleton's own manifests
// (deck/package.json for the Slidev runtime deps), so the deck's versions are
// whatever the reference deck currently pins — kept current by the monorepo's
// Dependabot. The toolkit AND validator versions come from THIS package's own
// pinned devDependencies (the reference deck resolves both via workspace symlinks,
// so it has no versions to read).
//
// Reproducibility: the skeleton is fetched from this template repo pinned to the
// tag that matches THIS package's version, so a given create-slidev-deck version
// always emits an identical deck. `--ref`, `--toolkit-version` and
// `--validator-version` override. The hub (`--hub`) is the exception: it comes from
// `hub-template init` of the latest @miragon/hub-template, which is released on
// its own.

const README = fileURLToPath(new URL('../templates/README.md', import.meta.url))

const json = (value) => `${JSON.stringify(value, null, 2)}\n`

async function layDownDeck(skeleton, target, { name, versions }) {
  await skeleton.copyInto(target)
  await target.write('package.json', json(deckManifest({ name, versions, reference: skeleton.deckManifest })))
  await target.write('portless.json', json({ name, script: 'dev:app' }))
  await target.write('slidev-validator.config.mjs', STARTER_VALIDATOR_CONFIG)
  await target.write('.claude/settings.json', json(CLAUDE_SETTINGS))
  await target.copyFrom(README, 'README.md')
}

/**
 * Write the deck into `target`, and the hub next to it when one is given. Leaves nothing
 * behind when a step fails. Returns the hub's next steps.
 */
export async function scaffoldDeck({ target, ref, name, versions, hub }) {
  const skeleton = await Skeleton.fetch(ref)
  try {
    await layDownDeck(skeleton, target, { name, versions })
    // The hub's own checks live in .github/workflows/hub.yml; the deck's ci.yml
    // keeps running next to it.
    return hub ? addHub(target.path, hub) : ''
  } catch (err) {
    await target.rollback()
    throw err
  } finally {
    await skeleton.discard()
  }
}
