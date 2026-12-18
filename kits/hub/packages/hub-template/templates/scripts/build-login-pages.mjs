// Writes one sign-in page per language of hub.config.mjs into site/docs/public/.
// They are generated (and git-ignored) so they can never drift from the config
// or from the sign-in code in @miragon/hub-template.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import hub from "../hub.config.mjs";
import { resolveConfig, loginPath } from "@miragon/hub-template/config";
import { renderLoginPage } from "@miragon/hub-template/login-page";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const config = resolveConfig(hub);

// Geist from the site's @miragon/docs-starter, so the sign-in page has the site's font.
function geist() {
    try {
        const site = createRequire(resolve(root, "site/package.json"));
        return readFileSync(site.resolve("@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"));
    } catch {
        return undefined;
    }
}
const font = geist();

for (const lang of config.locales) {
    const file = resolve(root, "site/docs/public", `.${loginPath(config, lang)}`, "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, renderLoginPage(hub, lang, { geist: font }));
    console.log(`Wrote ${file.replace(root + "/", "")}`);
}
