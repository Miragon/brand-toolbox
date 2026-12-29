// Ends the session: deletes the cookie and lands on the sign-in page.
//
//   POST /api/logout   (lang=<other> for the second language; GET works too)

import { HubConfig } from "./access/hub-config.mjs";
import { Logout } from "./access/logout.mjs";

/** The Netlify function handler for `config` (the raw hub.config.mjs export). */
export function createLogout(rawConfig, getEnv = (key) => process.env[key]) {
    const logout = new Logout(HubConfig.resolve(rawConfig), getEnv);
    return (request) => logout.handle(request);
}
