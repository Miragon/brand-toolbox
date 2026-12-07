// Kundenseite, verwaltet von @miragon/hub-template (Profil kunde): Änderungen gehören dorthin, nicht in diese Kopie.
// Name und Slug des Kunden stehen in ./kundenseite.ts.
import { miragonDocs } from "@miragon/docs-starter"
import { kunde } from "./kundenseite"

// VitePress schreibt den Titel ungeschützt in ein Skript im HTML jeder Seite und den Namen oben links als HTML. Darum
// kein < oder > im Namen, & dort als Entity, und die Beschreibung (ein Meta-Tag, ebenso ungeschützt) ohne den Namen.
if (/[<>]/.test(kunde.name)) throw new Error("kundenseite.ts: Der Name des Kunden darf weder < noch > enthalten.")

export default miragonDocs({
  repo: `Miragon/hub-${kunde.slug}`,
  // Die Adresse der Kundenseite (ADR 0022 im Miragon Hub, Entscheidung 25). docs-starter 2 braucht sie für Sitemap,
  // Canonical und og:url, alles hinter dem Passwort.
  siteUrl: `https://${kunde.slug}.on.miragon.io`,
  title: kunde.name,
  siteTitle: kunde.name.replaceAll("&", "&amp;"),
  description: "Ergebnisse, Ansprechpartner und Termine der Zusammenarbeit mit Miragon",
  lang: "de-DE",
  githubStars: false,
  starPrompt: false,
  nav: [
    { text: "Ergebnisse", link: "/ergebnisse/" },
    { text: "Termine", link: "/termine" },
  ],
}).then((config) => {
  // Eine Kundenseite verlinkt nie ihr Repo: kein GitHub-Icon, kein „Diese Seite auf GitHub bearbeiten“.
  delete config.themeConfig!.socialLinks
  delete config.themeConfig!.editLink
  return config
})
