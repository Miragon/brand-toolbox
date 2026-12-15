import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { allNpmPackageDirs } from './npm-packages.mjs'

const REPOSITORY_URL = 'git+https://github.com/Miragon/brand-toolbox.git'
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'))

const config = readJson('release-please-config.json')
const manifest = readJson('.release-please-manifest.json')
const releaseWorkflow = readFileSync('.github/workflows/release-please.yml', 'utf8')
const problems = []

const pluginDirs = readdirSync('kits')
  .map((kit) => `kits/${kit}/plugin`)
  .filter((dir) => existsSync(join(dir, '.claude-plugin', 'plugin.json')))

for (const dir of allNpmPackageDirs()) {
  const pkg = readJson(join(dir, 'package.json'))
  if (!config.packages[dir]) problems.push(`${dir}: no entry in release-please-config.json`)
  if (manifest[dir] !== pkg.version) problems.push(`${dir}: manifest has ${manifest[dir]}, package.json has ${pkg.version}`)
  if (pkg.repository?.url !== REPOSITORY_URL) problems.push(`${dir}: repository.url is ${pkg.repository?.url}, expected ${REPOSITORY_URL}`)
  if (pkg.repository?.directory !== dir) problems.push(`${dir}: repository.directory is ${pkg.repository?.directory}`)
  const betaChoice = dir.replace(/^kits\/([^/]+)\/packages\//, '$1/')
  if (!releaseWorkflow.includes(`- ${betaChoice}\n`)) problems.push(`${dir}: missing beta_package choice "${betaChoice}" in release-please.yml`)
}

// Each kit has its own release PR (kit-release-groups.mjs). A package that pins
// a package of another kit would have to be released in the same PR, or main
// stops installing (`npm ci`) between the two merges.
const kitOf = (dir) => dir.split('/')[1]
const kitByPackageName = new Map(allNpmPackageDirs().map((dir) => [readJson(join(dir, 'package.json')).name, kitOf(dir)]))
for (const dir of allNpmPackageDirs()) {
  const pkg = readJson(join(dir, 'package.json'))
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies, ...pkg.optionalDependencies }
  for (const name of Object.keys(dependencies)) {
    const kit = kitByPackageName.get(name)
    if (kit && kit !== kitOf(dir)) problems.push(`${dir}: depends on ${name} of the ${kit} kit; kits are released separately`)
  }
}

// A peer is shared with the project that installs the package, so it has to be a
// range: an exact peer breaks `npm ci` there as soon as Dependabot bumps the
// project's own copy (#245). The root .npmrc has save-exact=true, and when
// Dependabot updates a dependency that a workspace declares only as a peer, npm
// rewrites that peer to the exact version. An exact devDependency of the same name
// takes the bump instead and leaves the peer range alone. Packages of this repo are
// never bumped by Dependabot, so they need no devDependency.
const EXACT_VERSION = /^=?v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.+-]+)?$/
for (const dir of allNpmPackageDirs()) {
  const pkg = readJson(join(dir, 'package.json'))
  for (const [name, range] of Object.entries(pkg.peerDependencies ?? {})) {
    if (EXACT_VERSION.test(range.trim())) problems.push(`${dir}: peer ${name} is pinned to ${range}; declare a range, e.g. ^${range.replace(/^=?v?/, '')}`)
    if (!kitByPackageName.has(name) && !pkg.devDependencies?.[name]) problems.push(`${dir}: peer ${name} has no devDependency; add it pinned, so Dependabot bumps that instead of the peer range`)
  }
}

for (const dir of pluginDirs) {
  const plugin = readJson(join(dir, '.claude-plugin', 'plugin.json'))
  if (!config.packages[dir]) problems.push(`${dir}: no entry in release-please-config.json`)
  if (manifest[dir] !== plugin.version) problems.push(`${dir}: manifest has ${manifest[dir]}, plugin.json has ${plugin.version}`)
}

for (const dir of Object.keys(config.packages)) {
  if (!existsSync(dir)) problems.push(`${dir}: in release-please-config.json but not on disk`)
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`release config ok: ${allNpmPackageDirs().length} npm packages, ${pluginDirs.length} plugin(s)`)
