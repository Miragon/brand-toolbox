# Netlify setup for __TITLE__

The hub is gated by a sign-in page. These are the steps that cannot be scaffolded.
Do them once, in this order.

## 1. Create the site

Netlify → Add new project → Import from Git → pick this repository. The build
settings come from `netlify.toml`. Do **not** deploy yet. If Netlify starts a
production build anyway, it shows up as canceled: production only comes from a
release (section 3).

**Leave Base directory empty.** If it contains anything (Netlify often fills in
`site`), delete the content. With a base of `site` the build runs in the wrong
folder and fails with "Deploy directory 'site/site/docs/.vitepress/dist' does not
exist". You find it under Site configuration → Build & deploy → Build settings.

## 2. Environment variables

Site configuration → Environment variables → Add a variable:

| Variable | Value | Required |
|---|---|---|
| `SITE_PASSWORD` | A password of your choice, shared with participants | yes, otherwise the site is public |
| `SESSION_SECRET` | A long random value, generate it with `openssl rand -base64 48` | **yes, as soon as `SITE_PASSWORD` is set** |
| `SITE_USER` | User name, default `__SITE_USER__` | no |

The sign-in asks for a user name and a password. Unless you set `SITE_USER`, the
user name is `__SITE_USER__`; tell the participants.

For both secrets tick **Contains secret values**. Netlify then switches the scope
to "Specific scopes": keep **Builds**, **Functions** and **Runtime** ticked.

A secret cannot be read again after saving. To change it: Environment variables →
the variable → Edit → enter the new value → save, **then deploy again** (section
3); Functions and the edge gate only see the new value after a new deploy.

Without `SESSION_SECRET` the site refuses to start sessions: the sign-in answers
500 and every page 503. That is on purpose, a signing key made of the credentials
alone could be cracked offline from a participant's own cookie.

## 3. Production only on release

A push to `main` never goes live. Release Please keeps a Release PR open; merging
it creates the tag, and the job `deploy-hub` in `.github/workflows/release-please.yml`
builds that commit and deploys it to production with the Netlify CLI. Pull
requests still get deploy previews from Netlify.

Once per repository:

1. **Release Please App:** the Miragon Release Please App must have access to this
   repository (GitHub → Miragon → Settings → GitHub Apps → Release Please →
   Repository access).
2. **`NETLIFY_AUTH_TOKEN`:** a Netlify personal access token as a GitHub secret. In
   the Miragon organisation it is an organisation secret that only selected
   repositories see: an organisation owner adds this repository to it (GitHub →
   Miragon → Settings → Secrets and variables → Actions → `NETLIFY_AUTH_TOKEN` →
   Repository access, the visibility stays "Selected repositories"). Then
   `gh api repos/Miragon/<repo>/actions/organization-secrets --jq '.secrets[].name'`
   lists it. Add training repositories only, never a customer page (`hub-<slug>`):
   the token deploys to every site in Miragon's Netlify team, customer pages included.
3. **`NETLIFY_SITE_ID`:** the Project ID from Project configuration → General, as a
   repository variable: `gh variable set NETLIFY_SITE_ID --body <project-id>`.
4. **Netlify branches:** keep the defaults under Project configuration → Build &
   deploy → Branches and deploy contexts: production branch `main`, branch deploys
   only for the production branch, deploy previews for any pull request.

Day to day:

- **Deploy again** (after changing a variable): re-run the job `deploy-hub` of the
  latest release run in GitHub Actions. "Trigger deploy" in Netlify does not build
  production; `netlify.toml` skips it.
- **Roll back:** Netlify → Deploys → the deploy named after the older tag → Publish
  deploy, or re-run `deploy-hub` of that release's run.
- A fresh Release PR can fail its deploy preview with "git ref pull/<n>/head does
  not exist": Netlify was faster than GitHub. Retry that deploy in Netlify.

## 4. First release and test

The Release PR opens after the first `feat:` or `fix:` commit on `main`. Merge it
once sections 1 to 3 are done; `deploy-hub` deploys the hub. Then in a private
window:

1. Open the site. You land on `/login`, not on a 503 page.
2. Sign in with the user (`__SITE_USER__` unless `SITE_USER` is set) and the password. The start page opens.
3. Open `/login/?to=/%5Cevil.com` and sign in. You must land on the start page, not on evil.com.
4. Fail more than 10 sign-ins within a minute. The next one is answered with 429.

## 5. Keeping the sign-in code current

The sign-in code (session, gate, login, logout, sign-in pages) is not in this
repository: the wrappers in `netlify/` and `scripts/build-login-pages.mjs` import
it from `@miragon/hub-template`. To take a new version, update the package
(`npm install --save-dev --save-exact @miragon/hub-template@latest`; the version is pinned exactly, so `npm update` does not
move it) and commit `package.json` and the lockfile.

## 6. After the training

Rotate `SITE_PASSWORD` and deploy again (section 3). Changing the password ends every open session.
A new `SESSION_SECRET` does the same.
