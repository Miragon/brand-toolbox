import { Command } from './command.mjs'

/** Without a mode: list the deck with its ids. */
export class ListCommand extends Command {
  async run() {
    const slides = await this.deck.slides()
    for (const [file, inFile] of Map.groupBy(slides, slide => slide.relativeFile)) {
      console.log(`\n${file}`)
      for (const slide of inFile)
        console.log(`  ${(slide.id || '(none)').padEnd(12)}  ${slide.name}`)
    }
    console.log(`\n${slides.length} slides`)
    return 0
  }
}
