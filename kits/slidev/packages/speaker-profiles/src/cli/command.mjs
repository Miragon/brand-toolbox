/** One mode of the `slide-ids` command. Subclasses implement `run()`, which returns the exit code. */
export class Command {
  constructor(deck) {
    this.deck = deck
  }

  async run() {
    throw new Error(`${this.constructor.name} must implement run()`)
  }

  fail(messages) {
    for (const message of messages)
      console.error(message)
    return 1
  }
}
