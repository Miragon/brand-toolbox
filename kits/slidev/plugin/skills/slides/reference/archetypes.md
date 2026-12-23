# Layout archetypes: full reference

The theme ships **17 layouts**, each with one clear purpose. Selected per slide via `layout:` in the frontmatter. The `.vue` file in `packages/toolkit/layouts/` is the truth for each prop signature; this is a summary. Every demo slide in `deck/chapter/*/*.md` carries a `REQUIRED` / `OPTIONAL` / `LIMIT` / `HOW TO USE` comment block; match it.

`accent` is `blue` (default) · `green` · `mixed` unless noted. It tints the **gradient accent bar and the bullet markers**, never the type: the text accent (eyebrow, bold word) is always the brand blue `#335DE5`, because green `#00E676` reaches 1.67:1 on a light ground and fails WCAG AA. So `accent: green` buys a green bar, not green words. The one text tone that is not brand blue is the `compare` right panel title when `accent` is `mixed` or `green`: it takes the success text role, the primary text colour in light mode and green in dark mode, while the green marker bar carries the colour (see that archetype).

---

## cover: animated title slide

`BrandMeshBackground` full-bleed (or another one, see `background`), white h1.

| Frontmatter | Description |
|---|---|
| `eyebrow` (str) | small uppercase kicker |
| `footer` (str) | footer text on the right |
| `background` | `mesh` (default): the animated brand mesh in blue and green / `process`: a BPMN process at work, for BPMN and process talks / `code`: source code being written, for programming talks / `commits`: a growing commit graph, for Git, CI and open-source talks. The last three are white line art on brand blue, tilted into space |
| **slot** | h1 title + optional `<p>` subtitle |

**Limit:** 1 statement, no bullets.

## hero: one big statement (static)

Key theses, motivation, transitions. The "active hero" poses a question the next slides answer.

| Frontmatter | Values |
|---|---|
| `eyebrow` (str) | uppercase kicker |
| `accent` | blue / green / mixed |
| `align` | left (default) / center |
| **slot** | h1 statement + optional `<p>` attribution; `**bold**` becomes the accent word (always brand blue, export-safe) |

**Limit:** 1 statement, no bullets.

## interactive: hand the room to the audience (static)

A plenum question ("Which CLIs do you use every day?") or a short exercise ("Model the process in 10 min"). Centred: a round blue icon badge, a blue uppercase kicker, the question or task as a large black heading, an optional subline and optional supporting content below, typically a row of `<Chip>`s with possible answers or required materials. The global chrome stays visible.

**Not a `hero`.** A hero poses a question the **following slides** answer; `interactive` hands the room over and the **audience** answers. The kicker carries the format and the timer, the icon names the activity.

| Frontmatter | Values |
|---|---|
| `icon` (str) | a **Lucide** Iconify class for the badge, written literally; default `i-lucide-message-square-text`. Lucide only, no second icon set (no `i-simple-icons-*` tool logos either) |
| `kicker` (str) | uppercase kicker, e.g. `Over to you · 1 min`, `Exercise · 10 min` |
| **default slot** | h1 question or task + optional `<p>` subline |
| **`::content::` slot** | optional content below the question. `<Chip>` tags, one per line, form a centred row that wraps; any other component (e.g. a small `CardGrid`) renders at full width |

Blue appears only in the badge and the kicker; the heading is CI black, so do not mark a `**bold**` word here.

```md
---
layout: interactive
icon: i-lucide-pencil-ruler
kicker: Exercise · 10 min
---

# Model the onboarding process as BPMN

Work in pairs, one start and one end event.

::content::

<Chip icon="i-lucide-users">Pairs</Chip>
<Chip icon="i-lucide-file">onboarding.bpmn</Chip>
```

**Limit:** one question or task, a one-line subline, up to eight short chips (two rows) or one compact component.

## person: introduce one to three speakers (static)

Head like `content` (bar, eyebrow, title with one `**bold**` word, the body as one sentence below it), then one card per speaker: round portrait with a gradient ring, name, role, a short bio and link chips. One speaker gets a wide card aligned with the title; two or three sit side by side with the portrait on top.

```yaml
layout: person
title: Meet your **trainers**
eyebrow: 01 - Welcome
speakers:
  - name: Jane Doe
    role: Solution Architecture Lead
    photo: /resources/01-intro/jane.jpg
    bio: Your guide for BPMN, process modelling and software architecture.
    links:
      - type: linkedin
        label: in/janedoe
        href: https://www.linkedin.com/in/janedoe
```

| Frontmatter | Values |
|---|---|
| `title` (str) | heading, one word in `**…**` turns blue |
| `eyebrow` (str) | uppercase kicker |
| `accent` | blue / green / mixed (the bar) |
| `speakers` | list of one to three: `name` (required), `role`, `photo`, `bio`, `links`, `qr` |
| `qr` | one speaker only: `true` draws a QR code for the first link with an `href`, or give the URL to encode. It sits as a column on the right of the card, on a light tile in both modes |
| `qrLabel` | the line under the QR code, default `Let's connect`; set it in the deck's language |
| `links` | list of `label` (required), `href`, `type` (linkedin / github / web / mail / social, picks the icon) or `icon` (an `i-lucide-*` class) |
| **slot** | one sentence under the title |

