import { parseArgs } from 'node:util'
import { PINNED_VERSIONS } from './versions.mjs'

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

/** Parse argv with node:util, which refuses unknown options and missing values. `hub` is undefined when nobody decided. */
export function parseOptions(argv) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: OPTIONS })
  if (positionals.length > 1) throw new Error(`Unexpected argument: ${positionals[1]}`)
  return {
    target: positionals[0],
    ref: values.ref,
    toolkitVersion: values['toolkit-version'],
    validatorVersion: values['validator-version'],
    hub: values.hub ? true : values['no-hub'] ? false : undefined,
    title: values.title,
    locale: values.locale,
    version: values.version,
    help: values.help,
  }
}
