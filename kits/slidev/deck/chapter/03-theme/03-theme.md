---
id: s-2851e9d0
layout: section
index: "03"
eyebrow: Chapter 03
accent: blue
---

# **The Miragon theme**

The brand layer: fixed tokens, fifteen layouts, ten components.

---
id: s-89f98aa2
layout: content
title: The brand is fixed, on purpose
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  Why the theme is locked, and the brand moments. Transition: "Pick a layout per slide."
-->

<v-clicks>

- Primary blue **#335DE5**, green used sparingly, Geist typography
- Headings are black; blue is for kickers and accents only
- Cards are always white, accent on the title text only
- `accent: blue | green | mixed` tints the bar and the bold word
- `cover` and `closing` run the animated brand Mesh; the rest stay calm

</v-clicks>

---
id: s-990db564
layout: content
title: Seventeen layouts for seventeen jobs
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  The archetypes, grouped. Each is a `layout:` value. The Agenda slide is the one
  exception: it uses the built-in `default` layout so the component runs full-bleed.
  Transition: "Components fill them."
-->

<v-clicks>

- **Open and close:** `cover`, `hero`, `person`, `closing`
- **Dividers:** `section`, `subsection`
- **Content:** `content`, `content-image`, `window`, `showcase`, `interactive`
- **Decisions:** `compare`, `goodbad`
- **Diagrams:** `bpmn`, `dmn`, `mermaid`, `excalidraw`

</v-clicks>

---
id: s-474aa93d
layout: content
title: Fourteen components keep markdown clean
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  Explain the components precisely; no raw HTML/CSS/hex in slides.
  Transition: "Here they are in action."
-->

<v-clicks>

- **Card / CardGrid / MediaCard**: white cards in a row, and cards with a picture of their own
- **StepList / Step**: a labelled, ordered sequence
- **Figure / DiagramFrame**: a captioned visual, and the white card around it
- **SplitView / CodeBlock / Chip**: a visual beside its text, a labelled code window, an answer pill
- **QuizTime**: a live-quiz slide with a card stack and a start link
- **Agenda / FlowMap / BrandMeshBackground**: the chapter stepper, a map you click through, the brand shader

</v-clicks>

---
id: s-4e0c2290
layout: content
title: Components in action
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  CardGrid + Card: no raw <div>, no hex. Accent walks blue → teal → green.
  OPTIONAL: `icon` sets an Iconify UnoCSS class (i-lucide-*) above the
  title; it takes the card's accent colour. Omit it for a plain text card.
  Pass the full class literally so UnoCSS generates it at build time.
  A card body can be a lead line followed by a short bullet list: wrap the
  whole body in blank lines and the theme sizes both to the card text with a
  small blue marker. Keep it to a lead + 2 bullets so the grid stays on-canvas.
  Transition: "Why bother with a system at all?"
-->

<CardGrid cols="3">

<Card title="Card / CardGrid" accent="blue" icon="i-lucide-grid-3x3">

A row of white cards, written as components.

- Accent on the title only
- Body takes inline `code`

</Card>

<Card title="StepList / Figure" accent="teal" icon="i-lucide-list">

Ordered steps and captioned visuals.

- Numbered, theme-styled sequence
- Images with a title and caption

</Card>

<Card title="SplitView" accent="green" icon="i-lucide-columns-2">

A diagram beside its explanation.

- One tag, two columns
- Set `ratio` for a wider visual

</Card>

</CardGrid>

---
id: s-b8eb68a1
layout: content
title: A card can carry a verdict
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  Card `status`: for a slide that delivers a verdict, never for variety.
  OPTIONAL: `status` is `success`, `warning` or `danger`. It colours the
  title and the icon with the status token and wins over `accent`. The card
  itself stays white.
  LIMIT: colour never carries the state alone. Name it with a word in the
  body or with an icon that says the same thing.
  HOW TO USE: leave `status` off for every ordinary card; blue is the default.
  Transition: "A card can carry media too."
-->

<CardGrid cols="3">

<Card title="Components" status="success" icon="i-lucide-circle-check">Recommended. The theme carries every brand rule for you.</Card>

<Card title="Spacing nudge" status="warning" icon="i-lucide-triangle-alert">Works with a caveat. Spacing only, and on the 8-point scale.</Card>

<Card title="Raw HTML and hex" status="danger" icon="i-lucide-circle-x">Avoid. The slide drifts off brand and verify fails it.</Card>

</CardGrid>

---
id: s-1bd605ec
layout: content
title: A card can carry media
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  MediaCard: a Card with a picture of its own, here as further reading.
  REQUIRED: `title`.
  OPTIONAL: `image` (a screenshot, a cover or a photo in the chapter's
  resources/) with `image-alt` and `image-fit` (`contain` shows it whole,
  `crop` keeps the top of a page), `stage="accent"` (a soft blue-to-green
  wash behind a picture without a background), `tag` + `tag-icon` (the small
  chip above the title), `subtitle` (author and year, team, role; only what the title
  and the link do not already say), `href` (a link at the bottom, shortened
  with `link-label`), `footnote` (e.g. an ISBN), `accent` like any Card. The
  slot is the body: one or two sentences.
  LIMIT: two to four cards in a CardGrid with `cols` set to the count; a
  single card lies sideways (next slide).
  HOW TO USE: further reading goes at the end of the chapter it deepens; say
  why it is worth the time, and keep the shown link short enough to type from
  the projector.
  Transition: "And one card on its own fills the slide."
-->

<CardGrid cols="2">

