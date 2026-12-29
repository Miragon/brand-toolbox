import { existsSync, statSync } from 'node:fs'
import { cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

/** The directory the deck goes into. It was absent or empty when claimed, so everything in it is ours. */
export class TargetDirectory {
  #existedBefore

  /** Refuses a path that holds something already. */
  static async claim(path) {
    if (!existsSync(path)) return new TargetDirectory(path, { existedBefore: false })
    if (!statSync(path).isDirectory()) throw new Error(`Refusing to scaffold: ${path} exists and is not a directory.`)
    if ((await readdir(path)).length > 0) throw new Error(`Refusing to scaffold: ${path} exists and is not empty.`)
    return new TargetDirectory(path, { existedBefore: true })
  }

  constructor(path, { existedBefore }) {
    this.path = path
    this.#existedBefore = existedBefore
  }

  async write(file, content) {
    await writeFile(await this.#prepare(file), content)
  }

  async writeJson(file, value) {
    await this.write(file, `${JSON.stringify(value, null, 2)}\n`)
  }

  async copyFrom(source, file) {
    await cp(source, await this.#prepare(file), { recursive: true })
  }

  async remove(file) {
    await rm(join(this.path, file), { force: true })
  }

  /** Undo a half-written deck, so a retry is not refused. */
  async rollback() {
    if (!this.#existedBefore) return rm(this.path, { recursive: true, force: true })
    for (const entry of await readdir(this.path).catch(() => [])) {
      await rm(join(this.path, entry), { recursive: true, force: true })
    }
  }

  async #prepare(file) {
    const destination = join(this.path, file)
    await mkdir(dirname(destination), { recursive: true })
    return destination
  }
}
