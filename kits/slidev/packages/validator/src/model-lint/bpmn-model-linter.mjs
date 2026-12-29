import Linter from 'bpmnlint/lib/linter'
import NodeResolver from 'bpmnlint/lib/resolver/node-resolver'
import { LinterPackage } from './linter-package.mjs'
import { ModelLinter } from './model-linter.mjs'

const ZEEBE_NAMESPACE = /xmlns:[\w.-]+\s*=\s*["']http:\/\/camunda\.org\/schema\/zeebe\/1\.0["']/

export class BpmnModelLinter extends ModelLinter {
  constructor(deck) {
    super(deck, { Linter, NodeResolver, bundledConfig: 'bpmnlintrc.json' })
  }

  rcNames(xml) {
    return ZEEBE_NAMESPACE.test(xml) ? ['.bpmnlintrc.zeebe.json', '.bpmnlintrc'] : ['.bpmnlintrc']
  }

  createModdle(extensions) {
    const { BpmnModdle } = new LinterPackage('bpmnlint').dependency('bpmn-moddle')
    return new BpmnModdle(extensions)
  }
}
