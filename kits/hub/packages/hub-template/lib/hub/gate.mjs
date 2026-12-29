// Netlify Edge Function body: the sign-in gate for the whole site.
//
// Anyone without a valid session cookie is sent to the sign-in page, which
// brings them back to the page they asked for. Configure the credentials in
// Netlify → Site configuration → Environment variables:
//
//   SITE_USER      (optional, default from hub.config.mjs, usually "training")
//   SITE_PASSWORD  (required to enable the gate)
//   SESSION_SECRET (cookie-signing key, REQUIRED once SITE_PASSWORD is set)
//
// Safety: if SITE_PASSWORD is not set, the gate is DISABLED, so a missing
// variable never locks you out (and local/preview builds stay open).
//
// What an anonymous visitor may fetch: the sign-in pages, the endpoints that
// start and end a session, and the few self-contained assets those pages use.
// The sign-in pages carry their styles inline on purpose; the site's /assets/
// bundles contain every page's content and must stay behind the gate.
// /.netlify/functions/login is deliberately NOT open: the rate limit hangs on
// /api/login, so the raw function path would be a way around it.

import { Gate } from "./access/gate.mjs";
import { HubConfig } from "./access/hub-config.mjs";

/** The edge handler for `config` (the raw hub.config.mjs export). */
export function createGate(rawConfig, getEnv = (key) => Deno.env.get(key)) {
    const gate = new Gate(HubConfig.resolve(rawConfig), getEnv);
    return (request) => gate.handle(request);
}
