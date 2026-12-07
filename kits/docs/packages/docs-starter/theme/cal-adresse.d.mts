/**
 * Miragon-Doku-Kit: Typen zu cal-adresse.mjs, damit TypeScript den Import in CalBooking.vue auch
 * ohne allowJs kennt.
 */

/** So lang darf ein Wert einer query sein. */
export declare const QUERY_WERT_MAX: number

/** Link auf die Buchungsseite in einem eigenen Tab und Adresse für das iframe, beide mit der query. */
export declare function calAdressen(buchung: {
  calOrigin: string
  calUser: string
  slug: string
  dark: boolean
  namensraum: string
  query?: Record<string, string>
}): { link: string; einbettung: string }
