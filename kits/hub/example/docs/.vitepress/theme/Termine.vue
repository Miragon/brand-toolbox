<!--
  Kundenseite, verwaltet von @miragon/hub-template (Profil kunde): die Seite „Termine“. Oben die nächsten Termine des
  Kunden, darunter die Buchung bei den Ansprechpartnern aus ../kundenseite.ts mit CalBooking aus @miragon/docs-starter.

  Termine und Referenz liefert /api/termine, die Netlify Function aus @miragon/hub-template, die den Miragon Hub fragt.
  Der Build legt sie nur dazu, wenn die Seite hinter dem Passwort liegt. Die Referenz geht als metadata[hubRef] an Cal,
  daran ordnet der Hub eine Buchung diesem Kunden zu. CalBooking entsteht erst nach der ersten Antwort und behält dann
  seine Referenz, denn eine neue lädt das iframe neu. Nur wenn sie älter als zwölf Stunden ist und noch nichts gebucht,
  holt die Seite eine frische, sobald sie wieder sichtbar wird: Der Hub nimmt eine Referenz 24 Stunden lang an (ADR 0022
  im Miragon Hub, F2).

  Nach einer Buchung lädt die Liste zwei Minuten lang alle 15 Sekunden neu, nur solange die Seite sichtbar ist.
  Umbuchen und Absagen gehen nur über die Einladung von Cal. Beim Bauen steht hier nur der Ladezustand.
-->
<script setup lang="ts">
import CalBooking from "@miragon/docs-starter/theme/CalBooking.vue"
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { ansprechpartner } from "../kundenseite"

// Ohne Referenz, etwa wenn der Hub nicht antwortet, bietet die Seite die Buchung trotzdem an, mit dem Hinweis, dass
// der Termin hier nicht erscheint (bestätigt am 2026-12-06, ADR 0022 im Miragon Hub, V2). false bliebe als Rückweg:
// Dann zeigt die Seite ohne Referenz nur den Hinweis mit „Erneut versuchen“.
const BUCHEN_OHNE_REFERENZ = true
const NACHLADEN_MS = 15_000
const NACHLADEN_DAUER_MS = 120_000
const REFERENZ_ERNEUERN_MS = 12 * 60 * 60_000

type Termin = { beginn: string; ende: string; berater: string }

const stand = ref<"laedt" | "da" | "fehler">("laedt")
const termine = ref<Termin[]>([])
const geantwortet = ref(false)
const referenz = ref<string | null>(null)
const gebucht = ref(false)
let referenzVon = 0
let nachladen: ReturnType<typeof setInterval> | undefined

const query = computed(() => (referenz.value ? { "metadata[hubRef]": referenz.value } : undefined))
const buchen = computed(() => geantwortet.value && (referenz.value !== null || BUCHEN_OHNE_REFERENZ))

const datum = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "long", day: "numeric", month: "long", year: "numeric" })
const uhrzeit = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" })
const zeilen = computed(() =>
  termine.value.map((termin, i) => {
    const beginn = new Date(termin.beginn)
    const ende = new Date(termin.ende)
    return {
      schluessel: `${termin.beginn}-${i}`,
      datum: datum.format(beginn),
      zeit: `${uhrzeit.format(beginn)}–${uhrzeit.format(ende)} Uhr`,
      dauer: `${Math.round((ende.getTime() - beginn.getTime()) / 60_000)} Min.`,
      berater: termin.berater,
    }
  }),
)

function gueltig(termin: unknown): termin is Termin {
  const t = termin as Termin
  if (typeof t?.beginn !== "string" || typeof t.ende !== "string" || typeof t.berater !== "string") return false
  return Date.parse(t.ende) > Date.parse(t.beginn)
}

