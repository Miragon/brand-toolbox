<!--
  Miragon-Doku-Kit: persönliche Buchungsseiten von cal.miragon.io (Cal.diy), eingebettet. Oben wählst
  du die Person, darunter steht ihre Seite mit allen Terminarten. Das Theme meldet die Komponente nicht
  an: Eine Seite, die sie braucht, importiert sie selbst.

    <script setup>
    import CalBooking from "@miragon/docs-starter/theme/CalBooking.vue"
    </script>

    <CalBooking :people="[{ name: 'Dominik Horn', role: 'Co-Founder', photo: '/team/dominik-horn.webp', calUser: 'dominik-horn' }]" />

  Ohne embed.js: Das iframe spricht das Protokoll von Cal selbst. Die Seite meldet __iframeReady, wir
  antworten mit parentKnowsIframeReady, erst dann wird sie sichtbar und meldet linkReady. Ihre Höhe
  meldet sie mit __dimensionChanged, so gibt es keinen zweiten Scrollbalken.

  Cal lässt sich nur von freigegebenen Origins einrahmen (Repo Miragon/ops, workloads/cal-diy,
  istio.framing.users, je Benutzername). Meldet sich die Seite nicht binnen 15 Sekunden, etwa auf
  einem nicht freigegebenen Port oder in einem Deploy Preview, steht statt ihrer der Link auf Cal.
-->
<script setup lang="ts">
import { useData, withBase } from "vitepress"
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"

type CalPerson = { name: string; role: string; photo?: string; calUser: string }
const props = withDefaults(defineProps<{ people: CalPerson[]; calOrigin?: string }>(), {
  calOrigin: "https://cal.miragon.io",
})

// Der Namensraum steht im Namen des iframe und in ?embed=, Cal setzt ihn vor jedes Ereignis.
const NAMESPACE = "miragon"
const MIN_HEIGHT = 600
const MAX_HEIGHT = 4000
const READY_TIMEOUT_MS = 15_000