<MediaCard title="Why Slidev" image="/resources/03-theme/why-slidev.jpg" image-fit="crop" tag="Article" tag-icon="i-lucide-file-text" href="https://sli.dev/guide/why" accent="blue">The case for slides as Markdown, and what the web gives a deck for free.</MediaCard>

<MediaCard title="Mermaid flowcharts" image="/resources/03-theme/mermaid-flowchart.jpg" image-fit="crop" tag="Docs" tag-icon="i-lucide-library-big" href="https://mermaid.js.org/syntax/flowchart.html" link-label="mermaid.js.org" accent="blue-mid">Every node shape and arrow a text-generated flow can draw.</MediaCard>

</CardGrid>

---
id: s-075734dd
layout: content
title: Media can fill the slide
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  A single MediaCard: alone in the slide body it lies sideways, the picture on
  the left, and takes the body's full height, so the picture is the focal point.
  HOW TO USE: write the card on its own, without a CardGrid. A lead sentence
  above it is fine, but then the card keeps its own height.
  Transition: "And a cover without a background of its own gets an accent."
-->

<MediaCard title="Lucide icons" image="/resources/03-theme/lucide-icons.jpg" image-fit="crop" tag="Docs" tag-icon="i-lucide-library-big" href="https://lucide.dev/icons/">The deck's one icon set: search a glyph, then use its name as the icon class.</MediaCard>

---
id: s-3da8998b
layout: content
title: An accent behind a cover
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  MediaCard `stage`: the same book twice, once on the default stage (the
  slide's ground), once with `stage="accent"`, a soft wash from brand blue to
  green behind the picture.
  HOW TO USE: set `stage="accent"` for a picture without a background of its
  own (a cover, a cut-out product shot); a page screenshot covers the wash, so
  leave it off there. Keep a row consistent: all `accent` or none.
  Transition: "The cover itself can match the topic of the talk."
-->

<CardGrid cols="2">

<MediaCard title="Building Micro-Frontends" image="/resources/03-theme/building-micro-frontends.png" tag="Book" tag-icon="i-lucide-book" subtitle="Luca Mezzalira · O'Reilly, 2025" accent="blue">

The default stage: the picture sits on the slide's ground.

</MediaCard>

<MediaCard title="Building Micro-Frontends" image="/resources/03-theme/building-micro-frontends.png" stage="accent" tag="Book" tag-icon="i-lucide-book" subtitle="Luca Mezzalira · O'Reilly, 2025" accent="blue-mid">

With `stage="accent"`: a soft wash from blue to green behind the cover.

</MediaCard>

</CardGrid>

---
id: s-abf588de
layout: cover
eyebrow: 03 - The Miragon theme
background: process
---

<!--
  A cover background that fits the talk: a BPMN process at work, white line art on brand blue.
  HOW TO USE: set `background: process` on `cover`, and the same on `closing`.
  Transition: "For a programming talk, the code writes itself."
-->

# A cover for **process** talks

`background: process`

---
id: s-32a191dd
layout: cover
eyebrow: 03 - The Miragon theme
background: code
---

<!--
  The `code` background: source code being written, for programming talks.
  HOW TO USE: set `background: code` on `cover`, and the same on `closing`.
  Transition: "And for Git, CI and open source, a growing commit graph."
-->

# A cover for **programming** talks

`background: code`

---
id: s-5704e79e
layout: cover
eyebrow: 03 - The Miragon theme
background: commits
---

<!--
  The `commits` background: a growing commit graph, for Git, CI and open-source talks. The default stays `mesh`.
  HOW TO USE: set `background: commits` on `cover`, and the same on `closing`.
  Transition: "And when the content is a table?"
-->

# A cover for **open-source** talks

`background: commits`

---
id: s-89805ad0
layout: content
title: Tabular data, on-brand
eyebrow: 03 - The Miragon theme
accent: blue
---

<!--
  Native Markdown tables get the white-card frame automatically: no component,
  no raw HTML, no hex. Header is black with a restrained blue rule; the numeric
  column is right-aligned with a trailing `:` in the divider row.
  Transition: "Why bother with a system at all?"
-->

A plain Markdown table renders in brand CI. No component needed.

| Element | Limit | If exceeded |
|---|---:|---|
| Bullets | 5 | Split with `---` |
| Cards per grid | 3 | Drop one or reword |
| Lines of code | 18 | Trim or reveal with `v-clicks` |
| Nested list levels | 1 | Flatten the list |

---
id: s-a7e444f7
layout: compare
title: Why a system
eyebrow: 03 - The Miragon theme
leftTitle: Hand-built
rightTitle: With the theme
accent: blue
---

<!--
  compare: two panels. Transition: "The same layout also holds two groups of cards."
-->

Same content, two ways to get there.

::left::

- Re-pick colours and spacing every time
- Brand drifts from slide to slide
- A design review before every talk

::right::

- Choose an archetype, fill the slots
- Colours and layout are fixed
- Ship the same day, on-brand

::legend::

A system trades a little freedom for a lot of consistency.

---
id: s-4184f12f
layout: compare
variant: groups
title: Two groups, equal weight
leftTitle: Throughput
rightTitle: Stability
accent: mixed
---

<!--
  compare, variant: groups: two equal-weight groups of cards instead of two bullet panels.
  REQUIRED: variant: groups, leftTitle, rightTitle, a <CardGrid cols="1"> of <Card>s in ::left:: and ::right::
  OPTIONAL: title, eyebrow, accent (mixed = blue left, green right; blue / green = one tone for both)
  LIMIT: 2 cards per group, short bodies
  HOW TO USE: leave accent and status off the cards; they take the tone of their group.
  Never use status="success" to colour a group: status is a verdict, not a group colour.
  Transition: "Diagrams get the same treatment."
-->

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