Keep the bio to two short sentences, the same length for every speaker on a slide. Photos: this chapter's `resources/` folder; `photo:` path is `/resources/<chapter>/<file>`. No `photo` → initials. The layout renders the name as the photo's alt text, so a person photo needs no extra prop.

Older slides with `name` / `role` / `photo` (and `name2` / `role2` / `photo2`) still render: with one person the slot becomes the bio in the card. New slides use `speakers`; `side` has no effect any more.

## section: chapter divider (static)

Large semi-transparent ghost index numeral + accent bar. Each chapter file begins with one. When the number says nothing (it already stands elsewhere, or a picture fits the chapter better), set `icon` and the ghost shows that Lucide icon instead.

| Frontmatter | Description |
|---|---|
| `index` (str) | chapter number, rendered as ghost numeral (e.g. `"01"`); also the number in the chapter footer |
| `icon` (str) | Lucide class (e.g. `i-lucide-lighthouse`), rendered as ghost icon **instead of** the numeral; the footer keeps `index` |
| `eyebrow` (str) | uppercase kicker (e.g. "Chapter 01") |
| `accent` | blue / green / mixed |
| **slot** | h1 chapter title + optional `<p>` subtitle |

## subsection: sub-chapter divider (static)

The little sibling of `section`: divides a chapter **internally** without opening a new chapter in the Agenda (which counts only `layout: section`). Visually subordinate: smaller title, fainter ghost numeral. Use for the second-level structure inside a long chapter.

| Frontmatter | Description |
|---|---|
| `index` (str) | number, rendered as ghost numeral (e.g. `"2.1"`) |
| `icon` (str) | Lucide class (e.g. `i-lucide-compass`), rendered as ghost icon **instead of** the numeral |
| `eyebrow` (str) | uppercase kicker (e.g. the parent chapter) |
| `accent` | blue / green / mixed |
| **slot** | h1 sub-chapter title + optional `<p>` subtitle |

The Agenda can render these dividers as a chapter's preview instead of every slide: `<Agenda preview="subsections">`.

## content: the workhorse (static)

Title + free body. Bullets get an automatic accent-square marker.

| Frontmatter | Values |
|---|---|
| `title` (str) | slide title (h2-level) |
| `eyebrow` (str) | uppercase kicker |
| `accent` | blue / green / mixed |
| **slot** | free markdown body |

**Limit:** max 5 bullets, max 1 nesting level. The layout owns the bullet marker, so don't override `<ul>`/`<li>`. Note: `.content-body :deep(p)` sets a body font-size, so a `<p>` inside a child component inherits it; use a `<div>` (as `Figure`'s caption does) when you need a different size.

## content-image: content with a side image (static)

Two columns: image one side, content the other.

| Frontmatter | Values |
|---|---|
| `title`, `eyebrow` (str) | free text |
| `accent` | blue / green / mixed |
| `image` (str) | served from the chapter's `resources/` (e.g. `/resources/02-content/team.jpg`) |
| `imageAlt` (str) | alt text. **Fill it in whenever the image carries content** (say what it shows, not "image"); leave the default `""` only for a purely decorative photo, so screen readers skip it |
| `side` | left (default) / right: which column carries the image |
| `ratio` (str) | image/content column ratio, same convention as the diagram layouts (default `"1/1.1"`). Always image/content, whatever the `side`: `"1/2"` gives the image a third of the width |
| `imageFrame` (bool) | `true` (default) frames the image as a photo: white background, rounded corners, shadow, cropped to fill. `false` shows it bare and uncropped (`object-fit: contain`) |
| **slot** | free markdown body |

**Limit:** max 4 bullets. Images: the chapter's `resources/` folder, referenced as `/resources/<chapter>/<file>`. Flip `side` so the visual doesn't always land on the same column.

Keep the frame for photos. Set `imageFrame: false` for a graphic with its own shape (a QR code, a logo, a diagram with a transparent background), where the white frame would read as a stray card, and pair it with a smaller `ratio` such as `"1/2"` so the graphic does not fill half the slide. Use these props instead of a slide-scoped `<style>` that targets the layout's internal classes.

## compare: two-panel before/after (static)

Both panels are white. Brand green `#00E676` is deliberately never a panel-title colour, since panel titles are text on white (1.67:1); the green/blue semantics ride on the marker bars instead.

The panel tones follow `accent`, so pick it deliberately (verified against `packages/toolkit/layouts/compare.vue`):

| `accent` | Left title / marker | Right title / marker |
|---|---|---|
| `blue` (**default**) | blue `#335DE5` / blue gradient | blue `#335DE5` / blue gradient |
| `mixed` | blue `#335DE5` / blue gradient | primary text `#1D1D1D` / green gradient |
| `green` | primary text `#1D1D1D` / green gradient | primary text `#1D1D1D` / green gradient |

