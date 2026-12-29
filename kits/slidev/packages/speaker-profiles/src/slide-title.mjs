const RE_HEADING = /^\s{0,3}#{1,6}\s+(\S.*)$/m
const MAX_SLUG_LENGTH = 60

/** The title of a slide, '' when it has none. */
export class SlideTitle {
  /** The `title:` of the slide, else its first heading. */
  static of(content, frontmatter) {
    if (typeof frontmatter?.title === 'string' && frontmatter.title.trim())
      return new SlideTitle(frontmatter.title.trim())
    const heading = content.match(RE_HEADING)?.[1] ?? ''
    return new SlideTitle(heading.replace(/\*\*/g, '').replace(/`/g, '').trim())
  }

  constructor(text) {
    this.text = text
  }

  get slug() {
    return this.text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, MAX_SLUG_LENGTH) || 'untitled'
  }
}
