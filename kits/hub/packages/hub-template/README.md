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

The second profile: one static page per Miragon customer with the results of the work, the contacts at Miragon and the customer's appointments, on its own Netlify site at `<slug>.kunden.miragon.io` behind Netlify's own password protection. No gate, no sign-in, no `hub.config.mjs`.

```bash
npx @miragon/hub-template@latest new stadtwerke-musterstadt --name "Stadtwerke Musterstadt"
```

writes `./hub-stadtwerke-musterstadt`, a VitePress site with `@miragon/docs-starter` (German). Its `README.md` is the guide: what to edit, how it is set up, how an existing results repo becomes the page, the protection test that is mandatory before the first customer, where the password is kept, how it is handed over and changed, and how a key is rotated. [`kits/hub/example`](../../example) is the output for the fictional Stadtwerke Musterstadt, with content.

- **No token in the customer's repo.** Its CI only builds. A central Miragon repo builds every customer page in a job without secrets and deploys it with a bot token, only from `main` and only to the site its list names for the repo, whose domain must be `<slug>.kunden.miragon.io`. Before and after each deploy the production site and `/api/termine` must refuse visitors without the password (ADR 0022 in the Miragon Hub, decisions 10 and 22). If one of them answers 2xx, or `/api/termine` answers with the function's JSON whatever the status, the site is provably open, whatever the other one answers: a placeholder replaces it and the run fails. Anything else is not clearly protected (no answer because of DNS, the certificate or a timeout, an answer cut off after the password's status, a 5xx, any other 3xx or 4xx such as 404 or 429, also on one path only): before the deploy the run stops and the previous deploy stays online, after it the run only fails. A site without a deploy may answer 404 with or without the password, so the password's status may not be 404 and a new site starts with a first deploy without content. A `_redirects` file in the build stops the run, since a rule could serve content with the password's status, and so does a build without `index.html`, since an open page is recognised by its 2xx on `/`. Template: [`kits/hub/templates/auslieferung`](../../templates/auslieferung).
- **Results repos become customer pages.** A customer who already has a results repo `hub-<slug>` from the Miragon Hub keeps it, and its published results become pages. The central delivery refuses a repo with `rohmaterial/` or `hub.yml` on `main`, so none goes online before the conversion the page's README describes.
- **One function, delivered centrally.** `auslieferung/termine.mjs` answers `GET /api/termine` (Frankfurt, rate limited): it asks the Miragon Hub with the site's `KUNDENSEITE_SCHLUESSEL` and hands on only `{ termine: [{ beginn, ende, berater }], referenz }`, at most 20, never UIDs, links or guests, with `cache-control: no-store`. It reads nothing from the request, follows no redirect and logs no key, reference or answer. The central delivery takes it and `auslieferung/_headers` (`noindex`, `Referrer-Policy: same-origin`) from the `@miragon/hub-template` it pins, never from the customer's repo.
- **One Netlify team.** Customer pages live in Miragon's Netlify team next to the trainings, with no team or plan of their own. The org secret `NETLIFY_AUTH_TOKEN` the trainings deploy with is set to "Selected repositories": only the training hub repos, never a `hub-<slug>` repo and never the central repo. That one deploys with the token of a bot user of its own in the team (probably a paid seat), which expires and sits in a GitHub environment; before it expires, a person enters a new one, otherwise every delivery fails before it changes anything. What remains: a Netlify token covers every site in the team, so whoever can write to a training repo, or controls a dependency of its build, can deploy to any customer page, read its key with a function of their own and switch its password off. So can every member of the team, the bot included, depending on their role, which is why it keeps few members, each with the smallest role they need.
- **Booking with a reference.** The page passes the hub's reference to `CalBooking` (`@miragon/docs-starter` 1.3.0 or newer) as `metadata[hubRef]`, so the hub assigns a booking to the customer.

## Scope

One credential pair. Roles (a trainer who releases solutions) are deliberately not
part of this: the BPM training has them, the template does not.
