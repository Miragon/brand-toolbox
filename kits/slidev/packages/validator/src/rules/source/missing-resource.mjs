import { findResourcePaths } from '../../slide-scan/resource-paths.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * Every `/resources/…` path on a slide points at a file the deck serves. The build copies
 * the files that exist and never asks for the ones that do not, so a renamed image would
 * otherwise show up as an empty slide, in front of the audience.
 *
 * Only `/resources/…` paths are checked. Any other root path (`/komet.svg`) can also come
 * from the `public/` folder of the theme or of an addon, or be the path of an API.
 */
export class MissingResource extends SourceRule {
  constructor() {
    super({
      id: 'missing-resource',
      title: 'every /resources/ path on a slide exists',
      message: 'A /resources/ path must point at a file the deck serves',
      meta: { category: 'recommended', default: 'warn' },
    })
  }

  findViolations({ slideFiles, servedResources }) {
    const { unknownBecause, failure } = servedResources
    if (unknownBecause) return { skipped: unknownBecause }
    // Skipping here would keep a deck green that relies on the rule.
    if (failure) return [{ file: failure.file, message: `${failure.message}. No /resources/ path of the deck was checked.` }]
    return slideFiles.flatMap((file) =>
      findResourcePaths(file.text)
        .filter(({ path }) => !servedResources.has(path))
        .map(({ path, line }) => file.violation(`${path} does not exist, so the slide shows nothing there. Check the chapter folder and the file name, including upper and lower case.`, line)),
    )
  }
}
