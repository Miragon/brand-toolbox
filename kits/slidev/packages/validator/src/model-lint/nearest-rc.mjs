import { existsSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

/** Where the search for an rc file ends: the Git root, or the deck's root outside a repository. */
function searchRoot(from, deck) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir
    if (dir === dirname(dir)) break
  }
  return relative(deck.root, from).startsWith('..') ? from : deck.root
}

/** The nearest rc file from a folder up to the Git root, or null. `names` are in order of preference per folder. */
export function nearestRc(from, names, deck) {
  const top = searchRoot(from, deck)
  for (let dir = from; ; dir = dirname(dir)) {
    const name = names.find((candidate) => existsSync(join(dir, candidate)))
    if (name) return join(dir, name)
    if (dir === top || dir === dirname(dir)) return null
  }
}
