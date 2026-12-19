<script setup lang="ts">
/**
 * person — Trainer oder Speaker vorstellen (STATISCHE Welt, kein Mesh-Shader).
 *
 * Kopf wie `content`: Gradient-Balken, Eyebrow, Titel (ein Wort per `**…**`
 * hervorgehoben), darunter der Slot als ein Satz. Darunter eine Karte pro
 * Person: rundes Porträt mit Gradient-Ring, Name, Rolle, Kurzbio und Links.
 *   • Eine Person — eine breite Karte, linksbündig unter dem Kopf; das Porträt
 *     liegt auf der Kante des Titels.
 *   • Zwei oder drei — Karten nebeneinander, das Porträt ragt oben heraus.
 *
 * Frontmatter-Props:
 *   title     — Slide-Titel (reserviertes Slidev-Feld, kommt über `frontmatter`)
 *   eyebrow   — kleine Überzeile (optional)
 *   accent    — "blue" | "green" | "mixed" — Farbe des Balkens (default blue)
 *   speakers  — Liste: { name, role?, photo?, bio?, qr?, links?: [{ type?, icon?, label, href? }] }
 *               type: linkedin | github | web | mail | social; `icon` (Lucide-Klasse) überschreibt
 *               qr: eine URL oder `true` (dann der erste Link mit href); nur bei einer Person
 *   qrLabel   — Zeile unter dem QR-Code (default "Let's connect")
 * Slot: ein Satz unter dem Titel.
 *
 * Ältere Folien ohne `speakers` (name/role/photo, name2/role2/photo2) laufen
 * weiter: Bei einer Person wird der Slot dort wie bisher zur Bio in der Karte.
 */
import { computed, useSlots } from 'vue'
import { encode } from 'uqr'

interface SpeakerLink {
  type?: 'linkedin' | 'github' | 'web' | 'mail' | 'social'
  icon?: string
  label: string
  href?: string
}
interface Speaker {
  name: string
  role?: string
  photo?: string
  bio?: string
  qr?: string | boolean
  links?: SpeakerLink[]
}

const props = withDefaults(
  defineProps<{
    eyebrow?: string
    accent?: 'blue' | 'green' | 'mixed'
    speakers?: Speaker[]
    qrLabel?: string
    // Ältere Einzel-/Duo-Felder, nur noch für bestehende Folien.
    name?: string
    role?: string
    photo?: string
    name2?: string
    role2?: string
    photo2?: string
    frontmatter?: Record<string, unknown>
  }>(),
  { accent: 'blue', qrLabel: "Let's connect" },
)

const MAX_SPEAKERS = 3

const usesLegacyFields = computed(() => !props.speakers?.length)
const speakerList = computed<Speaker[]>(() => {
  if (!usesLegacyFields.value) return props.speakers!.slice(0, MAX_SPEAKERS)
  const legacy: Speaker[] = []
  if (props.name) legacy.push({ name: props.name, role: props.role, photo: props.photo })
  if (props.name2) legacy.push({ name: props.name2, role: props.role2, photo: props.photo2 })
  return legacy
})
const isSingle = computed(() => speakerList.value.length <= 1)
// Alte Einzel-Folien trugen die Bio im Slot: dort bleibt sie in der Karte.
const slotIsBio = computed(() => usesLegacyFields.value && isSingle.value)

const slots = useSlots()
const hasLead = computed(() => !slotIsBio.value && !!slots.default)

const title = computed(() => props.frontmatter?.title as string | undefined)
function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
}
// Nur `**Wort**` wird zur Hervorhebung, alles andere bleibt Text.
const titleHtml = computed(() =>
  title.value ? escapeHtml(title.value).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') : '',
)

// Literale Klassen, damit UnoCSS die Icons aus dieser Datei erzeugt.
const LINK_ICONS: Record<NonNullable<SpeakerLink['type']>, string> = {
  linkedin: 'i-lucide-linkedin',
  github: 'i-lucide-github',
  web: 'i-lucide-globe',
  mail: 'i-lucide-mail',
  social: 'i-lucide-at-sign',
}
function linkIcon(link: SpeakerLink) {
  return link.icon ?? LINK_ICONS[link.type ?? 'web']
}

// Base-Pfad respektieren (GitHub Pages baut unter /<repo>/): Runtime-Strings
// schreibt Vite nicht um.
function withBase(path?: string) {
  if (!path) return path
  if (/^https?:\/\//.test(path)) return path
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '')
}
function toInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '·'
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return (parts[0][0] + last).toUpperCase()
}
function onPhotoError(event: Event) {
  // Bild fehlt: das Bild ausblenden, die Initialen darunter übernehmen.
  ;(event.target as HTMLImageElement).style.display = 'none'
}

