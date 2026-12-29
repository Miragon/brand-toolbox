import { ContentTitle } from '../../slide/content-title.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Content headings (frontmatter `title` → `<h2 class="*-title">`) must stay on one
 * line; a wrap shrinks the content area below. Statement headings (`hero`/`section`/
 * `subsection`/`cover`/`closing` and the full-bleed `default`, markdown `#` → `<h1>`)
 * may wrap and are the only layouts exempt from the budget.
 *
 * Every other title-bearing layout is budgeted — including any deck-local
 * `deck/layouts/*.vue`. An unknown layout defaults to the BASE limit rather than
 * silently passing; a layout with no `title:` frontmatter never triggers a check.
 *
 * Two checks: an explicit break (`<br>`/newline/trailing `\`) is always flagged; the
 * char budget is a heuristic ("WWW" and "iii" differ in width). A slide opts out of both
 * with `allowMultilineHeading: true`.
 */
export class ContentHeading extends SourceRule {
  constructor() {
    super({
      id: 'content-heading',
      title: 'content headings stay single-line',
      message: 'Content headings must be single-line: no explicit break, and within the layout character budget',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) =>
      file.slides.flatMap(({ frontmatter, line }) =>
        new ContentTitle(frontmatter).problems.map((problem) => file.violation(`${problem}: "${frontmatter.title}"`, line)),
      ),
    )
  }
}
