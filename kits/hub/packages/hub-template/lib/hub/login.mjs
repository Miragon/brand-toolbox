// Starts a session: the target of the sign-in form on /login and /<other>/login.
//
//   POST /api/login   user=…&password=…&to=/exercises&lang=de
//
// Correct credentials answer with the session cookie (signed by ./access/session.mjs)
// and a redirect to the page the visitor originally asked for; wrong ones go
// back to the sign-in page, which reads ?error=1 and says so. Plain form posts
// and 303 redirects on purpose: the page works without JavaScript, and
// password managers see a form they understand.
//
// The netlify/functions/login.mjs wrapper adds the `config` export (route and
// rate limit), because Netlify reads that statically from the function file.

import { HubConfig } from "./access/hub-config.mjs";
import { Login } from "./access/login.mjs";
import { RedirectTarget } from "./access/redirect-target.mjs";

/** `raw` when it is a path on this site, else `fallback`. */
export const safeTarget = (raw, fallback = "/") => new RedirectTarget(raw).onThisSiteOr(fallback);

/** The Netlify function handler for `config` (the raw hub.config.mjs export). */
export function createLogin(rawConfig, getEnv = (key) => process.env[key]) {
    const login = new Login(HubConfig.resolve(rawConfig), getEnv);
    return (request) => login.handle(request);
}
