/**
 * Reading and writing the per-speaker profile files.
 *
 * One file per speaker, never a shared one: two speakers changing their
 * selection touch disjoint files, so git cannot put them in conflict. Arrays
 * are written sorted so diffs stay minimal. There is deliberately no
 * `updatedAt` field: it would be the one line that changes on every write and
 * would turn "same person, two machines, different slides" into a guaranteed
 * conflict carrying no information. Git already records the timestamp.
 */
import { ProfileDirectory } from './src/profile-directory.mjs'
import { SpeakerProfile } from './src/speaker-profile.mjs'

export { PROFILE_DIR } from './src/profile-directory.mjs'
export { SCHEMA_VERSION } from './src/speaker-profile.mjs'

/** Walk up from the deck root looking for the profile directory, then the repo root. */
export function findProfilesRoot(startDir) {
  return ProfileDirectory.nearestTo(startDir).root
}

export function profilePath(root, speaker) {
  return new ProfileDirectory(root).fileOf(speaker)
}

export function listProfiles(root) {
  return new ProfileDirectory(root).speakers
}

/** Which speaker are we? See `ProfileDirectory.currentSpeaker`. */
export function resolveSpeaker(root, options) {
  return new ProfileDirectory(root).currentSpeaker(options)
}

/** Is there a .current that we are deliberately ignoring? */
export function hasCurrentFile(root) {
  return new ProfileDirectory(root).hasCurrentFile
}

export function isValidName(name) {
  return SpeakerProfile.isValidName(name)
}

export function readProfile(root, speaker) {
  return { ...new ProfileDirectory(root).read(speaker) }
}

export function writeProfile(root, speaker, profile) {
  return { ...new ProfileDirectory(root).write(speaker, profile) }
}
