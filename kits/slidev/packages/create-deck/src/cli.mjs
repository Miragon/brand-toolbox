import { resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { deckNameFrom, titleFrom } from './names.mjs'
import { USAGE, parseOptions } from './options.mjs'
import { scaffoldDeck } from './scaffold.mjs'
import { Skeleton } from './skeleton.mjs'
import { TargetDirectory } from './target-directory.mjs'
import { CREATE_DECK_VERSION, PINNED_VERSIONS } from './versions.mjs'

/** Ask whether to scaffold the hub too. Non-interactive runs get the deck only. */
async function askHub() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return false
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    const answer = await rl.question('Also scaffold a training hub (Netlify site with sign-in page)? [y/N] ')
    return /^y(es)?$/i.test(answer.trim())
  } finally {
    rl.close()
  }
}

function printNextSteps(dir, hubNextSteps) {
  console.log(`
Done. Your deck is ready in ${dir}

Next steps:
  cd ${dir}
  npm install
  npx portless service install   # one-time per machine: HTTPS proxy for the .localhost dev URL
  npm run dev                  # serves at https://${deckNameFrom(dir)}.localhost

Build with 'npm run ${hubNextSteps ? 'build:deck' : 'build'}', check brand guardrails with 'npm run verify'. The deck needs npm: its overrides and workspaces are npm features.`)
  if (hubNextSteps) console.log(hubNextSteps.trimEnd())
}

async function createDeck(options) {
  const path = resolve(options.target)
  const name = deckNameFrom(path)
  const withHub = options.hub ?? (await askHub())
  const hub = withHub ? { slug: name, title: options.title ?? titleFrom(path), locale: options.locale ?? 'de' } : undefined
  const target = await TargetDirectory.claim(path)
  const ref = options.ref ?? `create-slidev-deck-v${CREATE_DECK_VERSION}`
  const versions = {
    ...PINNED_VERSIONS,
    toolkit: options.toolkitVersion ?? PINNED_VERSIONS.toolkit,
    validator: options.validatorVersion ?? PINNED_VERSIONS.validator,
  }

  console.log(`Scaffolding ${name} from ${Skeleton.sourceOf(ref)} ...`)
  const hubNextSteps = await scaffoldDeck({ target, ref, name, versions, hub })
  printNextSteps(options.target, hubNextSteps)
}

/** Run the command line. Resolves to the exit code. */
export async function runCli(argv) {
  const options = parseOptions(argv)
  if (options.version) {
    console.log(CREATE_DECK_VERSION)
    return 0
  }
  if (options.help || !options.target) {
    console.log(USAGE)
    return options.help ? 0 : 1
  }
  await createDeck(options)
  return 0
}