// QR-Code nur auf der Einzel-Folie: In der schmalen Gruppenkarte wäre er zu klein.
function qrTarget(speaker: Speaker) {
  if (!isSingle.value || !speaker.qr) return undefined
  if (typeof speaker.qr === 'string') return speaker.qr
  return speaker.links?.find((link) => link.href)?.href
}
// Ein Pfad aus allen dunklen Modulen, gezeichnet als SVG ohne Rand.
function toQrCode(target: string) {
  const { data } = encode(target, { border: 0, ecc: 'M' })
  let path = ''
  data.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) path += `M${x} ${y}h1v1h-1z`
  }))
  return { target, path, size: data.length }
}
const speakerCards = computed(() => speakerList.value.map((speaker) => {
  const target = qrTarget(speaker)
  return { speaker, qrCode: target ? toQrCode(target) : undefined }
}))

const gradientVar = computed(() => `var(--miragon-gradient-${props.accent})`)
</script>

<template>
  <div class="person-layout" :class="isSingle ? 'is-single' : 'is-group'" :style="{ '--p-grad': gradientVar, '--p-count': speakerList.length }">
    <div class="person-inner">
      <header v-if="title || eyebrow || hasLead" class="person-head">
        <span class="person-bar" aria-hidden="true"></span>
        <div v-if="eyebrow" class="person-eyebrow">{{ eyebrow }}</div>
        <h2 v-if="title" class="person-title" v-html="titleHtml"></h2>
        <div v-if="hasLead" class="person-lead"><slot /></div>
      </header>

      <div class="person-stage">
        <article v-for="{ speaker, qrCode } in speakerCards" :key="speaker.name" class="person-card">
          <div class="person-ring">
            <div class="person-frame">
              <span class="person-initials" aria-hidden="true">{{ toInitials(speaker.name) }}</span>
              <img v-if="speaker.photo" :src="withBase(speaker.photo)" :alt="speaker.name" class="person-photo" @error="onPhotoError" />
            </div>
          </div>
          <div class="person-body">
            <h3 class="person-name">{{ speaker.name }}</h3>
            <div v-if="speaker.role" class="person-role">{{ speaker.role }}</div>
            <p v-if="speaker.bio" class="person-bio">{{ speaker.bio }}</p>
            <div v-else-if="slotIsBio" class="person-bio"><slot /></div>
            <ul v-if="speaker.links?.length" class="person-links">
              <li v-for="link in speaker.links" :key="link.label">
                <component :is="link.href ? 'a' : 'span'" class="person-link" :href="link.href" :target="link.href ? '_blank' : undefined" :rel="link.href ? 'noopener' : undefined">
                  <span :class="linkIcon(link)" aria-hidden="true"></span>{{ link.label }}
                </component>
              </li>
            </ul>
          </div>
          <aside v-if="qrCode" class="person-qr">
            <div class="person-qr-tile">
              <svg :viewBox="`0 0 ${qrCode.size} ${qrCode.size}`" role="img" :aria-label="`QR code: ${qrCode.target}`" shape-rendering="crispEdges">
                <path :d="qrCode.path" />
              </svg>
            </div>
            <div class="person-qr-label">{{ qrLabel }}</div>
          </aside>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.person-layout {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--miragon-ground);
  color: var(--miragon-text-primary);
  display: flex;
  align-items: stretch;
}

/* Kopf und Karten stehen als eine Gruppe in der Mitte: der Titel sitzt dadurch
   tiefer als auf einer Content-Folie, und unten bleibt kein leeres Band. */
.person-inner {
  width: 100%;
  max-width: 68rem;
  margin: 0 auto;
  padding: 1.75rem 5rem var(--miragon-footer-safe);
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* --- Kopf: wie content ---------------------------------------------------- */
.person-bar {
  display: block;
  width: 3.5rem;
  height: 0.35rem;
  border-radius: 999px;
  background: var(--p-grad);
  margin-bottom: 0.75rem;
}
.person-eyebrow {
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--miragon-accent);
  margin-bottom: 0.75rem;
}
.person-title {
  font-size: 33.66px;
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--miragon-text-primary);
  margin: 0;
}
.person-title :deep(strong) {
  font-weight: 800;
  color: var(--miragon-accent);
}
.person-lead :deep(p) {
  font-size: 1.1rem;
  line-height: 1.5;
  color: var(--miragon-text-secondary);
  margin: 0.6rem 0 0;
  max-width: 48rem;
}

/* --- Karte (geteilt) ------------------------------------------------------ */
/* Die Fläche ist die Surface-Rolle wie bei <Card>; oben ein feiner
   Gradient-Strich als einziger Marken-Akzent der Karte. */
