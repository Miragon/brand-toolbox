# @miragon/hub-template

The training hub for a Miragon Slidev deck: a Netlify site with a sign-in page,
a VitePress site for setup, agenda, exercises and resources, and the deck
embedded behind the same gate. Every training repo used to build this by hand;
this package is the one copy.

```bash
npm create @miragon/slidev-deck@latest my-training -- --hub --title "My Training" --locale de
```

Without `--hub` you get the deck only. In a terminal, the scaffold asks.

`--hub` runs `hub-template init` of the latest `@miragon/hub-template` in the new
deck. To add the hub to a deck you already have, run it there yourself:

```bash
npx @miragon/hub-template@latest init --title "My Training" --locale de
```

The slug defaults to the `name` in `package.json`. `init` also sets the deck's
`version` to `0.0.0` (the first release is `0.1.0`), adds the `site` workspace and
the hub's scripts (`build` becomes the whole hub, `build:deck` the deck alone), and
pins this package as a devDependency. The site pins the latest `@miragon/docs-starter`
(looked up with `npm view` when `init` runs, at least 2.3.0, the first with `locales`; `HUB_TEMPLATE_DOCS_STARTER_VERSION`
sets it instead), and the deck's `package.json` gets the overrides the docs kit
needs, scoped to VitePress so Slidev keeps its own vite.

## What you get

| Path | What it is |
|---|---|
| `hub.config.mjs` | slug, title, root language (`de` or `en`), the languages the hub has, default user name |
| `netlify/functions/login.mjs`, `logout.mjs` | thin wrappers around `@miragon/hub-template/login` and `/logout`; the login carries the route and the rate limit (10 attempts per minute and IP) |
| `netlify/edge-functions/auth.js` | the gate for every path, a wrapper around `@miragon/hub-template/gate` |
| `scripts/build-login-pages.mjs` | writes one sign-in page per language from the config at build time |
| `scripts/build-slides.mjs` | builds `deck/` into `site/docs/public/deck/` |
| `site/` | VitePress hub, German and English, in the Miragon look of [`@miragon/docs-starter`](../../../docs/packages/docs-starter/README.md): Geist, the CI colours light and dark, the comet, the legal row; no edit link and no GitHub icon, since the repo is private |
| `NETLIFY.md` | the steps that cannot be scaffolded: variables, release setup, tests |
| `.github/workflows/hub.yml` | the full build |
| `.github/workflows/release-please.yml`, `release-please-config.json`, `.release-please-manifest.json` | production only on release: merging the Release PR deploys the release commit with the Netlify CLI (`deploy-hub`); `netlify.toml` skips Netlify's own production builds |
| `.github/workflows/pr-title.yml` | PR titles must be conventional commits, since they become the squashed commit release-please reads |

## What the sign-in guarantees

- Sessions are an HMAC-signed `HttpOnly` cookie. The key is `SESSION_SECRET` mixed with the credentials, so rotating the password ends every session.
- `SESSION_SECRET` is **required** once `SITE_PASSWORD` is set. Without it the sign-in answers 500 and every page 503, because a key made of the credentials alone can be cracked offline from any participant's own cookie. Only `netlify dev` works without it.
- The redirect target after sign-in is parsed and compared by origin (`/\evil.com`, `/\t/evil.com` and the like fall back to the start page).
- `/.netlify/functions/login` is not open in the gate, so the rate limit on `/api/login` cannot be walked around.

## Where the sign-in code lives

