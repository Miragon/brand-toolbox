import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { SELF } from "../package.mjs";
import { HUB_INITIAL_VERSION, HUB_OVERRIDES, HUB_SCRIPTS } from "./hub-pins.mjs";

const GITIGNORE = `
# training hub: build output and generated files
site/docs/.vitepress/dist/
site/docs/.vitepress/cache/
site/docs/public/deck/
site/docs/public/login/
site/docs/public/*/login/
.netlify/
`;

/** The deck a training hub is added to. */
export class Deck {
    #root;
    #manifest;

    static async at(root) {
        const file = join(root, "package.json");
        if (!existsSync(file)) throw new Error(`${root} has no package.json: run init in a deck`);
        return new Deck(root, JSON.parse(await readFile(file, "utf8")));
    }

    constructor(root, manifest) {
        this.#root = root;
        this.#manifest = manifest;
    }

    get name() {
        return this.#manifest.name;
    }

    /** Makes the deck build as part of the hub, whose files are already written. */
    async takeInHub() {
        await writeFile(join(this.#root, "package.json"), `${JSON.stringify(this.#manifestWithHub(), null, 2)}\n`);
        await this.#extendGitignore();
    }

    /**
     * The hub builds the deck as part of the site: `build` is the whole hub, the plain
     * deck build keeps a name of its own. `site/` is a workspace so its VitePress
     * dependencies stay out of the deck's.
     */
    #manifestWithHub() {
        const { name, version: _deckVersion, ...deck } = this.#manifest;
        return {
            name,
            version: HUB_INITIAL_VERSION,
            ...deck,
            scripts: { ...deck.scripts, ...HUB_SCRIPTS },
            devDependencies: { ...deck.devDependencies, "@miragon/hub-template": SELF.version },
            workspaces: ["site"],
            overrides: { ...deck.overrides, ...HUB_OVERRIDES },
        };
    }

    async #extendGitignore() {
        const file = join(this.#root, ".gitignore");
        const current = existsSync(file) ? await readFile(file, "utf8") : "";
        await writeFile(file, current.replace(/\n*$/, "\n") + GITIGNORE);
    }
}
