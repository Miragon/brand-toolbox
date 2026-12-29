import { closeSync, mkdirSync, openSync, statSync, unlinkSync } from 'node:fs'
import path from 'node:path'
import { PROFILE_DIR } from './profile-directory.mjs'

const LOCK_NAME = '.stamp.lock'
const LOCK_STALE_MS = 60_000

/**
 * One stamping run at a time.
 *
 * Decks with a dev script per chapter are meant to be run several at once, and
 * two servers starting together on a deck that has unstamped slides would both
 * mint ids and both write. The loser of that race would hold ids in memory that
 * are not the ones on disk. Whoever does not get the lock skips: by the time it
 * matters the other run has written the ids, and stamping is idempotent anyway.
 */
export class StampLock {
  #file
  #handle

  constructor(profilesRoot) {
    this.#file = path.join(profilesRoot, PROFILE_DIR, LOCK_NAME)
  }

  /** Returns nothing when the lock is ours, otherwise why it is not. */
  take() {
    this.#createFolder()
    try {
      this.#create()
    }
    catch (error) {
      return error?.code === 'EEXIST' ? this.#takeOverStale() : error?.code ?? 'unknown'
    }
  }

  release() {
    try {
      closeSync(this.#handle)
      unlinkSync(this.#file)
    }
    catch {
      // best effort: a stale lock is cleared by the next run
    }
  }

  #create() {
    this.#handle = openSync(this.#file, 'wx')
  }

  /**
   * The very first stamp of a deck runs before anyone has made a profile, so
   * the directory the lock lives in may not exist yet. Creating it is not a
   * side effect: stamping IS the deck opting in, and the profiles land here.
   */
  #createFolder() {
    try {
      mkdirSync(path.dirname(this.#file), { recursive: true })
    }
    catch {
      // read-only, or a file in the way. Creating the lock reports it properly.
    }
  }

  /** A lock left behind by a killed process must not block the deck forever. */
  #takeOverStale() {
    try {
      if (Date.now() - statSync(this.#file).mtimeMs > LOCK_STALE_MS)
        unlinkSync(this.#file)
      this.#create()
    }
    catch {
      return 'busy'
    }
  }
}