In this package, never in the hub. The wrappers import it by name, and Netlify
bundles it from `node_modules` for both runtimes: the edge function (Deno, with
Netlify's support for npm packages) and the functions (Node, esbuild). The
package exports `gate`, `login`, `logout`, `config` and `login-page`. A bare
import was enough for both, so the edge function needs no `npm:` specifier and
no import map.

```bash
npm install --save-dev --save-exact @miragon/hub-template@latest   # a new version: package.json and the lockfile change, nothing else
```

The hub pins the package exactly, so `npm update` does not move it.

The wrappers stay in the hub because Netlify reads `config` (route, rate limit)
from the function file itself. The release workflow deploys from a copy outside
the repo, so it copies `node_modules/@miragon/hub-template` into that copy too:
without it the edge function does not bundle, and the functions bundle without
the code and fail on their first request.

### Moving a hub off netlify/lib/hub

Hubs made with 0.6.0 or older carry a copy in `netlify/lib/hub/`. From 0.7.0
`hub-template sync` and `hub-template check` only fail and point here. To move:

1. `npm install --save-dev --save-exact @miragon/hub-template@latest`.
2. Copy the wrappers and the sign-in page script from the package, unless yours
   carry changes of their own (then change only their imports, as below):

   ```bash
   T=node_modules/@miragon/hub-template/templates
   cp $T/netlify/edge-auth.js         netlify/edge-functions/auth.js
   cp $T/netlify/functions-login.mjs  netlify/functions/login.mjs
   cp $T/netlify/functions-logout.mjs netlify/functions/logout.mjs
   cp $T/scripts/build-login-pages.mjs scripts/build-login-pages.mjs
   ```

   The imports become `@miragon/hub-template/gate`, `/login`, `/logout`,
   `/config` and `/login-page` instead of `../lib/hub/<name>.mjs`.
3. `git rm -r netlify/lib/hub`.
4. In `package.json`, delete the scripts `hub:sync` and `hub:check`; in
   `.github/workflows/hub.yml`, delete the step that runs `npm run hub:check`.
5. In `.github/workflows/release-please.yml`, job `deploy-hub`, have the deploy
   copy take the package along:

   ```bash
   mkdir -p "$HUB_STAGE/site/docs/.vitepress" "$HUB_STAGE/node_modules/@miragon"
   cp -R netlify netlify.toml hub.config.mjs "$HUB_STAGE/"
   cp -R node_modules/@miragon/hub-template "$HUB_STAGE/node_modules/@miragon/"
   ```

6. In `NETLIFY.md`, section "Keeping the sign-in code current": the code is in the
   package, `npm install --save-dev --save-exact @miragon/hub-template@latest` takes a new version.
7. A hub that was set up by hand, or before the scaffold wrote `hub.yml` and
   `NETLIFY.md`, keeps these pieces elsewhere. `grep -rn 'lib/hub\|hub:sync\|hub:check'
   --exclude-dir=node_modules .` finds the rest: `hub:check` inside another npm
   script, tests of its own that import `../lib/hub/`, a script that makes the
   deploy copy, and mentions in `netlify.toml`, the README or `CLAUDE.md`.
8. Check the deploy preview of the pull request: a page without a session sends
   you to `/login/`, signing in and out works, and more than 10 failed sign-ins
   within a minute are answered with 429. Netlify's sliding window counts
   roughly, so the first 429 can come a few attempts after the eleventh.

### Moving a hub's site to @miragon/docs-starter

A hub whose `site/docs/.vitepress/config.mts` does not import `@miragon/docs-starter`
has a VitePress config of its own: Inter, the VitePress colours and a `custom.css`
with a brand accent. `init` now writes a site on `@miragon/docs-starter`. To move:

1. `npm install --save-dev --save-exact @miragon/docs-starter@latest --workspace site`,
   and in `site/package.json` take the pins of
   [`kits/docs/example/package.json`](../../../docs/example/package.json) (VitePress,
   Mermaid and its helpers). Remove `vue`: VitePress brings it.
2. In the root `package.json`, add the overrides:
   `"overrides": { "vitepress": { "vite": "6.4.5" }, "vitepress-plugin-mermaid": { "mermaid": "<the mermaid pin>" } }`.
3. Run `npx @miragon/hub-template@latest init` in a scratch copy of the deck with
   the same `--slug`, `--title` and `--locale`, and copy its
   `site/docs/.vitepress/config.mts`, `theme/index.ts` and `theme/custom.css`
   over yours. Put your own nav and sidebar entries back into `nav` and `sidebar`
   (root language) and `locales.<other>` (the other one).
4. Delete what the kit now does: fonts, colours and logos in a theme of your own.
   Keep `site/docs/public/komet.svg`: the sign-in page uses it.
5. Copy `scripts/build-login-pages.mjs` from
   `node_modules/@miragon/hub-template/templates/scripts/`: the new one puts Geist
   from the site's packages into the sign-in pages, since the gate lets no font
   file through before sign-in.
6. Check: `npm run build` is green, and `npm run dev:site` shows the comet in the
   title, Geist, the legal row at the bottom and a language menu.

## Configuration

```js
// hub.config.mjs
export default {
    slug: "my-training",   // names the cookie: my_training_session
    title: "My Training",  // sign-in page and site title
    locale: "de",          // root language; the other lives under /<other>/
    locales: ["de"],       // optional: the languages the hub has, default ["de", "en"]
    siteUser: "training",  // default user name, SITE_USER overrides it
};
```

A hub in one language (`locales` with the root language alone) gets one sign-in
page at `/login/` without a language link, and the gate sends every visitor
there. Its `scripts/build-login-pages.mjs` must come from 0.6.0 or newer: copy it
from `node_modules/@miragon/hub-template/templates/scripts/`. An older copy stops
the build and says so.

## Customer pages (profile `kunde`)

The second profile: one static page per Miragon customer with the results of the work, the contacts at Miragon and the customer's appointments, on its own Netlify site at `<slug>.on.miragon.io` behind Netlify's own password protection. No gate, no sign-in, no `hub.config.mjs`.

```bash
npx @miragon/hub-template@latest new stadtwerke-musterstadt --name "Stadtwerke Musterstadt"
```

writes `./hub-stadtwerke-musterstadt`, a VitePress site with `@miragon/docs-starter` (German) and the `netlify.toml` Netlify builds it with. Its `README.md` is the guide: what to edit, what Miragon sets up once (the zone `on.miragon.io` on Netlify DNS, Netlify's GitHub App, the vault) and per customer, how `main` is protected and who gets the mail of a failed daily check, how an existing results repo is archived and replaced, the protection check that is mandatory before the first customer (commands to copy with the expected answers), where the password is kept, how it is handed over and changed, how a key is rotated and how a page is deleted. [`kits/hub/example`](../../example) is the output for the fictional Stadtwerke Musterstadt, with content. Result pages are written with the `hub-ergebnis` skill of the `miragon-hub` Claude Code plugin ([`kits/hub/plugin`](../../plugin/README.md)); `test/skill.test.mjs` keeps it in line with this template.

- **Netlify builds `main` of the customer's repo, nothing else.** Each site is connected to its repo `Miragon/hub-<slug>` through Netlify's GitHub App and publishes every build of `main` at once (ADR 0022 in the Miragon Hub, decisions 26 to 28). `netlify.toml` makes deploy previews and branch deploys fail even if someone switches them on. The repo's CI builds pull requests, `main` and every manual run with `hub-template bauen --probe` (job `probe`), without secrets and without Netlify; only the scheduled run skips it. In GitHub Actions the probe also stops when the repo is not `Miragon/hub-<slug>` of the slug in `package.json`, the slug the build checks the domain against. No customer repo needs or sees a Netlify token.
- **`main` takes pull requests only, and no push brings a results repo's history.** Right after creating the repo, two rulesets from the package go on with `gh api repos/Miragon/hub-<slug>/rulesets --method POST --silent --input …`, in the same command as `git init` and `gh repo create`, which stops in a folder that already has `.git` and before the push when the repo has more than its one new commit (decisions 35 and 36 in ADR 0022 in the Miragon Hub):
  - `auslieferung/main-regel.json`, on the default branch: a pull request with no review required, the check `probe` green and reported by GitHub Actions only (`integration_id` 15368, so no other app or token can set that status), no deletion, no force push, nobody exempt. The probe also runs on a manual run, because a job skipped by its condition reports success and a manual run on a pull request's branch would otherwise replace its red probe (required checks count only the latest run of a workflow on a commit). `test/ci.test.mjs` holds the rule to the probe job's name in the template's `ci.yml`.
  - `auslieferung/push-regel.json`, a push ruleset (GitHub Team, private repos): no push on any branch with a commit that changes `rohmaterial/**/*` or `hub.yml`, which every results repo has since its first commit, so a push from an old clone of the archive is refused, nobody exempt. Whether GitHub checks every commit of a push, not only the last, its documentation does not say; the README's protection check tests it.

  They stop mistakes, not someone with write access: the probe runs the CI of the pull request itself, and repo admins can change or delete the rules.
- **The check runs in the build.** `netlify.toml` runs `hub-template bauen` from the `@miragon/hub-template` the repo pins, and only what it writes to `.kundenseite/` goes out. The first rule that applies decides (decisions 27 and 29, F10 to F13):
  1. It stops outside Netlify's production context, when the build can see `KUNDENSEITE_SCHLUESSEL` (the key then counts as exposed, because `npm ci` ran with it), when `netlify.toml` is not the one of the pinned package byte for byte, the value of `GESCHUETZT` aside (Netlify takes redirects, headers, plugins and commands from it, also under quoted keys or per context), when the repo has a `netlify/` folder or versions anything under `.netlify/` (Netlify would publish functions and settings from there with any deploy, the placeholder included), and when `GESCHUETZT` is set but is not a 3xx or 4xx other than 404.
  2. While `GESCHUETZT` in `netlify.toml` is empty, the site gets only a placeholder, without a function, without a request and without anything from the repo. So the first build of a new site already has a deploy, before its domain and password are set. A person sets both, measures the status the site answers without the password and enters it as `GESCHUETZT` in a pull request.
  3. It stops when the site's primary domain (`URL`) is not `https://<slug>.on.miragon.io`, with the slug from `package.json` (`hub-<slug>`), and then requests `/` and `/api/termine` without the password (20 seconds each, the whole body up to 1 MiB, no redirect followed). Either one answering 2xx, or `/api/termine` answering with the function's JSON whatever the status, is provably open: the placeholder replaces the page, and the build counts as successful at Netlify, its log says why. Both answering `GESCHUETZT`, each read in full, is protected. Anything else is unclear (no answer because of DNS, the certificate or a timeout, an answer cut off after its status, a 5xx, any other 3xx or 4xx such as 404, 405, 410 or 429, also on one path only): the build fails, and Netlify keeps the deploy that is online. A site without a deploy may answer 404 with or without the password, so `GESCHUETZT` is never 404.
  4. Only when protected: it stops on `rohmaterial/` or `hub.yml` (files of a results repo, copied over by mistake) and on a model file or an image that carries its model under `docs/` (model endings in `MODELL_ENDUNGEN`, names with `.excalidraw.` or `.drawio.`, Excalidraw's embedded scene, draw.io's copy of the diagram). It builds the page, stops when it has no `index.html` (an open page is recognised by its 2xx on `/`), has a `_redirects` file or links a file of its own it does not have, such as a missing PDF, and adds the function and the headers from the package.

  After publishing, the repo's CI checks once a day (decision 37 in ADR 0022 in the Miragon Hub): the job `nachpruefen` runs `hub-template nachpruefen` (`auslieferung/nachpruefen.mjs`) at 05:17 UTC and on manual dispatch, never on a push or a pull request, with `contents: read`, without a secret and with the package pinned in the lockfile. It reads `GESCHUETZT` from `netlify.toml` and the slug from `package.json`. What it cannot read, or a repo other than `Miragon/hub-<slug>`, fails with exit 1 before any request; every other run requests `/` and `/api/termine` without the password, with the build's own requests (`schutz.mjs`). With `GESCHUETZT` set it runs the build's own measurement, no second rule: protected is exit 0, provably open fails with exit 2 (set the password, then rebuild: until then the content of the last protected build is open), unclear with exit 3. With `GESCHUETZT` empty the build publishes only the placeholder, open on purpose, yet content may still be online: after a build that failed once `GESCHUETZT` was emptied, or after someone published an older deploy. So it asks only whether more than the placeholder is to be seen (`platzhalterPruefen`, next to the build's rule in `schutz.mjs`): exit 2 when `/` answers 2xx with a body that does not contain the placeholder (compared as contained text, so a snippet Netlify inserts before or after it does not matter, while one inserted inside it fails the check) or is over 1 MiB, or when `/api/termine` answers with the function's JSON, whatever the status; exit 3 when a 2xx of `/` is cut off before its end (deadline, network) or any answer of `/api/termine` is cut off, the size limit included (on the safe side: the function's JSON stays far below it), so content may be behind it, or when a 3xx on either path leads to another origin, such as a new main domain while `<slug>.on.miragon.io` is only an alias, which it does not request; exit 0 otherwise (the placeholder, the password's 3xx within the same origin or its 4xx, 404, 5xx, no answer, as while the domain is not set yet), with one line of what it saw. It sees only `https://<slug>.on.miragon.io`: once the domain is removed, an empty `GESCHUETZT` keeps it green even if content is open under `<site>.netlify.app`. It never prints an answer, nor where a 3xx leads. GitHub mails a failed scheduled run to one user only: who created the workflow, then who last changed its cron line or re-enabled it, and only if their Actions notifications are set to email. A manual run is reported to whoever started it. GitHub's documentation turns off scheduled workflows after 60 days without activity in public repositories only and says nothing about private ones. The check rebuilds nothing and takes nothing offline, so a site that loses its password between two builds stays open until someone sets it and rebuilds, and is noticed within about a day, later if GitHub delays or drops a scheduled run under load. Rolling back to an older deploy in Netlify builds nothing and checks nothing; content it shows without the password fails the next daily check, also while `GESCHUETZT` is empty. Netlify may then stop publishing new builds until auto publishing is on again under Deploys, which the README of the customer page says to check. A `netlify.toml` that no longer runs `bauen` is checked only by the repo's CI (`--probe` runs every check that needs no request).
- **Results repos are replaced, never converted** (decision 35 in ADR 0022 in the Miragon Hub). A results repo `hub-<slug>` from the Miragon Hub keeps raw material in its history, and Netlify's GitHub App can read every commit of a repo it is connected to. So it is renamed to `hub-<slug>-archiv` and archived and never connected to Netlify, and the customer page gets a new repo `hub-<slug>` without history: the output of `new` plus the published results (`publish: true`) as pages, models only as an image or PDF, never `.git`, `rohmaterial/`, `hub.yml` or `ergebnisse/`. GitHub's redirect from the old name ends once the new repo has it, so old clones point at the new repo: the guide has them switched to the archive first, because a push from one would bring the history along, and the push ruleset refuses such a push. `rohmaterial/` and `hub.yml` still stop the probe and the build, in case files are copied over from the archive.
- **One function, only behind the password.** `auslieferung/termine.mjs` answers `GET /api/termine` (Frankfurt, rate limited): it asks the Miragon Hub with the site's `KUNDENSEITE_SCHLUESSEL` and hands on only `{ termine: [{ beginn, ende, berater }], referenz }`, at most 20, never UIDs, links or guests, with `cache-control: no-store`. It reads nothing from the request, follows no redirect and logs no key, reference or answer. The build copies it from the pinned package into `.kundenseite/functions` only for a protected page, and `auslieferung/_headers` (`noindex`, `Referrer-Policy: same-origin`) into every deploy. It removes what Netlify would still bundle or apply from `.netlify/` (`functions-internal`, `edge-functions`, `v1`, `v2`, `deploy`). The key has the scope Functions only and the context Production only, so code from `npm ci` in the build never sees it. If the build sees it, it stops and says to revoke it in the hub and issue a new one.
- **One Netlify team.** Customer pages live in Miragon's Netlify team next to the trainings, with no team or plan of their own. Netlify's GitHub App gets selected repos only, never all. The org secret `NETLIFY_AUTH_TOKEN` the trainings deploy with is set to "Selected repositories": only the training hub repos, never a `hub-<slug>` repo. What remains: a Netlify token covers every site in the team, so whoever can write to a training repo, or controls a dependency of its build, can deploy to any customer page past its build and its check, read its key with a function of their own and switch its password off. Whoever can write to a `hub-<slug>` repo, or controls a dependency of its build, can merge a pull request that changes the build, its check and the CI behind the `probe` check included, publish at once and read the key the same way: the check, the two rulesets and the daily check catch mistakes such as a forgotten password, not an attacker with write access. Every member of the team can do the same, depending on their role, which is why it keeps few members, each with the smallest role they need.
- **Booking with a reference.** The page passes the hub's reference to `CalBooking` (`@miragon/docs-starter` 1.3.0 or newer) as `metadata[hubRef]`, so the hub assigns a booking to the customer.

## Scope

One credential pair. Roles (a trainer who releases solutions) are deliberately not
part of this: the BPM training has them, the template does not.
