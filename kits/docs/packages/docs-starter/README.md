# @miragon/docs-starter

The Miragon docs kit for [VitePress](https://vitepress.dev): one call gives a docs site the Miragon look, light and dark, with GitHub anchors, Mermaid in the brand colours, local search, a GitHub star button and the legal row on every page. A docs repo installs it and keeps no copy.

## Install

In the repo's `docs/` folder (its own npm project):

```bash
npm install --save-dev --save-exact @miragon/docs-starter
```

Start `docs/package.json` from [`kits/docs/example/package.json`](https://github.com/Miragon/brand-toolbox/blob/main/kits/docs/example/package.json): it pins VitePress, Mermaid and the helpers Mermaid needs, and carries the two `overrides` (`vite` 6.4.5, `vitepress-plugin-mermaid` → your `mermaid`). npm honours `overrides` only in the root manifest of the install, so they live there, not in this package.

## Use

`docs/.vitepress/config.ts`:

```ts
import { miragonDocs } from "@miragon/docs-starter"

export default miragonDocs({
  repo: "Miragon/<repo>",
  title: "Miragon <Tool>",
  description: "<One sentence: what the tool does and for whom.>",
  productPage: "https://miragon.ai/tools/<tool>/",
  nav: [{ text: "Getting started", link: "/getting-started" }],
  sidebar: [{ text: "Start", items: [{ text: "Getting started", link: "/getting-started" }] }],
})
```

`docs/.vitepress/theme/index.ts`:

```ts
export { default } from "@miragon/docs-starter/theme"
```

Build with `DOCS_BASE=/<repo>/ npx vitepress build` for GitHub Pages; the kit sets VitePress' `base` from it. Templates for the landing page, the Pages workflow and `brand.json` are in [`kits/docs/templates/`](https://github.com/Miragon/brand-toolbox/tree/main/kits/docs/templates). Coming from a copy in `docs/.vitepress/miragon/`? See [MIGRATION.md](https://github.com/Miragon/brand-toolbox/blob/main/kits/docs/MIGRATION.md).

## Booking pages

`theme/CalBooking.vue` embeds personal booking pages from [cal.miragon.io](https://cal.miragon.io) (Cal.diy) as one card with three rows: whom, how long, when. The reader picks the person and the duration in the card; Cal shows only the month and the free times of that event type, in the site's colours, light or dark. The theme does not register it; the page that needs it imports it:

```md
<script setup>
import CalBooking from "@miragon/docs-starter/theme/CalBooking.vue"

const contacts = [
  {
    name: "Dominik Horn",
    role: "Co-Founder",
    photo: "/team/dominik-horn.webp",
    calUser: "dominik-horn",
    events: [{ slug: "15min", label: "15 Min" }, { slug: "30min", label: "30 Min" }],
  },
]
</script>

<CalBooking :people="contacts" />
```

`calUser` is the user name on Cal, `events` the event types offered (`slug` as in the Cal link, `label` for the duration button), `photo` an optional path under `public/`. `calOrigin` points the component to another Cal instance. Its texts follow the site's `lang` (German or English).

With at least 720px for the calendar, the component shows only the inside of Cal's booking box, flush with the other rows: in a 1024px wide frame Cal draws that box 760px wide in the middle, with the instance's 92px footer below (measured on cal.miragon.io, constants in the component). If the instance changes that layout, the cut-out shifts; with less room, Cal gets the full width and its own layout.

Cal lets only allowed origins frame a booking page: in `Miragon/ops`, `workloads/cal-diy/helmrelease.yaml`, `istio.framing.users`, one entry per user name and origin, local dev ports included. On any other origin the page does not load, and after 15 seconds the component shows a link to the booking page instead.

## Options

All options of `miragonDocs()` are typed and documented in [`src/config.ts`](https://github.com/Miragon/brand-toolbox/blob/main/kits/docs/packages/docs-starter/src/config.ts) (`MiragonDocsOptions`): `lang` (`en-US` or `de-DE`), `siteTitle`, `githubStars`, `starPrompt`, `socialLinks`, `branch`, `docsDir`, `footerMessage`, and pass-throughs for `head`, `markdown`, `vite`, `mermaid`, `srcExclude`, `rewrites`, `ignoreDeadLinks`, `sitemap`.

## License

MIT for the code. The Miragon name, logo and comet are trademarks of Miragon GmbH and not covered by it; see [LICENSE](LICENSE).