.person-card {
  position: relative;
  border-radius: 1rem;
  border: 1px solid var(--miragon-line);
  background: var(--miragon-gradient-mixed) top / 100% 0.3rem no-repeat, var(--miragon-surface);
  box-shadow: 0 8px 20px color-mix(in srgb, var(--miragon-shadow) 8%, transparent);
}
.person-ring {
  flex: none;
  width: var(--p-ring);
  padding: 0.22rem;
  border-radius: 50%;
  background: var(--miragon-gradient-mixed);
}
.person-frame {
  position: relative;
  aspect-ratio: 1;
  border-radius: 50%;
  overflow: hidden;
  border: 0.22rem solid var(--miragon-surface);
  background: var(--miragon-gradient-blue);
  display: grid;
  place-items: center;
}
.person-initials {
  font-size: calc(var(--p-ring) * 0.3);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--miragon-on-colour);
}
.person-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 20%;
}
.person-name {
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1.1;
  color: var(--miragon-text-primary);
  margin: 0;
}
.person-role {
  font-weight: 600;
  color: var(--miragon-accent);
  margin-top: 0.3rem;
}
.person-bio,
.person-bio :deep(p) {
  line-height: 1.5;
  color: var(--miragon-text-secondary);
}
.person-bio :deep(p) {
  margin: 0;
}
.person-links {
  list-style: none;
  padding: 0;
  margin: 1rem 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}
.person-links li {
  margin: 0;
  padding: 0;
}
.person-links li::before {
  content: none;
}
.person-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  border: 1px solid var(--miragon-line);
  background: var(--miragon-surface);
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--miragon-text-primary);
  text-decoration: none;
}
.person-link > span {
  font-size: 0.95rem;
  color: var(--miragon-accent);
}

/* ═══════════ Eine Person: breite Karte, linksbündig ═══════════ */
.is-single {
  --p-ring: 8.5rem;
}
.is-single .person-stage {
  margin-top: 2rem;
  /* Der Ring liegt auf der Titelkante, die Karte beginnt in seiner Mitte. */
  padding-left: calc(var(--p-ring) / 2);
}
.is-single .person-card {
  min-height: 10.5rem;
  display: flex;
  align-items: center;
  padding: 1.75rem 2.25rem 1.75rem calc(var(--p-ring) / 2 + 1.75rem);
}
.is-single .person-ring {
  position: absolute;
  left: calc(var(--p-ring) / -2);
  top: 50%;
  transform: translateY(-50%);
}
.is-single .person-name {
  font-size: 1.75rem;
}
.is-single .person-role {
  font-size: 1rem;
}
.is-single .person-bio {
  font-size: 1.1rem;
  margin: 0.75rem 0 0;
  max-width: 40rem;
}
.is-single .person-body {
  flex: 1;
  min-width: 0;
}
/* QR-Code als rechte Spalte der Karte, durch eine gestrichelte Linie getrennt. */
.person-qr {
  flex: none;
  align-self: stretch;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  margin-left: 2rem;
  padding-left: 2rem;
  border-left: 1px dashed var(--miragon-line);
}
/* Die Kachel bleibt in beiden Modi hell, damit der Code scanbar bleibt. */
.person-qr-tile {
  width: 6.5rem;
  padding: 0.45rem;
  border-radius: 0.5rem;
  background: var(--miragon-white);
  border: 1px solid var(--miragon-line);
}
.person-qr-tile svg {
  display: block;
  width: 100%;
  height: auto;
  fill: var(--miragon-black);
}
.person-qr-label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--miragon-text-muted);
}

/* ═══════════ Zwei oder drei: Karten nebeneinander ═══════════ */
.is-group {
  --p-ring: 5.75rem;
}
.is-group .person-stage {
  /* Platz für das oben herausragende Porträt. */
  margin-top: calc(1.75rem + var(--p-ring) / 2);
  display: grid;
  grid-template-columns: repeat(var(--p-count), minmax(0, 1fr));
  gap: 2rem;
}
.is-group .person-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 0 1.5rem 1.25rem;
}
.is-group .person-ring {
  margin-top: calc(var(--p-ring) / -2);
}
.is-group .person-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.is-group .person-name {
  font-size: 1.3rem;
  margin-top: 0.75rem;
}
.is-group .person-role {
  font-size: 0.9rem;
}
.is-group .person-bio {
  font-size: 0.95rem;
  margin: 0.5rem 0 0;
  /* Die Links liegen in allen Karten auf einer Linie, egal wie lang die Bio ist. */
  flex: 1 0 auto;
}
.is-group .person-links {
  justify-content: center;
  margin-top: 0.9rem;
}
</style>
