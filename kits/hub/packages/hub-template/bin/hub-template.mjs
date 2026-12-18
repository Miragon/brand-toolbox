#!/usr/bin/env node
// hub-template: add the training hub to a deck, and scaffold and build a
// customer page.
//
//   hub-template init [--title <text>] [--locale <de|en>] [--slug <slug>]
//                         add the training hub to the deck in the current
//                         directory (scaffold.mjs); create-slidev-deck --hub runs it
//   hub-template new <slug> --name "<customer>"
//                         write ./hub-<slug>, a customer page (kundenseite.mjs)
//   hub-template bauen [--probe]
//                         the Netlify build of a customer page, run by its
//                         netlify.toml: checks the password first (auslieferung/)
//   hub-template nachpruefen
//                         the daily check of a published customer page, run by
//                         the CI of its repo (auslieferung/nachpruefen.mjs)
//
// `sync` and `check` (the copy in netlify/lib/hub/, until 0.6) only fail now.

import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const REMOVED_COMMANDS = new Set(["sync", "check"]);
const MIGRATION_HINT = `hub-template no longer copies the sign-in code into netlify/lib/hub/: the hub imports it from @miragon/hub-template.
Follow "Moving a hub off netlify/lib/hub" in the README of @miragon/hub-template:
https://github.com/Miragon/brand-toolbox/tree/main/kits/hub/packages/hub-template#moving-a-hub-off-netlifylibhub`;

const SELF_FILE = fileURLToPath(import.meta.url);

async function runInit(argv) {
    try {
        const { values } = parseArgs({
            args: argv,
            options: { title: { type: "string" }, locale: { type: "string" }, slug: { type: "string" } },
        });
        const { addHubToDeck, nextStepsText } = await import("../scaffold.mjs");
        const { config } = await addHubToDeck(process.cwd(), values);
        console.log(nextStepsText(config));
    } catch (err) {
        console.error(err instanceof Error ? err.message : err);
        process.exitCode = 1;
    }
}

function realPath(path) {
    try {
        return realpathSync(path);
    } catch {
        return "";
    }
}

// Compares real paths, so every command also runs through the
// node_modules/.bin link (npx, npm run), which is a symlink to this file.
const startedAsScript = realPath(process.argv[1]) === SELF_FILE;
const [command] = process.argv.slice(2);

if (startedAsScript && command === "init") {
    await runInit(process.argv.slice(3));
} else if (startedAsScript && command === "new") {
    const { runNew } = await import("../kundenseite.mjs");
    process.exitCode = await runNew(process.argv.slice(3));
} else if (startedAsScript && command === "bauen") {
    const { runBauen } = await import("../auslieferung/bauen.mjs");
    process.exitCode = await runBauen(process.argv.slice(3));
} else if (startedAsScript && command === "nachpruefen") {
    const { runNachpruefen } = await import("../auslieferung/nachpruefen.mjs");
    process.exitCode = await runNachpruefen(process.argv.slice(3));
} else if (startedAsScript && REMOVED_COMMANDS.has(command)) {
    console.error(MIGRATION_HINT);
    process.exitCode = 1;
} else if (startedAsScript) {
    console.log("Usage: hub-template <init|new|bauen|nachpruefen>");
    process.exitCode = command ? 1 : 0;
}
