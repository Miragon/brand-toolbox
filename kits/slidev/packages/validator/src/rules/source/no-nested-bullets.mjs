import { MarkdownBody } from '../../slide/markdown-body.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Keep bullet lists to one level. Split the slide instead of sub-bullets.
 *
 * Nesting is authored in the markdown body (indented list items), so it is fully
 * visible in the source — no browser needed. Each slide body is tokenised with
 * markdown-it (Node, no server) and a `*_list_open` that fires while already inside
 * a list is a nested level, mirroring the old rendered selector `ul ul, ul ol, …`.
 * Only the body is scanned (frontmatter YAML lists are component props, not bullets).
 */
export class NoNestedBullets extends SourceRule {
  constructor() {
    super({
      id: 'no-nested-bullets',
      title: 'no nested bullets',
      message: 'Bullet lists must stay at one level',
      meta: { category: 'recommended', default: 'warn' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) =>
      file.slides
        .map(({ content, line }) => ({ line, nested: new MarkdownBody(content).countNestedLists() }))
        .filter(({ nested }) => nested > 0)
        .map(({ line, nested }) => file.violation(`${nested} nested list(s). Keep to one level; split the slide instead of sub-bullets.`, line)),
    )
  }
}
