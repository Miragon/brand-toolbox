<!--
  Miragon-Doku-Kit: persönliche Buchungsseiten von cal.miragon.io (Cal.diy), eingebettet. Eine Karte mit
  drei Zeilen: mit wem, wie lange, wann. Person und Dauer wählt man bei uns, Cal zeigt nur Monat und
  Uhrzeiten des gewählten Termintyps. Das Theme meldet die Komponente nicht an: Eine Seite, die sie
  braucht, importiert sie selbst.

    <script setup>
    import CalBooking from "@miragon/docs-starter/theme/CalBooking.vue"
    </script>

    <CalBooking :people="[{ name: 'Dominik Horn', role: 'Co-Founder', photo: '/team/dominik-horn.webp', calUser: 'dominik-horn',
      events: [{ slug: '15min', label: '15 Min' }, { slug: '30min', label: '30 Min' }] }]" />

  query hängt Parameter an die Adresse der Buchungsseite, an das iframe wie an den Link, etwa die Referenz einer
  Kundenseite als { "metadata[hubRef]": referenz }: nur Strings, je Wert höchstens 500 Zeichen, embed, embedType und
  theme bleiben fest (cal-adresse.mjs). Eine geänderte query lädt das iframe neu. Wer eine braucht, bindet die
  Komponente deshalb erst ein, wenn sie da ist, und ändert sie danach nicht mehr. Ohne query bleibt alles wie zuvor.

  Nach einer Buchung meldet die Komponente booked, ohne Daten: Die Buchung in bookingSuccessfulV2 (mit UID) liest sie
  nicht.

  Ohne embed.js: Das iframe spricht das Protokoll von Cal selbst. Die Seite meldet __iframeReady, wir
  schicken ihr das Aussehen (ui: ohne Details des Termintyps, ohne Rahmen, Farben der Seite) und
  parentKnowsIframeReady, erst dann wird sie sichtbar und meldet linkReady. Ihre Höhe meldet sie mit
  __dimensionChanged.

  Bündig: Ist das iframe 1024px breit, zeichnet Cal seine Box 760px breit in die Mitte, darunter 92px
  Fußzeile der Instanz (gemessen an cal.miragon.io). Bei genug Platz zeigen wir nur das Innere dieser
  Box, so steht der Kalender an der Kante der anderen Zeilen. Sonst bekommt Cal die volle Breite. Die
  Fußzeile schneiden wir in beiden Fällen ab: Impressum und Datenschutz stehen in der Rechtsleiste.

  Cal lässt sich nur von freigegebenen Origins einrahmen (Repo Miragon/ops, workloads/cal-diy/helmrelease.yaml,
  istio.framing.allUsers für die Buchungsseiten aller Benutzer: der Miragon Hub, http://localhost:5173 und, geplant,
  https://*.kunden.miragon.io). Meldet sich die Seite nicht binnen 15 Sekunden, etwa auf einem nicht freigegebenen Port oder
  in einem Deploy Preview, steht statt ihrer der Link auf Cal.
-->
<script setup lang="ts">
import { useData, withBase } from "vitepress"
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { calAdressen } from "./cal-adresse.mjs"

type CalEvent = { slug: string; label: string }
type CalPerson = { name: string; role: string; photo?: string; calUser: string; events: CalEvent[] }
const props = withDefaults(defineProps<{ people: CalPerson[]; calOrigin?: string; query?: Record<string, string> }>(), {
  calOrigin: "https://cal.miragon.io",
})
const emit = defineEmits<{ booked: [] }>()

// Der Namensraum steht im Namen des iframe und in ?embed=, Cal setzt ihn vor jedes Ereignis.
const NAMESPACE = "miragon"
const MIN_HEIGHT = 600
const MAX_HEIGHT = 4000
const READY_TIMEOUT_MS = 15_000
// Die Box von Cal in einem 1024px breiten iframe, ohne ihren Innenrand: siehe oben, „Bündig“.
const FLUSH_FRAME_WIDTH = 1024
const FLUSH_BOX_WIDTH = 760
const FLUSH_INSET = 20
const FLUSH_FOOTER = 92
const FLUSH_WIDTH = FLUSH_BOX_WIDTH - 2 * FLUSH_INSET

const TEXTS = {
  "de-DE": {
    who: "Mit wem?",
    duration: "Dauer",
    time: "Termin",
    pageOf: (name: string) => `Buchungsseite von ${name}`,
    loading: "Die Buchungsseite lädt …",
    failed: "Die Buchungsseite lädt hier gerade nicht.",
    bookOn: (name: string, host: string) => `Termin bei ${name} auf ${host} buchen`,
    openInTab: "In einem eigenen Tab öffnen",
  },
  "en-US": {
    who: "With whom?",
    duration: "Duration",
    time: "Time",
    pageOf: (name: string) => `Booking page of ${name}`,
    loading: "The booking page is loading …",
    failed: "The booking page does not load here right now.",
    bookOn: (name: string, host: string) => `Book a meeting with ${name} on ${host}`,
    openInTab: "Open in a new tab",
  },
}

const { isDark, lang } = useData()
const texts = computed(() => (lang.value.startsWith("de") ? TEXTS["de-DE"] : TEXTS["en-US"]))
const calHost = computed(() => new URL(props.calOrigin).host)

const selectedPerson = ref(0)
const selectedSlug = ref(props.people[0]?.events[0]?.slug)
// Das iframe gibt es erst im Browser, so lädt der Build nichts und das Theme stimmt von Anfang an.
const inBrowser = ref(false)
const slot = ref<HTMLElement>()
const iframe = ref<HTMLIFrameElement>()
const flush = ref(false)
const ready = ref(false)
const failed = ref(false)
const height = ref(MIN_HEIGHT)
let readyTimeout: ReturnType<typeof setTimeout> | undefined
let slotObserver: ResizeObserver | undefined

const person = computed(() => props.people[selectedPerson.value])
const event = computed(() => person.value.events.find((e) => e.slug === selectedSlug.value) ?? person.value.events[0])
const addresses = computed(() =>
  calAdressen({
    calOrigin: props.calOrigin,
    calUser: person.value.calUser,
    slug: event.value.slug,
    dark: isDark.value,
    namensraum: NAMESPACE,
    query: props.query,
  }),
)
const bookingPage = computed(() => addresses.value.link)
const embedUrl = computed(() => addresses.value.einbettung)

function selectPerson(index: number) {
  selectedPerson.value = index
  const offered = props.people[index].events
  if (!offered.some((e) => e.slug === selectedSlug.value)) selectedSlug.value = offered[0].slug
}

const frameStyle = computed(() => {
  if (failed.value) return { height: "0px", overflow: "hidden" }
  if (!flush.value) return { height: `${height.value - FLUSH_FOOTER}px`, overflow: "hidden" }
  return { width: `${FLUSH_WIDTH}px`, height: `${height.value - FLUSH_FOOTER - 2 * FLUSH_INSET}px`, overflow: "hidden" }
})
const iframeStyle = computed(() => {
  if (!flush.value) return { width: "100%", height: `${height.value}px` }
  const offset = (FLUSH_FRAME_WIDTH - FLUSH_BOX_WIDTH) / 2 + FLUSH_INSET
  return { position: "absolute", width: `${FLUSH_FRAME_WIDTH}px`, height: `${height.value}px`, left: `-${offset}px`, top: `-${FLUSH_INSET}px` }
})

// Cal bekommt die Farben der Seite, so geht sein Kalender ohne Kante in die Karte über.
function calAppearance() {
  const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const page = token("--cd-ui-seite")
  const colors = {
    "cal-brand": token("--cd-ui-interaktion"),
    "cal-brand-emphasis": token("--cd-ui-fokus"),
    "cal-brand-text": isDark.value ? page : "#FFFFFF",
    "cal-bg": page,
    "cal-bg-muted": page,
    "cal-border-subtle": "transparent",
  }
  return { hideEventTypeDetails: true, cssVarsPerTheme: { light: colors, dark: colors } }
}

// Solange die Seite nicht bereit ist, läuft die Frist: nach dem Laden und nach jedem Neuladen im iframe.
function awaitReady() {
  ready.value = false
  if (readyTimeout) return
  readyTimeout = setTimeout(() => {
    readyTimeout = undefined
    if (!ready.value) failed.value = true
  }, READY_TIMEOUT_MS)
}

function load() {
  clearTimeout(readyTimeout)
  readyTimeout = undefined
  failed.value = false
  awaitReady()
}

// Angenommen wird nur, was aus dem eigenen iframe und von Cal kommt, im eigenen Namensraum.
function receive(message: MessageEvent) {
  const frame = iframe.value?.contentWindow
  if (!frame || message.source !== frame || message.origin !== props.calOrigin) return
  const data = message.data
  if (typeof data !== "object" || data === null || data.originator !== "CAL") return
  const prefix = `CAL:${NAMESPACE}:`
  if (typeof data.fullType !== "string" || !data.fullType.startsWith(prefix)) return
  switch (data.fullType.slice(prefix.length)) {
    case "__iframeReady":
      frame.postMessage({ originator: "CAL", method: "ui", arg: calAppearance() }, props.calOrigin)
      frame.postMessage({ originator: "CAL", method: "parentKnowsIframeReady" }, props.calOrigin)
      awaitReady()
      break
    case "__dimensionChanged": {
      const reported = data.data?.iframeHeight
      if (typeof reported === "number" && Number.isFinite(reported) && reported > 0) height.value = Math.min(Math.ceil(reported), MAX_HEIGHT)
      break
    }
    case "linkReady":
      clearTimeout(readyTimeout)
      readyTimeout = undefined
      ready.value = true
      failed.value = false
      break
    case "linkFailed":
      failed.value = true
      break
    // Nur das Ereignis, nie seine Daten: Darin steht die Buchung mit UID.
    case "bookingSuccessfulV2":
      emit("booked")
      break
  }
}

watch(embedUrl, load)

onMounted(() => {
  window.addEventListener("message", receive)
  slotObserver = new ResizeObserver(([entry]) => (flush.value = entry.contentRect.width >= FLUSH_WIDTH))
  if (slot.value) slotObserver.observe(slot.value)
  inBrowser.value = true
  load()
})

onBeforeUnmount(() => {
  window.removeEventListener("message", receive)
  slotObserver?.disconnect()
  clearTimeout(readyTimeout)
})
</script>

<template>
  <div class="miragon-cal">
    <div class="miragon-cal-row">
      <span class="miragon-cal-key">{{ texts.who }}</span>
      <div class="miragon-cal-people" role="group" :aria-label="texts.who">
        <button
          v-for="(p, i) in people"
          :key="p.calUser"
          type="button"
          :aria-pressed="i === selectedPerson"
          class="miragon-cal-person"
          @click="selectPerson(i)"
        >
          <img v-if="p.photo" class="miragon-cal-photo" :src="withBase(p.photo)" alt="" width="44" height="44" />
          <span class="miragon-cal-person-text">
            <span class="miragon-cal-name">{{ p.name }}</span>
            <span class="miragon-cal-role">{{ p.role }}</span>
          </span>
        </button>
      </div>
    </div>

    <div class="miragon-cal-row">
      <span class="miragon-cal-key">{{ texts.duration }}</span>
      <div class="miragon-cal-durations" role="group" :aria-label="texts.duration">
        <button
          v-for="e in person.events"
          :key="e.slug"
          type="button"
          :aria-pressed="e.slug === event.slug"
          class="miragon-cal-duration"
          @click="selectedSlug = e.slug"
        >
          {{ e.label }}
        </button>
      </div>
    </div>

    <div class="miragon-cal-row">
      <span class="miragon-cal-key">{{ texts.time }}</span>
      <div ref="slot" class="miragon-cal-slot">
        <p v-if="failed" class="miragon-cal-notice">
          {{ texts.failed }}
          <a :href="bookingPage" target="_blank" rel="noopener noreferrer">{{ texts.bookOn(person.name, calHost) }}</a>
        </p>
        <div v-if="inBrowser" class="miragon-cal-frame" :style="frameStyle">
          <iframe
            :key="embedUrl"
            ref="iframe"
            :src="embedUrl"
            :name="`cal-embed=${NAMESPACE}`"
            :title="texts.pageOf(person.name)"
            :class="{ hidden: !ready }"
            :style="iframeStyle"
          />
          <div v-if="!ready && !failed" class="miragon-cal-loading" role="status">{{ texts.loading }}</div>
        </div>
        <p v-if="!failed" class="miragon-cal-open">
          <a :href="bookingPage" target="_blank" rel="noopener noreferrer">{{ texts.openInTab }}</a>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.miragon-cal {
  container-type: inline-size;
  margin: 16px 0 24px;
  border: 1px solid var(--cd-ui-linie);
  border-radius: 16px;
  background: var(--cd-ui-seite);
}
.miragon-cal-row {
  display: grid;
  grid-template-columns: 128px 1fr;
  gap: 24px;
  padding: 20px 24px;
}
.miragon-cal-row + .miragon-cal-row {
  border-top: 1px solid var(--cd-ui-linie);
}
/* Schmal: die Beschriftung steht über dem Inhalt. */
@container (max-width: 720px) {
  .miragon-cal-row {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
.miragon-cal-key {
  font-size: 14px;
  font-weight: 600;
  line-height: 36px;
}
.miragon-cal-people {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
}
.miragon-cal-person {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px 16px;
  border: 1px solid var(--cd-ui-linie);
  border-radius: 12px;
  background: var(--cd-ui-flaeche-hoch);
  color: var(--cd-ui-text);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.25s;
}
.miragon-cal-person:hover {
  border-color: var(--cd-ui-kontur);
}
.miragon-cal-person[aria-pressed="true"] {
  border-color: var(--cd-ui-interaktion);
  box-shadow: inset 0 0 0 1px var(--cd-ui-interaktion);
}
.miragon-cal-photo {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  object-fit: cover;
}
.miragon-cal-person-text {
  display: flex;
  flex-direction: column;
}
.miragon-cal-name {
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
}
.miragon-cal-role {
  font-size: 13px;
  line-height: 20px;
  color: var(--cd-ui-text-leise);
}
.miragon-cal-durations {
  display: inline-flex;
  justify-self: start;
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--cd-ui-linie);
  border-radius: 999px;
}
.miragon-cal-duration {
  padding: 4px 14px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--cd-ui-text-leise);
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
}
.miragon-cal-duration[aria-pressed="true"] {
  background: var(--cd-ui-interaktion);
  color: var(--cd-ui-seite);
}
.miragon-cal-person:focus-visible,
.miragon-cal-duration:focus-visible {
  outline: 2px solid var(--cd-ui-fokus);
  outline-offset: 2px;
}
.miragon-cal-slot {
  min-width: 0;
}
.miragon-cal-frame {
  position: relative;
}
.miragon-cal-frame iframe {
  display: block;
  border: 0;
}
.miragon-cal-frame iframe.hidden {
  visibility: hidden;
}
.miragon-cal-loading {
  position: absolute;
  inset: 0;
  padding: 32px;
  color: var(--cd-ui-text-leise);
}
.miragon-cal-notice {
  margin: 0;
  line-height: 36px;
}
.miragon-cal-open {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 20px;
}
.miragon-cal a {
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
