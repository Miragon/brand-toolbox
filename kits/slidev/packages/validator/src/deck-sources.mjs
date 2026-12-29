import { Deck } from './deck.mjs'
import { BpmnModelLinter } from './model-lint/bpmn-model-linter.mjs'
import { DmnModelLinter } from './model-lint/dmn-model-linter.mjs'
import { ServedResources } from './served-resources.mjs'
import { SlideFile } from './slide-file.mjs'
import { SourceFile } from './source-file.mjs'

/**
 * What a source rule checks. The async work (Slidev's loader, bpmnlint, dmnlint, the
 * deck's Vite config) happens ONCE in `of()`, so each rule's sync `check()` just consumes the resolved set.
 */
export class DeckSources {
  #slideFiles

  /** `resolveResources` runs code of the deck's Vite config, so only a run that needs the result asks for it. */
  static async of(deck, { resolveResources = false } = {}) {
    return new DeckSources({
      deck,
      sourceFiles: await deck.slideFiles(),
      excalidrawFiles: deck.excalidrawFiles(),
      bpmnFindings: await new BpmnModelLinter(deck).lint(deck.bpmnFiles()),
      dmnFindings: await new DmnModelLinter(deck).lint(deck.dmnFiles()),
      servedResources: resolveResources ? await ServedResources.of(deck) : undefined,
    })
  }

  /** Every part is optional, so a rule can be run on just the files it reads. */
  constructor({
    deck = Deck.current(),
    sourceFiles = [],
    excalidrawFiles = [],
    bpmnFindings = [],
    dmnFindings = [],
    servedResources = ServedResources.unknown('the served resources were not resolved'),
  } = {}) {
    this.deck = deck
    this.sourceFiles = sourceFiles
    this.excalidrawFiles = excalidrawFiles
    this.bpmnFindings = bpmnFindings
    this.dmnFindings = dmnFindings
    this.servedResources = servedResources
  }

  get slideFiles() {
    return (this.#slideFiles ??= this.sourceFiles.map((path) => SlideFile.load(this.deck, path)))
  }

  get diagrams() {
    return this.excalidrawFiles.map((path) => SourceFile.load(this.deck, path))
  }
}
