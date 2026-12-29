import { WindowTab } from './window-tab.mjs'

/** A slide as the `window` layout sees it. */
export class WindowSlide {
  #layout
  #tabs

  constructor({ layout, tabs }) {
    this.#layout = layout
    this.#tabs = tabs
  }

  /** What is wrong with its `tabs:`; [] = nothing. */
  get tabProblems() {
    if (this.#layout !== 'window' || this.#tabs === undefined) return []
    if (!Array.isArray(this.#tabs)) return ['`tabs:` must be a list with one entry per tab']
    return this.#tabs.flatMap((tab, index) => new WindowTab(tab, index).problems)
  }
}
