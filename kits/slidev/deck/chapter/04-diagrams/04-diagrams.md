---
id: s-055e91eb
layout: section
index: "04"
eyebrow: Chapter 04
accent: blue
---

# **Diagrams**

Hand-drawn, modeled, or generated from text, all on-brand.

---
id: s-d1a1ecba
layout: excalidraw
title: Draw it, drop it in
eyebrow: 04 - Diagrams
accent: blue
diagram: resources/04-diagrams/compose-diagram.excalidraw.svg
alt: Client to gateway to service with two pods
---

<!--
  excalidraw archetype: frames one .excalidraw.svg in a branded white card, the
  sibling of the bpmn/dmn/mermaid archetypes. The diagram comes from the `src`
  frontmatter; the default slot holds the caption below.
  REQUIRED: diagram (the .excalidraw.svg in the chapter's resources/).
  OPTIONAL: title, eyebrow, accent, alt; a caption line in the body.
  Transition: "And you edit it without leaving your editor."
-->

A diagram is one **.excalidraw.svg** with the scene embedded, in the Miragon palette.

---
id: s-1dbadd3b
layout: excalidraw
title: Or set it beside your points
eyebrow: 04 - Diagrams
accent: blue
diagram: resources/04-diagrams/service.excalidraw.svg
alt: A service routing to two pods
side: right
ratio: "1/1"
height: 20rem
---

<!--
  excalidraw SPLIT mode: `side` frames the diagram on one side (here right) and
  turns the default slot into the content column opposite, styled like a content
  slide (branded bullets, StepList, Card ...). Omit `side` for the full-width
  diagram with a caption below (slide before this one). dmn and mermaid take the
  same side/ratio/height props; mermaid feeds its column from the ::caption:: slot.
  REQUIRED: diagram.  OPTIONAL: side, ratio, height, title, eyebrow, accent, alt.
  LIMIT: keep the column to ~4 bullets so it clears the bottom-left page chrome.
  Transition: "Need to edit it? Open it in your IDE."
-->

- The diagram is framed on **one side**, your points on the other
- Same white card as full mode, now next to the text
- **Bullets** render exactly like a content slide
- Vary `side` so the diagram is not always on the left

---
id: s-71f939cb
layout: content
title: Edit it right in your IDE
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  KEY POINT: .excalidraw.svg files open and edit in the IDE via the Excalidraw plugin.
  SplitView: diagram left, explanation right. The <DiagramFrame> gives the diagram
  the same white card as the diagram layouts, for framing PART of a slide where a
  text Card is not the right fit. Transition: "And when a diagram should build up step by step?"
-->

<SplitView ratio="1/1">
<template #visual>
<DiagramFrame height="19rem">
<Figure src="resources/04-diagrams/service.excalidraw.svg" alt="A service routing to two pods" max-height="220px"></Figure>
</DiagramFrame>
</template>

- Install the **Excalidraw plugin** for **VS Code** or **IntelliJ**
- Open the `.excalidraw.svg`, edit it visually, save; the slide reloads
- The scene stays embedded, so the file is both image and source
- No photoshop, no separate tool, no export dance

</SplitView>

---
id: s-8bca0aa6
layout: content
title: Build a diagram up on clicks
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  KEY POINT: one SVG, revealed part by part. In the SVG, a group carries data-step="n";
  <Figure steps="n"> inlines it, hides each group until click n and registers n clicks,
  so v-click="1" … v-click="n" on the StepList runs in sync. Unmarked parts stay visible.
  Add data-step after the last Excalidraw export: the editor rewrites the markup on save.
  Transition: "Need a process? Use BPMN."
-->

<SplitView ratio="1/1">
<template #visual>
<DiagramFrame height="19rem">
<Figure src="resources/04-diagrams/service-steps.svg" alt="A service routing to two pods, revealed one pod per click" max-height="220px" steps="2"></Figure>
</DiagramFrame>
</template>

<StepList>
<Step label="Service">is always visible</Step>
<Step label="Pod A" v-click="1">appears on the first click</Step>
<Step label="Pod B" v-click="2">appears on the second click</Step>
</StepList>

</SplitView>

---
id: s-b50cf11e
layout: content
title: Always on-brand, always transparent
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  How diagrams stay consistent + the excalidraw skill. Transition: "Or a real process: BPMN."
-->

<v-clicks>

- Colours come from the Miragon palette, the same tokens the theme uses
- Exports are light and transparent, so they sit on any slide
- The headless verify suite rejects a dark or opaque diagram
- Or describe it in words and let the **`excalidraw` skill** draw it for you

</v-clicks>

---
id: s-44c74f5d
layout: subsection
index: "4.1"
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  subsection: divides a chapter INTERNALLY without opening a new chapter in the
  Agenda rail (which counts only `layout: section`). Here it splits the chapter:
  hand-drawn Excalidraw above, the modeled/standard diagram types below.
  Visually subordinate to `section`: smaller title, fainter ghost numeral.
  REQUIRED: none.  OPTIONAL: index (ghost numeral), icon (ghost icon instead of
  the numeral), eyebrow, accent, h1 + <p>.
  The Agenda can preview these dividers instead of every slide via
  `<Agenda preview="subsections">`.
  Transition: "Start with a real process: BPMN."
-->

# Or a **modeled** diagram

Standard notations, from BPMN and DMN to Event Storming and Mermaid.

---
id: s-1acfed2c
layout: bpmn
title: Or a real BPMN process
eyebrow: 04 - Diagrams
accent: blue
diagram: /resources/04-diagrams/recruitment.bpmn
height: 330px
mode: modeler
transactionBoundaries: true
engine: camunda7
---

<!--
  bpmn archetype: renders a .bpmn file via slidev-addon-diagram-js.
  File lives in this chapter's resources/.
-->

A real BPMN file, straight from Camunda Modeler or bpmn.io.

---
id: s-e5c7b4f0
layout: bpmn
title: Pick how much the audience can touch
eyebrow: 04 - Diagrams
accent: blue
diagram: /resources/04-diagrams/recruitment.bpmn
diagramAlt: "Recruitment: application arrives, HR screens it, the team interviews, an offer goes out"
mode: static
side: left
ratio: "1.2/1"
height: 320px
---

<!--
  bpmn MODES: one .bpmn file, three ways to render it via `mode:`.
  static  → still image, no controls (this slide). Use when the process is context, not the topic.
  token   → playable token simulation (default; next slide). Add `engine` + `scenarios`
            and it runs with data: gateways evaluate their conditions (two slides on).
  modeler → editable canvas with a fullscreen "Edit" view (previous slide).
  REQUIRED: diagram.  OPTIONAL: mode, diagramAlt, engine, scenarios, tokenSimulation, transactionBoundaries, side, ratio, height.
  diagramAlt names the process for screen readers; without it a static diagram stays out of the accessibility tree.
  Transition: "Switch to token mode and the same model starts to move."
-->

<StepList>
<Step label="static">a still image, the process as context</Step>
<Step label="token">play tokens through the flow, live</Step>
<Step label="modeler">open the model and edit it on stage</Step>
</StepList>

---
id: s-7a3d8d7d
layout: bpmn
title: Put the process beside its rules
eyebrow: 04 - Diagrams
accent: blue
diagram: /resources/04-diagrams/recruitment.bpmn
mode: token
side: left
ratio: "1.2/1"
height: 320px
---

<!--
  bpmn SPLIT mode: `side: left|right` frames the diagram on that side and turns
  the default slot into the content column opposite (here: process left, talking
  points right). Omit `side` for the full-width diagram + caption (slide before).
  All bpmn modes (static/token/modeler) work in split; keep the modeler for
  full-width slides where it has room to breathe. dmn and mermaid split the same.
  REQUIRED: diagram.  OPTIONAL: side, ratio, height, mode, engine, title, eyebrow, accent.
  LIMIT: ~4 bullets / a short StepList so the column does not crowd the diagram.
  Transition: "Give the tokens real data and the gateways decide on their own."
-->

- Read the **model** and the **narrative** in one glance
- No `content` + `SplitView` scaffolding, just `side`
- The framed white card sits only on the diagram side
- The column is styled like a normal content slide

---
id: s-35414f8a
layout: bpmn
title: Let the data pick the path
eyebrow: 04 - Diagrams
accent: blue
diagram: /resources/04-diagrams/recruitment.zeebe.bpmn
diagramAlt: "Recruitment with data: the screening score and the interview decision route each candidate to an offer or a rejection"
mode: token
engine: zeebe
scenarios: /resources/04-diagrams/recruitment.scenarios.json
height: 360px
---

<!--
  bpmn DATA SIMULATION: token mode plus `engine` and `scenarios` runs the
  process with data (bpmn-js-data-simulation, bundled in slidev-addon-diagram-js).
  REQUIRED: diagram, mode: token, engine (zeebe = FEEL, camunda7 = JUEL), scenarios.
  OPTIONAL: height, diagramAlt, side, ratio, title, eyebrow, accent.
  HOW TO USE: the .bpmn carries the engine's io mappings and gateway conditions
  (here zeebe:ioMapping + FEEL); the scenarios JSON next to it holds named start
  variables and mocked task results, keyed by element id. On stage: switch on the
  token simulation, press play on the start event, pick a scenario. Hover a
  gateway to see why it chose its flow. "Screening score missing" stops the token
  red at Qualifies?: set screeningScore under Instance and press play on the gateway.
  Without `scenarios` the slide stays a plain click-through token simulation.
  LIMIT: keep it full width. The start dialog and the gateway cards need the room,
  a split column leaves the start event under the simulation palette.
  Transition: "Or skip the token and simply ask: what if?"
-->

Start from a **scenario**: the gateways evaluate their FEEL conditions, and missing data stops the token like an incident.

---
id: s-6786bab3
layout: bpmn
title: Ask what if, without a token
eyebrow: 04 - Diagrams
accent: blue
diagram: /resources/04-diagrams/recruitment.zeebe.bpmn
diagramAlt: "Recruitment with data: the screening score decides on an interview, the interview on an offer"
mode: path
scenarios: /resources/04-diagrams/recruitment.scenarios.json
controls: [screeningScore, hire]
ranges:
  screeningScore: { max: 100, step: 1 }
side: right
ratio: "1.7/1"
height: 320px
---

<!--
  bpmn PATH MODE: the what-if sibling of the data simulation. The gateways
  decide at once for the given data and the path lights up; no token, no start
  dialog, no simulation palette, so it fits a split column.
  REQUIRED: diagram, mode: path.
  OPTIONAL: engine (zeebe = FEEL, the default; camunda7 = JUEL), scenarios,
  variables, steps, controls, ranges, scenario, side, ratio, height, diagramAlt, title, eyebrow, accent.
  HOW TO USE: the .bpmn carries the gateway conditions; the scenarios JSON (the
  same file the token mode uses) fills in the data and adds a dropdown.
  `variables: { screeningScore: 84 }` sets the data without a file. There is
  a control per variable the conditions read; `controls` lists the
  ones to show (here the score and the interview result, not the fixed minimum)
  or `none`. `ranges` fixes a slider's bounds: here the score runs to 100
  instead of twice the minimum it is compared with. `scenario: none` opens the
  slide on "No data" (controls empty, diagram unmarked) to explain the model first and set the values live. `steps: [{ screeningScore: 55 }, { hire: false }]` changes the data
  click by click for a fixed story. A gateway that cannot decide is marked with
  its reason. A scenario takes what it leaves out from the
  other scenarios in the file.
  In split mode `height` is the frame's, as on every bpmn slide. Addon 2.18 puts
  the controls in a strip below the diagram, which gives way to it; from 2.19
  they sit in a data pill inside the diagram's tile.
  Transition: "Or skip the frontmatter and write the component yourself."
-->

- Pick a **scenario** or move the score
- Gateways decide by their FEEL conditions
- No token, so it fits a **column**

---
id: s-8e83d4b8
layout: bpmn
title: Or write the addon component yourself
eyebrow: 04 - Diagrams
accent: blue
side: left
ratio: "1.7/1"
height: 320px
---

<!--
  bpmn WITHOUT `diagram:`: the slide body goes into the frame, so any
  slidev-addon-diagram-js component works here with the props from the addon's
  docs (<BpmnPathSimulation>, <BpmnModeler>, <DmnSimulate>, <TeamTopologiesModeler>, ...),
  and ::caption:: becomes the caption (full mode) or the content column (split
  mode), like the mermaid layout. dmn does the same.
  REQUIRED: the component in the body (before ::caption::).
  OPTIONAL: ::caption::, side, ratio, height (the frame's in split mode), diagramAlt, title, eyebrow, accent.
  The diagram props (mode, engine, scenarios, ...) do nothing here: set them on the component.
  A viewer without a `height` fills the frame; a modeler or a path simulation keeps its default height, capped at the frame.
  In split mode the frame takes `height`: leave room in it for controls below the diagram (here 200px of 320px).
  LIMIT: one component, and only the component, above ::caption::.
  Transition: "The decisions inside it split the same way."
-->

<BpmnPathSimulation bpmnFilePath="/resources/04-diagrams/recruitment.zeebe.bpmn" scenariosFilePath="/resources/04-diagrams/recruitment.scenarios.json" :controls="['screeningScore', 'hire']" height="200px"></BpmnPathSimulation>

::caption::

- Any **addon component**, as in its docs
- No `diagram:`, so the body fills the frame
- `::caption::` becomes this column

---
id: s-594d540d
layout: dmn
title: And the decisions inside it
eyebrow: 04 - Diagrams
accent: blue
diagram: /resources/04-diagrams/hiring.dmn
height: 250px
mode: simulate
fontSize: 10px
fullscreenFontSize: 12px
---

<!--
  dmn archetype: renders a .dmn decision (slidev-addon-diagram-js), the sibling of the
  bpmn archetype. BPMN models the process, DMN models the decisions inside it.
  The mode prop mirrors bpmn: "table" (default) / "simulate" / "drd" / "modeler".
  "simulate" is DMN's answer to the bpmn token flow: pick inputs, hit Simulate,
  watch the firing rule light up. The Fullscreen button next to the form blows the
  table up to the full viewport (fullscreenFontSize sizes it for the back of the
  room). File lives in this chapter's resources/.
  No caption here: the simulate form and three rules need the whole frame.
  Say it instead: a DMN decision, live: feed the inputs in and watch which rule fires.
  Transition: "And all three fit into one window."
-->

---
id: s-915b5c32
layout: window
title: Process, rule and code in one window
eyebrow: 04 - Diagrams
accent: blue
tabs:
  - label: recruitment.bpmn
    caption: "**The process:** an offer goes out once the hiring rule says yes."
  - label: hiring.dmn
    caption: "**The rule:** the decision table behind the gateway."
  - label: SendOfferWorker.kt
    lang: kotlin
---

<!--
  window layout with diagrams from slidev-addon-diagram-js: every component in
  the body is a tab, in source order. Diagrams are centred and get an icon by
  notation (workflow for BPMN, table for DMN, users / map / sticky-note for
  Team Topologies, Wardley Maps, Event Storming); a fence keeps file-code.
  Static viewers (<Bpmn>, <DmnTable>, <DmnDrd>, <TeamTopologies>, ...) suit a
  tab best; interactive ones (token simulation, modelers) work too.
  OPTIONAL: tabs (one entry per tab: label, icon to override the default or
  false for none, caption shown while the tab is active, lang badge),
  ::lead::, ::caption:: (for every tab without a caption of its own; here the
  code tab).
  LIMIT: two to four tabs.
  Transition: "The same addon draws three more notations."
-->

<Bpmn bpmnFilePath="/resources/04-diagrams/recruitment.bpmn"></Bpmn>

<DmnTable dmnFilePath="/resources/04-diagrams/hiring.dmn" fontSize="10px"></DmnTable>

```kotlin {4-6}
@Component
class SendOfferWorker(private val offers: OfferService) {

  @JobWorker(type = "send-offer")
  fun sendOffer(@Variable applicationId: String) {
    offers.send(ApplicationId(applicationId))
  }
}
```

::caption::

*The code behind the task that sends the offer.*

---
id: s-86912c6f
layout: bpmn
title: Or the teams behind the process
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  Team Topologies: slidev-addon-diagram-js also renders the Miragon modeler
  notations. They have no archetype of their own: use `bpmn` without `diagram:`,
  which frames the addon component written in the body and puts ::caption:: below.
  <TeamTopologiesModeler> shows a preview in the slide and an "Edit" button that
  opens the full modeler fullscreen (palette, context pad, undo/redo). Edits live
  in the running presentation only, they are not written back to the file.
  <TeamTopologies> is the static sibling: a still image without the button.
  REQUIRED: none (omit teamTopologiesFilePath for a blank canvas).
  OPTIONAL: teamTopologiesFilePath (a .tt file in the chapter's resources/), width, height.
  LIMIT: one diagram per slide, one caption line.
  Transition: "From who builds it to what is worth building."
-->

<TeamTopologiesModeler teamTopologiesFilePath="/resources/04-diagrams/recruitment.tt"></TeamTopologiesModeler>

::caption::

A **Team Topologies** diagram: hit Edit and reshape the teams on stage.

---
id: s-caaa55c3
layout: bpmn
title: Or the strategy as a Wardley Map
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  Wardley Map: a .owm file in OWM text syntax, so the map is diffable like
  Mermaid. <WardleyMapModeler> previews it with the fullscreen "Edit" view;
  <WardleyMap> is the static sibling. Framed by `bpmn` without `diagram:`, like
  the Team Topologies slide.
  REQUIRED: none (omit wardleyMapFilePath for a blank map).
  OPTIONAL: wardleyMapFilePath (a .owm file in the chapter's resources/), width, height.
  LIMIT: one map per slide, one caption line.
  Transition: "And when the room models together: Event Storming."
-->

<WardleyMapModeler wardleyMapFilePath="/resources/04-diagrams/recruitment.owm"></WardleyMapModeler>

::caption::

A **Wardley Map** written as text: hit Edit and move a component as the debate shifts.

---
id: s-6980c116
layout: bpmn
title: Or an Event Storming board, live
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  Event Storming: a .storm board, again as the modeler: a preview in the slide
  and the fullscreen "Edit" view. <EventStorming> is the static sibling. The sticky colours are the notation's own semantics, not brand
  colours, exactly like the shapes of a BPMN model. Framed by `bpmn` without
  `diagram:`, like the Team Topologies slide.
  REQUIRED: none (omit eventStormingFilePath for a blank board).
  OPTIONAL: eventStormingFilePath, width, height.
  LIMIT: one board per slide, one caption line.
  Transition: "Slidev can also draw from text: Mermaid."
-->

<EventStormingModeler eventStormingFilePath="/resources/04-diagrams/recruitment.storm"></EventStormingModeler>

::caption::

An **Event Storming** board: hit Edit and keep modeling with the room.

---
id: s-1ebd026a
layout: mermaid
title: Or generate one from text with Mermaid
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  mermaid archetype: frames a native ```mermaid diagram in a branded white card,
  the sibling of the bpmn/dmn archetypes. The diagram is brand-styled globally by
  the theme's setup/mermaid.ts (Miragon palette, Geist, rounded boxes). Like an
  Excalidraw asset, the source can live in its own .mermaid file, imported here
  with the <<< snippet syntax.
  REQUIRED: the ```mermaid fence (or a <<< import) in the body -> the white card.
  OPTIONAL: title, eyebrow, accent; a ::caption:: named slot for the line below.
  Transition: "Beside cards, the frame can match their height."
-->

<<< @/chapter/04-diagrams/resources/recruitment-flow.mermaid

::caption::

Generated from **text** in a `.mermaid` file, framed on-brand by the layout.

---
id: s-c8c056c4
layout: mermaid
title: Or line it up with your cards
eyebrow: 04 - Diagrams
accent: blue
side: left
ratio: "2/1"
height: 20rem
align: stretch
---

<!--
  mermaid SPLIT mode with `align: stretch`: the framed diagram and the
  ::caption:: column share one height, so a CardGrid directly in the column
  starts and ends on the same line as the frame. `height` becomes the frame's
  minimum: taller cards grow the frame instead of overflowing it. Omit `align`
  (default `center`) and both columns are centred at their own height.
  excalidraw takes the same `align` prop in its split mode.
  REQUIRED: the ```mermaid fence in the body, `side`.
  OPTIONAL: align, ratio, height, title, eyebrow, accent.
  LIMIT: 3 short cards, stacked with direction="column".
  HOW TO USE: put the CardGrid directly in ::caption::, with no text around it.
  Transition: "Or write it inline, right on the slide."
-->

<<< @/chapter/04-diagrams/resources/recruitment-flow.mermaid

::caption::

<CardGrid direction="column" gap="compact">

<Card title="Screening" accent="blue">Every application is checked first.</Card>

<Card title="Interview" accent="blue-mid">A pass leads to a conversation.</Card>

<Card title="Decision" accent="blue">A hire ends in an offer.</Card>

</CardGrid>

---
id: s-464dfa81
layout: content
title: Or write it inline on the slide
eyebrow: 04 - Diagrams
accent: blue
---

<!--
  Same Mermaid, defined inline in the slide instead of a file: a sequence diagram
  of the same hiring flow. Use a file for reuse, inline for a one-off.
  A `%% @click` line (a Mermaid comment) reveals the messages and notes after it
  one click later, like v-click; hidden steps keep their space. Works in sequence
  diagrams, inline or imported with <<<. In the PDF every step is visible.
  Transition: "And when the picture should take you somewhere?"
-->

Inline on the slide: a sequence diagram that builds up by click.

```mermaid {scale: 0.68}
sequenceDiagram
  participant C as Candidate
  participant R as Recruiter
  participant H as Hiring Manager
  C->>R: Submit application
  R->>H: Forward shortlist
  %% @click
  H->>C: Invite to interview
  C->>H: Attend interview
  %% @click
  H-->>C: Send offer
```

---
id: s-3c6cab9d
layout: content
title: Or a map you can click through
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-map
transition: view-transition
---

<!--
  KEY POINT: <FlowMap> draws an overview from left to right whose boxes jump to
  their detail slides. Here: how people hear of us, how they reach us, the
  application from top to bottom, and how it ends. The map lives in one JSON
  file in the chapter's resources/: columns, nodes on a grid (col, row, rowSpan;
  a half row like 0.5 sits between two rows), groups (a dashed frame or a tinted
  one) and edges between nodes or whole groups. The component places the boxes
  and routes the arrows itself.
  Every box here has a `to` (a routeAlias) and jumps to a slide of its own.
  The goal node (`goal: true`) is the map's one green surface.
  REQUIRED: src (the .flowmap.json).  OPTIONAL: alt, focus, back, backLabel, zoom, maxHeight.
  HOW TO USE: give the overview a routeAlias and every map slide
  `transition: view-transition`: the map glides from one view to the next
  inside its frame while the rest of the slide fades.
  Transition: "Click any box and the map zooms onto it."
-->

<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" alt="Hiring map: talks, job boards and referrals lead to LinkedIn, the career page and email; from there an application runs through interview and offer to a hire or a rejection" style="max-width: 44rem; margin: 0.4rem auto 0"></FlowMap>

---
id: s-78c13f07
layout: content
title: Talks make us visible
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-talks
transition: view-transition
---

<!--
  A detail slide shows the same map file with `focus`: a node id, a group id or
  an `area` named in the file. What it names stays lit with the arrows touching
  it, the rest dims, and the view zooms onto it. The zoom has the same size on
  every detail slide of a map, so clicking from box to box keeps one scale and
  only slides sideways (`zoom="false"` keeps the whole map). `back` names the
  overview's routeAlias and adds the button that leads back; `backLabel` puts
  it in the deck's language.
  Transition: "Job boards reach the people already looking."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="talks" back="hiring-map" alt="The hiring map, zoomed onto talks"></FlowMap>
</template>

<Card title="Talks" accent="blue">

- Conferences and meetups show how we work
- Listeners look us up on LinkedIn

</Card>

</SplitView>

---
id: s-a0312400
layout: content
title: Job boards reach active seekers
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-job-boards
transition: view-transition
---

<!--
  Each box has a slide of its own, with its own routeAlias as the box's `to`.
  Transition: "Referrals arrive with trust."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="job-boards" back="hiring-map" alt="The hiring map, zoomed onto job boards"></FlowMap>
</template>

<Card title="Job boards" accent="blue">

- Listings and ads name the open roles
- They link to the career page

</Card>

</SplitView>

---
id: s-0bdc397f
layout: content
title: Referrals bring trust along
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-referrals
transition: view-transition
---

<!--
  The arrows touching the focused box stay lit, so its neighbours show where it leads.
  Transition: "Where do people reach us? First, LinkedIn."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="referrals" back="hiring-map" alt="The hiring map, zoomed onto referrals"></FlowMap>
</template>

<Card title="Referrals" accent="blue">

- The team recommends people it knows
- A referral writes to us directly

</Card>

</SplitView>

---
id: s-85ea3912
layout: content
title: LinkedIn keeps people close
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-linkedin
transition: view-transition
---

<!--
  A box inside a group lights the group's frame too, so the column stays readable.
  Transition: "The career page answers the first questions."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="linkedin" back="hiring-map" alt="The hiring map, zoomed onto LinkedIn"></FlowMap>
</template>

<Card title="LinkedIn" accent="blue">

- Posts show the team and its work
- A message is the easiest first contact

</Card>

</SplitView>

---
id: s-566a43a6
layout: content
title: The career page answers first
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-career-page
transition: view-transition
---

<!--
  Same scale as the slide before: the window only moves.
  Transition: "And email is the direct line."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="career-page" back="hiring-map" alt="The hiring map, zoomed onto career page"></FlowMap>
</template>

<Card title="Career page" accent="blue">

- Open roles, the team and how we hire
- Questions answered before anyone applies

</Card>

</SplitView>

---
id: s-07e0c9b4
layout: content
title: Email is the direct line
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-email
transition: view-transition
---

<!--
  An edge can start at a whole group: one arrow from every contact channel into the application.
  Transition: "Every channel ends in the same application."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="email" back="hiring-map" alt="The hiring map, zoomed onto email"></FlowMap>
</template>

<Card title="Email" accent="blue">

- For referrals and quick questions
- It reaches a person, not a form

</Card>

</SplitView>

---
id: s-d7779577
layout: content
title: The application opens it
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-application
transition: view-transition
---

<!--
  The stages sit in one column, one per row, so the process reads from top to bottom.
  Transition: "Next comes the interview."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="application" back="hiring-map" alt="The hiring map, zoomed onto application"></FlowMap>
</template>

<Card title="Application" accent="blue">

- Every channel ends in the same application
- We read every one

</Card>

</SplitView>

---
id: s-aa197cec
layout: content
title: The interview decides both ways
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-interview
transition: view-transition
---

<!--
  Click the next box down to walk the process.
  Transition: "And then the offer."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="interview" back="hiring-map" alt="The hiring map, zoomed onto interview"></FlowMap>
</template>

<Card title="Interview" accent="blue">

- Candidates meet the team
- Both sides decide whether it fits

</Card>

</SplitView>

---
id: s-00348103
layout: content
title: The offer closes the process
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-offer
transition: view-transition
---

<!--
  Two arrows leave the whole process group: to a hire and to a rejection.
  Transition: "Where it ends: a hire."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="offer" back="hiring-map" alt="The hiring map, zoomed onto offer"></FlowMap>
</template>

<Card title="Offer" accent="blue">

- Role, salary and start date in writing
- Accepted, it turns into a hire

</Card>

</SplitView>

---
id: s-459528b2
layout: content
title: A hire is the goal
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-hire
transition: view-transition
---

<!--
  The goal node (`goal: true`) is the map's one green surface.
  Transition: "Or a rejection."
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="hire" back="hiring-map" alt="The hiring map, zoomed onto hire"></FlowMap>
</template>

<Card title="Hire" accent="blue">

- The one green box on the map
- Only the full run ends here

</Card>

</SplitView>

---
id: s-23028e4e
layout: content
title: A rejection still gets an answer
eyebrow: 04 - Diagrams
accent: blue
routeAlias: hiring-rejection
transition: view-transition
---

<!--
  Build one detail slide per box like these and present by clicking through the map instead of paging.
  Transition: "Now: how do you write all this?"
-->

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="rejection" back="hiring-map" alt="The hiring map, zoomed onto rejection"></FlowMap>
</template>

<Card title="Rejection" accent="blue">

- It can come at any stage
- Every candidate hears back

</Card>

</SplitView>
