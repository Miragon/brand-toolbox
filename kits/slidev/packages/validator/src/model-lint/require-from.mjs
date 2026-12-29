import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

/** Load a linter's own dependency, so parser and linter stay on versions that belong together. */
export function requireFrom(owner, id) {
  return createRequire(require.resolve(owner))(id)
}
