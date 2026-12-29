import Linter from 'dmnlint/lib/linter'
import NodeResolver from 'dmnlint/lib/resolver/node-resolver'
import { ModelLinter, requireFrom } from './model-linter.mjs'

export class DmnModelLinter extends ModelLinter {
  constructor(deck) {
    super(deck, { Linter, NodeResolver, bundledConfig: 'dmnlintrc.json' })
  }

  rcNames() {
    return ['.dmnlintrc']
  }

  createModdle(extensions) {
    const { DmnModdle } = requireFrom('dmnlint', 'dmn-moddle')
    return new DmnModdle(extensions)
  }
}
