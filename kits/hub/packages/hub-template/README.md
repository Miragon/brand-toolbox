# @miragon/hub-template

The training hub for a Miragon Slidev deck: a Netlify site with a sign-in page,
a VitePress site for setup, agenda, exercises and resources, and the deck
embedded behind the same gate. Every training repo used to build this by hand;
this package is the one copy.

```bash
npm create @miragon/slidev-deck@latest my-training -- --hub --title "My Training" --locale de
```

Without `--hub` you get the deck only. In a terminal, the scaffold asks.

## What you get

| Path | What it is |
|---|---|
| `hub.config.mjs` | slug, title, root language (`de` or `en`), default user name |
| `netlify/functions/login.mjs`, `logout.mjs` | thin wrappers; the login carries the route and the rate limit (10 attempts per minute and IP) |
| `netlify/edge-functions/auth.js` | the gate for every path |
| `netlify/lib/hub/` | the managed sign-in code (session, login, logout, gate, login pages). **Do not edit** |
| `scripts/build-login-pages.mjs` | writes the two sign-in pages from the config at build time |
| `scripts/build-slides.mjs` | builds `deck/` into `site/docs/public/deck/` |
| `site/` | VitePress hub, German and English |
| `NETLIFY.md` | the steps that cannot be scaffolded: variables, release setup, tests |
| `.github/workflows/hub.yml` | `hub:check` plus the full build |
| `.github/workflows/release-please.yml`, `release-please-config.json`, `.release-please-manifest.json` | production only on release: merging the Release PR deploys the release commit with the Netlify CLI (`deploy-hub`); `netlify.toml` skips Netlify's own production builds |
| `.github/workflows/pr-title.yml` | PR titles must be conventional commits, since they become the squashed commit release-please reads |

## What the sign-in guarantees

- Sessions are an HMAC-signed `HttpOnly` cookie. The key is `SESSION_SECRET` mixed with the credentials, so rotating the password ends every session.
- `SESSION_SECRET` is **required** once `SITE_PASSWORD` is set. Without it the sign-in answers 500 and every page 503, because a key made of the credentials alone can be cracked offline from any participant's own cookie. Only `netlify dev` works without it.
- The redirect target after sign-in is parsed and compared by origin (`/\evil.com`, `/\t/evil.com` and the like fall back to the start page).
- `/.netlify/functions/login` is not open in the gate, so the rate limit on `/api/login` cannot be walked around.

## Why the code is copied into the repo

The edge function runs on Deno and the functions on Node, and Netlify bundles them
separately, so importing from `node_modules` is not reliable for both. The shared
code is vendored into `netlify/lib/hub/` instead, and two commands keep it honest:

```bash
npm update @miragon/hub-template && npm run hub:sync   # take a new version
npm run hub:check                                      # CI: fails when the copy differs
```

## Configuration

```js
// hub.config.mjs
export default {
    slug: "my-training",   // names the cookie: my_training_session
    title: "My Training",  // sign-in page and site title
    locale: "de",          // root language; the other lives under /<other>/
    siteUser: "training",  // default user name, SITE_USER overrides it
};
```

## Customer pages (profile `kunde`)

The second profile: one static page per Miragon customer with the results of the work, the contacts at Miragon and the customer's appointments, on its own Netlify site at `<slug>.on.miragon.io` behind Netlify's own password protection. No gate, no sign-in, no `hub.config.mjs`.

```bash
npx @miragon/hub-template@latest new stadtwerke-musterstadt --name "Stadtwerke Musterstadt"
```

