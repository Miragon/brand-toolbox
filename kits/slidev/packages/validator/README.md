# @miragon/slidev-validator

The design-system linter for Miragon Slidev decks. It replaces the old
statically-copied `verify/` folder with a **versioned, configurable** package, so
central guardrail improvements reach existing decks over a controlled `npm update`
instead of a frozen copy — and each deck can tune or scope rules without forking.

It runs two kinds of checks:

- **Source rules** — static checks over the deck's Markdown, `.excalidraw.svg`,
  `.bpmn` and `.dmn` sources. Fast, no browser. Most guardrails live here, including the content rules
  (em-dashes, emoji, nested bullets, inline font/list-style): anything an author can
  only introduce through the source is checked here, not in the browser.
- **Rendered rules** — measured on the live, fully-revealed slide in headless
  Chromium (booted against a Slidev dev server). Reserved for what the source truly
  cannot show: real layout geometry (`element-overflow`, `overlay-safe-area`,
  `window-size-independent`) and colours resolved through the CSS cascade
  (`heading-black`, `card-white`). These five require the server; every other
  guardrail runs without it.

The content rules moved from rendered to source with no loss of author-facing
coverage: Slidev does not enable the markdown-it `typographer` (no `---` → `—`) and
HTML entities are banned at source, so the source text matches the rendered text.
The source scans deliberately do not police the fixed toolkit's own internals — that
is the toolkit's test suite's job.

## Install

Added automatically to decks scaffolded with `npm create @miragon/slidev-deck`.
To adopt it in an existing deck, see [MIGRATION.md](../../MIGRATION.md).

```jsonc
// package.json
{
  "devDependencies": { "@miragon/slidev-validator": "0.1.0" },
  "scripts": {
    "verify": "slidev-validator --rendered",
    "verify:source": "slidev-validator"
  }
}
```

It declares a peer dependency on `@miragon/slidev-toolkit` (the range is in
[`package.json`](package.json)) — the theme whose layouts and brand invariants the rules enforce.

## CLI

```bash
slidev-validator                 # source rules only (fast, CI-safe)
slidev-validator --rendered      # also boot Slidev + Chromium and run rendered rules
slidev-validator --entry example.md # a deck whose entry is not deck/slides.md
slidev-validator --format json   # machine-readable report
slidev-validator --pages "4-6"   # limit the rendered run to some slides
slidev-validator --port 3030     # dev-server port for the rendered run
slidev-validator --config <path> # use a specific config file
slidev-validator --max-warnings 0 # fail if there are any warnings
slidev-validator init            # write a starter slidev-validator.config.mjs
slidev-validator migrate         # adopt the validator in an existing deck
slidev-validator rules           # list every rule id, type, category, default severity
slidev-validator rules --format json  # the same catalog, machine-readable
slidev-validator --version       # print validator + resolved toolkit versions
```

`rules` prints the catalog of stable rule ids you configure (`off` | `warn` |
`error`, overrides, exceptions) — the same ids listed under [Rules](#rules) below.

Exit code is non-zero on any **error**-severity violation, an **expired exception**,
a **config error**, or warnings above `--max-warnings`.

## Configuration

**The config file is optional.** With no `slidev-validator.config.mjs` present, the
validator behaves as if you had written `extends: ['@miragon/slidev-validator/recommended']`
— every rule runs at its default severity (the report notes `config (defaults:
extends recommended)`). Add a config file only to tune, scope, or waive rules.

`slidev-validator.config.mjs` in the deck root (checked in, versionable), shaped
like ESLint / tsconfig:

```js
export default {
  extends: ['@miragon/slidev-validator/recommended'],
  rules: {
    'no-nested-bullets': 'warn',
    'slide-number-overlap': 'off',
  },
  overrides: [
    { files: ['deck/chapter/99-legacy/**'], rules: { 'element-overflow': 'off' } },
  ],
  exceptions: [
    { rule: 'card-white', files: ['deck/chapter/07-*/**'], reason: 'Customer logo tile', ticket: 'ABC-123', expires: '2026-12-31' },
  ],
}
```

- **Severities:** `off` | `warn` | `error`. `warn` reports but does not fail the
  build; `error` fails.
- **`extends`** merges preset severity maps (in order) before your `rules` block.
- **`overrides`** apply severities to files matching a glob (`**`, `*`, `?`;
  later match wins).
- **`exceptions`** deliberately suppress a rule's violations (optionally scoped to
  files), always with a `reason`, and optional `ticket` / `expires`. Every
  exception is listed in the report and in CI — a suppression is never silent. An
  expired exception becomes an error.

### Required vs recommended, and the disable policy

Each rule has a category. Rules marked **required** encode non-negotiable brand
invariants and **cannot be set below `error`** via `rules`/`overrides` — the only
sanctioned way to suppress one is an `exceptions` entry (which is reported). This
prevents a deck from silently turning off a core guardrail. Recommended rules can
be freely set to `warn` or `off`.

