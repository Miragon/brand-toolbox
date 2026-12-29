import { parseArgs } from 'node:util'
import { CREATE_DECK_VERSION, PINNED_VERSIONS } from './versions.mjs'

export const USAGE = `Usage: npm create @miragon/slidev-deck@latest <dir> [options]

  <dir>                    target directory for the new deck (must be empty)

Options:
  --ref <tag|sha|branch>   skeleton source ref (default: this version's release tag)
  --toolkit-version <x>    pin @miragon/slidev-toolkit to <x> (default: ${PINNED_VERSIONS.toolkit})
  --validator-version <x>  pin @miragon/slidev-validator to <x> (default: ${PINNED_VERSIONS.validator})
  --hub                    also scaffold the training hub: a VitePress site with the sign-in
                           page, Netlify functions and edge gate (see @miragon/hub-template)
  --no-hub                 deck only, do not ask
  --title <text>           hub title (default: derived from <dir>)
  --locale <de|en>         language of the hub root (default: de)
  -v, --version            print the create-slidev-deck version
  -h, --help               show this help

Env:
  CREATE_DECK_SKELETON=<dir>   copy the skeleton from a local checkout instead of
                               fetching (development / offline).
  CREATE_DECK_HUB_TEMPLATE=<dir>
                               run --hub with the hub-template package in <dir>
                               instead of the latest one from npm.`

const OPTIONS = {
  ref: { type: 'string' },
  'toolkit-version': { type: 'string' },
  'validator-version': { type: 'string' },
  hub: { type: 'boolean' },
  'no-hub': { type: 'boolean' },
  title: { type: 'string' },
  locale: { type: 'string' },
  version: { type: 'boolean', short: 'v' },
  help: { type: 'boolean', short: 'h' },
}

/** What the command line asks for. node:util refuses unknown options and missing values. */
export class Options {
  constructor(argv) {
    const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: OPTIONS })
    if (positionals.length > 1) throw new Error(`Unexpected argument: ${positionals[1]}`)
    this.target = positionals[0]
    this.ref = values.ref ?? `create-slidev-deck-v${CREATE_DECK_VERSION}`
    this.versions = {
      ...PINNED_VERSIONS,
      toolkit: values['toolkit-version'] ?? PINNED_VERSIONS.toolkit,
      validator: values['validator-version'] ?? PINNED_VERSIONS.validator,
    }
    /** undefined when nobody decided */
    this.hub = values.hub ? true : values['no-hub'] ? false : undefined
    this.title = values.title
    this.locale = values.locale ?? 'de'
    this.version = values.version
    this.help = values.help
  }
}
