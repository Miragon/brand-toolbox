import { Fragment, cloneVNode, type VNode } from 'vue'

// A slidev-addon-diagram-js viewer whose height defaults to "auto" (<Bpmn>,
// <BpmnTokenSimulation>, <DmnTable>, <TeamTopologies>, ...) has no height of
// its own in a frame that centres its content: a live viewer would wait for a
// size forever. Unless the author set a height, it fills the frame instead. A
// component with a fixed default, such as a modeler or <DmnSimulate>, keeps it.
export function fillAutoHeight(node: VNode): VNode {
  const heightProp = (node.type as { props?: { height?: { default?: unknown } } }).props?.height
  const growsUnbounded = heightProp?.default === 'auto' && node.props?.height == null
  return growsUnbounded ? cloneVNode(node, { height: '100%' }) : node
}

// The slot's nodes with Slidev's fragments flattened, each filled as above.
export function fillAutoHeights(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) =>
    node.type === Fragment ? fillAutoHeights(node.children as VNode[]) : [fillAutoHeight(node)],
  )
}