Invalid rule ids, invalid severities, malformed globs, and malformed/expired
exceptions all fail loudly with a clear config error.

### The report distinguishes three states

- **Ran** — pass / warn / error.
- **Deliberately disabled** — `off`, or suppressed by a live exception (listed with
  where + why).
- **Not run** — not applicable (rendered rules without `--rendered`; the built
  Excalidraw check without a prior `npm run build`; `missing-resource` in a deck
  without the resource plugin).

The header records the validator version, the resolved toolkit version, and the
config, so a report — and a CI log — is self-describing.

## Rules

| id | type | category | default |
|---|---|---|---|
| `sanctioned-layout` | source | required | error |
| `no-raw-html` | source | required | error |
| `no-html-entities` | source | required | error |
| `content-heading` | source | required | error |
| `no-em-dash` | source | required | error |
| `no-emoji` | source | required | error |
| `no-nested-bullets` | source | recommended | warn |
| `no-inline-font` | source | recommended | error |
| `no-restyled-bullets` | source | recommended | error |
| `excalidraw-committed-light` | source | recommended | error |
| `excalidraw-built-transparent` | source | recommended | warn |
| `brand-palette` | source | required | error |
| `brand-logo-asset` | source | required | error |
| `brand-token-defined` | source | required | error |
| `window-tabs` | source | required | error |
| `bpmn-lint` | source | required | error |
| `dmn-lint` | source | required | error |
| `missing-resource` | source | recommended | warn |
| `element-overflow` | rendered | recommended | error |
| `heading-black` | rendered | required | error |
| `card-white` | rendered | required | error |
| `overlay-safe-area` | rendered | required | error |
| `window-size-independent` | rendered | recommended | error |

`brand-palette` and `brand-logo-asset` read their expected values from
`src/rules/source/brand-palette.json` — the validator's single machine-readable copy
of the palette (five brand colours, two sanctioned derivations, four status
colours), mirroring the `miragon-brand` plugin's `corporate-design/assets/tokens.json`.
`brand-palette` scans the toolkit's own styles, components/layouts and mermaid theme
plus the deck's committed Excalidraw diagrams, and reads all three ways of writing a
colour: a hex literal, an `rgb()`/`rgba()` value, and a CSS colour keyword in value
position (`color: black`, `fill="tomato"`). Colours inside comments are ignored, so
a file may document a forbidden value. The logo vectors are excluded there and asserted by
`brand-logo-asset` (viewBox + the single fill each variant carries).

`brand-token-defined` asserts that every literal `var(--miragon-*)` resolves to a
token `packages/toolkit/styles/theme.css` actually defines. It exists because CSS
drops an undefined custom property silently: the element inherits instead, so the
build stays green and the breakage shows up on exactly the one slide that uses the
token, usually as something plausible-looking. A computed name
(`var(--miragon-gradient-${accent})`) cannot be resolved statically and is skipped
rather than guessed at.

`window-tabs` names every malformed `tabs:` entry on a `window` slide: a string
instead of an object, a missing `label`, an unknown key or a wrong type. Vue drops an
unknown key silently, so without it such a slide would render with numbered,
uncaptioned tabs and stay green.

