<script setup lang="ts">
/**
 * bpmn — Slide centered on a BPMN diagram (STATIC world, no Mesh shader).
 *
 * Renders a .bpmn file from `slidev-addon-diagram-js` in one of four modes,
 * with an optional title/eyebrow header above and an optional caption below.
 * The diagram is the focal point.
 *
 * Without `diagram`, the frame holds the slide's own content instead: any
 * addon component written in the slide (`<BpmnPathSimulation …>`,
 * `<TeamTopologiesModeler …>`, …) with the props of the addon's docs, and
 * `::caption::` takes the caption / content column, like the `mermaid` layout.
 * The props that build the diagram (mode, engine, scenarios, …) then do
 * nothing.
 *
 * Requires: `slidev-addon-diagram-js` must be listed in the slides.md frontmatter
 * `addons:` block. The addon auto-registers all three components used here.
 *
 * Frontmatter props:
 *   title    — slide title (h2-level)
 *   eyebrow  — uppercase kicker
 *   accent   — "blue" | "green" | "mixed" (default blue)
 *   diagram  — served URL path to the .bpmn file, resolved base-aware
 *              (e.g. "/resources/05-diagrams/recruitment.bpmn")
 *   diagramAlt — accessible name for the diagram, i.e. the process in one
 *              sentence ("Recruitment: application arrives, HR screens, team
 *              interviews, offer goes out"). A process model is content, not
 *              decoration, so it needs a name (CI rule C4); the naming follows
 *              content-image.vue's `imageAlt`. Omitted, the diagram stays out
 *              of the accessibility tree instead of dictating raw SVG node ids.
 *   height   — CSS height for the BPMN canvas (default "380px"); in split
 *              mode also the frame's, so slides with the same `height` line up
 *              whatever the mode. slidev-addon-diagram-js >= 2.19 keeps the
 *              path mode's data controls inside it; on 2.18 they sit in a strip
 *              below the diagram, and in split mode with `diagram` the diagram
 *              gives way to it.
 *   mode     — render mode (default "token"):
 *                "static"  → <Bpmn> via BpmnStatic  (still image, no interaction)
 *                "token"   → <BpmnTokenSimulation>  (playable token flow, default)
 *                "modeler" → <BpmnModeler>          (editable modeler canvas)
 *                "path"    → <BpmnPathSimulation>   (what-if: the path the gateways
 *                            take for given data, with controls for the data)
 *   engine   — "camunda7" | "zeebe"  (modeler, token and path mode, optional)
 *              modeler: mounts an engine-specific properties panel in the
 *              modeler that Open opens (2.18: the fullscreen "Edit" view).
 *              Omit for a panel-less modeler.
 *              token: the expression language the data simulation evaluates
 *              (FEEL for zeebe, JUEL for camunda7); needs `scenarios`.
 *              path: the same expression language; zeebe when omitted.
 *   scenarios — served URL path to a scenarios JSON next to the .bpmn.
 *              token mode (requires `engine`): switches on the data
 *              simulation: ▶ opens a start dialog prefilled from a scenario,
 *              gateways evaluate their conditions instead of waiting for a click.
 *              path mode: the data to start from; several scenarios get a
 *              dropdown in the controls.
 *   variables — path mode: the variables to start from, e.g.
 *              `{ screeningScore: 84 }` (a scenario overrides them)
 *   steps    — path mode: variables applied one slide click after the other,
 *              e.g. `[{ screeningScore: 55 }, { hire: false }]`
 *   controls — path mode: "auto" (a control per variable the conditions read,
 *              default), "none", or a list of variable names
 *   ranges   — path mode: fixed slider bounds per variable, e.g.
 *              `{ screeningScore: { max: 100 } }` (min, max and step optional)
 *   scenario — path mode: the scenario to start from, by id, or "none" to
 *              start with empty controls: unmarked until a value is set
 *   tokenSimulation — run the token simulation inside the modeler (modeler mode)
 *   pathSimulation — modeler mode: mark the path for the data with the path
 *              mode's controls; in the modeler that Open opens, in its Path
 *              mode (2.18: the fullscreen "Edit" view), the path follows every
 *              edit. Takes scenarios, variables, controls, ranges and scenario
 *              like path mode.
 *   transactionBoundaries — overlay Camunda 7 transaction boundaries in the
 *              modeler that Open opens (2.18: the fullscreen "Edit" view;
 *              modeler mode, requires engine="camunda7"; ignored otherwise)
 *   side     — split layout: "left" | "right" places the diagram on that side
 *              and the slot becomes the content column on the other side.
 *              Omit for the default full-width diagram with a caption below.
 *   ratio    — diagram/content column ratio in split mode (default "1/1")
 *   height   — without `diagram`: the frame's height in split mode (full mode
 *              fills the slide); the component keeps its own `height`.
 * Slots (with `diagram`):
 *   default  — full mode: optional caption below the diagram.
 *              split mode: the content column beside the diagram (bullets,
 *              <StepList>, <Card> …), styled like a content slide.
 * Slots (without `diagram`):
 *   default     — the addon component(s), framed. A viewer without a `height`
 *                 fills the frame (see utils/fillAutoHeight.ts).
 *   ::caption:: — full mode: caption below. split mode: the content column.
 */
