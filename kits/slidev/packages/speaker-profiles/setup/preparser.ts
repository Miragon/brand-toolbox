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
import { ActiveProfile } from '../src/active-profile.mjs'
import { DeckFolder } from '../src/deck-folder.mjs'
import { ProfileDirectory } from '../src/profile-directory.mjs'
import { SlideIdAssigner } from '../src/slide-id-assigner.mjs'
import { SlideMarker } from '../src/slide-marker.mjs'

export default function ({ filepath, mode }: { filepath: string, headmatter: Record<string, unknown>, mode?: string }) {
  const userRoot = filepath.replace(/[\\/][^\\/]+$/, '')
  const profile = new ActiveProfile(ProfileDirectory.nearestTo(userRoot), { isDev: mode === 'dev' })
  profile.announce()

  const marker = new SlideMarker({
    assigner: new SlideIdAssigner(new DeckFolder(userRoot).chaptersByHash),
    hiddenIds: profile.hiddenIds,
    removeHidden: profile.removesHidden,
  })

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
