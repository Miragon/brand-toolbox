/** The first line of what a caught value says; the rest is a stack or a hint of the tool that threw it. */
export class Headline {
  #caught

  constructor(caught) {
    this.#caught = caught
  }

  toString() {
    return String(this.#caught?.message ?? this.#caught).split('\n')[0]
  }
}
