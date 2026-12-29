/**
 * Slide identity, shared by the preparser and the dev server.
 *
 * The id of a slide is the `id:` in its frontmatter, written there once by
 * the `slide-ids` command and never touched again. It survives a retitle, a
 * move within the chapter and a move to another chapter, which is what a
 * speaker's selection needs: nothing about the slide's content or position can
 * make a profile point at the wrong slide.
 *
 * Everything below the first step is a fallback for the seconds between writing
 * a new slide and `slide-ids --stamp` running.
 * It is derived from file plus title, so it is stable enough to work with and
 * fragile enough that `slide-ids --check` refuses to let it reach main.
 *
 * Resolution chain, in order:
 *   1. an explicit `id:` in the slide frontmatter (the normal case)
 *   2. `<file-slug>/<title-slug>` plus `~n` for the 2nd, 3rd ... occurrence
 *   3. `<file-slug>/untitled~n` when a slide has no title at all
 *
 * `transformSlide` does not receive the file path, so the file is identified by
 * hashing the raw lines Slidev hands to `transformRawLines` and looking the
 * hash up in an index of the deck's markdown files. That keeps Slidev in charge
 * of splitting slides, which is the fragile part we do not want to re-implement.
 */
import { DeckFolder } from './src/deck-folder.mjs'
import { MarkdownFile } from './src/markdown-file.mjs'
import { MarkdownText } from './src/markdown-text.mjs'
import { SlideTitle } from './src/slide-title.mjs'

/** The label a slide's file contributes to the editor's grouping. */
export function chapterLabel(root, file) {
  return new MarkdownFile(file).chapterIn(root)
}

export function normalise(text) {
  return new MarkdownText(text).normalised
}

export function hashContent(text) {
  return new MarkdownText(text).hash
}

/** Every markdown file under the deck, absolute paths, in a stable order. */
export function walkMarkdownFiles(root) {
  return new DeckFolder(root).markdownFiles.map(({ path }) => path)
}

/** Map sha1(file content) -> chapter label, for every markdown file under the deck. */
export function indexMarkdownFiles(root) {
  return new DeckFolder(root).chaptersByHash
}

export function titleOf(content, frontmatter) {
  return SlideTitle.of(content, frontmatter).text
}

export function slugify(text) {
  return new SlideTitle(text).slug
}