import { computed } from 'vue'
import { fillAutoHeights } from '../utils/fillAutoHeight'
import DiagramFrame from '../components/DiagramFrame.vue'
import SplitView from '../components/SplitView.vue'
// Nicht <Bpmn> direkt: in bpmn.vue wäre das ein Selbstbezug (siehe BpmnStatic.vue).
import BpmnStatic from '../components/BpmnStatic.vue'

const props = withDefaults(
  defineProps<{
    eyebrow?: string
    accent?: 'blue' | 'green' | 'mixed'
    diagram?: string
    diagramAlt?: string
    height?: string
    mode?: 'static' | 'token' | 'modeler' | 'path'
    engine?: 'camunda7' | 'zeebe'
    scenarios?: string
    variables?: Record<string, unknown>
    steps?: Record<string, unknown>[]
    controls?: 'auto' | 'none' | string[]
    ranges?: Record<string, { min?: number; max?: number; step?: number }>
    scenario?: string
    tokenSimulation?: boolean
    pathSimulation?: boolean
    transactionBoundaries?: boolean
    side?: 'left' | 'right'
    ratio?: string
    frontmatter?: Record<string, unknown>
  }>(),
  {
    accent: 'blue',
    height: '380px',
    mode: 'token',
    tokenSimulation: false,
    pathSimulation: false,
    transactionBoundaries: false,
    ratio: '1/1',
  },
)

const title = computed(() => props.frontmatter?.title as string | undefined)
const gradientVar = computed(() => `var(--miragon-gradient-${props.accent})`)
// Textakzent ist die Rolle --miragon-accent: hell das Marken-Blau, dunkel Grün.
// Auf hellem Grund erreicht Grün keinen AA-Kontrast (#00E676 = 1.67:1) und
// bleibt dort Flächen- und Grafikakzent, getragen vom Gradient-Token.
const accentVar = 'var(--miragon-accent)'

