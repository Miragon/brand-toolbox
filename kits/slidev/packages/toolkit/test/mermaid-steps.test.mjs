// A ```mermaid sequence diagram reveals its messages and notes click by click
// when the author puts `%% @click` lines between them. These tests pin how the
// source is read: which lines count as a message or a note, and on which click
// each one appears.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire, stripTypeScriptTypes } from 'node:module'
import { chromium } from 'playwright-chromium'
import LZString from 'lz-string'
import { sequenceClickSteps } from '../utils/mermaidSteps.ts'

test('a message after a marker appears one click later than those before it', () => {
  const steps = sequenceClickSteps(`sequenceDiagram
  App->>DB: Save request 4711
  App->>Engine: Start process
  %% @click
  App-xDB: Commit fails
  %% @click
  Note over DB,Engine: Process runs, request is missing`)

  assert.deepEqual(steps, { clicks: 2, entrySteps: [0, 0, 1, 2] })
})

test('a diagram without markers is not stepped', () => {
  assert.equal(sequenceClickSteps(`sequenceDiagram
  A->>B: hello`), null)
})

test('markers in a diagram that is not a sequence diagram are ignored', () => {
  assert.equal(sequenceClickSteps(`flowchart LR
  A --> B
  %% @click
  B --> C`), null)
})

test('only messages and notes are entries; blocks, activations and declarations are not', () => {
  const steps = sequenceClickSteps(`%%{init: {"theme": "base"}}%%
sequenceDiagram
  autonumber
  title Failure story
  participant A as App
  actor U
  box Backend
  participant B
  end
  U->>+A: one
  activate B
  %% a plain comment, not a marker
  %% @click
  loop retry: until ok
    A-->>B: two
  else
    A--xB: three
  end
  deactivate B
  note right of A: four
  A-)A: five
  rect rgb(1, 2, 3)
  A-|\\B: six
  end`)

  assert.deepEqual(steps, { clicks: 1, entrySteps: [0, 1, 1, 1, 1, 1] })
})

test('a marker may carry trailing spaces and sit at any indentation', () => {
  const steps = sequenceClickSteps('sequenceDiagram\n  A->>B: one\n%%   @click   \n  A->>B: two')

  assert.deepEqual(steps, { clicks: 1, entrySteps: [0, 1] })
})

// The reveal itself runs on the SVG that Mermaid draws, so it is checked against
// a real render in Chromium. It reads Mermaid's own markup (`data-et`, the
// message text before each arrow, the autonumber badge after it): a Mermaid
// update that changes that markup has to fail here, not silently on stage.

const MERMAID_BUNDLE = createRequire(import.meta.url).resolve('mermaid/dist/mermaid.min.js')
const STEPS_MODULE_URL = `data:text/javascript;base64,${Buffer.from(
  stripTypeScriptTypes(readFileSync(new URL('../utils/mermaidSteps.ts', import.meta.url), 'utf8')),
).toString('base64')}`

const FAILURE_STORY = `sequenceDiagram
  autonumber
  App->>DB: Save request
  activate DB
  %% @click
  App-xDB: Commit<br/>fails
  %% @click
  Note over App,DB: Request is missing`

/** Renders the source like Slidev does (an SVG in a shadow root) and returns the opacity of every label per click. */
async function labelOpacitiesPerClick(code, clicksToCheck) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ path: MERMAID_BUNDLE })
    return await page.evaluate(async ({ code, stepsModuleUrl, clicksToCheck }) => {
      const { sequenceClickSteps, revealSequenceSteps } = await import(stepsModuleUrl)
      window.mermaid.initialize({ startOnLoad: false })
      const { svg } = await window.mermaid.render('fixture', code)
      const host = document.body.appendChild(document.createElement('div'))
      host.attachShadow({ mode: 'open' }).innerHTML = revealSequenceSteps(svg, sequenceClickSteps(code).entrySteps)

      const labels = [...host.shadowRoot.querySelectorAll('.messageText, .noteText, .sequenceNumber')]
      // What the audience sees: a label inside a hidden group is hidden too.
      const visibleOpacity = (element) =>
        element instanceof Element ? Number(getComputedStyle(element).opacity) * visibleOpacity(element.parentNode) : 1
      const opacities = {}
      for (const clicks of clicksToCheck) {
        if (clicks === null) host.style.removeProperty('--mg-mermaid-clicks')
        else host.style.setProperty('--mg-mermaid-clicks', String(clicks))
        await Promise.all(host.shadowRoot.getAnimations().map((fade) => fade.finished))
        opacities[clicks] = Object.fromEntries(labels.map((label) => [label.textContent, visibleOpacity(label)]))
      }
      return opacities
    }, { code, stepsModuleUrl: STEPS_MODULE_URL, clicksToCheck })
  } finally {
    await browser.close()
  }
}

test('each click shows the next message or note of a rendered diagram, with its text and number', async () => {
  const opacities = await labelOpacitiesPerClick(FAILURE_STORY, [0, 1, 2, null])

  assert.deepEqual(opacities[0], { 'Save request': 1, 1: 1, Commit: 0, fails: 0, 2: 0, 'Request is missing': 0 })
  assert.deepEqual(opacities[1], { 'Save request': 1, 1: 1, Commit: 1, fails: 1, 2: 1, 'Request is missing': 0 })
  assert.deepEqual(opacities[2], { 'Save request': 1, 1: 1, Commit: 1, fails: 1, 2: 1, 'Request is missing': 1 })
  // Without the slide's click counter (a print, an export without clicks) the diagram is complete.
  assert.deepEqual(opacities[null], opacities[2])
})

// On the Markdown side, a fence with markers is handed to Slidev's own <Mermaid>
// inside a wrapper that registers its clicks on the slide.

const { default: transformersSetup } = await import('../setup/transformers.ts')
const [mermaidFence] = (await transformersSetup()).codeblocks

test('a mermaid fence with markers renders inside the click wrapper, with its options', async () => {
  const code = 'sequenceDiagram\n  A->>B: one\n  %% @click\n  A->>B: two\n'
  const html = await mermaidFence({ info: 'mermaid {scale: 0.68}', code })

  const [, clicks, options, codeLz] = html.match(/^<MermaidSteps :clicks="(\d+)"><Mermaid v-bind="([^"]*)" code-lz="([^"]+)" \/><\/MermaidSteps>$/)
  assert.equal(clicks, '1')
  assert.equal(options, '{scale: 0.68}')
  assert.equal(LZString.decompressFromBase64(codeLz), code.trim())
})

test('other fences are left to Slidev', async () => {
  assert.equal(await mermaidFence({ info: 'mermaid', code: 'sequenceDiagram\n  A->>B: one\n' }), undefined)
  assert.equal(await mermaidFence({ info: 'ts', code: '// %% @click\n' }), undefined)
})
