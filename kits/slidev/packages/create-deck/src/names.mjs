import { basename } from 'node:path'

/** Turn a target directory into a valid, lowercase npm package name. */
export function deckNameFrom(dir) {
  return basename(dir).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'my-deck'
}

/** The hub title a target directory stands for. */
export function titleFrom(dir) {
  return basename(dir).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).trim() || 'Training'
}
