// Writes the training hub into a repo: the Netlify wrappers, hub.config.mjs, the
// build scripts, a placeholder site in the Miragon look of @miragon/docs-starter
// and the checklist of what is still
// to do in Netlify. `hub-template init` adds it to a deck, which is what
// `npm create @miragon/slidev-deck -- --hub` runs; exported so it can be tested
// and reused.
//
// The sign-in code itself is not written: the wrappers import it from this
// package, which the hub pins as a devDependency.

import { HubConfig } from "./lib/hub/access/hub-config.mjs";
import { Deck } from "./src/training-hub/deck.mjs";
import { DocsStarterVersion } from "./src/training-hub/docs-starter-version.mjs";
import { HubChecklist } from "./src/training-hub/hub-checklist.mjs";
import { TrainingHub } from "./src/training-hub/training-hub.mjs";

export { DOCS_STARTER_MIN } from "./src/training-hub/docs-starter-version.mjs";
export { HUB_INITIAL_VERSION, HUB_OVERRIDES, HUB_SCRIPTS } from "./src/training-hub/hub-pins.mjs";

/** The @miragon/docs-starter a new hub pins. */
export const latestDocsStarterVersion = () => DocsStarterVersion.latest();

/** The version, if a new hub can use it; throws otherwise. */
export const checkDocsStarterVersion = (version) => new DocsStarterVersion(version).ifSupported();

/**
 * Write the hub into `target`.
 * @param {string} target repo root
 * @param {{slug: string, title: string, locale?: string}} raw hub config
 * @param {{docsStarterVersion?: string}} [options] the docs-starter to pin, default the latest
 * @returns {Promise<{config: object, written: string[]}>}
 */
export async function writeHub(target, raw, { docsStarterVersion = DocsStarterVersion.latest() } = {}) {
    const config = { ...HubConfig.resolve(raw) };
    return { config, written: await new TrainingHub(config, docsStarterVersion).writeTo(target) };
}

/**
 * Add the hub to the deck in `target`: the hub's files, and in the deck's
 * package.json the version release-please starts from, the `site` workspace, the
 * hub's scripts and this package pinned. The slug defaults to the package name.
 * @param {string} target repo root of a deck
 * @param {{slug?: string, title?: string, locale?: string}} raw hub config
 */
export async function addHubToDeck(target, raw) {
    const deck = await Deck.at(target);
    const result = await writeHub(target, { ...raw, slug: raw.slug ?? deck.name });
    await deck.takeInHub();
    return result;
}

/** The "what is still to do" block printed after scaffolding. */
export const nextStepsText = (config) => new HubChecklist(config.siteUser).toString();
