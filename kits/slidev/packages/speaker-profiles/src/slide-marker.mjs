/** Gives each slide its `data-profile-*` keys and switches off the ones the speaker hides. */
export class SlideMarker {
  #assigner
  #hiddenIds
  #removeHidden

  constructor({ assigner, hiddenIds, removeHidden }) {
    this.#assigner = assigner
    this.#hiddenIds = new Set(hiddenIds)
    this.#removeHidden = removeHidden
  }

  startFile(lines) {
    this.#assigner.startFile(lines)
  }

  mark(content, frontmatter) {
    // author intent, not ours to touch
    if (frontmatter.hide === true || frontmatter.disabled === true)
      return

    // A `src:` slide is an import wrapper, not a slide. Slidev merges its
    // frontmatter over EVERY imported slide (`{...slide, ...override}`, the
    // override wins), so anything injected here would clobber the ids of the
    // whole chapter. Leave it alone and let the imported slides speak.
    if (frontmatter.src)
      return

    const id = this.#assigner.next(content, frontmatter)
    delete frontmatter.id
    frontmatter['data-profile-id'] = id
    // A stamped id says nothing about where the slide lives, so the chapter
    // travels separately. The editor groups by it.
    frontmatter['data-profile-chapter'] = this.#assigner.file()

    if (this.#hiddenIds.has(id))
      frontmatter[this.#removeHidden ? 'hide' : 'data-profile-off'] = true
  }
}
