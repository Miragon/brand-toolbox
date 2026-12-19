import { defineUnoSetup } from '@slidev/types'

/**
 * UnoCSS only builds the CSS for an icon class (`i-lucide-*`) it finds in the
 * deck's sources. A <FlowMap> names its icons in a `.flowmap.json` that the
 * slide fetches at runtime, so UnoCSS would never see them. This setup reads
 * every map file in a chapter's resources/ as content too.
 *
 * Declaring `pipeline.include` replaces UnoCSS's default list, so the default
 * is repeated here, plus the map files.
 */
export default defineUnoSetup(() => ({
  content: {
    filesystem: ['chapter/**/resources/**/*.flowmap.json'],
    pipeline: {
      include: [/\.(vue|svelte|[jt]sx|vine.ts|mdx?|astro|elm|php|phtml|marko|html)($|\?)/, /\.flowmap\.json$/],
    },
  },
}))
