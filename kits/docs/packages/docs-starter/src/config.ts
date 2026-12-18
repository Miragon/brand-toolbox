/**
 * Miragon-Doku-Kit: die ganze VitePress-Konfiguration einer Miragon-Doku.
 *
 * Paket @miragon/docs-starter (Miragon/brand-toolbox, kits/docs/). Ein Repo installiert es und
 * hält keine Kopie.
 *
 * Aufruf in docs/.vitepress/config.ts:
 *
 *   import { miragonDocs } from "@miragon/docs-starter"
 *
 *   export default miragonDocs({
 *     repo: "Miragon/bpmn-cli",
 *     siteUrl: "https://miragon.github.io",
 *     title: "Miragon bpmn-cli",
 *     description: "…",
 *     nav: [{ text: "Getting started", link: "/getting-started" }],
 *     sidebar: [{ text: "Start", items: [{ text: "Getting started", link: "/getting-started" }] }],
 *   })
 *
 * Ohne repo, etwa für ein privates Repo, fehlen Bearbeiten-Link, GitHub-Icon, Sterne und die Bitte.
 * locales gibt der Doku eine zweite Sprache unter /<schlüssel>/, mit Sprachmenü im Header.
 *
 * Fest im Kit: base aus DOCS_BASE, saubere URLs, Datum der letzten Änderung, Sitemap, je Seite
 * Canonical, Open Graph, Twitter-Card und WebSite-JSON-LD (seo.ts), Komet als Icon, zwei
 * theme-color, Geist vorgeladen, Shiki-Themes mit AA, Anker wie auf GitHub, Mermaid, Komet und
 * Produktname im Titel, Gliederung H2 und H3, lokale Suche, Bearbeiten-Link, GitHub mit Sternen im Header, Bitte um einen Stern oder ein Sponsoring am Seitenende, 404-Texte und die Rechtsleiste
 * (Copyright, Impressum, Datenschutz) auf jeder Seite. Die Farben kommen aus theme/miragon.css.
 */
