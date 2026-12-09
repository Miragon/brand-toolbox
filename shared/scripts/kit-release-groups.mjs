// A release-please plugin that opens one release pull request per kit: every
// package and plugin under kits/<kit>/ that is due for a release goes into the
// pull request on release-please--branches--<target>--groups--<kit>, so the
// kits release independently of each other. release-please reads that branch
// format already (its linked-versions plugin uses it), so a merged kit pull
// request is tagged and released without further help.
//
// It runs last in release-please-config.json, with separate-pull-requests:
// true so neither release-please nor node-workspace merges everything into
// one pull request first. The config's
// group-pull-request-title-pattern must parse the titles it writes.
//
// node-workspace hands the update of the root package-lock.json, with the
// versions of every kit, to whichever pull request comes first. Each kit pull
// request gets its own instead, with only its kit's versions, so merging one
// kit does not release another kit's versions into the lockfile.
import { registerPlugin } from 'release-please'
import { ManifestPlugin } from 'release-please/build/src/plugin.js'
import { Merge } from 'release-please/build/src/plugins/merge.js'
import { BranchName } from 'release-please/build/src/util/branch-name.js'
import { PackageLockJson } from 'release-please/build/src/updaters/node/package-lock-json.js'

const KIT_RELEASE_TITLE_PATTERN = 'chore(${component}): release ${branch}'

function kitOf(path) {
  const kit = path.match(/^kits\/([^/]+)\//)?.[1]
  if (!kit) throw new Error(`${path} is in no kit: only paths under kits/<kit>/ are released`)
  return kit
}

// node-workspace writes the path in any of these forms.
const isRootLockfile = (path) => ['package-lock.json', './package-lock.json', '/package-lock.json', '.package-lock.json'].includes(path)

function withoutRootLockfileUpdate(candidate) {
  const updates = candidate.pullRequest.updates.filter((update) => !isRootLockfile(update.path))
  return { ...candidate, pullRequest: { ...candidate.pullRequest, updates } }
}

function rootLockfileVersions(candidates) {
  const versions = new Map()
  for (const update of candidates.flatMap((candidate) => candidate.pullRequest.updates)) {
    if (isRootLockfile(update.path)) update.updater.versionsMap?.forEach((version, name) => versions.set(name, version))
  }
  return versions
}

function rootLockfileUpdate(versionsOfAllKits, kitCandidates) {
  const kitPackageNames = new Set(kitCandidates.map((candidate) => candidate.config.packageName))
  const versionsMap = new Map([...versionsOfAllKits].filter(([name]) => kitPackageNames.has(name)))
  if (versionsMap.size === 0) return []
  return [{ path: 'package-lock.json', createIfMissing: false, updater: new PackageLockJson({ versionsMap }) }]
}

class KitReleaseGroups extends ManifestPlugin {
  async run(candidates) {
    const versionsOfAllKits = rootLockfileVersions(candidates)
    const candidatesByKit = Map.groupBy(candidates.map(withoutRootLockfileUpdate), (candidate) => kitOf(candidate.path))
    const kitPullRequests = []
    for (const [kit, kitCandidates] of candidatesByKit) {
      const merge = new Merge(this.github, this.targetBranch, this.repositoryConfig, {
        headBranchName: BranchName.ofGroupTargetBranch(kit, this.targetBranch).toString(),
        pullRequestTitlePattern: KIT_RELEASE_TITLE_PATTERN.replace('${component}', kit),
        forceMerge: true,
      })
      const [kitPullRequest] = await merge.run(kitCandidates)
      kitPullRequest.pullRequest.updates.push(...rootLockfileUpdate(versionsOfAllKits, kitCandidates))
      kitPullRequests.push(kitPullRequest)
    }
    return kitPullRequests
  }
}

export function registerKitReleaseGroups() {
  registerPlugin('kit-release-groups', (options) =>
    new KitReleaseGroups(options.github, options.targetBranch, options.repositoryConfig, options.logger))
}
