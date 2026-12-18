// Writes one sign-in page per language of hub.config.mjs into site/docs/public/.
// They are generated (and git-ignored) so they can never drift from the config
// or from the sign-in code in @miragon/hub-template.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import hub from "../hub.config.mjs";
import { resolveConfig, loginPath } from "@miragon/hub-template/config";
import { renderLoginPage } from "@miragon/hub-template/login-page";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const config = resolveConfig(hub);

for (const lang of config.locales) {
    const file = resolve(root, "site/docs/public", `.${loginPath(config, lang)}`, "index.html");
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, renderLoginPage(hub, lang));
    console.log(`Wrote ${file.replace(root + "/", "")}`);
}
