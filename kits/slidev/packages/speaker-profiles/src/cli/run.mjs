import { existsSync } from 'node:fs'
import path from 'node:path'
import { COMMANDS } from './commands.mjs'
import { USAGE, parseArgs } from './options.mjs'

/**
 * Where the deck is. Slidev's own default is `slides.md` next to you, which is
 * right when the scripts live in the deck's own workspace; `deck/slides.md`
 * covers the repo that keeps the deck in a subfolder. Anything else says so
 * with --entry.
 */
function resolveEntry(explicit) {
  if (explicit)
    return path.resolve(explicit)
  const found = ['slides.md', path.join('deck', 'slides.md')].find(candidate => existsSync(path.resolve(candidate)))
  if (!found)
    throw new Error('no deck entry found (looked for slides.md and deck/slides.md). Pass --entry <file>.')
  return path.resolve(found)
}

function readCommandLine(argv) {
  const { mode, entry, also, help } = parseArgs(argv)
  return help ? { help } : { mode, deck: { entry: resolveEntry(entry), also } }
}

/** Returns the exit code. */
export async function runCli(argv) {
  let commandLine
  try {
    commandLine = readCommandLine(argv)
  }
  catch (error) {
    console.error(`${error.message}\n\n${USAGE}`)
    return 2
  }
  if (commandLine.help) {
    console.log(USAGE)
    return 0
  }
  return COMMANDS[commandLine.mode](commandLine.deck)
}
