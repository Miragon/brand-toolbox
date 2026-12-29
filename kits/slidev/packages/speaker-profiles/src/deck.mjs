import path from 'node:path'
import { injectPreparserExtensionLoader, load } from '@slidev/parser/fs'
import { DeckFolder } from './deck-folder.mjs'
import { MarkdownFile } from './markdown-file.mjs'
import { ProfileDirectory } from './profile-directory.mjs'
import { SlideIdPool } from './slide-id-pool.mjs'
import { Slide } from './slide.mjs'
import { StampLock } from './stamp-lock.mjs'

const revealHidden = {
  name: 'slide-ids:reveal-hidden',
  transformSlide(_content, frontmatter) {
    delete frontmatter.hide
    delete frontmatter.disabled
    return undefined
  },
}

/** A deck as Slidev loads it from its entry, with the files `also` names on top. */
export class Deck {
  #entry
  #also

  constructor({ entry, also = [] }) {
    this.#entry = entry
    this.#also = also
    this.root = path.dirname(entry)
    this.profiles = ProfileDirectory.nearestTo(this.root)
  }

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
  async slides() {
    const roots = { userRoot: this.root, roots: [this.root], allowedRoots: [this.profiles.root, this.root] }
    injectPreparserExtensionLoader(async () => [revealHidden])
    const byAnchor = new Map()
    for (const file of this.#entries) {
      const { slides } = await load(roots, file, undefined, 'dev')
      for (const slide of slides.map(parsed => new Slide(parsed))) {
        // reached twice, once through the entry and once as its own
        if (slide.file && !byAnchor.has(slide.anchor))
          byAnchor.set(slide.anchor, slide)
      }
    }
    return [...byAnchor.values()].sort((a, b) => a.comparePosition(b))
  }

  /**
   * Write an id into every slide that has none.
   *
   * Returns what it did rather than printing, so the CLI can be chatty and the dev
   * server can be a single line.
   */
  async stamp() {
    const rows = await this.slides()
    const todo = rows.filter(slide => !slide.id)
    const unwritable = todo.filter(slide => !slide.canBeStamped)
    if (unwritable.length || !todo.length)
      return { rows, stamped: [], unwritable, total: rows.length }

    const lock = new StampLock(this.profiles.root)
    const refusal = lock.take()
    if (refusal)
      return { rows, stamped: [], unwritable, total: 0, skipped: true, reason: refusal }
    try {
      return { rows, stamped: todo, unwritable, total: rows.length, skipped: false, files: this.#stampFiles(todo, this.#idPoolFor(rows)) }
    }
    finally {
      lock.release()
    }
  }

  /** Returns how many files it wrote. */
  #stampFiles(todo, pool) {
    const byFile = Map.groupBy(todo, slide => slide.file)
    for (const [file, slides] of byFile)
      new MarkdownFile(file).stamp(slides, pool)
    return byFile.size
  }

  /**
   * Ids already spoken for. The deck is the obvious half; the profiles are the
   * other one. A slide that was deleted still lives on in some speaker's `hidden`
   * list (deliberately, it may come back on another branch), and handing its id to
   * a new slide would switch that slide off for them out of nowhere.
   */
  #idPoolFor(slides) {
    return new SlideIdPool([...slides.map(slide => slide.id).filter(Boolean), ...this.profiles.slideIds])
  }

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
  get #entries() {
    if (!this.#also.length)
      return [this.#entry]
    const parked = new DeckFolder(this.root).markdownFilesMatching(this.#also).map(file => file.path)
    return [this.#entry, ...parked.filter(file => file !== this.#entry)]
  }
}
