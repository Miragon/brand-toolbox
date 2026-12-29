// BPMN and DMN models written for the lint tests.

import { validateDeck } from './deck-root.mjs'

export const MODEL = 'deck/chapter/01-intro/resources/order.bpmn'
export const DECISION = 'deck/chapter/01-intro/resources/discount.dmn'

export const ZEEBE_TASK = '<bpmn:extensionElements><zeebe:taskDefinition type="shipOrder" /></bpmn:extensionElements>'

/** A process that passes Miragon's strict rules, unless its task is drawn in another size. */
export function bpmn({ width = 100, zeebe = false, taskBody = '' } = {}) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI"${zeebe ? ' xmlns:zeebe="http://camunda.org/schema/zeebe/1.0"' : ''} id="Definitions_order" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="order" isExecutable="false">
    <bpmn:startEvent id="startEvent_orderReceived" name="Order received"><bpmn:outgoing>flow_orderReceivedToShipOrder</bpmn:outgoing></bpmn:startEvent>
    <bpmn:serviceTask id="serviceTask_shipOrder" name="Ship order">${taskBody}<bpmn:incoming>flow_orderReceivedToShipOrder</bpmn:incoming><bpmn:outgoing>flow_shipOrderToOrderShipped</bpmn:outgoing></bpmn:serviceTask>
    <bpmn:endEvent id="endEvent_orderShipped" name="Order shipped"><bpmn:incoming>flow_shipOrderToOrderShipped</bpmn:incoming></bpmn:endEvent>
    <bpmn:sequenceFlow id="flow_orderReceivedToShipOrder" sourceRef="startEvent_orderReceived" targetRef="serviceTask_shipOrder" />
    <bpmn:sequenceFlow id="flow_shipOrderToOrderShipped" sourceRef="serviceTask_shipOrder" targetRef="endEvent_orderShipped" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="order">
      <bpmndi:BPMNShape id="startEvent_orderReceived_di" bpmnElement="startEvent_orderReceived"><dc:Bounds x="80" y="102" width="36" height="36" /></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="serviceTask_shipOrder_di" bpmnElement="serviceTask_shipOrder"><dc:Bounds x="176" y="80" width="${width}" height="80" /></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="endEvent_orderShipped_di" bpmnElement="endEvent_orderShipped"><dc:Bounds x="${236 + width}" y="102" width="36" height="36" /></bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="flow_orderReceivedToShipOrder_di" bpmnElement="flow_orderReceivedToShipOrder"><di:waypoint x="116" y="120" /><di:waypoint x="176" y="120" /></bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="flow_shipOrderToOrderShipped_di" bpmnElement="flow_shipOrderToOrderShipped"><di:waypoint x="${176 + width}" y="120" /><di:waypoint x="${236 + width}" y="120" /></bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>
`
}

export const dmn = (name) => `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/" id="definitions_discount" name="Discount" namespace="http://camunda.org/schema/1.0/dmn">
  <decision id="decision_discount"${name ? ` name="${name}"` : ''} />
</definitions>
`

export const rc = (config) => JSON.stringify(config)

/** Lint a deck made of `files` (path → content) and return one rule's result. */
export const lint = (ruleId, files, config) => validateDeck(ruleId, { 'deck/slides.md': '# Deck\n', ...files }, config)

export const messages = (result) => result.errors.map((v) => v.message)
