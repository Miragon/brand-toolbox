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
import { registerPlugin } from 'release-please'
import { ManifestPlugin } from 'release-please/build/src/plugin.js'
import { Merge } from 'release-please/build/src/plugins/merge.js'
import { BranchName } from 'release-please/build/src/util/branch-name.js'

const KIT_RELEASE_TITLE_PATTERN = 'chore(${component}): release ${branch}'

function kitOf(path) {
  const kit = path.match(/^kits\/([^/]+)\//)?.[1]
  if (!kit) throw new Error(`${path} is in no kit: only paths under kits/<kit>/ are released`)
  return kit
}

export class KitReleaseGroups extends ManifestPlugin {
  async run(candidates) {
    const candidatesByKit = Map.groupBy(candidates, (candidate) => kitOf(candidate.path))
    const kitPullRequests = []
    for (const [kit, kitCandidates] of candidatesByKit) {
      const merge = new Merge(this.github, this.targetBranch, this.repositoryConfig, {
        headBranchName: BranchName.ofGroupTargetBranch(kit, this.targetBranch).toString(),
        pullRequestTitlePattern: KIT_RELEASE_TITLE_PATTERN.replace('${component}', kit),
        forceMerge: true,
      })
      kitPullRequests.push(...(await merge.run(kitCandidates)))
    }
    return kitPullRequests
  }
}

export function registerKitReleaseGroups() {
  registerPlugin('kit-release-groups', (options) =>
    new KitReleaseGroups(options.github, options.targetBranch, options.repositoryConfig))
}
