// Inhalt dieser Kundenseite: der Kunde und seine Ansprechpartner bei Miragon. Die Startseite zeigt die
// Ansprechpartner, „Termine“ bietet dieselben zum Buchen an (README.md, „Inhalte pflegen“).

export const kunde = {"slug":"stadtwerke-musterstadt","name":"Stadtwerke Musterstadt"}

export type Ansprechpartner = {
  name: string
  role: string
  mail: string
  /** Benutzername auf cal.miragon.io. */
  calUser: string
  /** Terminarten: slug wie im Link von Cal, label für den Knopf. */
  events: { slug: string; label: string }[]
  /** Foto unter docs/public, etwa "/team/vorname-nachname.webp". */
  photo?: string
}

// Beispiel: die echte Buchungsseite von Dominik auf cal.miragon.io, eine Testbuchung landet in seinem Kalender. Die
// Mail ist ein Platzhalter.
export const ansprechpartner: Ansprechpartner[] = [
  {
    name: "Dominik Horn",
    role: "Co-Founder",
    mail: "dominik.horn@example.com",
    calUser: "dominik-horn",
    events: [
      { slug: "15min", label: "15 Min" },
      { slug: "30min", label: "30 Min" },
    ],
  },
]
