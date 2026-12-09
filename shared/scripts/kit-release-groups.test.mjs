import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GitHub, Manifest, setLogger } from 'release-please'
import { PullRequestBody } from 'release-please/build/src/util/pull-request-body.js'
import { PullRequestTitle } from 'release-please/build/src/util/pull-request-title.js'
import { Version } from 'release-please/build/src/version.js'
import { BranchName } from 'release-please/build/src/util/branch-name.js'
import { registerKitReleaseGroups } from './kit-release-groups.mjs'

registerKitReleaseGroups()
const silent = () => {}
setLogger({ error: silent, warn: silent, info: silent, debug: silent, trace: silent })

// The repository's own release config, read from disk instead of from GitHub.
async function manifestOfThisRepo() {
  const github = await GitHub.create({ owner: 'Miragon', repo: 'brand-toolbox', defaultBranch: 'main', token: 'unused' })
  github.getFileContentsOnBranch = async (path) => {
    const parsedContent = readFileSync(path, 'utf8')
    return { sha: 'unused', content: Buffer.from(parsedContent).toString('base64'), parsedContent, mode: '100644' }
  }
  return Manifest.fromManifest(github, 'main', 'release-please-config.json', '.release-please-manifest.json')
}

async function candidate(manifest, path, version) {
  const strategy = (await manifest.getStrategiesByPath())[path]
  const component = await strategy.getComponent()
  return {
    path,
    config: manifest.repositoryConfig[path],
    pullRequest: {
      title: PullRequestTitle.ofComponentTargetBranchVersion(component, 'main', Version.parse(version)),
      body: new PullRequestBody([{ component, version: Version.parse(version), notes: `notes of ${path}` }]),
      labels: ['autorelease: pending'],
      headRefName: BranchName.ofComponentTargetBranch(component, 'main').toString(),
      version: Version.parse(version),
      draft: false,
      updates: [],
    },
  }
}

function kitReleaseGroups(manifest) {
  const plugin = manifest.plugins.at(-1)
  assert.equal(plugin.constructor.name, 'KitReleaseGroups', 'kit-release-groups is the last plugin in release-please-config.json')
  return plugin
}

// The pull requests release-please opens: every plugin of the config in turn.
async function releasePullRequests(manifest, candidates) {
  for (const plugin of manifest.plugins) candidates = await plugin.run(candidates)
  return candidates.map(({ pullRequest }) => pullRequest)
}

function rootLockfileVersionsAfter(pullRequest) {
  const lockfileUpdates = pullRequest.updates.filter((update) => update.path === 'package-lock.json')
  const lockfile = JSON.parse(lockfileUpdates.reduce(
    (content, update) => update.updater.updateContent(content),
    readFileSync('package-lock.json', 'utf8'),
  ))
  const versionOf = (path) => lockfile.packages[path].version
  return {
    toolkit: versionOf('kits/slidev/packages/toolkit'),
    hubTemplate: versionOf('kits/hub/packages/hub-template'),
    docsStarter: versionOf('kits/docs/packages/docs-starter'),
  }
}

// What release-please releases once the pull request is merged.
async function releasedTagsAfterMerging(manifest, pullRequest) {
  const merged = {
    headBranchName: pullRequest.headRefName,
    baseBranchName: 'main',
    number: 1,
    title: pullRequest.title.toString(),
    body: pullRequest.body.toString(),
    labels: pullRequest.labels,
    files: [],
    sha: 'abc1234',
  }
  const released = {}
  for (const [path, strategy] of Object.entries(await manifest.getStrategiesByPath())) {
    const releases = await strategy.buildReleases(merged, {
      groupPullRequestTitlePattern: manifest.groupPullRequestTitlePattern,
    })
    for (const release of releases) released[path] = release.tag.toString()
  }
  return released
}

test('the release config leaves the merging to kit-release-groups and rebuilds open release PRs', async () => {
  const manifest = await manifestOfThisRepo()
  kitReleaseGroups(manifest)
  assert.equal(manifest.separatePullRequests, true, 'separate-pull-requests: true')
  assert.ok(manifest.plugins.every((plugin) => plugin.merge !== true), 'node-workspace does not merge')
  assert.equal(manifest.alwaysUpdate, true, 'always-update: true')
})

test('the releases of one kit share one pull request on the kit branch', async () => {
  const manifest = await manifestOfThisRepo()
  const pullRequests = await kitReleaseGroups(manifest).run([
    await candidate(manifest, 'kits/slidev/packages/toolkit', '2.11.0'),
    await candidate(manifest, 'kits/hub/packages/hub-template', '0.5.0'),
    await candidate(manifest, 'kits/slidev/packages/validator', '0.11.0'),
  ])

  assert.deepEqual(
    pullRequests.map(({ pullRequest }) => [pullRequest.headRefName, pullRequest.title.toString()]),
    [
      ['release-please--branches--main--groups--slidev', 'chore(slidev): release main'],
      ['release-please--branches--main--groups--hub', 'chore(hub): release main'],
    ],
  )
})

test('a merged kit pull request releases every package in it and nothing else', async () => {
  const manifest = await manifestOfThisRepo()
  const [slidev, hub] = await kitReleaseGroups(manifest).run([
    await candidate(manifest, 'kits/slidev/packages/toolkit', '2.11.0'),
    await candidate(manifest, 'kits/slidev/plugin', '2.12.0'),
    await candidate(manifest, 'kits/hub/packages/hub-template', '0.5.0'),
  ])

  assert.deepEqual(await releasedTagsAfterMerging(manifest, slidev.pullRequest), {
    'kits/slidev/packages/toolkit': 'slidev-toolkit-v2.11.0',
    'kits/slidev/plugin': 'miragon-slidev-plugin-v2.12.0',
  })
  assert.deepEqual(await releasedTagsAfterMerging(manifest, hub.pullRequest), {
    'kits/hub/packages/hub-template': 'hub-template-v0.5.0',
  })
})

// Every package can be due alone, so each must be found again in a kit pull
// request with only its own release. A package whose tag has no component
// (include-component-in-tag: false) is not: release-please then expects the
// pull request on that package's own branch.
test('every package released alone gets its kit pull request and is released from it', async () => {
  const manifest = await manifestOfThisRepo()
  for (const path of Object.keys(manifest.repositoryConfig)) {
    const [only] = await kitReleaseGroups(manifest).run([await candidate(manifest, path, '9.9.9')])
    assert.equal(only.pullRequest.headRefName, `release-please--branches--main--groups--${path.split('/')[1]}`)
    assert.deepEqual(Object.keys(await releasedTagsAfterMerging(manifest, only.pullRequest)), [path])
  }
})

test('a kit pull request writes only its own kit\'s versions to the root package-lock.json', async () => {
  const manifest = await manifestOfThisRepo()
  const current = rootLockfileVersionsAfter({ updates: [] })
  const [slidev, hub] = await releasePullRequests(manifest, [
    await candidate(manifest, 'kits/slidev/packages/toolkit', '2.11.0'),
    await candidate(manifest, 'kits/hub/packages/hub-template', '0.5.0'),
  ])

  assert.deepEqual(rootLockfileVersionsAfter(slidev), { ...current, toolkit: '2.11.0' })
  assert.deepEqual(rootLockfileVersionsAfter(hub), { ...current, hubTemplate: '0.5.0' })
})

test('a release outside kits/ is refused', async () => {
  const manifest = await manifestOfThisRepo()
  const outside = { ...(await candidate(manifest, 'kits/docs/packages/docs-starter', '2.2.0')), path: 'shared' }
  await assert.rejects(kitReleaseGroups(manifest).run([outside]), /shared is in no kit/)
})