const TEXTS = {
  "de-DE": {
    people: "Ansprechpartner",
    meetingWith: (name: string) => `Termin bei ${name}`,
    pageOf: (name: string) => `Buchungsseite von ${name}`,
    loading: "Die Buchungsseite lädt …",
    failed: "Die Buchungsseite lädt hier gerade nicht.",
    bookOn: (name: string, host: string) => `Termin bei ${name} auf ${host} buchen`,
    openInTab: "In einem eigenen Tab öffnen",
  },
  "en-US": {
    people: "Contacts",
    meetingWith: (name: string) => `Meeting with ${name}`,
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

const selectedIndex = ref(0)
// Das iframe gibt es erst im Browser, so lädt der Build nichts und das Theme stimmt von Anfang an.
const inBrowser = ref(false)
const iframe = ref<HTMLIFrameElement>()
const ready = ref(false)
const failed = ref(false)
const height = ref(MIN_HEIGHT)
let readyTimeout: ReturnType<typeof setTimeout> | undefined

const person = computed(() => props.people[selectedIndex.value])
const bookingPage = computed(() => `${props.calOrigin}/${person.value.calUser}`)
const embedUrl = computed(() => {
  const query = new URLSearchParams({ embed: NAMESPACE, embedType: "inline", theme: isDark.value ? "dark" : "light" })
  return `${bookingPage.value}/embed?${query}`
})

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
function receive(event: MessageEvent) {
  const frame = iframe.value?.contentWindow
  if (!frame || event.source !== frame || event.origin !== props.calOrigin) return
  const message = event.data
  if (typeof message !== "object" || message === null || message.originator !== "CAL") return
  const prefix = `CAL:${NAMESPACE}:`
  if (typeof message.fullType !== "string" || !message.fullType.startsWith(prefix)) return
  switch (message.fullType.slice(prefix.length)) {
    case "__iframeReady":
      frame.postMessage({ originator: "CAL", method: "parentKnowsIframeReady" }, props.calOrigin)
      awaitReady()
      break
    case "__dimensionChanged": {
      const reported = message.data?.iframeHeight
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
  }
}

watch(embedUrl, load)

onMounted(() => {
  window.addEventListener("message", receive)
  inBrowser.value = true
  load()
})

onBeforeUnmount(() => {
  window.removeEventListener("message", receive)
  clearTimeout(readyTimeout)
})
</script>

<template>
  <div class="miragon-cal">
    <div class="miragon-cal-people" role="tablist" :aria-label="texts.people">
      <button
        v-for="(p, i) in people"
        :key="p.calUser"
        role="tab"
        :aria-selected="i === selectedIndex"
        :class="['miragon-cal-person', { selected: i === selectedIndex }]"
        @click="selectedIndex = i"
      >
        <img v-if="p.photo" class="miragon-cal-photo" :src="withBase(p.photo)" alt="" width="48" height="48" />
        <span class="miragon-cal-person-text">
          <span class="miragon-cal-name">{{ p.name }}</span>
          <span class="miragon-cal-role">{{ p.role }}</span>
        </span>
      </button>
    </div>

    <div class="miragon-cal-page" role="tabpanel" :aria-label="texts.meetingWith(person.name)">
      <p v-if="failed" class="miragon-cal-notice">
        {{ texts.failed }}
        <a :href="bookingPage" target="_blank" rel="noopener noreferrer">{{ texts.bookOn(person.name, calHost) }}</a>
      </p>
      <div v-if="inBrowser" :class="['miragon-cal-frame', { collapsed: failed }]">
        <iframe
          :key="embedUrl"
          ref="iframe"
          :src="embedUrl"
          :name="`cal-embed=${NAMESPACE}`"
          :title="texts.pageOf(person.name)"
          :class="{ hidden: !ready }"
          :style="{ height: `${height}px` }"
        />
        <div v-if="!ready && !failed" class="miragon-cal-loading" role="status">{{ texts.loading }}</div>
      </div>
      <p v-if="!failed" class="miragon-cal-open">
        <a :href="bookingPage" target="_blank" rel="noopener noreferrer">{{ texts.openInTab }}</a>
      </p>
    </div>
  </div>
</template>

<style scoped>
.miragon-cal {
  margin: 16px 0 24px;
}
.miragon-cal-people {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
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
.miragon-cal-person.selected {
  border-color: var(--cd-ui-interaktion);
  box-shadow: inset 0 0 0 1px var(--cd-ui-interaktion);
}
.miragon-cal-person:focus-visible {
  outline: 2px solid var(--cd-ui-fokus);
  outline-offset: 2px;
}
.miragon-cal-photo {
  flex-shrink: 0;
  width: 48px;
  height: 48px;
  border-radius: 50%;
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
.miragon-cal-frame {
  position: relative;
}
/* Nach einem Fehler bleibt das iframe im Layout, nur ohne Platz: Cal misst vor linkReady seine Größe. */
.miragon-cal-frame.collapsed {
  height: 0;
  overflow: hidden;
}
.miragon-cal-frame iframe {
  display: block;
  width: 100%;
  border: 0;
}
.miragon-cal-frame iframe.hidden {
  visibility: hidden;
}
.miragon-cal-loading {
  position: absolute;
  inset: 0;
  padding: 32px;
  border: 1px solid var(--cd-ui-linie);
  border-radius: 12px;
  background: var(--cd-ui-flaeche-hoch);
  color: var(--cd-ui-text-leise);
  text-align: center;
}
.miragon-cal-notice {
  padding: 16px 20px;
  border: 1px solid var(--cd-ui-linie);
  border-radius: 12px;
  background: var(--cd-ui-flaeche-hoch);
}
.vp-doc .miragon-cal-open {
  margin-top: 8px;
  font-size: 13px;
}
</style>
