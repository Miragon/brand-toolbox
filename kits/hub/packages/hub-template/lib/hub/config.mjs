// The per-training settings, read from `hub.config.mjs` in the repo root.
//
//   export default {
//     slug: "my-training",        // names the session cookie (my_training_session)
//     title: "My Training",       // shown on the sign-in page
//     locale: "de",               // language of the site root: "de" or "en"
//     locales: ["de"],            // optional: the languages the hub has, default both
//     siteUser: "training",       // default user name (SITE_USER overrides it)
//   }
//
// The other language, if the hub has it, lives under /<other>/, as in the
// training hubs this was taken from. Only "de" and "en" have sign-in texts.

import { HubConfig } from "./access/hub-config.mjs";

export { LOCALES } from "./access/hub-config.mjs";

/** The config with defaults filled in, or an Error saying what is wrong. */
export const resolveConfig = (raw) => ({ ...HubConfig.resolve(raw) });

/** Path of the sign-in page for a language: the root language lives at /login/. */
export const loginPath = (config, lang) => new HubConfig(config).loginPath(lang);

/** Start page for a language. */
export const startPath = (config, lang) => new HubConfig(config).startPath(lang);

/** The language a form field or query value names; anything unknown is the root language. */
export const langOf = (config, value) => new HubConfig(config).langOf(value);
