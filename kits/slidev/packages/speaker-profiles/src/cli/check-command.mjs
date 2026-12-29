import { Command } from './command.mjs'

/** `--check`: fail when an id is missing, malformed or used twice. */
export class CheckCommand extends Command {
  async run() {
    const slides = await this.deck.slides()
    const slidesById = Map.groupBy(slides.filter(slide => slide.id), slide => slide.id)
    const problems = [...this.#missing(slides), ...this.#malformed(slides), ...this.#duplicated(slidesById)]
    if (problems.length)
      return this.fail([...problems, '\nRun `slide-ids --stamp` to give every slide an id.'])
    console.log(`slide ids: ${slides.length} slides, ${slidesById.size} distinct ids, all stamped`)
    return 0
  }

  #missing(slides) {
    return slides.filter(slide => !slide.id).map(slide => `FAIL: no id on "${slide.name}" (${slide.location})`)
  }

  #malformed(slides) {
    return slides.filter(slide => slide.hasMalformedId).map(slide => `FAIL: id "${slide.id}" is not of the form s-xxxxxxxx (${slide.location})`)
  }

  #duplicated(slidesById) {
    return [...slidesById]
      .filter(([, slides]) => slides.length > 1)
      .map(([id, slides]) => `FAIL: id "${id}" used by ${slides.length} slides: ${slides.map(slide => slide.location).join(', ')}`)
  }
}
