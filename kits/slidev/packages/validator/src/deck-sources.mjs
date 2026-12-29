import { Deck } from './deck.mjs'
import { BpmnModelLinter } from './model-lint/bpmn-model-linter.mjs'
import { DmnModelLinter } from './model-lint/dmn-model-linter.mjs'
import { SlideFile } from './slide-file.mjs'
import { SourceFile } from './source-file.mjs'

/**
 * What a source rule checks. The async work (Slidev's loader, bpmnlint, dmnlint) happens
 * ONCE in `of()`, so each rule's sync `check()` just consumes the resolved set.
 */
export class DeckSources {
  #slideFiles

  static async of(deck) {
    return new DeckSources({
      deck,
      sourceFiles: await deck.slideFiles(),
      excalidrawFiles: deck.excalidrawFiles(),
      bpmnFindings: await new BpmnModelLinter(deck).lint(deck.bpmnFiles()),
      dmnFindings: await new DmnModelLinter(deck).lint(deck.dmnFiles()),
    })
  }

  /** Every part is optional, so a rule can be run on just the files it reads. */
  constructor({
    deck = Deck.current(),
    sourceFiles = [],
    excalidrawFiles = [],
    bpmnFindings = [],
    dmnFindings = [],
  } = {}) {
    this.deck = deck
    this.sourceFiles = sourceFiles
    this.excalidrawFiles = excalidrawFiles
    this.bpmnFindings = bpmnFindings
    this.dmnFindings = dmnFindings
  }

  get slideFiles() {
    return (this.#slideFiles ??= this.sourceFiles.map((path) => SlideFile.load(this.deck, path)))
  }

  get diagrams() {
    return this.excalidrawFiles.map((path) => SourceFile.load(this.deck, path))
  }
}