async function laden({ neueReferenz = false } = {}) {
  if (stand.value === "fehler") stand.value = "laedt"
  try {
    const antwort = await fetch("/api/termine", { cache: "no-store", headers: { accept: "application/json" } })
    if (!antwort.ok) throw new Error(`/api/termine antwortet ${antwort.status}`)
    const daten = await antwort.json()
    termine.value = Array.isArray(daten?.termine) ? daten.termine.filter(gueltig) : []
    if (typeof daten?.referenz === "string" && !gebucht.value && (referenz.value === null || neueReferenz)) {
      referenz.value = daten.referenz
      referenzVon = Date.now()
    }
    stand.value = "da"
  } catch {
    // Beim Nachladen bleibt die Liste stehen, die beim ersten Laden kam.
    if (stand.value !== "da") stand.value = "fehler"
  } finally {
    geantwortet.value = true
  }
}

function nachBuchung() {
  gebucht.value = true
  if (referenz.value === null) return
  const bis = Date.now() + NACHLADEN_DAUER_MS
  clearInterval(nachladen)
  nachladen = setInterval(() => {
    if (Date.now() > bis) return clearInterval(nachladen)
    if (document.visibilityState === "visible") laden()
  }, NACHLADEN_MS)
}

function wiederSichtbar() {
  if (document.visibilityState !== "visible" || referenz.value === null || gebucht.value) return
  if (Date.now() - referenzVon > REFERENZ_ERNEUERN_MS) laden({ neueReferenz: true })
}

onMounted(() => {
  laden()
  document.addEventListener("visibilitychange", wiederSichtbar)
})
onBeforeUnmount(() => {
  clearInterval(nachladen)
  document.removeEventListener("visibilitychange", wiederSichtbar)
})
</script>

<template>
  <div class="kundenseite-termine">
    <h2>Eure nächsten Termine</h2>
    <p v-if="stand === 'laedt'" role="status">Eure Termine laden …</p>
    <div v-else-if="stand === 'fehler'" role="alert" class="kundenseite-hinweis">
      <p>Eure Termine lassen sich gerade nicht laden.</p>
      <button type="button" @click="laden()">Erneut versuchen</button>
    </div>
    <p v-else-if="!zeilen.length">Gerade ist nichts geplant.</p>
    <ul v-else class="kundenseite-liste">
      <li v-for="zeile in zeilen" :key="zeile.schluessel">
        <span class="kundenseite-datum">{{ zeile.datum }}</span>
        <span>{{ zeile.zeit }} ({{ zeile.dauer }}) mit {{ zeile.berater }}</span>
      </li>
    </ul>
    <p v-if="gebucht && referenz" role="status">Euer Termin erscheint hier in ein bis zwei Minuten.</p>

    <h2>Termin buchen</h2>
    <p v-if="!ansprechpartner.length">Eure Ansprechpartner tragen wir hier bald ein. Bis dahin erreicht ihr uns per Mail.</p>
    <template v-else-if="buchen">
      <p v-if="referenz === null" class="kundenseite-hinweis">
        Ein Termin, den ihr gerade hier bucht, erscheint nicht in der Liste oben. Die Einladung kommt wie immer per Mail.
      </p>
      <CalBooking :people="ansprechpartner" :query="query" @booked="nachBuchung" />
    </template>
    <div v-else-if="geantwortet" role="alert" class="kundenseite-hinweis">
      <p>Buchen geht hier gerade nicht.</p>
      <button type="button" @click="laden()">Erneut versuchen</button>
    </div>
    <p v-else role="status">Die Buchung lädt …</p>
    <p>Umbuchen oder absagen: über den Link in eurer Einladung.</p>
  </div>
</template>

<style scoped>
.kundenseite-liste {
  padding: 0;
  list-style: none;
}
.kundenseite-liste li {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  margin: 0;
  padding: 12px 0;
  border-bottom: 1px solid var(--cd-ui-linie);
}
.kundenseite-datum {
  min-width: 16rem;
  font-weight: 600;
}
.kundenseite-hinweis {
  color: var(--cd-ui-text-leise);
}
.kundenseite-hinweis p {
  margin: 8px 0;
}
.kundenseite-termine button {
  padding: 4px 14px;
  border: 1px solid var(--cd-ui-interaktion);
  border-radius: 999px;
  color: var(--cd-ui-interaktion);
  font-weight: 500;
}
.kundenseite-termine button:focus-visible {
  outline: 2px solid var(--cd-ui-fokus);
  outline-offset: 2px;
}
</style>
