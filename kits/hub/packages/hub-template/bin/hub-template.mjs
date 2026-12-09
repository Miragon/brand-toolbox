#!/usr/bin/env node
// hub-template: keep the managed sign-in code in a training repo current, and
// scaffold and build a customer page.
//
//   hub-template init [--title <text>] [--locale <de|en>] [--slug <slug>]
//                         add the training hub to the deck in the current
//                         directory (scaffold.mjs); create-slidev-deck --hub runs it
//   hub-template sync     copy lib/hub/* into netlify/lib/hub/ (and write VERSION)
//   hub-template check    exit 1 when netlify/lib/hub/ differs from this version
//   hub-template new <slug> --name "<customer>"
//                         write ./hub-<slug>, a customer page (kundenseite.mjs)
//   hub-template bauen [--probe]
//                         the Netlify build of a customer page, run by its
//                         netlify.toml: checks the password first (auslieferung/)
//   hub-template nachpruefen
//                         the daily check of a published customer page, run by
//                         the CI of its repo (auslieferung/nachpruefen.mjs)
//
// The edge function runs on Deno and the functions on Node, and Netlify bundles
// them separately, so the shared code is vendored into the repo (netlify/lib/hub)
// instead of imported from node_modules. `sync` and `check` keep that copy from
// drifting: `sync` updates it, `check` (run in CI) fails when it is stale or has
// been edited by hand.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(HERE, "..", "lib", "hub");
const SELF = JSON.parse(readFileSync(join(HERE, "..", "package.json"), "utf8"));
const TARGET = resolve(process.cwd(), "netlify", "lib", "hub");

const read = (dir, name) => readFileSync(join(dir, name), "utf8");

async function listFiles(dir) {
    return (await readdir(dir)).filter((n) => n.endsWith(".mjs")).sort();
}

export async function sync(target = TARGET) {
    await rm(target, { recursive: true, force: true });
    await mkdir(target, { recursive: true });
    for (const name of await listFiles(SOURCE)) await cp(join(SOURCE, name), join(target, name));
    await writeFile(join(target, "VERSION"), `${SELF.version}\n`);
    return SELF.version;
}

export async function check(target = TARGET) {
    if (!existsSync(target)) return { ok: false, reason: `${target} is missing, run "hub-template sync"` };
    const expected = await listFiles(SOURCE);
    const actual = await listFiles(target);
    if (expected.join() !== actual.join()) return { ok: false, reason: "file list differs, run \"hub-template sync\"" };
    for (const name of expected) {
        if (read(SOURCE, name) !== read(target, name)) {
            return { ok: false, reason: `${name} differs from @miragon/hub-template ${SELF.version}, run "hub-template sync"` };
        }
    }
    return { ok: true };
}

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

if (process.argv[2] === "init" && process.argv[1] && realPath(process.argv[1]) === SELF_FILE) {
    // Not awaited: scaffold.mjs imports sync() from this module, which has to
    // finish evaluating first.
    runInit(process.argv.slice(3));
} else if (process.argv[2] === "new" && process.argv[1] && realPath(process.argv[1]) === SELF_FILE) {
    // Compares real paths, so `new`, `bauen` and `nachpruefen` also run through the
    // node_modules/.bin link (npx, npm run). Loaded only here: sync and check never
    // import them.
    const { runNew } = await import("../kundenseite.mjs");
    process.exitCode = await runNew(process.argv.slice(3));
} else if (process.argv[2] === "bauen" && process.argv[1] && realPath(process.argv[1]) === SELF_FILE) {
    const { runBauen } = await import("../auslieferung/bauen.mjs");
    process.exitCode = await runBauen(process.argv.slice(3));
} else if (process.argv[2] === "nachpruefen" && process.argv[1] && realPath(process.argv[1]) === SELF_FILE) {
    const { runNachpruefen } = await import("../auslieferung/nachpruefen.mjs");
    process.exitCode = await runNachpruefen(process.argv.slice(3));
} else if (process.argv[1] && resolve(process.argv[1]) === SELF_FILE) {
    const [command] = process.argv.slice(2);
    if (command === "sync") {
        console.log(`Synced netlify/lib/hub from @miragon/hub-template ${await sync()}`);
    } else if (command === "check") {
        const result = await check();
        if (!result.ok) {
            console.error(`netlify/lib/hub is out of date: ${result.reason}`);
            process.exit(1);
        }
        console.log("netlify/lib/hub matches @miragon/hub-template");
    } else {
        console.log("Usage: hub-template <init|sync|check|new|bauen|nachpruefen>");
        process.exit(command ? 1 : 0);
    }
}
