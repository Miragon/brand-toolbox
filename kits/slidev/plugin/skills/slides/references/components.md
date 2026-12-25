# Components: full reference

Reusable building blocks in `packages/toolkit/components/` (auto-imported into every deck). Diagrams are not components: they are `.excalidraw.svg` files embedded via `<Figure src>` (see the `excalidraw` skill). Write all components on a single line in markdown with explicit closing tags, **except when the body contains inline Markdown** (see below).

All colours come from `packages/toolkit/styles/theme.css`, which mirrors `tokens.json` in the `miragon-brand` plugin's `corporate-design` skill (the actual source of truth, Miragon-internal). Never pass raw hex from a slide.

---

## Markdown inside a component body

Slidev renders the Markdown file first, then hands the result to Vue. A component whose opening tag and body share a line (or sit on adjacent lines with no gap) is parsed as a **raw HTML block**: everything inside is passed through verbatim, so inline Markdown never runs: `` `code` `` shows its backticks, `**bold**` shows its asterisks, `[text](url)` stays literal. This is [documented Slidev/CommonMark behaviour](https://slidev.dev/builtin/components), not a theme bug, and no CSS can fix it.

The fix is to **surround the body with blank lines** so Slidev parses it as a Markdown block:

```md
<!-- BROKEN: backticks render literally -->
<Card title="Runtime" accent="blue">Confirm `newsletter.bpmn` deploys.</Card>

<!-- CORRECT: inline code renders as an on-brand chip -->
<Card title="Runtime" accent="blue">

Confirm `newsletter.bpmn` deploys.

</Card>
```

A **plain-text** body (no inline Markdown) is unaffected, so keep it on the tag line. Inline code renders as a Geist Mono chip in brand blue (`styles/code.css`), the same in body text and inside cards. This applies to every component with a Markdown body: `Card`, `SplitView`, `CodeBlock`, and the `content`/`compare` layout slots (which is why bullet lists already need a preceding blank line).

---

## Card

The canonical card (surface background: white in light mode, the dark surface in dark mode; accent on the title only). For 2+ cards in a grid, step the accent left → right.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `title` (str) | free text | none | card title (gets the accent colour) |
| `accent` | `blue` · `blue-mid` | `blue` (or the group tone, see below) | the two sanctioned stops (`#335DE5` / `#2B50D4`, both AA on white). `teal` · `green-deep` · `green-mid` · `green` are **deprecated aliases** that render as `blue-mid`; accepted so older decks keep working, never written in new slides |
| `status` | `success` · `warning` · `danger` | none | optional verdict: colours the icon with the status token (`--miragon-success` / `--miragon-warning` / `--miragon-danger`) and the title with its text role (`--miragon-*-text`: the primary text colour in light mode, the status colour in dark mode), and **wins over `accent`**. The card stays white. See "Status" below |
| `padding` | `compact` · `standard` · `generous` | `standard` | 16 / 20 / 24 px |
| `icon` (str) | a **Lucide** Iconify UnoCSS class, e.g. `i-lucide-grid-3x3`, `i-lucide-box` | none | optional icon shown above the title in the accent colour; omit for a plain text card |
| `image` (str) | path to a portrait or logo, e.g. `/resources/<chapter>/fowler.jpg` | none | optional picture above the title **instead of** `icon` (wins when both are set), `2.5rem` circle. See "Image" below |
| `imageAlt` (str) | descriptive text | `''` | alt text for `image`; describe who or what it shows |
| `align` | `left` · `center` · `right` | `left` | horizontal alignment of icon, title, and body |
| **slot** | free markdown | none | body text (wrap in blank lines if it contains inline Markdown, see "Markdown inside a component body") |
| **`#eyebrow` slot** | a component, e.g. `<Chip size="small">` | none | sits above the title |
| **`#footer` slot** | a short line | none | sits under the body in small muted text; on a card with a `#media` stage it is pinned to the bottom edge, so the footers of a row line up |
| **`#media` slot** | a picture | none | the stage `MediaCard` fills; reach for `MediaCard` instead of filling it by hand |

Accent by card count, alternating the two stops left → right: **2** → blue, blue-mid · **3** → blue, blue-mid, blue · **4** → blue, blue-mid, blue, blue-mid · **6** → the same alternation continued.

**Why there is no green stop.** A card title is text on a white card. Miragon green `#00E676` sits at 1.67:1 on white and fails WCAG AA, so it is never a title colour; green stays on surfaces and graphics (the gradient accent bar, the bullet markers, one node in a diagram). Even a hero's `**bold**` word renders in brand blue for the same reason. Teal is not part of the Miragon palette at all. Both survive only as the deprecated aliases above. The stops resolve to the `--miragon-card-accent-*` tokens in `theme.css`, which mirror `tokens.json`.

**Inside a group: the group's tone.** A card that sets neither `accent` nor `status` takes the tone of the group it sits in, read from `--mg-group-tone`. Today the only group is a `compare` column with `variant: groups` (see the archetype), so a card there colours its title and icon like its group heading. Everywhere else the variable is unset and the card stays blue. An explicit `accent` or `status` still wins; never reach for `status` to make cards match a group.

**Status: a verdict, not a variety.** Leave `status` off by default; blue is the card colour. Set it only where a slide delivers a judgement the audience should read at a glance: `success` (works, solved, recommended), `warning` (works with a caveat), `danger` (does not work, avoid, a bad practice). The brand keeps status colours strictly for states, so never use them to make a grid more colourful, and do not mix status cards with decorative accents on the same verdict. **Colour never carries the state alone:** name it with a word in the body ("Solved.", "Avoid.") or with an icon that says the same thing (`i-lucide-circle-check`, `i-lucide-triangle-alert`, `i-lucide-circle-x`). Only the icon takes the status colour, and in dark mode the title; the card, its border, and the body markers stay as they are.

```md
<Card title="Timing" status="success" icon="i-lucide-timer">Solved. The engine never runs ahead of our data.</Card>
<Card title="Delivery" status="danger" icon="i-lucide-send">Not guaranteed. A failed call loses the message.</Card>
```

**A mini diagram under the text.** Put a `<Figure>` after the text in the card body; the card leaves a `1.5rem` gap above it, so no `class="mt-6"` is needed. A figure that opens the body gets no extra gap. In a `compact` card the figure sits at the bottom, and the gap stays as its minimum distance to the text.

```md
<Card title="One service" accent="blue">

The service routes each request to a pod.

<Figure src="resources/04-diagrams/service.excalidraw.svg" alt="A service routing to two pods" max-height="120px"></Figure>

</Card>
```

`icon` is optional. When set it renders above the title, sized `1.6rem`, tinted with the card's accent colour; leave it off and the card stays purely textual as before. Use it to make card-only slides less flat and to set cards apart thematically. It obeys the brand no-emoji rule: pass a **Lucide Iconify class** (`i-lucide-*`), never an emoji. **Lucide is the one sanctioned icon set** (outline, 24px grid); it ships with the toolkit as `@iconify-json/lucide`, and mixing in a second family (Carbon, Phosphor, Material, …) breaks the brand's one-set rule even though other collections happen to resolve. Write the **full class literally** in the slide (e.g. `icon="i-lucide-grid-3x3"`) so UnoCSS finds it in its static scan and generates the CSS; a name assembled at runtime would not render.

**Image: who said it.** When a card quotes a person, a team or a tool, `image` shows their portrait or logo in place of the icon, so the audience recognises the source. Put the file in the chapter's `resources/` and always set a descriptive `imageAlt`. Every image renders round, portraits and logos alike, so a grid keeps one look; pick a tight headshot and a logo with breathing room so the circle does not cut into it. Third-party logos and photos stay unaltered (no recolouring, no effects) and need a source you are allowed to use, such as an official press kit. Use `icon` or `image` per card, not both, and keep a grid consistent: all pictures or all icons.

```md
<Card title="Martin Fowler" image="/resources/03-ai/fowler.jpg" imageAlt="Portrait of Martin Fowler">Without human steering, quality sinks.</Card>
<Card title="Cursor" image="/resources/03-ai/cursor.svg" imageAlt="Cursor logo">Thousands of agents built a browser.</Card>
```

`align` is optional and defaults to `left` (the previous behaviour). Set `center` or `right` to align the icon, title, and body together; it only touches horizontal alignment and leaves the white background, accent logic, and everything else untouched.

```md
<Card title="DaemonSet" accent="blue-mid" icon="i-lucide-container">Exactly one pod per node.</Card>
<Card title="Centered" accent="blue" align="center">Icon, title, and body all centered.</Card>
```

## MediaCard

A `Card` with a picture of its own: a page screenshot, a book cover, a product shot, a team photo. The picture sits on a stage that runs to the card's edges and takes the slide's ground colour; the text keeps the card's padding. The card picks its orientation from its own width: in a row of two to four it stands upright with the stage on top, alone on a `content` slide (wider than `36rem`) it lies sideways with the stage on the left, and when it is the only thing in the slide body it also takes the body's full height, so the picture becomes the slide's focal point. Put a lead sentence above it and the card keeps its own height instead. In a row of four (a card narrower than `15rem`) the stage gets shorter and the text a little denser, so the row fits the canvas. Everything else is a plain `Card`: `title`, `accent`, `status`, `padding` and `align` pass straight through, and so do `class` and `style`.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `title` (str) | free text | none | the card title, in the accent colour |
| `image` (str) | path in the chapter's `resources/`, e.g. `/resources/03-arch/order-ui.jpg` | none | the picture on the stage; without it the card has no stage. Keep a row consistent: all with a picture or none |
| `imageAlt` (str) | descriptive text | `''` | what the picture shows; leave it empty only when the title beside it already says so (a cover next to the book's title) |
| `imageFit` | `contain` · `crop` | `contain` | `contain` shows the whole picture with a soft shadow (a cover, a photo, a logo); `crop` fills the stage and keeps the top, so a page screenshot runs off the bottom edge. Keep one fit per kind of picture in a row |
| `stage` | `ground` · `accent` | `ground` | the stage behind the picture. `ground` takes the slide's ground colour; `accent` lays a soft wash from brand blue to green behind it, for a picture without a background of its own (a cut-out product shot, a cover on transparency). A picture with its own background covers the wash, so leave it at `ground` there. Keep a row consistent: all `accent` or none |
| `tag` (str) | one or two words | none | a small chip above the title (`Chip size="small"`): the kind of thing the card shows, e.g. `Book`, `Docs`, `Service` |
| `tagIcon` (str) | a **Lucide** Iconify class, written literally | none | the chip's icon, e.g. `i-lucide-book`, `i-lucide-file-text`, `i-lucide-library-big`, `i-lucide-circle-play` |
| `subtitle` (str) | short text | none | a small muted line under the title: an author and year, a team, a role. Set it only when it adds something the title and the link do not already say; never repeat the domain that the link shows |
| `href` (str) | a URL | none | a link at the bottom with an arrow, shown without `https://` and `www.`, and clickable in the browser |
| `linkLabel` (str) | short text, e.g. `microservices.io` | the shortened `href` | what the slide shows instead of a long `href`; keep it short enough to type from the projector |
| `footnote` (str) | short text | none | a small muted line at the bottom, e.g. `ISBN 978-1492061458`; sits before the link when both are set |
| **slot** | one or two sentences | none | the body, as in `Card` (wrap it in blank lines if it contains inline Markdown) |

The picture: a screenshot at a desktop width (about 1280 px), light mode, without banners or ads; the stage shows its top. In a row of four, keep the body to about twelve words and the subtitle to one line, or the cards outgrow the canvas.

```md
<CardGrid cols="3">

<MediaCard title="Practical Process Automation" image="/resources/05-saga/ppa-cover.jpg" image-fit="contain" tag="Book" tag-icon="i-lucide-book" subtitle="Bernd Rücker · O'Reilly, 2021" footnote="ISBN 978-1492061458" accent="blue">How a workflow engine keeps long-running business transactions consistent.</MediaCard>

<MediaCard title="Pattern: Saga" image="/resources/05-saga/saga-page.jpg" image-fit="crop" tag="Article" tag-icon="i-lucide-file-text" subtitle="Chris Richardson · microservices.io" href="https://microservices.io/patterns/data/saga.html" link-label="microservices.io" accent="blue-mid">The pattern behind compensation, undone step by step when one fails.</MediaCard>

<MediaCard title="Transactions in Processes" image="/resources/05-saga/cib-transactions.jpg" image-fit="crop" tag="Docs" tag-icon="i-lucide-library-big" subtitle="CIB seven User Guide" href="https://docs.cibseven.org" accent="blue">Wait states as transaction boundaries, and how to move them.</MediaCard>

</CardGrid>
```

A single card needs no grid and lies sideways:

```md
<MediaCard title="Real-Life BPMN" image="/resources/02-bpmn/rlb-cover.jpg" tag="Book" tag-icon="i-lucide-book" subtitle="Jakob Freund, Bernd Rücker · 4th edition, 2019" footnote="ISBN 978-1086302097">The modeling style this training follows, with the reasoning behind each pattern.</MediaCard>
```

## CardGrid

The wrapper for a group of `Card`s (or `Figure`s). Replaces the raw `<div class="grid grid-cols-N …">` so the markdown carries no CSS classes. Cards stretch to equal height.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `direction` | `row` · `column` | `row` | `row` = cards side by side (uses `cols`); `column` = cards stacked top to bottom in one column |
| `cols` (number) | any integer | `3` | number of equal columns (ignored when `direction="column"`) |
| `gap` | `compact` · `standard` · `generous` | `standard` | 16 / 24 / 32 px between cells |
| **slot** | the `Card`s | none | one blank line between them so they parse as markdown |

Use `direction="column"` to stack cards vertically (e.g. two labelled cards filling a narrow SplitView column):

```md
<CardGrid direction="column">

<Card title="Error" accent="blue">Always interrupts: the source process stops.</Card>

<Card title="Escalation" accent="blue-mid">Default non-interrupting: the source continues.</Card>

</CardGrid>
```

```md
<CardGrid cols="3">

<Card title="Pick one scenario" accent="blue">Keep all examples in one coherent world.</Card>

<Card title="Show, don't tell" accent="blue-mid">A diagram beats a paragraph.</Card>

<Card title="One focal point" accent="blue">One bold lead, one green accent at most.</Card>

</CardGrid>
```

## StepList / Step

Compact labelled list for the narrow column next to a diagram. `StepList` sets the font context and spacing; each `Step` is a number in a rounded blue square (the shape of the Miragon app icon) + bold label + muted body.

| Component | Prop | Notes |
|---|---|---|
| `StepList` | none | wrapper; slot holds the `Step`s |
| `Step` | `label` (str) | bold label; slot holds the body text |

```md
<StepList>
<Step label="Service">spreads the request across a pod</Step>
</StepList>
```

## Figure

Titled, captioned wrapper around a visual (title above, visual centred, caption below). The caption is a `<div>` (not `<p>`) so the `content` layout's paragraph size doesn't override it.

| Prop | Notes |
|---|---|
| `title` (str) | shown above the visual |
| `caption` (str) | shown below, same size as `StepList` text (0.8rem); inline `**bold**`/`*italic*`/`` `code` `` |
| `src` (str) | a public asset (e.g. an `.excalidraw.svg`), resolved base-aware via `BASE_URL`; renders an `<img>` instead of the slot |
| `alt` (str) | **effectively required with `src`.** A visual that carries content gets a short descriptive alt text (what it shows, not "diagram"); a purely decorative visual gets an explicit empty `alt=""` so screen readers skip it. The prop defaults to `""`, so leaving it off silently marks a content-carrying visual as decorative |
| `maxHeight` (str) | CSS max-height for the `src` image (default `340px`) |
| `steps` (number) | reveal marked parts of an SVG `src` on clicks: registers that many clicks on the slide and inlines the SVG instead of rendering an `<img>`. Omit it and nothing changes. See "Build a figure up on clicks" below |
| **slot** | inline markup as the visual, used only when `src` is not set |

The visual is normally a chapter Excalidraw diagram via `src` (served from the chapter's `resources/` at `/resources/<chapter>/<file>`, see the `excalidraw` skill). Never a Markdown image for such an asset: Slidev turns `![](/resources/…)` into a build-time import that breaks `npm run build`.

```md
<Figure title="Pod" src="resources/01-foundations/pod.excalidraw.svg" alt="A pod" caption="The **smallest** deployable unit."></Figure>
```

### Build a figure up on clicks

To reveal a diagram layer by layer, mark the parts in the SVG with `data-step="n"` (on an element or a `<g>` group) and set `steps` to the highest step. A marked part stays hidden until click `n` of the slide; unmarked parts are always visible. Hidden means the same as `v-click` (opacity 0, no layout shift), so the diagram does not jump while it builds up, and the PDF export shows the fully built figure.

Because `steps` registers its clicks on the slide, `v-click="1"` … `v-click="n"` on other elements (typically the `Step`s of a `StepList`) reveal in sync with the figure:

```md
<Figure src="resources/04-diagrams/service-steps.svg" alt="A service routing to two pods" steps="2"></Figure>

<StepList>
<Step label="Service">is always visible</Step>
<Step label="Pod A" v-click="1">appears on the first click</Step>
<Step label="Pod B" v-click="2">appears on the second click</Step>
</StepList>
```

`data-step` lives in the SVG markup, and the Excalidraw editor rewrites that markup on every save. So keep the stepped diagram as a separate plain `.svg` (export from Excalidraw, then group and mark the parts by hand), and redo the marking after a re-export. Demo: the "Build a diagram up on clicks" slide in `deck/chapter/04-diagrams/04-diagrams.md`.

## DiagramFrame

The branded card as a standalone container: surface background (white in light mode), subtle border, rounded corners (1.1rem), soft shadow, contents centred. It is the **single source of that surface**: the `bpmn` / `dmn` / `mermaid` / `excalidraw` diagram layouts all frame their diagram by using this component internally (their `.*-canvas` class now only sets the flex-fill), so the card lives in one place. Exposed as a component so you can also frame **part** of a slide (e.g. one `SplitView` column) rather than a whole one. Reach for it when a visual needs that white card but a `Card` is wrong (a `Card` is for text, with a title and a title-accent; `DiagramFrame` has neither and just frames a nested visual). Nest anything inside: a `Figure`, an image, a ` ```mermaid ` fence.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `padding` | `compact` · `standard` · `generous` | `standard` | inner padding around the nested visual |
| `height` | CSS length (e.g. `19rem`) | none | fixed frame height; omit to size to the content. Prefer an explicit length over `class="h-full"`/`height="100%"`, because a percentage height inside an auto-height `SplitView` column is circular and destabilises the layout |
| **slot** | the visual to frame | none | a `Figure`, image, or diagram (size it yourself: `Figure`/mermaid do, or set the image `max-height`) |

A `slidev-addon-diagram-js` tile inside the frame draws no card of its own: the frame is the card (the `window` layout's visual tabs do the same). The toolkit also brands the addon itself through its `--diagram-js-*` variables on `:root` (accent, surfaces, text, lines, Geist, radius, for light and dark tiles and the workspace window), so a deck needs no `.mg-frame` or `:root` rules for the addon in its own `style.css`. Addon 2.18.0 reads the accent and the tile card; the surfaces, text, lines, fonts and radius take effect with the addon release after it.

Like every component it forwards `class`/`style` to its root, so nudge spacing with the sanctioned escape hatch (`class="mt-6"` for air above). Use the `height` prop, not a utility class, to give it more height. Never `class`/`style` for colours or borders.

```md
<SplitView ratio="1/1">
<template #visual>
<DiagramFrame height="19rem">
<Figure src="resources/04-diagrams/service.excalidraw.svg" alt="A service routing to two pods" max-height="220px"></Figure>
</DiagramFrame>
</template>

- First point
- Second point
</SplitView>
```

## SplitView

The two-column "visual + explanation" container: a diagram (or `Figure`) on the left via the `#visual` slot, the explaining text (bullets or a `StepList`) in the default slot on the right. Use it instead of a hand-rolled `<div class="grid grid-cols-2 …">`. Both columns are **vertically centred by default**, so the bullets sit centred against the diagram.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `ratio` (str) | `"a/b"` | `1/1` | visual/text column width, e.g. `1.5/1` for a wider diagram. Always visual/text, independent of `reverse`. |
| `align` | `center` · `start` · `end` · `stretch` | `center` | vertical alignment of the columns |
| `gap` (str) | CSS length | `2.5rem` | space between the columns |
| `reverse` (bool) | `true` · `false` | `false` | put the `#visual` column on the **right**, the text on the left. Purely visual (CSS order); the reading order stays visual-first. |

Unlike inline components, `SplitView` is a multi-line container (like `StepList`/`Figure`): the `#visual` template holds the diagram, the default slot holds the markdown body. Keep a blank line before the bullet list so it parses as markdown. The bullet markers still come from the `content` layout; do not restyle the list. (The `bpmn`/`dmn`/`excalidraw`/`mermaid` diagram layouts use this internally for their `side` split mode.)

```md
<SplitView ratio="1.5/1">
<template #visual>
<Figure src="resources/01-foundations/runtime.excalidraw.svg" alt="Runtime view"></Figure>
</template>

- First point
- Second point
</SplitView>
```

## CodeBlock

A titled code "window" in Miragon CI: a white brand card (like `Card`) with a header showing an optional filename (left, muted mono) and an optional language badge (right, blue). It wraps a Markdown code fence in the default slot; Shiki still highlights the code. Use it when a snippet needs a filename or language label. For a bare snippet, just write a plain ` ```lang ` fence: it already picks up the same white-card frame globally (`styles/code.css`), so `CodeBlock` is only for the labelled case.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `file` (str) | free text | none | filename / path shown left in the header (muted mono) |
| `lang` (str) | free text | none | language badge shown right (blue pill, e.g. `md`, `ts`) |
| `size` (str) | CSS length | none | font size of the code, e.g. `"0.9rem"` / `"14px"`; omit for the default |
| `expandedSize` (str) | CSS length | `1.25rem` | font size of the code in fullscreen (only with `expandable`); omit for the default, which is at least the inline `size` and never below `1.25rem` |
| `hideHeader` (bool) | `true` · `false` | `false` | hide the filename/language header even when `file`/`lang` are set |
| `expandable` (bool) | `true` · `false` | `false` | show a subtle expand button (top-right, diagonal arrows, appears on hover) that blows the window up to fullscreen, macOS expand/minify style. Esc or a click on the dimmed backdrop closes it |
| **slot** | a code fence | none | a single Markdown code fence, on its own lines with blank lines around it |

Fenced code renders in pure form: Shiki syntax colours on the white card, no background behind the tokens (the layouts' blue inline-code pill is scoped to real inline code, `:not(pre) > code`, so it never leaks onto a fence).

`expandable` changes only the fullscreen view: the header stays pinned and long code scrolls with the mouse. The inline block is unchanged, so it must still fit the canvas (the 18-line limit): use `size` to shrink a snippet that is slightly too tall. That small inline `size` is not carried into fullscreen: the expanded window reads at a comfortable size (default `1.25rem`, never below the inline `size`); set `expandedSize` to pick a different fullscreen size. Highlighting is language-specific via the fence tag (` ```kotlin `); `lang` only sets the badge.

The fence must sit on its own lines with a blank line before and after (like the bullet rule in `SplitView`) so it parses as Markdown. Keep to the 18-line code limit.

````md
<CodeBlock file="deck/slides.md" lang="md">

```md
# Build decks like **code**
```

</CodeBlock>
````

## Chip

A white pill with an optional Lucide icon and a short label, for the possible answers or required materials on an `interactive` slide. Write the chips one per line in that layout's `::content::` slot; the layout centres them and wraps them into rows.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `icon` (str) | a **Lucide** Iconify UnoCSS class, e.g. `i-lucide-git-branch` | none | shown left of the label in brand blue; write it literally so UnoCSS generates it. Lucide only: tool logos (`i-simple-icons-*`) are a second icon family and off-brand, so pick the closest Lucide glyph (`git` → `i-lucide-git-branch`, `docker` → `i-lucide-container`) |
| `size` | `standard` · `small` | `standard` | `small` is a compact tag on the tint colour with an uppercase accent label and no margin, for labelling a card through its `#eyebrow` slot (the `tag` of a `MediaCard`) |
| **slot** | plain text | none | the label, one to three words |

The pill takes the surface colour with the primary text colour (white with a black label in light mode); only the icon takes the accent. Every chip carries its own small left and right margin (`0.2rem`), so chips keep their distance in any layout, not only in `interactive`. Keep to eight chips per slide.

```md
<Chip icon="i-lucide-git-branch">git</Chip>
<Chip icon="i-lucide-container">docker</Chip>
```

## QuizTime

A live-quiz slide for any quiz tool (Kahoot, Mentimeter, Slido, a Google Form): one card per question dealt into a portrait stack with "1 / N ?" on the face card, a kicker, the quiz name, a meta line and a "Start the quiz" button. The component knows no tool: you pass the links. Put it alone on a `content` slide. The deal replays on every slide visit and is off under `prefers-reduced-motion`.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `name` (str) | free text | **required** | the quiz name, large and black |
| `href` (str) | URL | **required** | where the speaker starts the quiz (the host or presenter link); the button opens it in a new tab |
| `join` (str) | URL | none | the page the audience opens on their phones; adds "Join at `<host>` with your phone." after the meta line. Leave it off when the tool shows its own join code |
| `kicker` (str) | free text | `Live quiz` | the blue uppercase line above the name, e.g. `Kahoot quiz` |
| `questions` (num) | number | `10` | the number of cards in the stack and the "N questions" default line |
| `sticker` (str) | free text | none | a green circle on the stack, e.g. a prize; the text gets smaller as it grows longer, so keep it under about 40 characters |
| `sticker-label` (str) | free text | `Prize` | the small uppercase label on the sticker |
| `sticker-icon` (str) | a **Lucide** Iconify class | `i-lucide-trophy` | the icon on the sticker |
| **slot** | plain text | `N questions, nothing graded.` | replaces the meta line; the join hint always follows |

The sticker is the slide's one green element, so leave other green accents off a quiz slide.

```md
<QuizTime name="Final Quiz" href="https://create.kahoot.it/details/<id>" join="https://kahoot.it" kicker="Kahoot quiz" questions="8" sticker="A BPMN book for the winner">One question from each topic.</QuizTime>
```

## Agenda

The clickable chapter stepper: the deck's own table of contents, rendered from the live deck. Unlike every other component it **owns the whole slide**, so its slide uses the built-in `layout: default` (the one sanctioned non-archetype) plus `class: agenda-slide`, because a theme archetype's header and padding would fight it. There is one per deck, right after the cover.

Chapters are **discovered automatically**: every `layout: section` slide opens a chapter and the slides up to the next `section` belong to it, so the agenda never goes stale as you add chapters. `layout: subsection` slides deliberately do *not* open a chapter; they are collected onto the enclosing chapter instead.

| Prop | Values | Default | Notes |
|---|---|---|---|
| `eyebrow` (str) | free text | `Agenda` | the kicker above the title |
| `title` (str) | free text | none | the `h2` heading |
| `accent` | `blue` · `green` · `mixed` | `mixed` | tints the gradient bar and the active chapter |
| `preview` | `slides` · `subsections` · `none` | `slides` | what the miniatures show: every slide of a chapter, or only its `subsection` dividers (a sparse overview for long chapters; chapters without a subsection fall back to their full slide list); `none` drops the miniatures and shows only the flow, at any chapter count |
| `gap` (str) | CSS length | `1.4rem` | space between the head and the stepper below it |

Layout adapts to the chapter count: **up to six** chapters the rail is one clickable row driving live miniature previews below; **past six** it wraps into balanced rows and drops the previews, becoming a static top-aligned overview. Click a chapter to preview it, click a miniature to jump there. `preview="none"` gives that static overview at any chapter count, for decks that want only the flow: labels wrap inside their column, so long chapter titles never overlap, and a click on a dot jumps to the chapter.

```md
---
layout: default
title: Agenda
class: agenda-slide
---

<Agenda eyebrow="Chapter overview" title="Agenda" accent="mixed"></Agenda>
```

## FlowMap

A clickable overview read from left to right (fields of action, channels, services, a goal, or any columns you like) whose boxes jump to their detail slides. Each detail slide shows the **same** map zoomed onto one area, with the rest dimmed and a button back to the overview; moving from one map slide to the next, the map glides from the last view to the new one inside its frame (a pan between detail slides, a zoom from and to the overview) while the highlight fades over, so clicking from box to box reads as one picture moving. Give the map slides `transition: view-transition` and the frame itself moves between the overview and the detail column while the rest of the slide fades. It is the one diagram that is code rather than an Excalidraw file, because an SVG cannot navigate the deck: reach for it when the picture is the deck's table of contents, not for a static diagram.

The map lives in **one JSON file** in the chapter's `resources/`, named `*.flowmap.json` (the toolkit reads these files for their icon classes, so the name and place matter), and every slide that shows it points at that file:

| Prop | Values | Default | Notes |
|---|---|---|---|
| `src` (str) | `/resources/<chapter>/<name>.flowmap.json` | required | the map file |
| `alt` (str) | free text | `''` | what the map shows, for screen readers |
| `focus` (str) | a node id, a group id or an `area` from the file | none | lights that part and the arrows touching it, dims the rest |
| `zoom` (bool) | `true` · `false` | `true` | with a `focus`, zoom onto the lit part: the full height and about half the width, the same size for every focus of a map, so clicking from box to box keeps one scale; `false` keeps the whole map |
| `back` (str/num) | a `routeAlias` or a slide number | none | adds the button back to the overview |
| `backLabel` (str) | free text | `Overview` | the button's label, in the deck's language |
| `maxHeight` (str) | CSS length | `19rem` | the zoomed map's height cap; it narrows instead of stretching |

The file holds `columns`, `nodes`, and optionally `groups`, `edges` and `rows` (otherwise taken from the nodes):

| Key | Shape | Notes |
|---|---|---|
| `columns` | `["Label", …]` or `[{ "label", "width" }]` | header per column; `width` is a weight (default 1), so `0.5` is half as wide |
| `nodes` | `{ "id", "label", "col", "row" }` plus `icon`, `sub`, `rowSpan`, `to`, `area`, `goal` | `col`/`row` count from 0; a half row (`0.5`) sets a box between two rows. `icon` is a Lucide class (`i-lucide-mic`), `sub` a short second line. `to` (a `routeAlias` or slide number) makes the box a button. `area` (a name or a list) is what a `focus` can name. `goal: true` makes it the map's one green surface |
| `groups` | `{ "id", "nodes": [ids], "dashed" }` | a frame around nodes: tinted, or a dashed outline with `dashed: true` |
| `edges` | `{ "from", "to" }` | ids of nodes or groups: an arrow from a group stands for every box in it (all contact channels lead into the application). Side by side, the arrow runs straight where the boxes overlap and curves where they do not; in one column it runs up or down |

Give every box a `to` and a detail slide of its own when the talk walks the map box by box. The component places the boxes on the grid and routes every arrow itself, so moving a box is one number in the file. Keep to four columns and three or four rows; past that the labels get too small to read from the back of the room. Colours come from the theme roles, so the map follows the dark mode.

```md
---
layout: content
title: Or a map you can click through
routeAlias: hiring-map
transition: view-transition
---

<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" alt="Hiring map from attention through contact and application to a hire or a rejection" style="max-width: 44rem; margin: 0.4rem auto 0"></FlowMap>
```

The detail slide sets `focus` and `back`, usually in the `#visual` column of a `SplitView`, and gets its own `routeAlias` for the `to` of its nodes:

```md
---
layout: content
title: Where people hear of us
routeAlias: hiring-attention
transition: view-transition
---

<SplitView ratio="1.1/1">
<template #visual>
<FlowMap src="/resources/04-diagrams/hiring.flowmap.json" focus="attention" back="hiring-map"></FlowMap>
</template>

<Card title="Attention" accent="blue">A talk makes people follow us on LinkedIn.</Card>

</SplitView>
```

Demo: the overview and one detail slide per box at the end of `deck/chapter/04-diagrams/04-diagrams.md`, with `resources/hiring.flowmap.json`.

## BrandMeshBackground

The animated WebGL2 mesh-gradient shader behind the `cover` and `closing` slides. **Takes no props and is never written in a slide**: those two layouts mount it themselves as their bottom layer (`z-index: 0`, `pointer-events: none`), which is the whole reason they are the only animated archetypes. Listed here for completeness, not as something to reach for.

Its colours, flow and speed are a **sacred brand invariant** (see "Sacred invariants" in [`SKILL.md`](../SKILL.md)): do not change them without brand sign-off. Brand blue leads, deep blue shades it and green flows on the right, blended in OKLab so no murky mixes appear; the title always sits on calm blue, which is why all type on `cover` and `closing` is white. Without WebGL2 it falls back to a CSS gradient in the same colours.

## BrandProcessBackground, BrandCodeBackground, BrandCommitsBackground

The alternative animated stages for `cover` and `closing`, white line art on brand blue, tilted into space. **Never written in a slide**: pick one with `background` in the frontmatter of the two layouts, the same one on both so the deck opens and closes the same way.

| `background` | Shows | For |
|---|---|---|
| `process` | a BPMN process with light pulses running along its flows | BPMN, Camunda and process talks |
| `code` | source code, every token a bar, written line by line | programming talks and workshops |
| `commits` | a commit graph whose branches leave the main line and merge back | Git, CI/CD and open-source talks |

```md
---
layout: cover
eyebrow: Camunda training
background: process
---
```

They are plain SVG, so they need no WebGL and print as a still; `prefers-reduced-motion` stops them. Any other value shows the mesh.

---

## Tables (no component, plain Markdown)

There is **no table component**, and you don't need one: a native Markdown table already renders in brand CI. The theme styles every `<table>` (in `packages/toolkit/styles/table.css`) as a white card, thin grey border, soft brand shadow, rounded corners, with a light-blue header band, a bold header row in CI black `#1D1D1D` (never `#000000`) over a blue accent rule, subtle zebra striping, and Geist Mono body text (the "Geist Mono for code and tables" rule). This keeps the slide source clean: a Markdown table is markdown, so it passes the no-raw-html check; a hand-rolled `<table>`/`<div>` grid would not.

Write a plain Markdown table. Set column alignment with the divider row (`:---` left, `:--:` centre, `---:` right); right-align numeric columns. Keep it modest so it clears the canvas floor: aim for **<= 6 body rows** and short cells (see the overflow limits in `SKILL.md`). Inline `` `code` ``, `**bold**` and `*italic*` work in cells.

```md
| Element | Limit | If exceeded |
|---|---:|---|
| Bullets | 5 | Split with `---` |
| Cards per grid | 3 | Drop one or reword |
```

For a table beside a diagram, drop it into a `SplitView`'s default slot like any other body content. Never restyle a table per slide (no `<style>`, no inline colours, no wrapper `<div>`); the theme owns the look.

---

## Spacing / custom classes (the escape hatch)

Every component here has a **single root element** and does not override `inheritAttrs`, so Vue forwards a `class` or `style` you put on the tag straight onto that root (and merges it with the component's own classes). Slidev bundles UnoCSS, so utility classes resolve out of the box. This is the one sanctioned way to break the "no utility classes / no inline CSS" rule, and it is deliberately **open**: any CSS property is reachable.

Keep it to **spacing and layout nudges**: the gap above/below a component, its width, or how it aligns in a grid cell. Never restyle brand surface through it: no colours, fonts, card backgrounds, borders, or bullet markers (those live in the theme and the components).

| Want | Write |
|---|---|
| More air above a card | `<Card title="…" accent="blue" class="mt-8">…</Card>` |
| An exact top margin | `<Card title="…" accent="blue" class="mt-[24px]">…</Card>` |
| Same, as inline style | `<Figure src="…" style="margin-top: 2rem"></Figure>` |
| Nudge a grid cell down | `<Figure src="…" class="self-end"></Figure>` inside a `CardGrid`/`SplitView` |

`class` (UnoCSS: `mt-*`, `mb-*`, `w-*`, `self-*`, `justify-self-*`, arbitrary `mt-[24px]`, …) is preferred over inline `style` because it reads cleaner, but both work. **Stay on the brand's 8-point spacing scale** (4 / 8 / 16 / 24 / 32 / 48 / 64 / 96 px): the UnoCSS steps `mt-1`, `mt-2`, `mt-4`, `mt-6`, `mt-8`, `mt-12`, `mt-16`, `mt-24` land exactly on it, and an arbitrary value should too (`mt-[24px]`, not `mt-[18px]`). It passes `npm run verify`, because the design-system suite only flags inline `font-family` and per-slide `list-style`, not margins.

```md
<CardGrid cols="2">
<Card title="Kept close to the heading" accent="blue">Default spacing.</Card>
<Card title="Pushed down a touch" accent="blue-mid" class="mt-6">A nudge, nothing more.</Card>
</CardGrid>
```

---

## Diagrams

There are no coded SVG-primitive components. **The default diagram is a `.excalidraw.svg`** authored in the Miragon style and embedded via `<Figure src="resources/<chapter>/<name>.excalidraw.svg">` with an `alt` that describes it. The one exception is [`FlowMap`](#flowmap), for an overview whose boxes jump to detail slides, which a picture cannot do. The full authoring + export workflow (palette, scene format, Node export with embedded scene) lives in the **`excalidraw`** skill. BPMN process diagrams use the `bpmn` archetype instead.

For a standard graph type that reads as text and wants auto-layout (a flow, a sequence, a state machine), a native Slidev ` ```mermaid ` fence is the alternative, brand-styled globally by `packages/toolkit/setup/mermaid.ts`. The source can be inline or imported from a `.mermaid` file with `<<< @/chapter/<chapter>/resources/<name>.mermaid`. Excalidraw stays the default when placement carries meaning. Full when-to-use-which: the "Diagrams" section in [`SKILL.md`](../SKILL.md).

### Team Topologies, Wardley Maps, Event Storming

`slidev-addon-diagram-js` (the addon behind the `bpmn` and `dmn` archetypes) also renders three modeled notations. They have no archetype of their own: use `layout: bpmn` **without** `diagram:`, which frames the addon component written in the slide body and takes one caption line from `::caption::` (or, with `side`, a content column). See `references/archetypes.md`, `bpmn`, "Any addon component". Do not hand-build `layout: content` + `<DiagramFrame>` for them, and do not use `layout: mermaid`: its rule for Mermaid SVGs collapses a live diagram canvas.

| Notation | Static viewer | Modeler (preview + **Open**, 2.18: **Edit**) | File path prop | File |
|---|---|---|---|---|
| Team Topologies | `<TeamTopologies>` | `<TeamTopologiesModeler>` | `teamTopologiesFilePath` | `.tt` (JSON) |
| Wardley Map | `<WardleyMap>` | `<WardleyMapModeler>` | `wardleyMapFilePath` | `.owm` (OWM text) |
| Event Storming | `<EventStorming>` | `<EventStormingModeler>` | `eventStormingFilePath` | `.storm` |

All take `width` and `height`; a modeler without a file path starts blank. Put the file in the chapter's `resources/` and point at it as `/resources/<chapter>/<file>`, like the `diagram:` of `bpmn` and `dmn`; the addon resolves it inside the deck's base path. The static viewers work in PDF export; modeler edits live in the running presentation only. The notation colours (Event Storming stickies, team types) are the notation's own semantics, like the shapes of a BPMN model, not a licence to use them elsewhere.

A viewer without a `height` fills the frame; a modeler keeps its default height, capped at the frame.

```md
---
layout: bpmn
title: Or the strategy as a Wardley Map
---

<WardleyMap wardleyMapFilePath="/resources/04-diagrams/recruitment.owm"></WardleyMap>

::caption::

A **Wardley Map** written as text.
```

To build a Wardley Map up while you talk, use `<WardleyMapExplore>` (needs `slidev-addon-diagram-js` >= 2.16.0): it starts with one component (`start`, by name) and every slide click reveals one more step of the value chain. A step is `{ from, reveal, chain? }`, with `reveal` `'dependencies'` (what `from` needs) or `'dependents'` (what needs it) and `chain: true` for the whole chain instead of one level, or `'all'` for the whole map. What a step adds is outlined; a click back shows the shorter walk. It takes `wardleyMapFilePath`, `width` and `height` (default `400px`) like `<WardleyMap>`.

```md
<WardleyMapExplore wardleyMapFilePath="/resources/04-diagrams/recruitment.owm" height="17rem" start="Hiring Decision" :steps="[
  { from: 'Hiring Decision', reveal: 'dependencies' },
  { from: 'Screening', reveal: 'dependencies', chain: true },
  'all',
]"></WardleyMapExplore>
```

Demo: the Team Topologies, Wardley Map and Event Storming slides in `deck/chapter/04-diagrams/04-diagrams.md`.

All of these components, and the BPMN / DMN ones, can also be a tab of the `window` layout, next to other diagrams or the code behind them, each with its own caption (see `references/archetypes.md`, `window`). Demo: "Process, rule and code in one window" in the same chapter.