// Base-Pfad respektieren (GitHub Pages baut unter /<repo>/). Runtime-Strings
// werden von Vite NICHT umgeschrieben — daher manuell mit BASE_URL auflösen.
// Gleiche Logik wie in person.vue / content-image.vue.
function withBase(path?: string) {
  if (!path) return path
  if (/^https?:\/\//.test(path)) return path
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '')
}
const diagramSrc = computed(() => withBase(props.diagram))
const scenariosSrc = computed(() => withBase(props.scenarios))
// Barrierefreier Name für den Diagramm-Container (CI-Regel C4).
//   mit `diagramAlt`  → der Container wird ein benanntes Objekt.
//     - mode="static": ein reines Bild, also role="img" — die SVG-Kinder
//       verschwinden hinter dem Namen, genau wie bei einem <img alt="…">.
//     - mode="token"/"modeler": das Diagramm ist bedienbar. role="img" würde
//       seine Kinder für Screenreader zu Deko erklären, deshalb role="group":
//       benannt, aber begehbar.
//   ohne `diagramAlt` → aria-hidden, damit statt einer Aussage nicht der rohe
//     SVG-Knotensalat (Task_1, Flow_3, …) vorgelesen wird. Das gilt NUR für den
//     statischen Modus: aria-hidden über fokussierbaren Bedienelementen wäre
//     selbst ein Verstoß (WCAG 4.1.2), also bleiben die interaktiven Modi
//     unangetastet, wenn kein Name gesetzt ist.
//   ohne `diagram` liegt die Komponente des Autors im Rahmen, und `mode` sagt
//     nichts über sie: Sie gilt als bedienbar.
const interactive = computed(() => !props.diagram || props.mode !== 'static')
const diagramA11y = computed<Record<string, string>>(() => {
  if (props.diagramAlt)
    return { role: interactive.value ? 'group' : 'img', 'aria-label': props.diagramAlt }
  return interactive.value ? {} : { 'aria-hidden': 'true' }
})
</script>

<template>
  <div class="bpmn-layout" :style="{ '--bp-grad': gradientVar, '--bp-accent': accentVar }">
    <div class="bpmn-inner">
      <header v-if="title || eyebrow" class="bpmn-head">
        <span class="bpmn-bar" aria-hidden="true"></span>
        <div v-if="eyebrow" class="bpmn-eyebrow">{{ eyebrow }}</div>
        <h2 v-if="title" class="bpmn-title">{{ title }}</h2>
      </header>

      <template v-if="!side">
        <DiagramFrame class="bpmn-canvas" padding="compact" v-bind="diagramA11y">
          <template v-if="diagram">
            <!-- All three addon components share the same
                 bpmnFilePath / width / height signature. -->
            <BpmnStatic v-if="mode === 'static'" :bpmnFilePath="diagramSrc" width="100%" :height="height" />
            <BpmnModeler
              v-else-if="mode === 'modeler'"
              :bpmnFilePath="diagramSrc"
              :engine="engine"
              :tokenSimulation="tokenSimulation"
              :transactionBoundaries="transactionBoundaries"
              :pathSimulation="pathSimulation"
              :scenariosFilePath="scenariosSrc"
              :variables="variables"
              :controls="controls"
              :ranges="ranges"
              :scenario="scenario"
              width="100%"
              :height="height"
            />
            <BpmnPathSimulation
              v-else-if="mode === 'path'"
              :bpmnFilePath="diagramSrc"
              :engine="engine"
              :scenariosFilePath="scenariosSrc"
              :variables="variables"
              :steps="steps"
              :controls="controls"
              :ranges="ranges"
              :scenario="scenario"
              width="100%"
              :height="height"
            />
            <BpmnTokenSimulation v-else :bpmnFilePath="diagramSrc" :engine="engine" :scenariosFilePath="scenariosSrc" width="100%" :height="height" />
          </template>
          <template v-else>
            <component :is="node" v-for="(node, i) in fillAutoHeights($slots.default?.() ?? [])" :key="i" />
          </template>
        </DiagramFrame>

        <div v-if="diagram ? $slots.default : $slots.caption" class="bpmn-caption">
          <slot v-if="diagram" />
          <slot v-else name="caption" />
        </div>
      </template>

      <SplitView v-else class="bpmn-split" :ratio="ratio" :reverse="side === 'right'" align="center">
        <template #visual>
          <DiagramFrame class="bpmn-canvas bpmn-canvas--split" :class="{ 'bpmn-canvas--layout-diagram': diagram }" padding="compact" :height="height" v-bind="diagramA11y">
            <template v-if="diagram">
              <BpmnStatic v-if="mode === 'static'" :bpmnFilePath="diagramSrc" width="100%" :height="height" />
              <BpmnModeler
                v-else-if="mode === 'modeler'"
                :bpmnFilePath="diagramSrc"
                :engine="engine"
                :tokenSimulation="tokenSimulation"
                :transactionBoundaries="transactionBoundaries"
                :pathSimulation="pathSimulation"
                :scenariosFilePath="scenariosSrc"
                :variables="variables"
                :controls="controls"
                :ranges="ranges"
                :scenario="scenario"
                width="100%"
                :height="height"
              />
              <BpmnPathSimulation
                v-else-if="mode === 'path'"
                :bpmnFilePath="diagramSrc"
                :engine="engine"
                :scenariosFilePath="scenariosSrc"
                :variables="variables"
                :steps="steps"
                :controls="controls"
                :ranges="ranges"
                :scenario="scenario"
                width="100%"
                :height="height"
              />
              <BpmnTokenSimulation v-else :bpmnFilePath="diagramSrc" :engine="engine" :scenariosFilePath="scenariosSrc" width="100%" :height="height" />
            </template>
            <template v-else>
              <component :is="node" v-for="(node, i) in fillAutoHeights($slots.default?.() ?? [])" :key="i" />
            </template>
          </DiagramFrame>
        </template>
        <div class="bpmn-body mg-diagram-body" :style="{ '--mg-body-grad': gradientVar, '--mg-body-accent': accentVar }">
          <slot v-if="diagram" />
          <slot v-else name="caption" />
        </div>
      </SplitView>
    </div>
  </div>