Use **`accent: mixed`** when the slide really is problem-versus-solution: that is the only value that gives the two sides different tones. The default `blue` renders both sides identically, which is right for a neutral A/B comparison but carries no verdict.

| Frontmatter | Default |
|---|---|
| `title`, `eyebrow` | free text |
| `leftTitle` (str) | "Before" |
| `rightTitle` (str) | "After" |
| `accent` | blue / green / mixed (default blue; `mixed` for problem vs. solution) |
| `variant` | `panels` (default) / `groups` |
| **`::left::` slot** | left panel content |
| **`::right::` slot** | right panel content |
| **default slot** | optional lead paragraph |

**Limit:** max 4 bullets per panel.

**`variant: groups`: two equal-weight groups of cards.** When each side is a group of several cards rather than a list of bullets (e.g. throughput vs. stability metrics), set `variant: groups`. The white panel disappears, so the cards do not sit white on white; each column becomes a marker bar plus a group heading in the side's tone (same tones as the table above), and every `<Card>` inside the slot that sets neither `accent` nor `status` takes that tone on its title and icon. Put the cards in a `<CardGrid cols="1">`, at most 2 per group, and leave out the eyebrow if the slide runs tight. **Never use `status` to colour a group:** status marks a verdict, not membership. Demo: "Two groups, equal weight" in `deck/chapter/03-theme/03-theme.md`.

```md
---
layout: compare
variant: groups
accent: mixed
leftTitle: Throughput
rightTitle: Stability
---

::left::

<CardGrid cols="1">
<Card icon="i-lucide-rocket" title="Deployment frequency">How often a change reaches production.</Card>
<Card icon="i-lucide-timer" title="Lead time for changes">From commit to running in production.</Card>
</CardGrid>

::right::

<CardGrid cols="1">
<Card icon="i-lucide-shield-alert" title="Change failure rate">Share of deployments that need a fix.</Card>
<Card icon="i-lucide-life-buoy" title="Time to restore">From incident to service back to normal.</Card>
</CardGrid>
```

## goodbad: "which model is right, and why?" (static, interactive)

Two neutral panels `Model A` / `Model B`, then a one-click reveal of the verdict (Recommended / Avoid) plus a rule legend.

| Frontmatter | Default | Description |
|---|---|---|
| `title`, `eyebrow`, `prompt` (str) | free text | title, kicker, italic question |
| `leftIsGood` (bool) | false | true → A recommended, B avoid. **Vary across slides** so "good" isn't always the same side. |
| `accent` | blue | |
| **`::left::` slot** | none | Model A content |
| **`::right::` slot** | none | Model B content |
| **`::legend::` slot** | none | rule revealed with the verdicts |

## bpmn: BPMN diagram (static / token simulation / modeler / path), or any addon component

A `.bpmn` file rendered via `slidev-addon-diagram-js`. The diagram is the focal point. Without `diagram`, the layout frames the addon component written in the slide instead (see **Any addon component** below), which is also the home of Team Topologies, Wardley Maps and Event Storming.

