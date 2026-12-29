import type { SlideRoute } from '@slidev/types'
import { computed, ref } from 'vue'
import { RouteSlide } from './route-slide'

/**
 * The client-side truth while presenting and while editing.
 *
 * Initialised from the `data-profile-off` keys the preparser injected, then
 * owned by the editor: a toggle takes effect immediately (skip logic, greying
 * out) and is persisted to the profile file separately. That way editing does
 * not need a server restart per click, and the file stays the thing git tracks.
 */
export class SpeakerSelection {
  readonly hiddenIds = ref<Set<string>>(new Set())
  readonly knownIds = ref<string[]>([])
  readonly speaker = ref<string | null>(null)
  readonly editable = ref(false)
  readonly editorOpen = ref(false)
  readonly saveState = ref<'idle' | 'saving' | 'saved' | 'error'>('idle')
  readonly saveError = ref('')
  /** Toggled but not written to the profile file yet. */
  readonly dirty = ref(false)
  /**
   * True once we know where the selection comes from.
   *
   * `data-profile-off` is a snapshot from when the dev server parsed the deck, and
   * saving does not re-parse. So on a reload the frontmatter can be minutes out of
   * date, and the navigation watcher would skip slides the speaker has already
   * switched back on. Nothing navigates until the state endpoint has answered (or
   * failed, which is the built deck, where the selection is baked in anyway).
   */
  readonly ready = ref(false)
  readonly hiddenCount = computed(() => this.hiddenIds.value.size)

  #initialised = false
  #loading: Promise<void> | undefined

  initFromSlides(slides: SlideRoute[]) {
    if (this.#initialised)
      return
    this.#initialised = true
    const off = slides.map(route => new RouteSlide(route)).filter(slide => slide.id && slide.wasOff)
    this.hiddenIds.value = new Set(off.map(slide => slide.id!))
    this.dirty.value = false
  }

  isHidden(id: string | undefined) {
    return !!id && this.hiddenIds.value.has(id)
  }

  isSlideOff(slides: SlideRoute[], no: number) {
    return this.isHidden(new RouteSlide(slides[no - 1]).id)
  }

  toggle(id: string) {
    this.switchAll([id], { off: !this.hiddenIds.value.has(id) })
    this.dirty.value = true
  }

  hideAll(ids: string[]) {
    this.switchAll(ids, { off: true })
    this.dirty.value = true
  }

  switchAll(ids: string[], { off }: { off: boolean }) {
    const next = new Set(this.hiddenIds.value)
    for (const id of ids) {
      if (off)
        next.add(id)
      else
        next.delete(id)
    }
    this.hiddenIds.value = next
  }

  /**
   * Drift against the profile's `knownIds`: unknown means visible, so a slide
   * added on main shows up for every speaker instead of silently disappearing.
   *
   * Only additions. A deck can be run in pieces - the developer trainings have a
   * separate entry per chapter - and "gone" would then mean "not in this chapter",
   * which is true and useless. Ids that vanished are never dropped from `hidden`
   * either: the slide may come back on another branch.
   */
  drift(currentIds: string[]) {
    if (!this.knownIds.value.length)
      return { added: [] }
    const known = new Set(this.knownIds.value)
    return { added: currentIds.filter(id => !known.has(id)) }
  }

  /**
   * `/overview/` is its own page and does not render GlobalTop, so nothing there
   * would ever fetch the profile and every card would look switched on. Any
   * consumer can call this; the fetch happens once per window.
   */
  ensureLoaded() {
    this.#loading ??= this.#load()
    return this.#loading
  }

  async save(currentIds: string[]) {
    if (!this.speaker.value)
      return
    this.saveState.value = 'saving'
    this.saveError.value = ''
    try {
      const res = await fetch('/@speaker-profiles/save', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          speaker: this.speaker.value,
          hidden: [...this.hiddenIds.value],
          order: null,
          // Additive, never a replacement. Saving from a single-chapter run must
          // not shrink what this profile has already seen, or every slide of the
          // other chapters would count as new the next time the whole deck runs.
          knownIds: [...new Set([...this.knownIds.value, ...currentIds])],
        }),
      })
      const data = await res.json()
      if (!res.ok)
        throw new Error(data?.error ?? `HTTP ${res.status}`)
      this.knownIds.value = data.profile.knownIds
      this.dirty.value = false
      this.saveState.value = 'saved'
      setTimeout(() => { if (this.saveState.value === 'saved') this.saveState.value = 'idle' }, 2000)
    }
    catch (error: any) {
      this.saveState.value = 'error'
      this.saveError.value = String(error?.message ?? error)
    }
  }

  /**
   * In dev the profile FILE is the truth, not the frontmatter.
   *
   * `data-profile-off` is decided while parsing, so it is a snapshot from the
   * moment the dev server started. Saving changes the file but does not re-parse
   * the deck, so after a reload the frontmatter is stale. Seeding the client from
   * it would show slides as on that were switched off minutes ago - and the next
   * save would write that stale picture back and quietly undo the earlier work.
   * So whenever the endpoint answers, its profile wins over the frontmatter.
   */
  async #load() {
    // A built deck has no dev server and therefore no endpoint. Asking anyway
    // costs every viewer a 404 on every load, and any tool that treats a failed
    // request as a defect reports it - the BPM training's hub check flagged all
    // 14 of its decks. The selection is baked into the frontmatter at build time,
    // which is all a built deck needs.
    if (!import.meta.env.DEV) {
      this.ready.value = true
      return
    }
    try {
      const res = await fetch('/@speaker-profiles/state')
      if (!res.ok)
        return
      const data = await res.json()
      this.editable.value = !!data.editable
      this.speaker.value = data.speaker ?? null
      this.knownIds.value = data.profile?.knownIds ?? []
      if (data.profile) {
        this.hiddenIds.value = new Set<string>(data.profile.hidden ?? [])
        this.dirty.value = false
      }
    }
    catch {
      // built deck: no dev server, no editing. The selection is already baked in,
      // and the frontmatter seeded by initFromSlides is all there is.
    }
    finally {
      this.ready.value = true
    }
  }
}
