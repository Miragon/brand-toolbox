import type { NavOperations } from '@slidev/types'

interface Reading<T> { readonly value: T }

/** What of Slidev's `useNav()` the skipping needs. */
export interface DeckPosition {
  readonly currentSlideNo: Reading<number>
  readonly slides: Reading<readonly unknown[]>
  readonly clicks: Reading<number>
  readonly clicksStart: Reading<number>
  readonly clicksTotal: Reading<number>
  go: (no: number, clicks?: number) => unknown
}

interface Parts {
  nav: DeckPosition
  builtIn: Pick<NavOperations, 'next' | 'prev'>
  isSkipped: (no: number) => boolean
}

/**
 * Slidev's navigation, but over the switched-off slides.
 *
 * The click logic has to be rebuilt by hand: exhaust the current slide's
 * `v-click` steps first, only then look for the next slide that is on.
 */
export class SkippingNavigation {
  readonly #nav: DeckPosition
  readonly #builtIn: Parts['builtIn']
  readonly #isSkipped: Parts['isSkipped']

  constructor({ nav, builtIn, isSkipped }: Parts) {
    this.#nav = nav
    this.#builtIn = builtIn
    this.#isSkipped = isSkipped
  }

  next() {
    if (this.#nav.clicks.value < this.#nav.clicksTotal.value)
      this.#builtIn.next()
    else
      this.nextSlide()
  }

  prev() {
    if (this.#nav.clicks.value > this.#nav.clicksStart.value) {
      this.#builtIn.prev()
      return
    }
    // land on the last click of the previous slide, like the built-in prev.
    // `go` clamps the click count to what the target slide actually has.
    const no = this.#seek(-1)
    if (no)
      this.#nav.go(no, Number.MAX_SAFE_INTEGER)
  }

  nextSlide() {
    const no = this.#seek(1)
    if (no)
      this.#nav.go(no)
  }

  prevSlide() {
    const no = this.#seek(-1)
    if (no)
      this.#nav.go(no)
  }

  #seek(step: 1 | -1) {
    let no = this.#nav.currentSlideNo.value + step
    while (this.#exists(no) && this.#isSkipped(no))
      no += step
    return this.#exists(no) ? no : undefined
  }

  #exists(no: number) {
    return no >= 1 && no <= this.#nav.slides.value.length
  }
}
