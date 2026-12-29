/** What is still to do by hand once the hub's files are written. */
export class HubChecklist {
    #siteUser;

    constructor(siteUser) {
        this.#siteUser = siteUser;
    }

    toString() {
        return `
Training hub: still to do in Netlify (details in NETLIFY.md)
  1. Netlify → Add new project → import this repository (do not deploy yet).
     Leave "Base directory" EMPTY; if it contains anything (often "site"), delete it
  2. Environment variables, both with "Contains secret values" ticked:
       SITE_PASSWORD   the password you share with participants
       SESSION_SECRET  openssl rand -base64 48   (REQUIRED: without it the site answers 503)
  3. Production only on release: give the Release Please App access to the repo,
     set the repo variable NETLIFY_SITE_ID (Project ID), and in Miragon have an org
     owner add the repo to the org secret NETLIFY_AUTH_TOKEN (selected repositories)
  4. Merge the first Release PR, then test the sign-in in a private window (checklist in NETLIFY.md).
     User name: ${this.#siteUser} (unless you set SITE_USER)
  5. Keep the sign-in code current: npm install --save-dev --save-exact @miragon/hub-template@latest, commit package.json and the lockfile`;
    }
}
