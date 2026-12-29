/**
 * One state, two uses: the profile file decides what the speaker presents and
 * what the export contains.
 *
 * `hide: true` is evaluated while parsing, so a hidden slide never reaches the
 * client. That is exactly what we want for build and export, and exactly what
 * we do NOT want in dev, where the editor has to list the switched-off slides
 * so they can be switched back on. So:
 *
 *   dev   -> inject `data-profile-off`, keep the slide. The runtime skips it.
 *   build -> set `hide: true`. The slide is gone from the bundle and the PDF.
 *
 * Author intent is untouchable: a slide that already carries `hide: true` in
 * the markdown (a backup slide for the Q&A) is the author's decision, not the
 * speaker's. The addon never lists it and never changes it. It does carry an
 * id, though - `slide-ids --stamp` covers hidden slides as well, so that
 * deleting the `hide: true` line one day brings the slide back with the
 * identity it always had rather than as a new slide for everybody.
 *
 * Frontmatter keys are handed to the layout as props and unknown ones fall
 * through onto the layout's root element, so the injected keys are named
 * `data-*`: they land in the DOM as valid data attributes instead of stray
 * ones, and they are handy when debugging a slide. An authored `id:` is read
 * and then removed for the same reason.
 */
import { createIdAssigner, indexMarkdownFiles } from '../identity.mjs'
import { findProfilesRoot, hasCurrentFile, readProfile, resolveSpeaker } from '../profiles.mjs'
import { SlideMarker } from '../src/slide-marker.mjs'

/**
 * A local `.current` picks the profile while working on the deck, but it must
 * never quietly filter a build: someone would deploy a deck with slides
 * missing and not notice. Build and export take SLIDEV_PROFILE and nothing
 * else, so filtering a release is always a deliberate act.
 */
function selectSpeaker(profilesRoot: string, isDev: boolean) {
  const speaker = resolveSpeaker(profilesRoot, { allowCurrentFile: isDev })
  if (!speaker && !isDev && hasCurrentFile(profilesRoot))
    console.log('[speaker-profiles] .slidev-profiles/.current is ignored outside dev - pass SLIDEV_PROFILE=<name> to filter a build')
  return speaker
}

function readHiddenIds(profilesRoot: string, speaker: string | undefined) {
  return new Set<string>(speaker ? readProfile(profilesRoot, speaker).hidden : [])
}

export default function ({ filepath, mode }: { filepath: string, headmatter: Record<string, unknown>, mode?: string }) {
  const userRoot = filepath.replace(/[\\/][^\\/]+$/, '')
  const profilesRoot = findProfilesRoot(userRoot)
  const isDev = mode === 'dev'
  const speaker = selectSpeaker(profilesRoot, isDev)

  // Dev keeps every slide so the editor can show them. Build and export drop them.
  const removeHidden = process.env.SLIDEV_PROFILE_HIDE === '1' || !isDev
  const hiddenIds = readHiddenIds(profilesRoot, speaker)

  if (speaker)
    console.log(`[speaker-profiles] profile "${speaker}": ${hiddenIds.size} slide(s) off, ${removeHidden ? 'removed from this build' : 'skipped at runtime'}`)
  else
    console.log(`[speaker-profiles] no profile selected (${isDev ? 'set SLIDEV_PROFILE or .slidev-profiles/.current' : 'set SLIDEV_PROFILE'}) - showing the full deck`)

  const marker = new SlideMarker({ assigner: createIdAssigner(indexMarkdownFiles(userRoot)), hiddenIds, removeHidden })

  return [{
    name: 'speaker-profiles',
    transformRawLines(lines: string[]) {
      marker.startFile(lines)
    },
    transformSlide(content: string, frontmatter: any) {
      marker.mark(content, frontmatter)
      return undefined
    },
  }]
}
