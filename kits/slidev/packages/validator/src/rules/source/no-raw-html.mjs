import { withoutCodeAndNotes } from '../../text.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Consistency guardrail: a slide is markdown + Miragon/Slidev components, never raw
 * HTML. PascalCase tags (<Card>, <Figure>, …) are components; Slidev/Vue built-ins
 * (<template>, <v-clicks>, …) are allowed; any other lowercase tag (<div>, <span>,
 * <style>, <br>, …) is raw HTML and must become a component or plain markdown.
 * Fenced code blocks and speaker-note comments are exempt.
 */
const ALLOWED = new Set(['template', 'component', 'slot', 'transition', 'transition-group', 'keep-alive', 'teleport', 'suspense'])

/**
 * A real tag: `<` (optional `/`) + name, immediately followed by whitespace, `/` or
 * `>`. The lookahead rejects markdown autolinks and prose like `<https://…>`.
 */
const TAG = /<\/?([A-Za-z][A-Za-z0-9-]*)(?=[\s/>])/g

const isAllowed = (tag) => /^[A-Z]/.test(tag) || tag.startsWith('v-') || ALLOWED.has(tag)

const rawTagsIn = (line) => [...line.matchAll(TAG)].map(([, tag]) => tag).filter((tag) => !isAllowed(tag))

export class NoRawHtml extends SourceRule {
  constructor() {
    super({
      id: 'no-raw-html',
      title: 'no raw HTML in slide source — markdown and components only',
      message: 'Slides must use markdown and components only — replace raw HTML with a component or plain markdown',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) =>
      withoutCodeAndNotes(file.text)
        .split('\n')
        .flatMap((line, index) => rawTagsIn(line).map((tag) => file.violation(`<${tag}>  →  ${line.trim()}`, index + 1))),
    )
  }
}
