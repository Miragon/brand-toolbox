/**
 * The single registry of guardrails. Every rule has a stable `id` (the public API,
 * used in config files), a `type` ('source' = static file check, no browser;
 * 'rendered' = interprets the per-slide DOM measurement), and `meta.category`
 * ('required' rules cannot be silently disabled) + `meta.default` severity.
 *
 * Add a rule: create its file, import it here, list it below. It becomes
 * configurable, documented, and part of both presets automatically.
 */

import { RuleRegistry } from './rule-registry.mjs'
import { SanctionedLayout } from './source/sanctioned-layout.mjs'
import { NoRawHtml } from './source/no-raw-html.mjs'
import { NoHtmlEntities } from './source/no-html-entities.mjs'
import { ContentHeading } from './source/content-heading.mjs'
import { NoEmDash } from './source/no-em-dash.mjs'
import { NoEmoji } from './source/no-emoji.mjs'
import { NoNestedBullets } from './source/no-nested-bullets.mjs'
import { NoInlineFont } from './source/no-inline-font.mjs'
import { NoRestyledBullets } from './source/no-restyled-bullets.mjs'
import { ExcalidrawCommittedLight } from './source/excalidraw-committed-light.mjs'
import { ExcalidrawBuiltTransparent } from './source/excalidraw-built-transparent.mjs'
import { BrandPalette } from './source/brand-palette.mjs'
import { BrandLogoAsset } from './source/brand-logo-asset.mjs'
import { BrandTokenDefined } from './source/brand-token-defined.mjs'
import { WindowTabs } from './source/window-tabs.mjs'
import { BpmnLint } from './source/bpmn-lint.mjs'
import { DmnLint } from './source/dmn-lint.mjs'
import { MissingResource } from './source/missing-resource.mjs'

import { ElementOverflow } from './rendered/element-overflow.mjs'
import { HeadingBlack } from './rendered/heading-black.mjs'
import { CardWhite } from './rendered/card-white.mjs'
import { OverlaySafeArea } from './rendered/overlay-safe-area.mjs'
import { WindowSizeIndependent } from './rendered/window-size-independent.mjs'

/** Every rule, source then rendered, in report order. */
const registry = new RuleRegistry().register(
  new SanctionedLayout(),
  new NoRawHtml(),
  new NoHtmlEntities(),
  new ContentHeading(),
  new NoEmDash(),
  new NoEmoji(),
  new NoNestedBullets(),
  new NoInlineFont(),
  new NoRestyledBullets(),
  new ExcalidrawCommittedLight(),
  new ExcalidrawBuiltTransparent(),
  new BrandPalette(),
  new BrandLogoAsset(),
  new BrandTokenDefined(),
  new WindowTabs(),
  new BpmnLint(),
  new DmnLint(),
  new MissingResource(),
  new ElementOverflow(),
  new HeadingBlack(),
  new CardWhite(),
  new OverlaySafeArea(),
  new WindowSizeIndependent(),
)

export const allRules = registry.rules

export const sourceRules = registry.ofType('source')
export const renderedRules = registry.ofType('rendered')

/** A rule looked up by its stable id, or undefined. */
export function ruleById(id) {
  return registry.find(id)
}

/** The set of all known rule ids (for config validation). */
export function knownRuleIds() {
  return registry.ids
}

/** The rule catalog for tooling, docs, and the `slidev-validator rules` command. */
export function ruleCatalog() {
  return registry.catalog()
}