`bpmn-lint` and `dmn-lint` lint every `.bpmn` and `.dmn` file below the deck folder
(see [BPMN and DMN models](#bpmn-and-dmn-models)).

`missing-resource` names every `/resources/…` path on a slide that the deck does not
serve, with file and line: the build never asks for a missing file, so a renamed image
otherwise shows up as an empty slide. Which paths exist comes from the plugin
`miragon-chapter-resources` in the deck's own Vite config, plus `public/resources/`; a deck
without a Vite config or without that plugin gets the rule reported as not run. When the
config cannot be loaded or the plugin throws, that is a finding on the config file, at the
severity the deck configured, so the check never goes quiet. Names are compared exactly,
so a wrong upper or lower case is found on macOS too. Code samples, speaker notes, globs,
placeholders (`:chapter`, `<chapter>`, `${name}`), URLs and paths without a file extension
are ignored; a file name with a space or a bracket is only checked in quotes. Other root
paths (`/logo.svg`) are not checked, because the theme and every addon can serve files from
their own `public/` folder as well.

`content-heading` has a per-slide opt-out (`allowMultilineHeading: true` in the
slide frontmatter). `overlay-safe-area` reads the toolkit-owned safe-area model and
cannot be switched off by a deck; its only escape hatch is a per-slide
`safeAreaExceptions` frontmatter entry (with a reason), which is reported.

`window-size-independent` renders every slide a second time in a 1920x1200 window
(a presentation screen) beside the validator's 990x557 one and fails a slide whose
layout differs between the two: an element moved, resized or got another font
size. Slidev scales one fixed canvas to the window, so a slide only changes with
the window when something sizes it from the window: viewport units (`vw`, `vh`,
`vmin`, `vmax`), a media query on the window size or a script reading it. Such a
slide passes every other check in the small window and then wraps or overflows on
the presentation screen. The rule names the first element that changed. It sees
the deck's own styles, the toolkit's and every addon's, so a component the deck
cannot change goes into an `exceptions` entry for this rule.

Ids are the **stable public API** — config files reference them, so they change
only in a major version.

### BPMN and DMN models

Every run lints all models below the deck folder, without `node_modules` and build
output, with [bpmnlint](https://github.com/bpmn-io/bpmnlint) and
[dmnlint](https://github.com/bpmn-io/dmnlint). Every finding is an error, a warning of
the linter included. A model that cannot be read or parsed and a lint config that cannot
be used are findings too.

Without an rc file of its own, a deck gets the shipped configs:

- [`config/bpmnlintrc.json`](config/bpmnlintrc.json): `bpmnlint:recommended`, Miragon's
  strict rules (`plugin:@miragon/rules/strict`) and `standard-size`, which wants the
  default size of bpmn-js (100x80 for a task).
- [`config/dmnlintrc.json`](config/dmnlintrc.json): `dmnlint:recommended`.

A deck's own `.bpmnlintrc` or `.dmnlintrc` replaces them:

- The nearest one counts, from the model's folder up to the Git root (outside a Git
  repository up to the deck root).
- It stands alone: nothing of the shipped config is merged in. To keep the check on
  sizes, list `"standard-size": "error"` in it.
- A model that declares the Zeebe namespace takes `.bpmnlintrc.zeebe.json` where a
  folder has one, else the `.bpmnlintrc` of that folder.
- Plugins and `moddleExtensions` resolve from the deck first, then from the rc file's
  folder, then from this package, which brings `@miragon/bpmnlint-plugin-rules` and
  `zeebe-bpmn-moddle`. The deck installs any other plugin itself. A relative path starts
  at the rc file.

`npx @miragon/bpmn-cli layout <file>` redraws a BPMN model with the default sizes. A
model that has to stay as it is, for example a bad one a slide discusses, gets an
exception for its file:

```js
exceptions: [
  {
    rule: 'bpmn-lint',
    files: ['deck/chapter/03-smells/resources/bad-model.bpmn'],
    reason: 'The slide shows what is wrong with this model',
  },
],
```

## Compatibility & versioning

The validator resolves the installed toolkit version and warns when it falls
outside the supported peer range; the report records both versions.

SemVer policy for rules:

- Adding a rule with default `warn` → **minor**.
- Promoting a rule to `error`, or adding a new `required` rule → **major**
  (it can newly fail a previously-green deck).

Because the validator is an exact-pinned dependency, a rollback is just
`npm install @miragon/slidev-validator@<previous>`; the lockfile keeps CI
reproducible.

## Architecture

- `src/rules/` — one class per rule (`source/` + `rendered/`), registered in
  `src/rules/index.mjs`. A `SourceRule` implements `findViolations(sources)`; a
  `RenderedRule` implements `evaluate(measurement, slide)` and names the per-slide
  measurement it `consumes`.
- `src/slide/`, `src/brand/`, `src/safe-area/` — what the rules look at: a slide's text and
  frontmatter, colours and logos, rectangles. Classes that answer questions about
  themselves, tested without a deck.
- `src/measure/` — the functions the rendered run executes inside the page, one per file.
- `src/deck-sources.mjs` — what the source rules check: the deck's slide files and diagrams,
  the lint findings of its models and the resources it serves (`src/served-resources.mjs`).
  Resolved once per run, because Slidev's loader, bpmnlint, dmnlint and the deck's Vite
  config are async.
- `src/model-lint/` — one linter class per modelling language. `LintConfig` finds the lint
  config of a model, `PackageLookup` the packages it names.
- `src/deck-rendering.mjs` — boots/reuses Slidev, drives Chromium, measures: a
  `SlideMeasurer` takes every measurement of a slide from one or two `DeckWindow`s.
- `src/deck.mjs` — file discovery, from the deck entry (`deck/slides.md`, or
  `--entry`; the entry's folder stands for `deck/` in every scanned glob). The source-file set is derived from Slidev's
  own FS loader (following every `src:` import to any depth), not a fixed folder
  shape, so a flat `deck/chapter/<chapter>/` deck and a nested
  `deck/content/<topic>/<chapter>/slides.md` deck are both scanned in full. Excalidraw
  and model discovery recurses all of `deck/` for `*.excalidraw.svg`, `*.bpmn` and `*.dmn`.
- `src/cli/` — one class per command; `bin/index.mjs` starts it.

Add a rule: create its class, register it in `src/rules/index.mjs`, document it here.
It becomes configurable and joins both presets automatically.
