import { join } from 'node:path'
import { Folder } from '../../folder.mjs'
import { SourceFile } from '../../source-file.mjs'
import { SourceRule } from '../source-rule.mjs'

/**
 * The chapter-resources plugin (deck/vite.config.ts) strips the baked background at
 * build time so the diagram is transparent on the slide and inside white cards. We
 * validate the BUILT output. Requires a prior `npm run build`; if dist/ is absent
 * the check is reported as NOT APPLICABLE (skipped) rather than passing silently,
 * so the report distinguishes "ran and passed" from "never ran".
 */
const BAKED_BACKGROUND = /<rect x="0" y="0" width="[0-9.]+" height="[0-9.]+" fill="#[0-9a-fA-F]{6}"><\/rect>/

export class ExcalidrawBuiltTransparent extends SourceRule {
  constructor() {
    super({
      id: 'excalidraw-built-transparent',
      title: 'built excalidraw diagrams are transparent',
      message: 'Built Excalidraw diagrams must be transparent',
      meta: { category: 'recommended', default: 'warn' },
    })
  }

  findViolations({ deck }) {
    const built = new Folder(join(deck.root, 'dist'), { skipDirs: new Set() }).files.filter((file) => file.endsWith('.excalidraw.svg'))
    if (!built.length) return { skipped: 'no dist/ output — run `npm run build` to validate built diagrams' }
    return built
      .map((path) => SourceFile.load(deck, path))
      .filter((diagram) => BAKED_BACKGROUND.test(diagram.text.content))
      .map((diagram) => diagram.violation('still has a baked background rect (plugin must strip it for the slide)'))
  }
}
