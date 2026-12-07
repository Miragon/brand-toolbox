/**
 * Miragon-Doku-Kit: was Suchmaschinen und Linkvorschauen von jeder Seite brauchen.
 *
 * miragonDocs() setzt damit die Adresse der Sitemap und hängt je Seite im transformHead an:
 * Canonical, Open Graph, Twitter-Card und ein WebSite-JSON-LD. Die meta description je Seite
 * schreibt VitePress selbst (Frontmatter description, sonst die globale).
 *
 * Alle Adressen sind absolut: siteUrl, dann base, dann der Pfad der Seite in der Form von
 * cleanUrls (ohne .html, index als Ordner), wie VitePress ihn auch in die Sitemap schreibt.
 */
import type { HeadConfig } from "vitepress"

/** Herausgeber im JSON-LD. Fest, weil jede Doku mit dem Kit eine Miragon-Doku ist. */
const HERAUSGEBER = { "@type": "Organization", name: "Miragon GmbH", url: "https://miragon.io/" } as const

/**
 * Prüft siteUrl und gibt sie ohne Schrägstrich am Ende zurück. Erlaubt ist nur der Ursprung, etwa
 * "https://miragon.github.io": Den Pfad der Doku setzt DOCS_BASE, sonst stünde er doppelt da.
 */
export function pruefeSiteUrl(wert: string | undefined): string {
  const beispiel = `etwa siteUrl: "https://miragon.github.io"`
  if (wert === undefined) {
    throw new Error(
      `miragonDocs: siteUrl fehlt. Setze die öffentliche Adresse der Doku ohne Pfad, ${beispiel}. ` +
        `Ohne sie fehlen Sitemap, Canonical und og:url (siehe MIGRATION.md).`,
    )
  }
  if (!/^https:\/\/[^/?#@\s]+\/?$/.test(wert) || !URL.canParse(wert)) {
    throw new Error(`miragonDocs: siteUrl ist "${wert}", erwartet ist eine https-Adresse ohne Pfad, ${beispiel}. Den Pfad setzt DOCS_BASE.`)
  }
  return new URL(wert).origin
}

/** Prüft ogImage: eine https-Adresse oder ein Pfad unter public/, der mit "/" beginnt. */
export function pruefeOgImage(wert: string | undefined): string | undefined {
  if (wert === undefined) return undefined
  if (/^\/[^/]/.test(wert) || (URL.canParse(wert) && new URL(wert).protocol === "https:")) return wert
  throw new Error(`miragonDocs: ogImage ist "${wert}", erwartet ist ein Pfad unter public/ wie "/og-image.png" oder eine https-Adresse.`)
}

export interface SeoDerSite {
  /** siteUrl und base zusammen, mit "/" am Ende, etwa "https://miragon.github.io/bpmn-cli/". */
  startseite: string
  /** Name der Doku, wie title in miragonDocs. */
  name: string
  lang: "en-US" | "de-DE"
  /** Bild der Linkvorschau wie in ogImage, fehlt ohne. */
  ogImage?: string
}

/** Was transformHead von der Seite weitergibt. */
export interface SeoDerSeite {
  /** Pfad der Markdown-Datei nach rewrites, etwa "guide/index.md". */
  relativePath: string
  /** Titel im Tab, mit dem der Doku dahinter. */
  title: string
  /** Frontmatter description, sonst die globale. */
  description: string
  /** Was schon im head der Seite steht, aus head von miragonDocs und dem Frontmatter. */
  head: HeadConfig[]
}

/** Head-Einträge einer Seite. Was ihr head schon setzt, lässt das Kit weg, so behält die Doku das letzte Wort. */
export function seoHead(site: SeoDerSite, seite: SeoDerSeite): HeadConfig[] {
  const istFehlerseite = seite.relativePath === "404.md"
  const adresse = istFehlerseite ? undefined : seitenAdresse(site.startseite, seite.relativePath)
  const bild = site.ogImage && new URL(site.ogImage.replace(/^\//, ""), site.startseite).href

  const eintraege: HeadConfig[] = [
    ...(adresse ? [["link", { rel: "canonical", href: adresse }] satisfies HeadConfig] : []),
    og("og:type", "website"),
    og("og:site_name", site.name),
    og("og:title", seite.title),
    og("og:description", seite.description),
    ...(adresse ? [og("og:url", adresse)] : []),
    ...(bild ? [og("og:image", bild)] : []),
    og("og:locale", site.lang.replace("-", "_")),
    // Ohne Bild gibt es keine große Karte, dann die kleine.
    twitter("twitter:card", bild ? "summary_large_image" : "summary"),
    twitter("twitter:title", seite.title),
    twitter("twitter:description", seite.description),
    ...(bild ? [twitter("twitter:image", bild)] : []),
    ["script", { type: "application/ld+json" }, jsonLd(site)],
  ]
  return eintraege.filter((eintrag) => !schonImHead(seite.head, eintrag))
}

/** Adresse einer Seite: "index.md" ist die Startseite, "guide/index.md" der Ordner "guide/". */
function seitenAdresse(startseite: string, relativePath: string): string {
  const pfad = relativePath.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, "")
  return new URL(pfad, startseite).href
}

const og = (property: string, content: string): HeadConfig => ["meta", { property, content }]
const twitter = (name: string, content: string): HeadConfig => ["meta", { name, content }]

/** WebSite nach schema.org, nur mit dem, was das Kit sicher weiß. */
function jsonLd(site: SeoDerSite): string {
  const daten = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    url: site.startseite,
    inLanguage: site.lang,
    publisher: HERAUSGEBER,
  }
  // VitePress schreibt den Inhalt des script-Tags roh. "<" maskiert, damit kein "</script>" ihn beendet.
  return JSON.stringify(daten).replace(/</g, "\\u003c")
}

/** Gleicher meta-Name oder gleiche property, oder ein Canonical. */
function schonImHead(head: HeadConfig[], [tag, attribute]: HeadConfig): boolean {
  return head.some(([vorhandenerTag, vorhandene]) => {
    if (tag !== vorhandenerTag) return false
    if (tag === "link") return attribute.rel === "canonical" && vorhandene.rel === "canonical"
    if (tag === "meta") return (attribute.property ?? attribute.name) === (vorhandene.property ?? vorhandene.name)
    return false
  })
}
