import { linesWhere } from '../../text.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Authors must write the literal character, never an HTML escape: an entity like
 * &#39; renders to ' in the DOM, so it slips past the rendered-slide checks and
 * silently litters the source. Catch them here, at the source.
 */
const ENTITY = /&(#[0-9]+|#x[0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]+);/

export class NoHtmlEntities extends SourceRule {
  constructor() {
    super({
      id: 'no-html-entities',
      title: 'no HTML entities in slide source',
      message: 'HTML entities must not appear in slide source — write the literal character instead',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) =>
      linesWhere(file.text, (line) => ENTITY.test(line)).map((line) => file.quotingViolation(file.lines[line - 1].match(ENTITY)[0], line)),
    )
  }
}
