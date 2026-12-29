// Classes are the default in the packages listed here: state and the code that works on it
// live together. A module-level function outside the exceptions fails.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))

const PACKAGES = [
  'kits/slidev/packages/validator',
  'kits/slidev/packages/create-deck',
  'kits/slidev/packages/speaker-profiles',
  'kits/hub/packages/hub-template',
]

const IN_BROWSER = 'Playwright serialises it into the browser page'
const PUBLIC = 'public export, a thin entry that delegates to a class'
const FRAMEWORK = 'Slidev calls the default export of a setup file'
const NETLIFY = 'Netlify calls the default export of a function file'

const EXCEPTIONS = {
  'kits/slidev/packages/validator/src/measure/layout.mjs': { reason: IN_BROWSER, functions: ['measureLayout'] },
  'kits/slidev/packages/validator/src/measure/safe-area.mjs': { reason: IN_BROWSER, functions: ['measureSafeArea'] },
  'kits/slidev/packages/validator/src/measure/slide.mjs': { reason: IN_BROWSER, functions: ['measureSlide'] },
  'kits/slidev/packages/validator/src/measure/slide-still.mjs': { reason: IN_BROWSER, functions: ['isSlideStill'] },
  'kits/slidev/packages/validator/src/index.mjs': { reason: PUBLIC, functions: ['validate'] },
  'kits/slidev/packages/validator/src/config.mjs': { reason: PUBLIC, functions: ['loadConfig'] },
  'kits/slidev/packages/validator/src/report.mjs': { reason: PUBLIC, functions: ['formatText', 'toJson'] },
  'kits/slidev/packages/validator/src/versions.mjs': { reason: PUBLIC, functions: ['selfInfo', 'resolvedToolkitVersion', 'compat'] },
  'kits/slidev/packages/validator/src/rules/index.mjs': { reason: PUBLIC, functions: ['ruleById', 'knownRuleIds', 'ruleCatalog'] },
  'kits/slidev/packages/speaker-profiles/profiles.mjs': {
    reason: PUBLIC,
    functions: ['findProfilesRoot', 'profilePath', 'listProfiles', 'resolveSpeaker', 'hasCurrentFile', 'isValidName', 'readProfile', 'writeProfile'],
  },
  'kits/slidev/packages/speaker-profiles/identity.mjs': {
    reason: PUBLIC,
    functions: ['chapterLabel', 'normalise', 'hashContent', 'walkMarkdownFiles', 'indexMarkdownFiles', 'titleOf', 'slugify'],
  },
  'kits/slidev/packages/speaker-profiles/stamp.mjs': { reason: PUBLIC, functions: ['globToRegExp', 'collectSlides', 'stampSlides', 'hasProfilesDir'] },
  'kits/slidev/packages/speaker-profiles/setup/preparser.ts': { reason: FRAMEWORK, functions: ['default'] },
  'kits/slidev/packages/speaker-profiles/setup/shortcuts.ts': { reason: FRAMEWORK, functions: ['default'] },
  'kits/slidev/packages/speaker-profiles/setup/vite-plugins.ts': { reason: FRAMEWORK, functions: ['default'] },
  'kits/hub/packages/hub-template/scaffold.mjs': {
    reason: PUBLIC,
    functions: ['latestDocsStarterVersion', 'checkDocsStarterVersion', 'writeHub', 'addHubToDeck', 'nextStepsText'],
  },
  'kits/hub/packages/hub-template/auslieferung/termine.mjs': { reason: NETLIFY, functions: ['termine'] },
  'kits/hub/packages/hub-template/lib/hub/config.mjs': { reason: PUBLIC, functions: ['resolveConfig', 'loginPath', 'startPath', 'langOf'] },
  'kits/hub/packages/hub-template/lib/hub/gate.mjs': { reason: PUBLIC, functions: ['createGate'] },
  'kits/hub/packages/hub-template/lib/hub/login.mjs': { reason: PUBLIC, functions: ['safeTarget', 'createLogin'] },
  'kits/hub/packages/hub-template/lib/hub/login-page.mjs': { reason: PUBLIC, functions: ['renderLoginPage'] },
  'kits/hub/packages/hub-template/lib/hub/logout.mjs': { reason: PUBLIC, functions: ['createLogout'] },
}

const DECLARATION = /^(?:export )?(?:default )?(?:async )?function\b\s*\*?\s*(\w*)/gm
const PARAMETERS = String.raw`(?:\((?:[^()]|\([^()]*\))*\)(?:\s*:[^=\n]+)?|\w+)`
const FUNCTION_CONSTANT = new RegExp(String.raw`^(?:export )?(?:const|let|var) (\w+)(?:\s*:[^=\n]+)?\s*=\s*(?:async\s*)?(?:function\b|${PARAMETERS}\s*=>)`, 'gm')
const DEFAULT_ARROW = new RegExp(String.raw`^export default (?:async\s*)?(?:${PARAMETERS}\s*=>)`, 'gm')

const functionsIn = (source) => [
  ...[...source.matchAll(DECLARATION), ...source.matchAll(FUNCTION_CONSTANT)].map(([, name]) => name || 'default'),
  ...[...source.matchAll(DEFAULT_ARROW)].map(() => 'default'),
]

const SHIPPED = '{*,{auslieferung,bin,config,lib,setup,src}/**/*}.{mjs,js,ts}'

for (const dir of PACKAGES) {
  test(`${dir} keeps its behaviour in classes`, () => {
    const files = globSync(`${dir}/${SHIPPED}`, { cwd: ROOT })
    assert.ok(files.length, 'the package has source files')
    const found = Object.fromEntries(files.map((file) => [file, functionsIn(readFileSync(`${ROOT}${file}`, 'utf8')).sort()]).filter(([, names]) => names.length))
    const allowed = Object.fromEntries(
      Object.entries(EXCEPTIONS)
        .filter(([file]) => file.startsWith(`${dir}/`))
        .map(([file, { functions }]) => [file, functions.toSorted()]),
    )
    assert.deepEqual(found, allowed, 'a module-level function belongs into a class that owns its data, or into EXCEPTIONS with a reason')
  })
}

test('every way to write a module-level function is found, and nothing else', () => {
  const functions = ['function a() {}', 'export async function b() {}', 'const c = (x) => x', 'export const d = async ({ x, y = f() }) => x', 'const e = x => x', 'const g = function () {}', 'const h = ({\n  x,\n}) => x', 'const i: Fn = (x: number): string => x', 'const j = () => x']
  assert.deepEqual(functions.flatMap(functionsIn).sort(), ['a', 'b', 'c', 'd', 'e', 'g', 'h', 'i', 'j'])
  assert.deepEqual(['export default function () {}', 'export default async (x) => x'].flatMap(functionsIn), ['default', 'default'])
  assert.deepEqual(['const a = [1].map((x) => x)', 'const b = (1 + 2) * 3', 'class C {\n  d = () => 1\n}', '  const e = () => 1', 'export default { f: () => 1 }'].flatMap(functionsIn), [])
})
