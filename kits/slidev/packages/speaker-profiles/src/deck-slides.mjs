import path from 'node:path'
import { injectPreparserExtensionLoader, load } from '@slidev/parser/fs'
import { walkMarkdownFiles } from '../identity.mjs'
import { findProfilesRoot } from '../profiles.mjs'
import { globToRegExp } from './glob.mjs'

/**
 * The entry, plus whatever `also` asks for.
 *
 * A deck can park a chapter by taking its `src:` line out, and then no entry
 * reaches the file any more. Parsing only what the entry imports would leave
 * those slides unstamped, and the day the chapter comes back every speaker who
 * had made a selection in it loses it. A parked file is loaded as its own entry:
 * Slidev reads its first frontmatter block as headmatter, which changes nothing
 * about where its slides start.
 */
function deckEntries(entry, userRoot, also) {
  if (!also.length)
    return [entry]
  const patterns = also.map(globToRegExp)
  const extra = walkMarkdownFiles(userRoot).filter((file) => {
    const relative = path.relative(userRoot, file).split(path.sep).join('/')
    return file !== entry && patterns.some(re => re.test(relative))
  })
  return [entry, ...extra]
}

const revealHidden = {
  name: 'slide-ids:reveal-hidden',
  transformSlide(_content, frontmatter) {
    delete frontmatter.hide
    delete frontmatter.disabled
    return undefined
  },
}

function rowOf(slide) {
  const source = slide.source ?? slide
  const frontmatter = source.frontmatter ?? slide.frontmatter ?? {}
  return {
    file: source.filepath,
    start: source.start,
    style: source.frontmatterStyle,
    title: (slide.title ?? '').trim(),
    id: typeof frontmatter.id === 'string' ? frontmatter.id.trim() : '',
  }
}

/**
 * A file can be reached twice, once through the entry and once as its own.
 * File plus starting line is what makes a slide one slide.
 */
function firstPerAnchor(rows) {
  const byAnchor = new Map()
  for (const row of rows) {
    const anchor = `${row.file}:${row.start}`
    if (!byAnchor.has(anchor))
      byAnchor.set(anchor, row)
  }
  return [...byAnchor.values()]
}

const byPosition = (a, b) => a.file === b.file ? a.start - b.start : a.file.localeCompare(b.file)

/**
 * Every slide of the deck, anchored to where it really lives.
 *
 * `slide.source` is the slide as written; `slide.frontmatter` is that merged
 * with the frontmatter of the `src:` wrapper that imported it. The wrapper is an
 * import instruction, not a slide, so it is the source we read and the source we
 * write - an `id:` on a wrapper would merge over every slide of the imported
 * file and give them all the same one. `source.start` is the line index of the
 * `---` that opens the slide's frontmatter, which is exactly where a new `id:`
 * line goes.
 *
 * The deck's own preparsers are deliberately not loaded, and one of ours is.
 * Not loaded: this addon's preparser, because here the frontmatter IS the
 * question and its fallback id derivation would paper over the gap; nor any
 * preparser the deck installs, so a slide that a variant switch would drop is
 * stamped too instead of depending on the environment this runs in. Loaded: an
 * extension that strips `hide` before Slidev acts on it, because Slidev drops a
 * hidden slide while parsing and `hide` is how a deck parks content it means to
 * bring back. Stripping it is in-memory only: the file keeps its `hide: true`
 * and simply also gets an `id:`.
 */
export async function collectSlides({ entry, also = [] }) {
  const userRoot = path.dirname(entry)
  const profilesRoot = findProfilesRoot(userRoot)
  const roots = { userRoot, roots: [userRoot], allowedRoots: [profilesRoot, userRoot] }

  injectPreparserExtensionLoader(async () => [revealHidden])

  const found = []
  for (const file of deckEntries(entry, userRoot, also)) {
    const { slides } = await load(roots, file, undefined, 'dev')
    found.push(...slides.map(rowOf).filter(row => row.file))
  }
  return { rows: firstPerAnchor(found).sort(byPosition), userRoot, profilesRoot }
}