</template>

<style scoped>
.bpmn-layout {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--miragon-ground);
  color: var(--miragon-text-primary);
  display: flex;
  align-items: stretch;
}

.bpmn-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 78rem;
  margin: 0 auto;
  padding: 2.5rem 4rem var(--miragon-footer-safe);
  display: flex;
  flex-direction: column;
}

.bpmn-head {
  flex: 0 0 auto;
  margin-bottom: 1.25rem;
}
.bpmn-bar {
  display: block;
  width: 3.5rem;
  height: 0.35rem;
  border-radius: 999px;
  background: var(--bp-grad);
  margin-bottom: 0.9rem;
}
.bpmn-eyebrow {
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--bp-accent);
  margin-bottom: 0.55rem;
}
.bpmn-title {
  font-size: clamp(1.7rem, 2.7vw, 2.2rem);
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin: 0;
}

.bpmn-canvas {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
}
/* The viewer takes its `height`, but never more than the frame leaves it
   above the footer band: a taller viewer would be clipped at both edges. */
.bpmn-canvas > :deep(*) {
  max-height: 100%;
}

.bpmn-split {
  flex: 1 1 auto;
  min-height: 0;
  align-content: center;
}
.bpmn-canvas--split {
  width: 100%;
}
/* slidev-addon-diagram-js 2.18 puts the path controls in a strip below a
   diagram of `height`, which would push them out of a frame of `height`: the
   diagram gives way. 2.19 has no strip, so this matches nothing there; drop it
   once the toolkit requires 2.19. */
.bpmn-canvas--layout-diagram > :deep(.diagram-tile:has(> .bpmn-path-controls)) {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.bpmn-canvas--layout-diagram > :deep(.diagram-tile:has(> .bpmn-path-controls) > :not(.bpmn-path-controls)) {
  flex: 1 1 0;
  min-height: 0;
}

.bpmn-caption {
  flex: 0 0 auto;
  margin-top: 1rem;
  font-size: 0.95rem;
  color: var(--miragon-text-muted);
  text-align: center;
}
.bpmn-caption :deep(p) {
  margin: 0;
  line-height: 1.5;
}
.bpmn-caption :deep(a) {
  color: var(--bp-accent);
  text-decoration: none;
  border-bottom: 1px solid currentColor;
}
.bpmn-caption :deep(:not(pre) > code) {
  font-family: var(--miragon-font-mono);
  font-size: 0.9em;
  background: var(--miragon-tint);
  color: var(--miragon-code-text);
  padding: 0.1em 0.4em;
  border-radius: 0.35rem;
}
</style>
