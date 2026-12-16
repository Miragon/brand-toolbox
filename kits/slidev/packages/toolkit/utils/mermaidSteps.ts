/**
 * Click-by-click reveal for ```mermaid sequence diagrams.
 *
 * The author writes plain Mermaid and puts a `%% @click` line (a Mermaid
 * comment, so Mermaid itself ignores it) before the messages and notes that
 * appear one click later:
 *
 *   sequenceDiagram
 *     App->>DB: Save request 4711
 *     %% @click
 *     App-xDB: Commit fails
 *
 * Messages and notes before the first marker are always visible; everything
 * else (participants, activations, loop and alt frames) is drawn from the start.
 *
 * Shared by the Markdown side (setup/transformers.ts, which registers the
 * clicks) and the browser side (setup/mermaid-renderer.ts, which marks the SVG),
 * so it imports nothing.
 */

export interface SequenceClickSteps {
  /** Number of clicks the diagram adds to its slide: one per marker. */
  clicks: number
  /** The click on which each message and note appears, in source order (0 = from the start). */
  entrySteps: number[]
}

const CLICK_MARKER = /^\s*%%\s*@click\s*$/
const DIAGRAM_HEADER = /^\s*sequenceDiagram\b/
const SKIPPED_LINE = /^\s*(?:$|%%)/
const NOTE = /^\s*note\s/i
/** Statements that start with a keyword are never a message, whatever their label holds. */
const KEYWORD = /^\s*(?:participant|actor|create|destroy|box|end|loop|alt|else|opt|par|par_over|and|critical|option|break|rect|activate|deactivate|autonumber|title|accTitle|accDescr|links?|properties|details)\b/
/** A sender, then an arrow (`->`, `-->>`, `-x`, `--)`, `-|\`, …) before the message's colon. */
const MESSAGE = /^[^:]*?[^\s-]\s*(?:<<)?--?(?:>>|>|x|\)|\|?[\\/]{1,2})/

/** The click steps of a sequence diagram's source, or null when it is not one or has no marker. */
export function sequenceClickSteps(code: string): SequenceClickSteps | null {
  const lines = code.split('\n')
  const header = lines.findIndex((line) => DIAGRAM_HEADER.test(line))
  if (header < 0) return null

  let clicks = 0
  const entrySteps: number[] = []
  for (const line of lines.slice(header + 1)) {
    if (CLICK_MARKER.test(line)) clicks++
    else if (SKIPPED_LINE.test(line)) continue
    else if (NOTE.test(line) || (!KEYWORD.test(line) && MESSAGE.test(line))) entrySteps.push(clicks)
  }
  return clicks > 0 ? { clicks, entrySteps } : null
}

/** Inherited into the diagram's shadow root from the slide; unset (print, export) shows every step. */
const CLICKS_PROPERTY = '--mg-mermaid-clicks'
const STEP_ATTRIBUTE = 'data-mg-step'

/**
 * Marks each message and note of a rendered sequence diagram with its click
 * step and adds the CSS that shows it from that click on. Hidden steps keep
 * their space (opacity, like `v-click`), so the diagram never jumps.
 *
 * It reads Mermaid's markup: `data-et="message"` / `data-et="note"` elements
 * numbered in source order by `data-id`, the `messageText` lines drawn just
 * before a message's arrow and the autonumber badge drawn just after it.
 * When that markup no longer matches the source, the SVG is returned as it
 * was, so the diagram shows complete instead of half hidden.
 */
export function revealSequenceSteps(svg: string, entrySteps: number[]): string {
  const root = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg')
  if (!root) return svg
  const entries = [...root.querySelectorAll('[data-et="message"], [data-et="note"]')]
    .sort((a, b) => entryIndex(a) - entryIndex(b))
  if (entries.length !== entrySteps.length) {
    console.warn(`[miragon] %% @click: found ${entries.length} messages and notes in the rendered diagram but ${entrySteps.length} in its source, so it shows complete.`)
    return svg
  }

  entries.forEach((entry, index) => {
    const step = entrySteps[index]
    if (step > 0) for (const element of drawnWith(entry)) element.setAttribute(STEP_ATTRIBUTE, String(step))
  })
  const style = root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = stepStyles(root.id, Math.max(...entrySteps))
  root.append(style)
  return root.outerHTML
}

function entryIndex(entry: Element) {
  return Number(entry.getAttribute('data-id')?.replace(/^i/, ''))
}

/** A note is one group; a message is its text lines, its arrow and its autonumber badge, drawn as siblings. */
function drawnWith(entry: Element): Element[] {
  if (entry.getAttribute('data-et') !== 'message') return [entry]
  const elements = [entry]
  for (let text = entry.previousElementSibling; text?.classList.contains('messageText'); text = text.previousElementSibling) {
    elements.push(text)
  }
  for (let badge = entry.nextElementSibling; badge && isSequenceNumber(badge); badge = badge.nextElementSibling) {
    elements.push(badge)
  }
  return elements
}

function isSequenceNumber(element: Element) {
  return element.classList.contains('sequenceNumber') || (element.getAttribute('marker-start') ?? '').includes('sequencenumber')
}

function stepStyles(svgId: string, lastStep: number) {
  const scope = svgId ? `#${svgId} ` : ''
  const rules = [`${scope}[${STEP_ATTRIBUTE}] { transition: opacity 0.3s ease; }`]
  for (let step = 1; step <= lastStep; step++) {
    rules.push(`${scope}[${STEP_ATTRIBUTE}="${step}"] { opacity: clamp(0, calc(var(${CLICKS_PROPERTY}, ${lastStep}) - ${step - 1}), 1); }`)
  }
  return rules.join('\n')
}