import { copyFile, mkdir, readFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { mergeConfig, type DefaultTheme, type HeadConfig, type UserConfig } from "vitepress"
import { withMermaid } from "vitepress-plugin-mermaid"
import type { MermaidConfig } from "mermaid"
import { githubSlug } from "./slug.mjs"
import { miragonLegal, type MiragonLegal } from "./legal.js"
import { pruefeOgImage, pruefeSiteUrl, seoHead } from "./seo.js"

export { miragonLegal, type MiragonLegal, type MiragonLegalThemeConfig } from "./legal.js"

const PACKAGE_NAME = "@miragon/docs-starter"
const SPONSORS = "https://github.com/sponsors/Miragon"
const FAVICON = "logo/miragon-komet-blau.svg"
const FAVICON_FILE = fileURLToPath(new URL(`../assets/${FAVICON}`, import.meta.url))

function faviconInDev(base: string) {
  return {
    name: "miragon-docs-favicon",
    configureServer(server: { middlewares: { use: (path: string, handler: (req: unknown, res: { setHeader: (k: string, v: string) => void; end: (body: Buffer) => void }) => void) => void } }) {
      server.middlewares.use(`${base}${FAVICON}`, async (_req, res) => {
        res.setHeader("Content-Type", "image/svg+xml")
        res.end(await readFile(FAVICON_FILE))
      })
    },
  }
}

async function faviconInBuild(outDir: string) {
  const target = join(outDir, FAVICON)
  await mkdir(dirname(target), { recursive: true })
  await copyFile(FAVICON_FILE, target)
}

/** Optionen von miragonDocs. Was hier nicht steht, legt das Kit fest. */
export interface MiragonDocsOptions {
  /**
   * GitHub-Repo als "Miragon/<name>". Ergibt den Bearbeiten-Link, das GitHub-Icon, die Sterne und
   * die Bitte um einen Stern. Ohne, etwa bei einem privaten Repo, fehlen alle vier.
   */
  repo?: string
  /**
   * Öffentliche Adresse der Doku ohne Pfad, etwa "https://miragon.github.io". Den Pfad setzt
   * DOCS_BASE. Ergibt Sitemap, Canonical, og:url und die url im JSON-LD.
   */
  siteUrl: string
  /** Produktname, etwa "Miragon bpmn-cli". Steht im Titel jeder Seite. */
  title: string
  /** Name neben dem Komet. Standard: title ohne "Miragon ". false zeigt nur den Komet. */
  siteTitle?: string | false
  /** Ein Satz für die Beschreibung der Doku. Eine Seite mit description im Frontmatter nimmt ihre. */
  description: string
  /**
   * Bild der Linkvorschau (og:image, twitter:image), am besten 1200 × 630: ein Pfad unter public/
   * wie "/og-image.png" oder eine https-Adresse. Ohne steht keins da.
   */
  ogImage?: string
  /** Sprache der Seite und der festen Texte. Standard "en-US", "de-DE" stellt sie auf Deutsch. */
  lang?: "en-US" | "de-DE"
  /** Landingpage des Tools auf miragon.ai. Ergibt hinten in der Navigation den Link "miragon.ai". */
  productPage?: string
  /** Navigation oben. */
  nav?: DefaultTheme.NavItem[]
  /** Seitenleiste, als Liste oder je Pfad. */
  sidebar?: DefaultTheme.Sidebar
  /**
   * Sterne des Repos im Header neben dem GitHub-Icon und auf dem Knopf der Bitte um einen Stern.
   * Standard true, false zeigt nur das GitHub-Icon und die Bitte ohne Zahl.
   */
  githubStars?: boolean
  /** Bitte um einen Stern am Ende jeder Seite mit Seitenleiste. Standard true. */
  starPrompt?: boolean
  /** Knopf "Sponsor" neben "Star" in der Bitte, auf github.com/sponsors/Miragon. Standard true. */
  sponsor?: boolean
  /** Weitere Icons nach dem GitHub-Icon, etwa npm. */
  socialLinks?: DefaultTheme.SocialLink[]
  /** Zweig für den Bearbeiten-Link. Standard "main". */
  branch?: string
  /** Ordner der Doku im Repo, für den Bearbeiten-Link. Standard "docs". */
  docsDir?: string
  /** Ein Satz in der Rechtsleiste vor dem Copyright, etwa "Released under the MIT License." */
  footerMessage?: string
  /**
   * Weitere Sprachen, je Schlüssel ein Ordner der Doku: { en: { lang: "en-US", nav, sidebar } }
   * legt die Seiten unter en/ auf Englisch an. Die Doku selbst ist in lang, alle Sprachen stehen
   * im Sprachmenü.
   */
  locales?: Record<string, MiragonDocsLocale>

  // Durchgereicht und zusammengeführt wie bei `extends` in VitePress: Listen hängen sich an,
  // Objekte mischen sich, ein einzelner Wert ersetzt den des Kits.
  srcExclude?: UserConfig["srcExclude"]
  rewrites?: UserConfig["rewrites"]
  ignoreDeadLinks?: UserConfig["ignoreDeadLinks"]
  /** Weitere Einträge für den head, hinter denen des Kits. */
  head?: HeadConfig[]
  markdown?: UserConfig["markdown"]
  vite?: UserConfig["vite"]
  /** Ersetzt einzelne Angaben der Sitemap, etwa hostname. */
  sitemap?: UserConfig["sitemap"]
  /** Weitere Mermaid-Einstellungen. Die Farben kommen aus theme/miragon.css, nicht von hier. */
  mermaid?: MermaidConfig
}

/** Eine weitere Sprache der Doku, unter /<schlüssel>/. */
export interface MiragonDocsLocale {
  lang: "en-US" | "de-DE"
  /** Ein Satz für die Beschreibung in dieser Sprache. Standard: description der Doku. */
  description?: string
  nav?: DefaultTheme.NavItem[]
  sidebar?: DefaultTheme.Sidebar
}

export interface MiragonThemeConfig extends DefaultTheme.Config {
  miragon: { legal: MiragonLegal; github?: MiragonGitHub }
}

/** Repo und Sterne für den Knopf im Header (theme/GitHubStars.vue). */
export interface MiragonGitHub {
  link: string
  /** Zahl der Sterne im Header und auf dem Knopf der Bitte (githubStars). */
  showStars: boolean
  stars?: number
  /** Bitte um einen Stern am Ende jeder Seite mit Seitenleiste (theme/StarPrompt.vue), fehlt bei starPrompt: false. */
  prompt?: { title: string; text: string; button: string; sponsor?: { link: string; button: string } }
}

/**
 * Sterne beim Build: Die Zahl steht gleich im HTML. Im Browser holt theme/useStars.ts sie live
 * nach. Ohne Antwort in drei Sekunden steht der Knopf bis dahin ohne Zahl da.
 */
async function sterne(repo: string): Promise<number | undefined> {
  try {
    const antwort = await fetch(`https://api.github.com/repos/${repo}`, { signal: AbortSignal.timeout(3000) })
    if (!antwort.ok) return undefined
    const { stargazers_count } = (await antwort.json()) as { stargazers_count?: number }
    return stargazers_count
  } catch {
    return undefined
  }
}

const SPRACHEN = ["en-US", "de-DE"] as const

// Englisch sind die Texte von VitePress, dazu die aus Miragon/mcp-toolkit. Deutsch wie die Doku der CI.
const TEXTE = {
  "en-US": {
    label: "English",
    editLink: "Edit this page on GitHub",
    starPrompt: (name: string) => ({
      title: "Did this page help?",
      text: `A star on GitHub helps other teams find ${name}.`,
      button: "Star",
    }),
    sponsorButton: "Sponsor",
    lastUpdated: "Last updated",
    // Was passiert ist und was zu tun ist, im Satzbau statt „PAGE NOT FOUND“ und Zitat.
    notFound: {
      title: "This page doesn't exist",
      quote: "The link may be outdated. Search the docs, or start at the docs home.",
      linkLabel: "Go to the docs home",
      linkText: "Go to the docs home",
    },
    // Die Standardtexte von VitePress, ausgeschrieben: Unter einer deutschen Doku erbt eine englische
    // Sprache sonst die deutschen.
    themeConfig: {
      outline: { label: "On this page" },
      docFooter: { prev: "Previous page", next: "Next page" },
      returnToTopLabel: "Return to top",
      sidebarMenuLabel: "Menu",
      darkModeSwitchLabel: "Appearance",
      lightModeSwitchTitle: "Switch to light theme",
      darkModeSwitchTitle: "Switch to dark theme",
      langMenuLabel: "Change language",
      skipToContentLabel: "Skip to content",
    },
    search: {
      translations: {
        button: { buttonText: "Search", buttonAriaLabel: "Search" },
        modal: {
          displayDetails: "Display detailed list",
          resetButtonTitle: "Reset search",
          backButtonTitle: "Close search",
          noResultsText: "No results for",
          footer: {
            selectText: "to select",
            selectKeyAriaLabel: "enter",
            navigateText: "to navigate",
            navigateUpKeyAriaLabel: "up arrow",
            navigateDownKeyAriaLabel: "down arrow",
            closeText: "to close",
            closeKeyAriaLabel: "escape",
          },
        },
      },
    },
  },
  "de-DE": {
    label: "Deutsch",
    editLink: "Diese Seite auf GitHub bearbeiten",
    starPrompt: (name: string) => ({
      title: "Hat dir die Seite geholfen?",
      text: `Ein Stern auf GitHub hilft anderen Teams, ${name} zu finden.`,
      button: "Stern",
    }),
    sponsorButton: "Sponsern",
    lastUpdated: "Zuletzt aktualisiert",
    notFound: {
      title: "Diese Seite gibt es nicht",
      quote: "Der Link ist vielleicht veraltet. Durchsuche die Doku oder fang auf der Startseite an.",
      linkLabel: "Zur Startseite der Doku",
      linkText: "Zur Startseite der Doku",
    },
    themeConfig: {
      outline: { label: "Auf dieser Seite" },
      docFooter: { prev: "Vorherige Seite", next: "Nächste Seite" },
      returnToTopLabel: "Nach oben",
      sidebarMenuLabel: "Menü",
      darkModeSwitchLabel: "Erscheinungsbild",
      lightModeSwitchTitle: "Zu hellem Design wechseln",
      darkModeSwitchTitle: "Zu dunklem Design wechseln",
      langMenuLabel: "Sprache wechseln",
      skipToContentLabel: "Zum Inhalt springen",
    },
    search: {
      translations: {
        button: { buttonText: "Suchen", buttonAriaLabel: "Suchen" },
        modal: {
          displayDetails: "Detaillierte Liste anzeigen",
          resetButtonTitle: "Suche zurücksetzen",
          backButtonTitle: "Suche schließen",
          noResultsText: "Keine Ergebnisse für",
          footer: {
            selectText: "auswählen",
            selectKeyAriaLabel: "Enter",
            navigateText: "navigieren",
            navigateUpKeyAriaLabel: "Pfeil nach oben",
            navigateDownKeyAriaLabel: "Pfeil nach unten",
            closeText: "schließen",
            closeKeyAriaLabel: "Escape",
          },
        },
      },
    },
  },
} satisfies Record<(typeof SPRACHEN)[number], unknown>

// Markenschrift für Mermaid. Mermaid misst Text mit dieser Schrift, darum steht sie hier und nicht
// nur im CSS: Sonst passen Kästen und Beschriftung nicht zusammen.
const SCHRIFT = '"Geist Variable", "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'

/** base für GitHub Pages: DOCS_BASE (etwa "/bpmn-cli/") aus dem Workflow, lokal "/". */
function basis(wert: string | undefined): string {
  const pfad = (wert ?? "").trim()
  return pfad ? `/${pfad}/`.replace(/\/{2,}/g, "/") : "/"
}

type Sprache = (typeof SPRACHEN)[number]

function pruefeSprache(lang: string, option: string): Sprache {
  if (!SPRACHEN.includes(lang as Sprache)) {
    throw new Error(`miragonDocs: ${option} ist "${lang}", erlaubt sind ${SPRACHEN.join(" und ")}.`)
  }
  return lang as Sprache
}

/** Was in jeder Sprache anders ist: Navigation, feste Texte, Rechtsleiste und die Bitte um einen Stern. */
function sprachThemeConfig(
  lang: Sprache,
  inhalt: { nav?: DefaultTheme.NavItem[]; sidebar?: DefaultTheme.Sidebar },
  options: MiragonDocsOptions,
  repo: { url: string; stars?: number } | undefined,
): DefaultTheme.Config & Pick<MiragonThemeConfig, "miragon"> {
  const texte = TEXTE[lang]
  const nav = [...(inhalt.nav ?? [])]
  if (options.productPage) nav.push({ text: "miragon.ai", link: options.productPage })
  const mitSternen = repo && options.githubStars !== false
  const mitBitte = repo && options.starPrompt !== false
  return {
    nav,
    sidebar: inhalt.sidebar ?? [],
    ...(repo
      ? { editLink: { pattern: `${repo.url}/edit/${options.branch ?? "main"}/${options.docsDir ?? "docs"}/:path`, text: texte.editLink } }
      : {}),
    // Ein Datum in der Sprache der Seite („Oct 11, 2026“, „11.10.2026“), keine Uhrzeit.
    lastUpdated: { text: texte.lastUpdated, formatOptions: { dateStyle: "medium", forceLocale: true } },
    notFound: texte.notFound,
    ...texte.themeConfig,
    outline: { level: [2, 3], ...texte.themeConfig.outline },
    // Kein footer von VitePress: Er fehlt auf Seiten mit Seitenleiste. Die Rechtsleiste
    // (theme/LegalRow.vue) steht auf jeder Seite.
    // Texte und Links aus legal.ts.
    miragon: {
      legal: miragonLegal({ lang, message: options.footerMessage }),
      github:
        !mitSternen && !mitBitte
          ? undefined
          : {
              link: repo.url,
              showStars: Boolean(mitSternen),
              stars: mitSternen ? repo.stars : undefined,
              prompt: mitBitte
                ? {
                    ...texte.starPrompt(options.title.replace(/^Miragon\s+/, "")),
                    ...(options.sponsor === false ? {} : { sponsor: { link: SPONSORS, button: texte.sponsorButton } }),
                  }
                : undefined,
            },
    },
  }
}

export async function miragonDocs(options: MiragonDocsOptions): Promise<UserConfig<MiragonThemeConfig>> {
  const lang = pruefeSprache(options.lang ?? "en-US", "lang")
  if (options.repo !== undefined && !/^[\w.-]+\/[\w.-]+$/.test(options.repo)) {
    throw new Error(`miragonDocs: repo ist "${options.repo}", erwartet ist "Miragon/<name>".`)
  }
  const weitereSprachen = Object.entries(options.locales ?? {}).map(([schluessel, sprache]) => {
    if (!/^[a-z]{2}(-[a-z]{2})?$/.test(schluessel)) {
      throw new Error(`miragonDocs: locales hat den Schlüssel "${schluessel}", erwartet ist ein Sprachkürzel wie "en".`)
    }
    return { schluessel, ...sprache, lang: pruefeSprache(sprache.lang, `locales.${schluessel}.lang`) }
  })
  const siteUrl = pruefeSiteUrl(options.siteUrl)
  const ogImage = pruefeOgImage(options.ogImage)
  const base = basis(process.env.DOCS_BASE)
  // VitePress hängt die Pfade der Sitemap an hostname an, ohne base. Darum steht base hier mit drin.
  const startseite = `${siteUrl}${base}`
  const repo = options.repo
    ? {
        url: `https://github.com/${options.repo}`,
        stars: options.githubStars === false ? undefined : await sterne(options.repo),
      }
    : undefined
  const siteTitle = options.siteTitle ?? options.title.replace(/^Miragon\s+/, "")
  const spracheDerSeite = (relativePath: string): Sprache =>
    weitereSprachen.find(({ schluessel }) => relativePath.startsWith(`${schluessel}/`))?.lang ?? lang

  const kit: UserConfig<MiragonThemeConfig> = {
    base,
    lang,
    title: options.title,
    description: options.description,
    cleanUrls: true,
    // Aus der Git-Historie. Der Workflow holt sie ganz (fetch-depth: 0).
    lastUpdated: true,
    sitemap: { hostname: startseite },

    head: [
      // Das App-Icon von Miragon-Software: der grüne Komet auf der blauen Kachel, unverändert aus
      // der CI. Links im head bekommen die base nicht automatisch.
      ["link", { rel: "icon", type: "image/svg+xml", href: `${base}logo/miragon-komet-blau.svg` }],
      // Browser-Leiste: hell das Blau der Marke, dunkel Schwarz, wie die Doku der CI. Sie folgt dem
      // System, der Umschalter von VitePress ändert die Meta-Tags nicht. Meta-Tags kennen keine
      // CSS-Variablen, darum die Werte von --cd-blau und --cd-ui-seite (dunkel).
      ["meta", { name: "theme-color", content: "#335DE5", media: "(prefers-color-scheme: light)" }],
      ["meta", { name: "theme-color", content: "#1D1D1D", media: "(prefers-color-scheme: dark)" }],
    ],

    transformHead({ assets, pageData, title, description, head }) {
      // Geist vorladen. Der Dateiname hat einen Hash, ein fester Link im head findet ihn nicht.
      const geist = assets.find((file) => /geist-latin-wght-normal\.[\w-]+\.woff2$/.test(file))
      const vorladen: HeadConfig[] = geist ? [["link", { rel: "preload", href: geist, as: "font", type: "font/woff2", crossorigin: "" }]] : []
      const seite = { relativePath: pageData.relativePath, title, description, head }
      return [...vorladen, ...seoHead({ startseite, name: options.title, lang: spracheDerSeite(pageData.relativePath), ogImage }, seite)]
    },

    markdown: {
      // Codeblöcke liegen auf --cd-ui-abschnitt. Dort hält jede Token-Farbe dieser beiden Themes
      // 4,5:1, hell ab 4,72:1, dunkel ab 4,79:1 (Kommentare). github-light und github-dark nicht.
      theme: { light: "github-light-high-contrast", dark: "github-dark-default" },
      // Anker wie auf GitHub (slug.mjs), damit #anker-Links auf beiden Seiten treffen.
      anchor: { slugify: githubSlug },
    },

    // Mermaid für den Dev-Server vorbündeln: Es importiert CommonJS-Module, die
    // vitepress-plugin-mermaid nicht nennt, in 12 etwa elkjs und dayjs/plugin/duration. Ohne zeigt
    // `vitepress dev` etwa Gantt- und Use-Case-Diagramme nicht.
    vite: {
      optimizeDeps: { include: ["mermaid"], exclude: [PACKAGE_NAME] },
      plugins: [faviconInDev(base)],
    },

    buildEnd: (siteConfig) => faviconInBuild(siteConfig.outDir),

    // Mermaid misst mit der Markenschrift. neutral ist das graue Theme von Mermaid, die Farben der
    // CI legt theme/miragon.css über die Rollen darüber, im Dunkeln wie im Hellen.
    // look und layout halten das Aussehen von Mermaid 11, wie die App von designIQ: Ohne zeichnet
    // Mermaid 12 im Look neo und legt die Graphen mit ELK neu aus, jedes Diagramm sähe anders aus.
    // dagre steht je Diagrammtyp, der es bisher hatte. Ein layout für alle nähme Mindmaps
    // cose-bilkent und Swimlanes ihre Bahnen.
    mermaid: {
      theme: "neutral",
      look: "classic",
      flowchart: { layout: "dagre" },
      class: { layout: "dagre" },
      state: { layout: "dagre" },
      er: { layout: "dagre" },
      requirement: { layout: "dagre" },
      fontFamily: SCHRIFT,
      themeVariables: { fontFamily: SCHRIFT },
      sequence: { actorFontFamily: SCHRIFT, messageFontFamily: SCHRIFT, noteFontFamily: SCHRIFT },
    },

    themeConfig: {
      siteTitle,
      socialLinks: [...(repo ? [{ icon: "github" as const, link: repo.url }] : []), ...(options.socialLinks ?? [])],
      search: {
        provider: "local",
        options: {
          ...TEXTE[lang].search,
          ...(weitereSprachen.length
            ? { locales: Object.fromEntries(weitereSprachen.map((sprache) => [sprache.schluessel, TEXTE[sprache.lang].search])) }
            : {}),
        },
      },
      ...sprachThemeConfig(lang, options, options, repo),
    },

    // Jede weitere Sprache bringt ihre Navigation und Texte mit. VitePress ersetzt damit die Werte
    // der Doku für Seiten unter /<schlüssel>/, darum steht dort jeder Text, auch der englische.
    ...(weitereSprachen.length
      ? {
          locales: {
            root: { label: TEXTE[lang].label, lang },
            ...Object.fromEntries(
              weitereSprachen.map((sprache) => [
                sprache.schluessel,
                {
                  label: TEXTE[sprache.lang].label,
                  lang: sprache.lang,
                  link: `/${sprache.schluessel}/`,
                  ...(sprache.description ? { description: sprache.description } : {}),
                  themeConfig: sprachThemeConfig(sprache.lang, sprache, options, repo),
                },
              ]),
            ),
          },
        }
      : {}),
  }

  const durchgereicht = Object.fromEntries(
    Object.entries({
      srcExclude: options.srcExclude,
      rewrites: options.rewrites,
      ignoreDeadLinks: options.ignoreDeadLinks,
      head: options.head,
      markdown: options.markdown,
      vite: options.vite,
      sitemap: options.sitemap,
      mermaid: options.mermaid,
    }).filter(([, wert]) => wert !== undefined),
  )

  // withMermaid rendert ```mermaid-Blöcke als Diagramm.
  return withMermaid(mergeConfig(kit, durchgereicht) as UserConfig) as UserConfig<MiragonThemeConfig>
}
