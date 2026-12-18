# @miragon/docs-starter

The Miragon docs kit for [VitePress](https://vitepress.dev): one call gives a docs site the Miragon look, light and dark, with GitHub anchors, Mermaid in the brand colours, local search, a GitHub star button, the legal row on every page, a sitemap and link previews. A docs repo installs it and keeps no copy.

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
  siteUrl: "https://miragon.github.io",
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

## Private repos and a second language

Without `repo` the site has no edit link, no GitHub icon, no stars and no request for a star: for a repo that readers cannot open, such as a training hub.

`locales` adds a language under its own folder, with a language menu in the header. The docs themselves are in `lang`; each entry is one more language, keyed by its folder:

```ts
export default miragonDocs({
  siteUrl: "https://my-training.netlify.app",
  title: "Miragon Training",
  description: "Setup, Agenda und Übungen des Trainings.",
  lang: "de-DE",
  nav: [{ text: "Agenda", link: "/agenda" }],
  locales: {
    en: { lang: "en-US", description: "Setup, agenda and exercises.", nav: [{ text: "Agenda", link: "/en/agenda" }] },
  },
})
```

The pages of `en` live in `docs/en/`. Every fixed text, the legal row, the search box and `og:locale` follow the language of the page.

## Search engines and link previews

`siteUrl` is the public address of the docs without the path, for GitHub Pages `https://miragon.github.io`; the path comes from `DOCS_BASE`. It is required: without it a build stops with a message. From it the kit builds:

- **`sitemap.xml`** in the build, with every page as an absolute address including the base (`https://miragon.github.io/<repo>/getting-started`). VitePress appends page paths to the sitemap's `hostname` without the base, so the kit puts the base into `hostname`. The `sitemap` option overrides single fields.
- **A canonical link** on every page except the 404 page, in the form of the clean URLs: no `.html`, `guide/index.md` becomes `guide/`.
- **Link previews:** `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:locale` (from `lang`) and the Twitter card with title and description. Title and description are the page's own: VitePress takes `description` from the page's frontmatter and falls back to the global one, and writes the `meta description` itself.
- **Structured data:** a `WebSite` JSON-LD with the title, the address, the language and Miragon GmbH as publisher.

`ogImage` sets the preview image, 1200 × 630, as a path under `public/` (`"/og-image.png"`, the kit adds siteUrl and base) or as a https address. With it the Twitter card is the large one (`summary_large_image`); without it there is no image and the card is the small one (`summary`). The kit has no default image yet. A tag the site already sets in `head`, or a page in its frontmatter `head`, wins over the kit's.

Two things the kit cannot do for you:

- **robots.txt** only counts at the root of a domain. Under `miragon.github.io/<repo>/` it has no effect, so the kit does not write one.
- **Search Console:** submit `https://miragon.github.io/<repo>/sitemap.xml` there once: without a robots.txt nothing points search engines to it.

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

`query` adds parameters to the booking page, in the frame and in the links to Cal, for example the reference of a customer page: `:query="{ 'metadata[hubRef]': referenz }"`. Only strings of up to 500 characters count, and `embed`, `embedType` and `theme` stay fixed. A changed query reloads the frame, so a page that needs one renders the component once the query is there and keeps it. After a booking the component emits `booked`, without the booking's data:

```md
<CalBooking v-if="referenz" :people="contacts" :query="{ 'metadata[hubRef]': referenz }" @booked="reload" />
```

With at least 720px for the calendar, the component shows only the inside of Cal's booking box, flush with the other rows: in a 1024px wide frame Cal draws that box 760px wide in the middle, with the instance's 92px footer below (measured on cal.miragon.io, constants in the component). If the instance changes that layout, the cut-out shifts; with less room, Cal gets the full width and its own layout.

Cal lets only allowed origins frame a booking page: in `Miragon/ops`, `workloads/cal-diy/helmrelease.yaml`, `istio.framing.allUsers` lists the origins that may frame the booking pages of every user: the Miragon Hub, `http://localhost:5173` (the port of `vitepress dev`) and, planned, the customer pages under `https://*.on.miragon.io`. A new origin goes there once, not once per user. On any other origin the page does not load, and after 15 seconds the component shows a link to the booking page instead.

## Options

All options of `miragonDocs()` are typed and documented in [`src/config.ts`](https://github.com/Miragon/brand-toolbox/blob/main/kits/docs/packages/docs-starter/src/config.ts) (`MiragonDocsOptions`): `siteUrl` (required), `repo`, `ogImage`, `lang` (`en-US` or `de-DE`), `locales`, `siteTitle`, `githubStars`, `starPrompt`, `sponsor`, `socialLinks`, `branch`, `docsDir`, `footerMessage`, and pass-throughs for `head`, `markdown`, `vite`, `mermaid`, `srcExclude`, `rewrites`, `ignoreDeadLinks`, `sitemap`.

## License

MIT for the code. The Miragon name, logo and comet are trademarks of Miragon GmbH and not covered by it; see [LICENSE](LICENSE).