**The model:** create and change it with the bpmn CLI, never by hand, then run `npm run verify:source` (rule `bpmn-lint`). See [BPMN and DMN models](../SKILL.md#bpmn-and-dmn-models-create-with-the-cli-check-with-verify) in the skill.

| Frontmatter | Values |
|---|---|
| `title`, `eyebrow` (str) | free text |
| `accent` | blue / green / mixed |
| `diagram` (str) | the `.bpmn` in the chapter's `resources/`, e.g. `/resources/05-diagrams/x.bpmn`. Omit it to frame the slide's own component. |
| `height` (str) | canvas height (default `"380px"`); in split mode also the frame's, so split slides with the same `height` line up whatever the mode |
| `mode` | `static` (still image) / `token` (playable token flow, **default**) / `modeler` (editable canvas) / `path` (what-if: the path the gateways take for given data, with controls for the data) |
| `engine` | `camunda7` / `zeebe`. `modeler` mode: mounts an engine-specific properties panel in the modeler that **Open** opens (2.18: the fullscreen **Edit** view) (omit for a panel-less modeler). `token` mode: the expression language of the data simulation (FEEL for `zeebe`, JUEL for `camunda7`), only together with `scenarios`. `path` mode: the same expression language, `zeebe` when omitted. |
| `scenarios` (str) | `path` mode: the data to start from, several scenarios get a dropdown. `token` mode, requires `engine`: a scenarios JSON in the chapter's `resources/`, e.g. `/resources/04-diagrams/x.scenarios.json`. Switches on the **data simulation**: play on the start event opens a dialog prefilled from a scenario, gateways evaluate their conditions instead of waiting for a click, hovering one shows why, and missing data stops the token red like an incident. |
| `variables` (obj) | `path` mode: the variables to start from, e.g. `{ screeningScore: 84 }` (a scenario overrides them) |
| `steps` (list) | `path` mode: variables applied one slide click after the other, e.g. `[{ screeningScore: 55 }, { hire: false }]`, for a fixed story that also exports to PDF |
| `controls` | `path` mode: `auto` (a control per variable the conditions read, **default**), `none`, or a list of variable names |
| `ranges` (obj) | `path` mode: fixed slider bounds per variable, e.g. `{ screeningScore: { max: 100 } }` (`min`, `max`, `step` each optional; a missing `step` divides the range into 100). Without it a slider spans up to twice the largest number the variable is compared with. |
| `scenario` (str) | `path` mode, with `scenarios`: the scenario to start from, by id. `none` starts on "No data": every control unset and the diagram unmarked, so the model can be explained first. The path grows with each value set, a gateway still waiting for a value ends it without turning red (2.19: with the warning marker naming the missing variable), and a scenario picked later fills the controls. Show a control for every variable the walk-through needs (`controls`), or the path stops at the gateway that reads a hidden one. Omit to start from the first scenario. |
| `tokenSimulation` (bool) | run the token simulation inside the modeler (`modeler` mode, default `false`) |
| `pathSimulation` (bool) | `modeler` mode: the path mode's controls and the marked path; in the modeler that **Open** opens, in its **Path** mode (2.18: the fullscreen **Edit** view), the controls come along and the path follows every edit, so a trainer can change a condition live and show its effect. Takes `scenarios`, `variables`, `controls`, `ranges` and `scenario` like `path` mode; with `engine` the properties panel edits the conditions. A variable an edit adds always gets a control. Default `false`. |
| `transactionBoundaries` (bool) | overlay Camunda 7 transaction boundaries in the modeler that **Open** opens (2.18: the fullscreen **Edit** view) (`modeler` mode, requires `engine: camunda7`, default `false`) |
| `side` | `left` / `right`, **split mode**: frame the diagram on that side, the slot becomes the content column opposite. Omit for full-width + caption below. |
| `ratio` (str) | diagram/content column ratio in split mode (default `"1/1"`) |
| **slot** | with `diagram`: full mode: optional caption below the diagram. **split mode**: the content column beside the diagram (bullets / `<StepList>` / `<Card>`, styled like a content slide). Without `diagram`: the addon component, framed. |
| **`::caption::` slot** | without `diagram` only: the caption (full mode) or the content column (split mode) |

**Split mode** (`side`) puts the framed diagram on one side and your points on the other, without the `content` + `SplitView` scaffolding. Vary `side` across slides so the diagram is not always on the same edge, and keep the content column short (~4 bullets) so it clears the bottom-left page chrome (verify flags collisions).

**Any addon component** (no `diagram`): the slide body goes into the frame and the `::caption::` slot becomes the caption (full mode) or the content column (split mode), like the `mermaid` layout. Write the component with the props from the addon's docs, so every addon component and prop works without the layout mirroring it: `<BpmnPathSimulation>`, `<BpmnModeler>`, `<TeamTopologiesModeler>`, `<WardleyMapExplore>`, `<EventStorming>`, … The frontmatter props that build the diagram (`mode`, `engine`, `scenarios`, …) do nothing then; `title`, `eyebrow`, `accent`, `side`, `ratio`, `height` and `diagramAlt` still apply. Put only the component above `::caption::`: anything else lands in the frame beside it. A viewer without a `height` (`<Bpmn>`, `<BpmnTokenSimulation>`, `<TeamTopologies>`, …) fills the frame; a modeler or a simulation with a default height of its own keeps it, capped at the frame. In split mode the frame takes the slide's `height`. On addon 2.18 a component with data controls (`<BpmnPathSimulation>`, `<BpmnModeler pathSimulation>`) puts them in a strip below its diagram: give it a `height` that leaves room for them, as the demo does. From 2.19 the controls sit inside the component's `height`. In split mode without `::caption::` the content column stays empty. Demo: the "Or write the addon component yourself" slide and the Team Topologies, Wardley Map and Event Storming slides in `deck/chapter/04-diagrams/`.

```md
---
layout: bpmn
title: Ask what if
side: left
---

<BpmnPathSimulation bpmnFilePath="/resources/04-diagrams/recruitment.zeebe.bpmn" scenariosFilePath="/resources/04-diagrams/recruitment.scenarios.json" height="200px"></BpmnPathSimulation>

::caption::

- Pick a **scenario** or move the score
```

**Data simulation** (`mode: token` + `engine` + `scenarios`) runs the process with data, via [bpmn-js-data-simulation](https://github.com/emaarco/bpmn-js-data-simulation) (bundled in the addon). The `.bpmn` must carry the engine's io mappings and gateway conditions (`zeebe:ioMapping` + FEEL, or `camunda:inputOutput` + JUEL). A multi-instance activity runs once per item of its collection (or `loopCardinality` times), parallel or sequential, and an activity with conditional outgoing flows takes every true one (Camunda 7 only: Zeebe refuses such a model, so the token stops there). The scenarios file holds named start variables and mocked task results keyed by element id (`{ "scenarios": [{ "id", "name", "description", "variables", "taskResults" }] }`, format in the upstream [scenarios doc](https://github.com/emaarco/bpmn-js-data-simulation/blob/main/docs/scenarios.md)). Demo: the "Let the data pick the path" slide in `deck/chapter/04-diagrams/` with `recruitment.zeebe.bpmn` + `recruitment.scenarios.json`.

**Path simulation** (`mode: path`) asks what if without a token: the exclusive and inclusive gateways evaluate their conditions at once for the given data, the path is drawn in blue and everything off it fades. The controls (a scenario choice, a slider per number, a switch per boolean) and a gateway that cannot decide (it is marked, with its reason) depend on the addon release:

- **2.19 and later:** the controls sit in a data pill inside the diagram's tile, so `height` holds diagram and controls; the pill opens a drawer for more inputs. **Open** opens a workspace window in its **Path** mode, where the path follows every edit. A gateway that cannot decide gets a warning marker whose tooltip gives the reason.
- **2.18:** the controls sit in a strip below the diagram, and a gateway that cannot decide turns red with its reason under it. In split mode the frame still takes `height` and the diagram gives way to the strip.

Needs no simulation palette or start dialog, so unlike the data simulation it works in **split mode**. Demo: the "Ask what if, without a token" slide in `deck/chapter/04-diagrams/`.

**Dependency:** `slidev-addon-diagram-js` (>= 2.2.0 for the data simulation, >= 2.11.0 for `mode: path`, >= 2.12.0 for `ranges` and for multi-instance activities and conditional flows on activities in the data simulation, >= 2.14.1 for `scenario`, >= 2.15.0 for `pathSimulation`, >= 2.18.0 for a component in the frame without a card of its own, >= 2.19.0 for the data pill and the Open button with its workspace window) must be in `package.json` (pre-installed) **and** in deck/slides.md's top-level `addons:` block. Files go in the chapter's `resources/` folder.

## dmn: DMN decision (table / live simulation / DRD / modeler), or any addon component

A `.dmn` file rendered via `slidev-addon-diagram-js`. The sibling of `bpmn`: BPMN models the process, DMN the decisions inside it. Like `bpmn`, the `mode` prop dynamically controls which addon component is rendered. The decision is the focal point. Without `diagram`, it frames the addon component written in the slide (`<DmnSimulate>`, `<DmnModeler>`, …) with `::caption::` as caption or content column, exactly like `bpmn`'s **Any addon component**.

**The model:** run `npm run verify:source` after every change (rule `dmn-lint`). See [BPMN and DMN models](../SKILL.md#bpmn-and-dmn-models-create-with-the-cli-check-with-verify) in the skill.

| Frontmatter | Values |
|---|---|
| `title`, `eyebrow` (str) | free text |
| `accent` | blue / green / mixed |
| `diagram` (str) | the `.dmn` in the chapter's `resources/`, e.g. `/resources/04-diagrams/x.dmn`. Omit it to frame the slide's own component. |
| `height` (str) | table/canvas height (default `"360px"`); without `diagram` the frame's height in split mode |
| `mode` | `table` (static decision table, **default**) / `simulate` (live inputs: pick them, the decision is evaluated and the firing rule highlighted, DMN's answer to bpmn's `token` simulation. From addon 2.19 the inputs sit in a value row under the table header and **Open** opens the table in a workspace window; 2.18 shows a form with a Simulate and a Fullscreen button) / `drd` (static requirement diagram, bpmn's `static` equivalent) / `modeler` (editable canvas) |
| `decisionId` (str) | which decision to show when the file holds several (optional; `table` / `simulate` modes) |
| `fontSize` (str) | table/diagram font size (default `"15px"`; `table` / `simulate` / `drd` modes) |
| `fullscreenFontSize` (str) | table font size when the simulation is blown up to the full viewport (default `"18px"`; `simulate` mode). Addon 2.18 only: 2.19 opens a workspace window instead and ignores it. |
| `showAnnotations` (bool) | show the trailing annotations column (default `false`; `table` / `simulate` modes) |
| `showDrdButton` (bool) | show the built-in "View DRD" button (default `false`; `table` / `simulate` modes) |
| `engine` | `camunda`, mounts the Camunda properties panel in the modeler (`modeler` mode only; omit for a panel-less modeler) |
| `side` | `left` / `right`, **split mode**: frame the decision on that side, the slot becomes the content column opposite. Omit for full-width + caption below. |
| `ratio` (str) | decision/content column ratio in split mode (default `"1/1"`) |
| **slot** | with `diagram`: full mode: optional caption below the decision. **split mode**: the content column beside the decision (bullets / `<StepList>` / `<Card>`, styled like a content slide). Without `diagram`: the addon component, framed. |
| **`::caption::` slot** | without `diagram` only: the caption (full mode) or the content column (split mode) |

**Split mode** works exactly like `bpmn`'s (`side` + `ratio`); keep the content column short so it clears the bottom-left page chrome.

**Dependency:** `slidev-addon-diagram-js` (the same addon as `bpmn`) must be in `package.json` (pre-installed) **and** in deck/slides.md's top-level `addons:` block. Files go in the chapter's `resources/` folder.

## mermaid: Mermaid diagram framed on-brand (static)

The sibling of `bpmn` / `dmn`, but for a text-generated Mermaid diagram: header above, the diagram framed in a branded white card, optional caption below. Unlike bpmn/dmn (which take a `diagram:` file path), the diagram comes from a ` ```mermaid ` fence (or a `<<< @/…/x.mermaid` import) in the **default slot**. The diagram is the focal point.

| Frontmatter | Values |
|---|---|
| `title`, `eyebrow` (str) | free text |
| `accent` | blue / green / mixed |
| `side` | `left` / `right`, **split mode**: frame the diagram on that side; the `::caption::` slot becomes the content column opposite. Omit for full-width + caption below. |
| `ratio` (str) | diagram/content column ratio in split mode (default `"1/1"`) |
| `height` (str) | height of the framed diagram card in split mode (default `"22rem"`; ignored in full mode) |
| `align` | `center` (default) / `stretch`, split mode only. `stretch` gives the frame and the content column one shared height: `height` becomes the frame's minimum (taller content grows the frame), and a `<CardGrid>` placed directly in the column fills it edge to edge. Text-only columns stay vertically centred. |
| **default slot** | the ` ```mermaid ` fence (or a `<<<` import), framed in the white card |
| **`::caption::` slot** | full mode: optional caption below the diagram. **split mode**: the content column beside the diagram. |

In full mode there is no file-path/height prop: the Mermaid SVG sizes itself and is centered in the card; shrink a tall diagram with the fence's scale option (` ```mermaid {scale: 0.8} `), never by editing the theme. In **split mode** the diagram still comes from the default slot, while the `::caption::` slot moves beside it as the content column (bounded by `height`). The diagram is brand-styled globally by `packages/toolkit/setup/mermaid.ts` (Miragon palette mirrored from `tokens.json`, Geist, rounded box corners), so no per-slide styling. Use this layout when the diagram should be the framed focal point; a Mermaid fence still renders inline in a plain `content` layout when it sits alongside bullets. A sequence diagram can build up click by click with `%% @click` lines in its source (see "Diagrams" in [`SKILL.md`](../SKILL.md)).

## excalidraw: Excalidraw diagram framed on-brand (static)

The sibling of `bpmn` / `dmn` / `mermaid`, but for a hand-drawn `.excalidraw.svg`: header above, the diagram framed in a branded white card, optional caption below. Like bpmn/dmn it takes a file path in frontmatter (named `diagram`, **not** `src`, because `src` is Slidev's reserved slide-import key); the default slot holds the caption.

| Frontmatter | Values |
|---|---|
| `title`, `eyebrow` (str) | free text |
| `accent` | blue / green / mixed |
| `diagram` (str) | the `.excalidraw.svg` in the chapter's `resources/`, e.g. `resources/04-diagrams/x.excalidraw.svg` |
| `alt` (str) | alt text for the diagram image. **A diagram always carries content, so always write one** (what it shows, not "diagram"); an empty `alt=""` is reserved for purely decorative visuals |
| `side` | `left` / `right`, **split mode**: frame the diagram on that side, the slot becomes the content column opposite. Omit for full-width + caption below. |
| `ratio` (str) | diagram/content column ratio in split mode (default `"1/1"`) |
| `height` (str) | height of the framed diagram card in split mode (default `"22rem"`; ignored in full mode) |
| `align` | `center` (default) / `stretch`, split mode only. `stretch` gives the frame and the content column one shared height: `height` becomes the frame's minimum (taller content grows the frame), and a `<CardGrid>` placed directly in the column fills it edge to edge. Text-only columns stay vertically centred. |
| **slot** | full mode: optional caption below the diagram. **split mode**: the content column beside the diagram (bullets / `<StepList>` / `<Card>`, styled like a content slide). |

Internally it frames the diagram with the `DiagramFrame` component (see `reference/components.md`). Use full mode when an Excalidraw diagram should be the framed focal point of a whole slide, and **split mode** (`side`) when it should sit beside its explanation without hand-building a `content` + `SplitView` layout. To frame one *part* of a slide manually reach for `DiagramFrame` directly. A transparent `.excalidraw.svg` via `<Figure src>` still sits directly on the grey `content` layout when it needs no frame.

## window: one framed window with tabs (static, interactive)

> Toolkit 2.0 renamed this layout from `code` and replaced `files:`, `icons:`, `tabIcon:` and `lang:` with one `tabs:` list. A deck still on toolkit 1.x keeps `layout: code` with the old keys; the `window-tabs` rule of the validator names every leftover.

The slide for code or diagrams that carry the message: header above, optional lead text, one white window with a tab bar, optional caption below. Every code fence and every other component in the **default slot** is one tab, in source order. One tab is a plain window with its label in the header; several become **tabs**, one active at a time. The active tab advances **either by clicking a tab OR by advancing the slide**, and both drive the same Slidev click counter. The layout registers the click steps itself, so you do **not** add a `clicks:` frontmatter; the last tab is the slide's final click.

| Frontmatter | Values |
|---|---|
| `title`, `eyebrow` (str) | free text |
| `accent` | blue (default) / green / mixed |
| `tabs` (array) | one entry per tab in source order, each an object; everything that belongs to one tab sits in its entry |
| `tabs[].label` (str, required) | the tab's name in the header, e.g. a file name (`SendOfferWorker.kt`) or a view (`Happy path`). Without an entry the tabs are numbered |
| `tabs[].icon` (str / `false`) | Lucide class before the label, or `false` for none. Default by tab kind: `file-code` for a fence, `workflow` for BPMN, `table` for DMN, `users` for Team Topologies, `map` for a Wardley Map, `sticky-note` for Event Storming, `file-image` for any other visual (`<Figure>`, mermaid) |
| `tabs[].caption` (str) | line below the window while this tab is active; inline `**bold**`, `*italic*`, `` `code` `` and links. Quote it in YAML when it starts with `*` or contains `: ` |
| `tabs[].lang` (str) | language badge on the right of the header while this tab is active, e.g. `kotlin`. Highlighting itself follows each fence's language tag |
| **default slot** | the tabs: code fences (or `<<<` imports), a `<Figure src="….excalidraw.svg">`, a ` ```mermaid ` fence, or a `slidev-addon-diagram-js` diagram (`<Bpmn>`, `<DmnTable>`, `<TeamTopologies>`, `<WardleyMap>`, `<EventStorming>`, and their interactive siblings). Anything but a code fence is centred in the window. So a diagram can sit next to the code it explains, or a slide can tab through several diagrams (one idea over a few sibling pictures, each legible at full width). An addon diagram without a `height` fills the window; one with a fixed height of its own (`<DmnSimulate>`, 340px table under its form) keeps it, so set a smaller `height` there (e.g. `height="180px"`) when it overflows. A visual taller than the window is clipped at the bottom |
| **`::lead::` slot** | optional text above the window, for the whole slide |
| **`::caption::` slot** | optional caption below the window for **every tab without a `caption` of its own**, written in `*italics*` like the diagram layouts |

**Which caption shows:** the active tab's `caption` if it has one, otherwise `::caption::`, never both. All captions share one area that keeps the height of the tallest, so nothing jumps when the tab changes; the window itself also keeps its size on every tab. In the PDF export every tab is its own page with its own caption.

Label and caption live in `tabs` only: no Slidev fence title (` ```kotlin [Main.kt] `) and no `<Figure caption>` inside a tab, so each tab has exactly one label and one caption. Highlighting is native Shiki: mark lines on each fence (` ```kotlin {2,10-11} `), statically or per click. The text never sits inside the window: what the audience should take away goes into `::lead::`, a remark on one tab into its `caption`, a remark on all of them into `::caption::`.

Use `window` when code or a set of diagrams is the focal point. For a snippet that only supports the text of a `content` slide, a `<CodeBlock>` or a bare fence is enough.

````md
---
layout: window
title: One annotation covers both writes
tabs:
  - label: RegisterMembershipService.kt
    lang: kotlin
  - label: MembershipProcessAdapter.kt
    lang: kotlin
    caption: "The adapter joins the transaction the service **opened**."
---

```kotlin {2}
@Service
@Transactional
class RegisterMembershipService
```

```kotlin {3}
@Component
class MembershipProcessAdapter {
  fun submitRegistration(id: MembershipId) {}
}
```

::lead::

The database write and the process start commit together.

::caption::

*One transaction, opened by the service.*
````

Tabbing through addon diagrams, one caption each:

````md
---
layout: window
title: Which paths to test
tabs:
  - label: Happy path
    caption: "**Happy path:** the main run, at least one test"
  - label: Negative paths
    caption: "**Negative paths:** rejections, aborts, errors"
---

<Bpmn bpmnFilePath="/resources/05-testing/happy-path.bpmn"></Bpmn>

<Bpmn bpmnFilePath="/resources/05-testing/negative-paths.bpmn"></Bpmn>
````

**Limit:** two to four tabs (short labels, they share one header row), each fence within the 18-line code limit. One sentence in the lead, one line per caption.

## showcase: interactive feature explorer (static, interactive)

A numbered pill bar of tabs; one active at a time, cross-fading a detail panel. Tabs and panel are frontmatter-driven; the only slot is an optional `::caption::` below them. The active tab advances **either by clicking a tab OR by advancing the slide** (arrow keys / space / v-click), and both drive the same Slidev click counter, so mouse and keyboard stay in sync. The layout registers `items.length - 1` click steps itself, so you do **not** add a `clicks:` frontmatter; walking to the last tab is the slide's final click before Slidev moves on.

| Frontmatter | Values |
|---|---|
| `title`, `eyebrow` (str) | free text |
| `accent` | blue / green / mixed (default mixed) |
| `items` (array) | YAML array of `{ label, body?, icon?, image?, imageAlt? }`; `body` and `image` are independent, an item takes either one or both |
| `gap` (str) | CSS length between the tabs and the detail panel; default `1rem` |
| `cards` | top (default) / left: where the tab bar sits relative to the detail panel |
| **`::caption::` slot** | optional caption below the detail panel, written in `*italics*` like the `window` and diagram layouts; one line, it belongs to the whole slide, not to a single tab |

`body` is either a **string** (renders as one paragraph) or a **YAML list of strings** (renders as a plain bullet list with the standard accent-square markers, same as the `content` layout). Use the list form only for genuinely enumerable detail; keep it to three to four short items. Inline Markdown works in either form: `` `code` ``, `**bold**`, and `*italic*` are rendered (angle brackets are escaped, so `` `<v-clicks>` `` shows as a literal code chip). Wrap any HTML-like term in backticks rather than writing it raw.

A **newline in a string `body`** starts a new line. Together with `**bold**` this gives a statement with its explanation underneath, without a second field: write the body double-quoted with `\n` (`"**Statement**\nExplanation"`). Inline Markdown keeps working on every line. Keep it to one break; a plain multi-line YAML scalar folds into spaces and renders as one paragraph, as before.

`image` (optional, per item) is a served path (`/resources/<chapter>/<file>`, resolved against `BASE_URL`) to a screenshot or diagram that belongs to that item. It goes with either form of `body`, text or list. With the default `cards: top` it sits to the right of the `body`, directly on the white panel and equally far from its top, right and bottom edge, keeps its aspect ratio, and takes its height from the panel (at most half the panel width), so it never grows the panel. Without a `body` the image has the whole panel to itself. `imageAlt` is its alt text: describe what a content-carrying image shows; it defaults to `""` (decorative). The image has no caption of its own, no zoom and no lightbox, and the tab bar takes no images.

**`cards: left`** turns the slide round: the tabs stack in a rail on the left, as wide as the longest label (between 9rem and 30% of the width) and as tall as the detail panel, the tabs sharing its height evenly. An item's `image` sits directly below its `body` at the full panel width, and the two are centred vertically in the panel as one group (a tall image shrinks to fit). Use it when the images carry the slide (a screenshot, a BPMN or Excalidraw diagram) and would be too small in the flat panel under the tab bar; stay with `cards: top` for text-only items.

`icon` (optional, per item) is a **Lucide Iconify UnoCSS class** (`i-lucide-*`). Lucide is the one sanctioned icon set (outline, 24px grid) and ships with the toolkit as `@iconify-json/lucide`; never mix in a second family such as Carbon or Phosphor, even though other collections happen to resolve. When set it **replaces** that tab's numbered `01/02/03` index, sits before the label (above it in the `cards: left` rail), and takes the accent colour like the index (the text colour on the filled active tab). Tabs without `icon` keep the number, so use all-or-none per slide. Write the class **literally** (e.g. `icon: i-lucide-cpu`) so UnoCSS generates it; no emoji.

```yaml
items:
  - label: Ticket schreiben
    icon: i-lucide-file-text
    body:
      - Anforderungen entstehen in Jira
      - KI analysiert Tickets, Doku und Code
      - Daraus entstehen Akzeptanzkriterien
  - label: Operations
    icon: i-lucide-settings
    body: Ein Satz genuegt hier auch weiterhin.
  - label: The engine says
    icon: i-lucide-workflow
    body: "**Instance with incident**\nIt is stuck on its very first task"
    image: /resources/00-example-process/operate-incident.png
    imageAlt: The process in Camunda Operate with an incident on its first task
  - label: Who does what
    icon: i-lucide-list-checks
    body:
      - "**The engine:** retries three times, then raises an incident"
      - "**You:** fix the cause, then press retry"
    image: /resources/00-example-process/operate-retry.png
    imageAlt: The retry button next to the incident in Camunda Operate
```

**Limit:** 3–4 tabs. Keep `label` to one to three words (a longer one is cut off with an ellipsis); `body` is a single sentence or a short bullet list (3–4 items), with at most one line break in a string `body`. One `image` per item. Beside it (or, with `cards: left`, above it) keep a string `body` to a statement plus one short sentence, and a list to four items of at most two lines each, or three when the slide has a `::caption::`, which takes height from the panel. With `cards: left` a long label widens the rail, so keep them to one to three words.

## closing: animated closing slide

Mirror of `cover`. `BrandMeshBackground` full-bleed (or another one, see `background`), white h1.

| Frontmatter | Description |
|---|---|
| `eyebrow` (str) | small uppercase kicker |
| `contact` (str) | contact line on the right |
| `footer` (str) | footer text on the left (alternative to `contact`) |
| `background` | `mesh` (default) / `process` / `code` / `commits`, as on `cover`; use the same one on both |
| **slot** | h1 CTA + optional `<p>` |

**Limit:** 1 CTA.