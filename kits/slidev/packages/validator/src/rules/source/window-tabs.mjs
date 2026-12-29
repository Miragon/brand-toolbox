import { WindowSlide } from '../../slide/window-slide.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * The `window` layout takes every per-tab setting from one `tabs:` list. Vue drops
 * a key it does not know silently, so a misspelled or malformed entry would render
 * as a numbered, uncaptioned tab and stay green. This rule names each one instead.
 */
export class WindowTabs extends SourceRule {
  constructor() {
    super({
      id: 'window-tabs',
      title: 'window slides configure their tabs in `tabs:`',
      message: 'A window slide takes label, icon, caption and lang per tab from `tabs:`',
      meta: { category: 'required', default: 'error' },
    })
  }

  findViolations({ slideFiles }) {
    return slideFiles.flatMap((file) =>
      file.slides.flatMap(({ frontmatter, line }) => new WindowSlide(frontmatter).tabProblems.map((problem) => file.violation(problem, line))),
    )
  }
}
