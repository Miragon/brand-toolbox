/**
 * Lints the deck's BPMN and DMN models with bpmnlint and dmnlint.
 *
 * Every report of a linter becomes a finding, whatever its category, and so does
 * everything that keeps a model from being linted: an unreadable model, an rc file that
 * does not parse, a plugin or moddle extension that does not resolve. A model is never
 * skipped silently.
 *
 * Config per model: the nearest rc file from the model's folder up to the Git root, else
 * the one shipped in `config/`. A deck's own rc file stands alone, nothing is merged in.
 */

import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, isAbsolute, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import BpmnLinter from 'bpmnlint/lib/linter'
import BpmnNodeResolver from 'bpmnlint/lib/resolver/node-resolver'
import DmnLinter from 'dmnlint/lib/linter.js'
import DmnNodeResolver from 'dmnlint/lib/resolver/node-resolver.js'
import { deckDir, repoRoot, toRel } from './helpers.mjs'

const CONFIG_DIR = fileURLToPath(new URL('../config/', import.meta.url))
const require = createRequire(import.meta.url)

const ZEEBE_NAMESPACE = /xmlns:[\w.-]+\s*=\s*["']http:\/\/camunda\.org\/schema\/zeebe\/1\.0["']/

// The parsers are the linters' own dependencies: loading them from there keeps parser
// and linter on versions that belong together.
const BPMN = {
  Linter: BpmnLinter,
  NodeResolver: BpmnNodeResolver,
  createModdle: (extensions) => new (requireFrom('bpmnlint', 'bpmn-moddle').BpmnModdle)(extensions),
  parse: (moddle, xml) => moddle.fromXML(xml),
  bundledConfig: join(CONFIG_DIR, 'bpmnlintrc.json'),
  rcNames: (xml) => (ZEEBE_NAMESPACE.test(xml) ? ['.bpmnlintrc.zeebe.json', '.bpmnlintrc'] : ['.bpmnlintrc']),
}

const DMN = {
  Linter: DmnLinter,
  NodeResolver: DmnNodeResolver,
  createModdle: (extensions) => new (requireFrom('dmnlint', 'dmn-moddle'))(extensions),
  // dmn-moddle 9 (the last line dmnlint supports on Node 22) only takes a callback.
  parse: (moddle, xml) =>
    new Promise((resolve, reject) => {
      moddle.fromXML(xml, (err, rootElement, context) =>
        err ? reject(err) : resolve({ rootElement, warnings: context?.warnings }),
      )
    }),
  bundledConfig: join(CONFIG_DIR, 'dmnlintrc.json'),
  rcNames: () => ['.dmnlintrc'],
}

/** The findings of every given BPMN model, as `{ file, message }` violations. */
export function lintBpmn(files) {
  return lintAll(BPMN, files)
}

/** The findings of every given DMN model, as `{ file, message }` violations. */
export function lintDmn(files) {
  return lintAll(DMN, files)
}

async function lintAll(language, files) {
  const findings = []
  for (const file of files) {
    const messages = await lintModel(language, file)
    findings.push(...messages.map((message) => ({ file: toRel(file), message })))
  }
  return findings
}

async function lintModel(language, file) {
  let xml
  try {
    xml = readFileSync(file, 'utf8')
  } catch (err) {
    return [`cannot read the model: ${firstLine(err)}`]
  }

  const configPath = findRc(file, language.rcNames(xml)) ?? language.bundledConfig
  const requireForConfig = configRequire(dirname(configPath))
  let config
  let moddle
  try {
    config = readConfig(configPath)
    moddle = language.createModdle(loadModdleExtensions(config, requireForConfig))
  } catch (err) {
    return [`cannot use the lint config ${toRel(configPath)}: ${firstLine(err)}`]
  }

  let model
  try {
    model = await language.parse(moddle, xml)
  } catch (err) {
    return [`cannot parse the model: ${firstLine(err)}`]
  }
  const importFindings = (model.warnings ?? []).map((w) => describe({ id: w.element?.id, message: `import warning: ${firstLine(w)}` }))

  try {
    const linter = new language.Linter({ config, resolver: new language.NodeResolver({ require: requireForConfig }) })
    const reports = await linter.lint(model.rootElement)
    const lintFindings = Object.entries(reports).flatMap(([rule, found]) => found.map((report) => describe(report, rule)))
    return [...importFindings, ...lintFindings]
  } catch (err) {
    return [...importFindings, `cannot use the lint config ${toRel(configPath)}: ${firstLine(err)}`]
  }
}

function describe({ id, message }, rule) {
  return `${id ? `${id}: ` : ''}${message}${rule ? ` (${rule})` : ''}`
}

function firstLine(err) {
  return String(err?.message ?? err).split('\n')[0]
}

/** The nearest of the rc files (in order of preference per folder), or null. */
function findRc(file, names) {
  const top = searchRoot(dirname(file))
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    const name = names.find((n) => existsSync(join(dir, n)))
    if (name) return join(dir, name)
    if (dir === top || dir === dirname(dir)) return null
  }
}

/** Where the search for an rc file ends: the Git root, or the deck's root outside a repository. */
function searchRoot(from) {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git'))) return dir
    if (dir === dirname(dir)) break
  }
  const inRoot = !relative(repoRoot(), from).startsWith('..')
  return inRoot ? repoRoot() : from
}

function readConfig(path) {
  const config = JSON.parse(readFileSync(path, 'utf8'))
  if (typeof config !== 'object' || config === null || Array.isArray(config)) throw new Error('it must be a JSON object')
  return config
}

function loadModdleExtensions(config, requireForConfig) {
  return Object.fromEntries(
    Object.entries(config.moddleExtensions ?? {}).map(([prefix, extension]) => [prefix, requireForConfig(extension)]),
  )
}

/**
 * The `require` a config's plugins and moddle extensions load through: a package from the
 * deck, then from the rc file's folder, then from this validator, so a deck only installs
 * what the validator does not bring. A relative path always starts at the rc file.
 */
function configRequire(configDir) {
  const own = requireIn(configDir)
  const candidates = [requireIn(deckDir()), own, require]
  const pick = (id) => {
    if (id.startsWith('.') || isAbsolute(id)) return own
    return candidates.find((candidate) => canResolve(candidate, id)) ?? own
  }
  return Object.assign((id) => pick(id)(id), { resolve: (id) => pick(id).resolve(id) })
}

function canResolve(candidate, id) {
  try {
    candidate.resolve(id)
    return true
  } catch {
    return false
  }
}

function requireIn(dir) {
  return createRequire(join(dir, '__placeholder__.js'))
}

function requireFrom(owner, id) {
  return createRequire(require.resolve(owner))(id)
}
