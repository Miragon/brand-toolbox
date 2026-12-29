import { Command } from './command.mjs'

/** `--stamp`: write an id into every slide that has none. */
export class StampCommand extends Command {
  async run() {
    const { stamped, unwritable, total, skipped, reason, files } = await this.deck.stamp()
    if (unwritable.length)
      return this.fail(unwritable.map(slide => `FAIL: ${slide.location} has no writable frontmatter block (style: ${slide.style})`))
    if (skipped)
      return this.fail([this.#refusal(reason)])
    for (const slide of stamped)
      console.log(`  + ${slide.id}  ${slide.location}  ${slide.name}`)
    console.log(stamped.length
      ? `slide ids: stamped ${stamped.length} slide(s) in ${files} file(s)`
      : `slide ids: ${total} slides, all stamped`)
    return 0
  }

  #refusal(reason) {
    return reason === 'busy'
      ? 'slide ids: another stamping run holds the lock, nothing written'
      : `slide ids: could not take the stamping lock (${reason}), nothing written`
  }
}
