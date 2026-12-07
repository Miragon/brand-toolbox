// @ts-check
/**
 * Miragon-Doku-Kit: die zwei Adressen einer Buchungsseite von Cal für CalBooking.vue, ohne Vue und ohne Browser, damit
 * ein Test sie prüfen kann.
 *
 * link ist die Seite in einem eigenen Tab, einbettung die Adresse für das iframe. Eine query, etwa
 * { "metadata[hubRef]": referenz } von einer Kundenseite, hängt an beide an, kodiert mit URLSearchParams wie embed.js.
 * Ohne query sind beide Adressen Zeichen für Zeichen dieselben wie vor ihr.
 */

/** So lang darf ein Wert sein. So lang darf auch ein Wert in metadata bei Cal sein. */
export const QUERY_WERT_MAX = 500
const QUERY_SCHLUESSEL_MAX = 100
/** Diese Parameter setzt die Einbettung selbst, eine query ändert sie nicht. */
const FEST = new Set(["embed", "embedType", "theme"])

/**
 * @param {{ calOrigin: string, calUser: string, slug: string, dark: boolean, namensraum: string,
 *   query?: Record<string, string> }} buchung
 * @returns {{ link: string, einbettung: string }}
 */
export function calAdressen({ calOrigin, calUser, slug, dark, namensraum, query }) {
  const seite = `${calOrigin}/${calUser}/${slug}`
  const extra = new URLSearchParams()
  for (const [schluessel, wert] of Object.entries(query ?? {})) {
    if (typeof wert !== "string" || !wert || wert.length > QUERY_WERT_MAX) continue
    if (!schluessel || schluessel.length > QUERY_SCHLUESSEL_MAX || FEST.has(schluessel)) continue
    extra.append(schluessel, wert)
  }
  const anhang = extra.toString()
  const einbettung = new URLSearchParams({ embed: namensraum, embedType: "inline", theme: dark ? "dark" : "light" })
  return {
    link: anhang ? `${seite}?${anhang}` : seite,
    einbettung: `${seite}/embed?${einbettung}${anhang ? `&${anhang}` : ""}`,
  }
}
