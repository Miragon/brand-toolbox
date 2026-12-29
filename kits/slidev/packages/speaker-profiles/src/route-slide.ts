import type { SlideRoute } from '@slidev/types'

/** A slide as Slidev's router holds it, with the keys the preparser gave it. */
export class RouteSlide {
  readonly #route: SlideRoute | undefined

  constructor(route: SlideRoute | undefined) {
    this.#route = route
  }

  get id(): string | undefined {
    const value = this.#frontmatter?.['data-profile-id']
    return typeof value === 'string' ? value : undefined
  }

  get title(): string {
    return this.#route?.meta?.slide?.title?.trim() || '(untitled)'
  }

  /**
   * Which chapter file a slide came from, for the editor's grouping.
   *
   * A stamped id (`s-29076475`) carries no chapter, so the preparser sends it
   * along separately. The slash form is the fallback id of a slide written since
   * the last stamp run.
   */
  get chapter(): string {
    const chapter = this.#frontmatter?.['data-profile-chapter']
    if (typeof chapter === 'string' && chapter)
      return chapter
    const slash = this.id?.indexOf('/') ?? -1
    return slash === -1 ? 'unknown' : this.id!.slice(0, slash)
  }

  /** Was it switched off when the deck was parsed? */
  get wasOff(): boolean {
    return !!this.#frontmatter?.['data-profile-off']
  }

  get #frontmatter(): any {
    return this.#route?.meta?.slide?.frontmatter
  }
}
