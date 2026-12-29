# .github — CI, release and supply-chain automation

The workflows that keep the template building, releasing and secure. All actions are pinned to a commit SHA; workflows run at least privilege (`contents: read` unless they need more).

## Workflows

| File | Name | Trigger | Does |
|---|---|---|---|
| `ci.yml` | CI | push to `main`, every PR, manual | `npm ci`, `npm run lint` (oxlint), `npm run check:release` (every package has the same release setup), `npm run test:release` (release PRs are grouped per kit), `npm run test:structure` (no module-level functions outside a short list), `check:ids`, `slidev build` of the reference deck, then `npm run verify:source`. No browser involved. A required CI status (`build`). The deck CI that scaffolded decks get is a separate file, `kits/slidev/.github/workflows/ci.yml`, which GitHub never runs here. |
| `release-please.yml` | Release | push to `main`, manual | **Template-only.** Maintains one release PR per kit from conventional commits (see below); on merge, cuts the tags/GitHub releases of that kit and publishes every released package under `kits/*/packages/*` to npm. The Claude Code plugins `miragon-slidev` and `miragon-hub` also have release lines (tag + `kits/<kit>/plugin/.claude-plugin/plugin.json` + CHANGELOG bump) but are **not** published to npm — their marketplaces serve them straight from git. |
| `pin-check.yml` | Pin Check | push to `main`, every PR, manual | Fails if any `package.json` reintroduces a version range, wildcard, dist-tag or mutable git ref ([`Miragon/actions/pin-npm-dependencies`](https://github.com/Miragon/actions/tree/main/pin-npm-dependencies)). |
| `validate-plugins.yml` | Validate Plugins | push to `main`, every PR, manual | Runs `claude plugin validate --strict` with a pinned Claude Code version for `.claude-plugin/marketplace.json` and for every folder with a `.claude-plugin/plugin.json`, so a new plugin is covered without editing the workflow. Names the plugins that fail. Then checks the layout, frontmatter and length of every skill with `Miragon/actions/validate-agent-skills`. Needs no login and no API key. |
| `pr-title.yml` | PR Title | PR opened / edited | **Template-only.** Validates the PR title as a conventional-commit subject (`feat:`, `fix:`, `chore:`, …) so squash-merges give release-please a clean history. |
| `scaffold-test.yml` | Scaffold Test | push to `main`, every PR, manual | **Template-only.** Runs the `create-slidev-deck` structural smoke test, then scaffolds a deck and checks it installs, builds and verifies with the toolkit pulled from npm. Also builds the customer page example `kits/hub/example` with secrets in the environment and checks that none of them reaches the site, runs its Netlify build (`hub-template bauen`) against a local stand-in for a protected domain, builds what `hub-template new` writes for a customer name with `&`, quotes and braces, and builds the example page of the `hub-ergebnis` skill in a new customer page and runs the skill's checks there (`test:beispiel` of `hub-template`). `npm test` of `hub-template` also holds that skill to the customer page template (`test/skill.test.mjs`), the customer page CI to the rulesets its repo gets (`test/ci.test.mjs`), and runs the daily check `hub-template nachpruefen` against a local stand-in (`test/nachpruefen.test.mjs`). |
| `slidev-compatibility.yml` | Slidev compatibility | push to `main`, every PR, every Monday, manual | **Template-only.** Scaffolds a deck, installs it with the toolkit, validator and speaker profiles packed from this checkout and the latest `@slidev/cli` older than the 7-day cooldown in `.npmrc`, and builds it. If the install fails, it retries once with an 8-day cooldown: packages released together can pass the 7 days minutes apart, and until all have, npm finds no matching version. The reference deck pins Slidev exactly, so this is where a Slidev release that breaks the toolkit shows up first. Its check is named `Build sample deck on latest Slidev`. |
| `docs-test.yml` | Docs Test | push to `main`, every PR, manual | **Template-only.** Runs the `@miragon/docs-starter` tests (config, Mermaid colours, example and landing builds), then `test:tarball`: a site outside the workspace installs the packed tarball, builds, and serves the theme in the dev server. A required status (`docs-starter`), so a Dependabot PR that breaks the docs kit is not auto-merged. |
| `dependabot-automerge-eligibility.yml` | Dependabot auto-merge eligibility | every PR (acts on Dependabot's only) | Labels Dependabot PRs whose highest bump is a patch or a minor `auto-merge`. Majors stay manual. |
| `dependabot-automerge.yml` | Dependabot auto-merge | after Dependabot auto-merge eligibility | Arms GitHub's native auto-merge (squash) on a labelled PR. It only expresses intent: the required checks on `main` decide when the merge happens. In this repo it arms it with the release-please App's token, so the merge is the App's and its push starts `release-please.yml`; a merge made with `GITHUB_TOKEN` starts no workflow, and runtime bumps (`fix(deps)`) would wait for the next manual merge to be released. A derived repo has no release and falls back to `GITHUB_TOKEN`. |

## Template-only workflows

Forking this repo copies every file here into the new repo, but only this repo owns the npm packages and the scaffolder. **Release**, **PR Title**, **Scaffold Test**, **Slidev compatibility** and **Docs Test** are therefore guarded per job with `github.repository == 'Miragon/brand-toolbox'`, and so is the App-token step of **Dependabot auto-merge**:

- Without the guard, a derived repo in the Miragon org would inherit the **org-level** release-please App credentials, open its own release PRs, and then fail the publish on an OIDC claim mismatch. Its PR titles would also be held to conventional-commit rules for no reason, and it would pointlessly test a scaffolder it does not own.
- In a derived repo these workflows run as *skipped* — visible in the Actions tab, but with no effect (a skipped job counts as passing, so it never blocks a merge).
- The repo slug is repeated literally in each `if:` on purpose: the `env` context is not available in `jobs.<id>.if`. **Renaming or moving this repo means updating all occurrences** (the jobs in `release-please.yml`, plus `pr-title.yml`, `scaffold-test.yml`, `slidev-compatibility.yml` and the App-token step in `dependabot-automerge.yml`), otherwise releases stop silently. After a rename, delete and recreate the npm trusted-publisher binding of every package and publish each one within 2 days (see below).

## The old names `Miragon/slidev-deck-template` and `Miragon/brand-packages`

This repo was renamed from `Miragon/slidev-deck-template`, briefly to `Miragon/brand-packages`, and then to `Miragon/brand-toolbox`. GitHub redirects both old names, and the redirect still carries load: decks scaffolded before the rename register the old slug as their Claude Code marketplace (`autoUpdate: true`), and older `create-slidev-deck` versions download their skeleton from it. **Never create a repository with either old name in the Miragon org.** It would break the redirect, and whoever owns that repository would serve skills to those decks.

Build Deck and Pin Check are deliberately *not* guarded — every deck repo wants them.

## One release PR per kit

release-please opens one release PR per kit, on the branch `release-please--branches--main--groups--<kit>` with the title `chore(<kit>): release main`. The kits release independently. release-please itself can only open one PR for everything, one per package, or one per group of packages with the same version (`linked-versions`), so the grouping is a plugin of this repo, [`shared/scripts/kit-release-groups.mjs`](../shared/scripts/kit-release-groups.mjs). The release-please action cannot load a plugin, so the job runs release-please from [`shared/scripts/release.mjs`](../shared/scripts/release.mjs) and writes `paths_released` itself, as the action did.

`release-please-config.json` holds it together, and `npm run test:release` (in CI) fails when a part is missing:

- `separate-pull-requests: true`, otherwise release-please (and `node-workspace`, which follows it) merges everything into one PR before the plugin runs.
- `kit-release-groups` as the **last** plugin.
- `group-pull-request-title-pattern: chore(${component}): release ${branch}`: release-please reads a merged PR's title with it.
- `always-update: true`: every run rebuilds each open release PR on the current `main`. After one kit's PR is merged, the others would otherwise keep a stale `.release-please-manifest.json` and `package-lock.json` and conflict.
- No package depends on a package of another kit (`npm run check:release`). Its pin would change in one kit's PR and the version it pins in another's; between the two merges, `npm ci` fails on `main`, in CI and in this job.
- Every package has a component in its tag (`include-component-in-tag`). In a kit PR with a single release, release-please finds that release only by its component. That is why the toolkit tags `slidev-toolkit-vX.Y.Z` since 2.10.0; its earlier tags are `vX.Y.Z`, and `slidev-toolkit-v2.10.0` marks the same commit as `v2.10.0`, so release-please finds the last release.

`node-workspace` gives the update of the root `package-lock.json`, with the versions of all kits, to the first PR. The plugin gives each kit PR its own instead, with only that kit's versions.

The plugin imports release-please internals (`Merge`, `BranchName`, `ManifestPlugin`, `PackageLockJson`). `release-please` is pinned in the root `package.json`; `npm run test:release` runs a kit PR through the real release-please and fails when an update breaks it.

## npm publishing (Trusted Publishing / OIDC)

`release-please.yml` publishes without an `NPM_TOKEN` secret. npm validates an OIDC token against the trusted-publisher config on npmjs.com, so the setup is deliberately constrained — read the header comment in the file before touching it:

- One `publish` job, a matrix over the packages to publish: release-please's `paths_released` filtered to `kits/*/packages/*` (`shared/scripts/npm-packages.mjs`), or every package on a `publish_current` dispatch. It runs **inline** in `release-please.yml` (the trusted-publisher config keys on the workflow filename, not on the job), and each entry runs `shared/scripts/publish-if-new.sh`.
- **No GitHub environment** on the publish jobs (the environment-name claim must stay empty).
- Publishing is **idempotent**: an entry skips if that package's current version is already on npm.
- A **new** package's first publish must be done once by a maintainer (Trusted Publishing cannot create a brand-new package name). Then create its binding (organization `Miragon`, repository `brand-toolbox`, workflow `release-please.yml`, no environment) and publish a beta from CI within 2 days, or the binding expires. That first CI publish ties the binding to the repository's numeric id.
- `workflow_dispatch` inputs allow a dry-run (all packages) or a manual `publish_current` recovery republish.
- A manual run with `beta_package` and `beta_version` publishes **one package (`<kit>/<package>`) from the selected branch** as a beta (`x.y.z-beta.N`, dist-tag `beta`) via the `publish-beta` job. The version is set in the runner only: nothing is committed, tagged or released, `latest` does not move, and release-please keeps counting from the last stable version. Add `dry_run` to rehearse it. npm refuses a prerelease version without `--tag`, which is why `publish_current` cannot do this.

## Dependency updates

`dependabot.yml` opens two grouped PRs per ecosystem: one for minors and patches, one for majors. Every PR is gated by the required checks on `main` (`build`, `pin-check`, `validate-pr-title`, `scaffold-test`, `docs-starter`, `validate-plugins`, `Build sample deck on latest Slidev`). `dependabot-automerge.yml` arms auto-merge on the minor/patch PR, so it lands by itself once those checks are green; the major PR waits for a maintainer. Security updates stay in one bundle per ecosystem, so one containing a major is merged by hand.

The peers of the published packages (`kits/*/packages/*`) are ranges, because the decks and sites that install a package bring their own copy and Dependabot bumps it there. Every `package.json` of the repo pins exactly, and `.npmrc` has `save-exact=true`, so npm rewrites a dependency that a workspace declares only as a peer to the exact version when Dependabot updates it. Each such peer therefore also has a pinned devDependency of the same name, which takes the bump, and `versioning-strategy: widen` leaves a range alone while the new version fits into it. `npm run check:release` fails on an exact peer or a peer without a devDependency ([#245](https://github.com/Miragon/brand-toolbox/issues/245)).

### Node version

Dependabot does not bump Node. The repo's own workflows and its Netlify build read the exact version from `.nvmrc`; raise it by hand for every Node security release. The kit templates name only the major and set `check-latest: true`, so the repos made from them always run the newest patch and never an older one from the runner's cache. The repo requires Node 26 only. Raise the major by hand when the next one becomes LTS (October), everywhere at once: `.nvmrc`, `node-version` in `kits/slidev/.github/workflows/ci.yml`, `kits/docs/templates/docs.yml`, the hub's `ci.yml` (template, example and `scaffold.mjs`), `NODE_VERSION` in the hub's `netlify.toml` files (and `scaffold.mjs`, `test/kundenseite.test.mjs`), `engines.node` in every `package.json` and `DECK_NODE_ENGINE` in `create-deck`. Every `.npmrc` sets `engine-strict=true`, so an older Node refuses to install.

## Deployment

The repository has no site of its own and no GitHub Pages. Netlify hosts only the reference deck of the Slidev kit at [slidev-template.netlify.app](https://slidev-template.netlify.app): it builds `npm run build` from `netlify.toml` on its own builders (no Chromium: the PDF export is kept out of `build`), and the kit READMEs link to it.