writes `./hub-stadtwerke-musterstadt`, a VitePress site with `@miragon/docs-starter` (German) and the `netlify.toml` Netlify builds it with. Its `README.md` is the guide: what to edit, what Miragon sets up once (the zone `on.miragon.io` on Netlify DNS, Netlify's GitHub App, the vault) and per customer, how an existing results repo becomes the page, the protection check that is mandatory before the first customer (commands to copy with the expected answers), where the password is kept, how it is handed over and changed, how a key is rotated and how a page is deleted. [`kits/hub/example`](../../example) is the output for the fictional Stadtwerke Musterstadt, with content. Result pages are written with the `hub-ergebnis` skill of the `miragon-hub` Claude Code plugin ([`kits/hub/plugin`](../../plugin/README.md)); `test/skill.test.mjs` keeps it in line with this template.

- **Netlify builds `main` of the customer's repo, nothing else.** Each site is connected to its repo `Miragon/hub-<slug>` through Netlify's GitHub App and publishes every build of `main` at once (ADR 0022 in the Miragon Hub, decisions 26 to 28). `netlify.toml` makes deploy previews and branch deploys fail even if someone switches them on. The repo's CI builds pull requests with `hub-template bauen --probe`, without secrets and without Netlify. No customer repo needs or sees a Netlify token.
- **The check runs in the build.** `netlify.toml` runs `hub-template bauen` from the `@miragon/hub-template` the repo pins, and only what it writes to `.kundenseite/` goes out. The first rule that applies decides (decisions 27 and 29, F10 to F13):
  1. It stops outside Netlify's production context, when the build can see `KUNDENSEITE_SCHLUESSEL` (the key then counts as exposed, because `npm ci` ran with it), when `netlify.toml` is not the one of the pinned package byte for byte, the value of `GESCHUETZT` aside (Netlify takes redirects, headers, plugins and commands from it, also under quoted keys or per context), when the repo has a `netlify/` folder or versions anything under `.netlify/` (Netlify would publish functions and settings from there with any deploy, the placeholder included), and when `GESCHUETZT` is set but is not a 3xx or 4xx other than 404.
  2. While `GESCHUETZT` in `netlify.toml` is empty, the site gets only a placeholder, without a function, without a request and without anything from the repo. So the first build of a new site already has a deploy, before its domain and password are set. A person sets both, measures the status the site answers without the password and enters it as `GESCHUETZT` in a pull request.
  3. It stops when the site's primary domain (`URL`) is not `https://<slug>.on.miragon.io`, with the slug from `package.json` (`hub-<slug>`), and then requests `/` and `/api/termine` without the password (20 seconds each, the whole body up to 1 MiB, no redirect followed). Either one answering 2xx, or `/api/termine` answering with the function's JSON whatever the status, is provably open: the placeholder replaces the page, and the build counts as successful at Netlify, its log says why. Both answering `GESCHUETZT`, each read in full, is protected. Anything else is unclear (no answer because of DNS, the certificate or a timeout, an answer cut off after its status, a 5xx, any other 3xx or 4xx such as 404, 405, 410 or 429, also on one path only): the build fails, and Netlify keeps the deploy that is online. A site without a deploy may answer 404 with or without the password, so `GESCHUETZT` is never 404.
  4. Only when protected: it stops on `rohmaterial/` or `hub.yml` (a results repo before its conversion) and on a model file or an image that carries its model under `docs/` (model endings in `MODELL_ENDUNGEN`, names with `.excalidraw.` or `.drawio.`, Excalidraw's embedded scene, draw.io's copy of the diagram). It builds the page, stops when it has no `index.html` (an open page is recognised by its 2xx on `/`), has a `_redirects` file or links a file of its own it does not have, such as a missing PDF, and adds the function and the headers from the package.

  There is no check after publishing: a site that loses its password between two builds stays open until the next one, and rolling back to an older deploy in Netlify builds nothing and checks nothing. A `netlify.toml` that no longer runs `bauen` is checked only by the repo's CI (`--probe` runs every check that needs no request).
- **Results repos become customer pages.** A customer who already has a results repo `hub-<slug>` from the Miragon Hub keeps it, and its published results become pages. Its site is connected only after the conversion: without `netlify.toml` Netlify would publish the repo as it is, raw material included. Until `rohmaterial/` and `hub.yml` are gone, the CI fails and the build at Netlify publishes nothing but the placeholder.
- **One function, only behind the password.** `auslieferung/termine.mjs` answers `GET /api/termine` (Frankfurt, rate limited): it asks the Miragon Hub with the site's `KUNDENSEITE_SCHLUESSEL` and hands on only `{ termine: [{ beginn, ende, berater }], referenz }`, at most 20, never UIDs, links or guests, with `cache-control: no-store`. It reads nothing from the request, follows no redirect and logs no key, reference or answer. The build copies it from the pinned package into `.kundenseite/functions` only for a protected page, and `auslieferung/_headers` (`noindex`, `Referrer-Policy: same-origin`) into every deploy. It removes what Netlify would still bundle or apply from `.netlify/` (`functions-internal`, `edge-functions`, `v1`, `v2`, `deploy`). The key has the scope Functions only and the context Production only, so code from `npm ci` in the build never sees it. If the build sees it, it stops and says to revoke it in the hub and issue a new one.
- **One Netlify team.** Customer pages live in Miragon's Netlify team next to the trainings, with no team or plan of their own. Netlify's GitHub App gets selected repos only, never all. The org secret `NETLIFY_AUTH_TOKEN` the trainings deploy with is set to "Selected repositories": only the training hub repos, never a `hub-<slug>` repo. What remains: a Netlify token covers every site in the team, so whoever can write to a training repo, or controls a dependency of its build, can deploy to any customer page past its build and its check, read its key with a function of their own and switch its password off. Whoever can write to `main` of a `hub-<slug>` repo, or controls a dependency of its build, publishes at once and can change the build, its check included, and read the key the same way: the check catches mistakes such as a forgotten password, not an attacker with write access. Every member of the team can do the same, depending on their role, which is why it keeps few members, each with the smallest role they need.
- **Booking with a reference.** The page passes the hub's reference to `CalBooking` (`@miragon/docs-starter` 1.3.0 or newer) as `metadata[hubRef]`, so the hub assigns a booking to the customer.

## Scope

One credential pair. Roles (a trainer who releases solutions) are deliberately not
part of this: the BPM training has them, the template does not.
