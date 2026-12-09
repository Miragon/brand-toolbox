// Runs release-please the way googleapis/release-please-action does, but with
// the kit-release-groups plugin registered, which the action cannot load: first
// it tags and releases every merged release pull request, then it opens or
// updates one release pull request per kit. The released paths go to the step
// output paths_released for the publish job.
//
// Environment: RELEASE_PLEASE_TOKEN (the GitHub App token), GITHUB_REPOSITORY
// and GITHUB_OUTPUT, as set in release-please.yml.
import { appendFileSync } from 'node:fs'
import { GitHub, Manifest } from 'release-please'
import { registerKitReleaseGroups } from './kit-release-groups.mjs'

registerKitReleaseGroups()

const [owner, repo] = process.env.GITHUB_REPOSITORY.split('/')
const github = await GitHub.create({ owner, repo, token: process.env.RELEASE_PLEASE_TOKEN })
const loadManifest = () => Manifest.fromManifest(
  github,
  github.repository.defaultBranch,
  'release-please-config.json',
  '.release-please-manifest.json',
)

const releases = (await (await loadManifest()).createReleases()).filter(Boolean)
for (const release of releases) console.log(`released ${release.tagName}: ${release.url}`)
appendFileSync(process.env.GITHUB_OUTPUT, `paths_released=${JSON.stringify(releases.map((release) => release.path))}\n`)

const pullRequests = (await (await loadManifest()).createPullRequests()).filter(Boolean)
for (const pullRequest of pullRequests) console.log(`release pull request #${pullRequest.number}: ${pullRequest.title}`)
