/**
 * The dev-only half of the addon: the write path for the editor overlay, and
 * giving new slides their ids.
 *
 * A built SPA has no file system, so the endpoint simply does not exist there
 * and the overlay never turns editable. That is the gate: in the deployed deck
 * and in the presentation itself there is no UI to mis-click, only the skip
 * logic. Editing is unlocked with SLIDEV_PROFILE_EDIT=1.
 *
 * Stamping lives here rather than in an npm hook because a deck can have any
 * number of ways to start a dev server - the two developer trainings have one
 * script per chapter, eight and nine of them - and a `predev` hook would have to
 * be repeated in each and would be forgotten in one. Every one of them boots
 * this plugin.
 */
import { ProfileDirectory } from '../src/profile-directory.mjs'
import { ProfileEndpoints } from '../src/profile-endpoints.mjs'
import { StartupStamping } from '../src/startup-stamping.mjs'

const BASE = '/@speaker-profiles'

export default function (options: any) {
  const profiles = ProfileDirectory.nearestTo(options.userRoot as string)
  const endpoints = new ProfileEndpoints({ profilesRoot: profiles.root, editable: process.env.SLIDEV_PROFILE_EDIT === '1' })

  return {
    name: 'speaker-profiles:server',
    apply: 'serve' as const,
    configureServer(server: any) {
      // Not awaited: the server must come up regardless, and the file writes
      // reach the client through Vite's watcher like any other edit.
      void new StartupStamping({ entry: options.entry as string, profiles }).run()

      server.middlewares.use(`${BASE}/state`, (req: any, res: any) => endpoints.sendState(req, res))
      server.middlewares.use(`${BASE}/save`, (req: any, res: any) => endpoints.save(req, res))
    },
  }
}
