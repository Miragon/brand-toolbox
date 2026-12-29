import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { load } from '@slidev/parser/fs'
import { FileSelector } from './file-selector.mjs'
import { Folder } from './folder.mjs'

/**
 * The deck a run validates, and the files it consists of.
 *
 * In the template monorepo the root is the kit folder, in a scaffolded deck the deck
 * repository. Both keep their slides under `deck/`, entered at `deck/slides.md`, but the
 * on-disk shape below that is the DECK'S choice: the reference template is flat (one
 * folder per chapter), other decks nest arbitrarily (e.g.
 * `deck/content/<topic>/<chapter>/slides.md`). So the slide files are what Slidev
 * actually loads (following every `src:` import), never a fixed folder shape.
 */
export class Deck {
  /**
   * The deck in the current working directory (or SLIDEV_VALIDATOR_ROOT), entered at
   * `deck/slides.md` (or SLIDEV_VALIDATOR_ENTRY, relative to the root, which `--entry` sets).
   */
  static current() {
    const root = resolve(process.env.SLIDEV_VALIDATOR_ROOT || process.cwd())
    return new Deck(root, process.env.SLIDEV_VALIDATOR_ENTRY || join('deck', 'slides.md'))
  }

  constructor(root, entry) {
    this.root = root
    this.entry = resolve(root, entry)
    this.dir = dirname(this.entry)
  }

  /** A file path made repo-relative with forward slashes (for display + glob match). */
  relative(file) {
    return relative(this.root, file).split('\\').join('/')
  }

  /** A repo-relative glob written for the default `deck/` folder, moved to the deck's real folder. */
  glob(glob) {
    if (!glob.startsWith('deck/')) return glob
    const dir = this.relative(this.dir)
    const belowDeck = glob.slice('deck/'.length)
    return dir ? `${dir}/${belowDeck}` : belowDeck
  }

  /**
   * The slide source files the deck ACTUALLY renders, plus the entry itself. If the
   * loader yields nothing (a malformed entry), scan the flat
   * deck/chapter/<chapter>/<chapter>.md convention, so a broken deck surfaces something
   * to check rather than an accidental green on zero files.
   */
  async slideFiles() {
    const entry = existsSync(this.entry) ? [this.entry] : []
    const files = new Set([...entry, ...(await this.#loadedSlides()).map((slide) => slide.file)])
    return files.size > entry.length ? [...files] : [...entry, ...this.#chapterFiles()]
  }

  /** Page number (1-based) → repo-relative source file, to attribute a rendered violation to a file. */
  async slideFileByPage() {
    return new Map((await this.#loadedSlides()).map(({ page, file }) => [page, this.relative(file)]))
  }

  /** Every committed Excalidraw diagram source in the deck, at any nesting depth. */
  excalidrawFiles() {
    return this.#filesNamed(/\.excalidraw\.svg$/)
  }

  bpmnFiles() {
    return this.#filesNamed(/\.bpmn$/i)
  }

  dmnFiles() {
    return this.#filesNamed(/\.dmn$/i)
  }

  /** Every file matching the repo-relative globs, sorted (`deck/` stands for the deck's folder). */
  filesMatching(globs, { except = [], skipDirs } = {}) {
    const included = new FileSelector(globs.map((glob) => this.glob(glob)))
    const excluded = new FileSelector(except.map((glob) => this.glob(glob)))
    const files = included.roots.flatMap((dir) => new Folder(join(this.root, dir), { skipDirs }).files)
    return [...new Set(files)].filter((file) => included.matches(this.relative(file)) && !excluded.matches(this.relative(file))).sort()
  }

  #filesNamed(pattern) {
    return new Folder(this.dir).files.filter((file) => pattern.test(file))
  }

  /** What Slidev's own FS loader finds; empty when it fails. */
  async #loadedSlides() {
    try {
      const { slides } = await load(this.root, this.entry)
      return slides.filter((slide) => slide.source?.filepath).map((slide) => ({ page: (slide.index ?? 0) + 1, file: slide.source.filepath }))
    } catch {
      return []
    }
  }

  #chapterFiles() {
    const dir = join(this.dir, 'chapter')
    if (!existsSync(dir)) return []
    return readdirSync(dir)
      .map((chapter) => join(dir, chapter, `${chapter}.md`))
      .filter((file) => existsSync(file))
  }
}
