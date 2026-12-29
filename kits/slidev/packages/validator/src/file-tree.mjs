import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** Dependencies, build output and tool caches: never a deck's own sources. */
export const GENERATED_DIRS = new Set(['node_modules', '.git', 'dist', '.slidev', '.vite', 'coverage'])

function statsOf(path) {
  try {
    return statSync(path)
  } catch {
    return null
  }
}

/** Every file below `dir`, at any depth, following links. Empty when `dir` does not exist. */
export function filesBelow(dir, { skipDirs = GENERATED_DIRS } = {}) {
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => !skipDirs.has(name))
    .flatMap((name) => {
      const path = join(dir, name)
      const stats = statsOf(path)
      if (!stats) return []
      return stats.isDirectory() ? filesBelow(path, { skipDirs }) : [path]
    })
}
