import Linter from 'dmnlint/lib/linter'
import NodeResolver from 'dmnlint/lib/resolver/node-resolver'
import { LinterPackage } from './linter-package.mjs'
import { ModelLinter } from './model-linter.mjs'

export class DmnModelLinter extends ModelLinter {
  constructor(deck) {
    super(deck, { Linter, NodeResolver, bundledConfig: 'dmnlintrc.json' })
  }

  rcNames() {
    return ['.dmnlintrc']
  }

  createModdle(extensions) {
    const { DmnModdle } = new LinterPackage('dmnlint').dependency('dmn-moddle')
    return new DmnModdle(extensions)
  }
}
