import { execFileSync } from "node:child_process";

// The first docs-starter with `locales` and an optional `repo`, which the site's config uses.
export const DOCS_STARTER_MIN = "2.3.0";

/** A version of @miragon/docs-starter. */
export class DocsStarterVersion {
    #version;

    /**
     * The one a new hub pins: the latest on npm. It belongs to the docs kit, so no pin
     * here could follow its releases. HUB_TEMPLATE_DOCS_STARTER_VERSION sets it instead,
     * for tests and offline runs.
     */
    static latest() {
        const fixed = process.env.HUB_TEMPLATE_DOCS_STARTER_VERSION;
        if (fixed) return fixed;
        return new DocsStarterVersion(execFileSync("npm", ["view", "@miragon/docs-starter", "version"], { encoding: "utf8" }).trim()).ifSupported();
    }

    constructor(version) {
        this.#version = version;
    }

    /** The version, if it is DOCS_STARTER_MIN or newer; otherwise init stops before writing anything. */
    ifSupported() {
        if (this.#isOlderThan(new DocsStarterVersion(DOCS_STARTER_MIN))) {
            throw new Error(
                `@miragon/docs-starter ${this.#version} is the latest on npm, the hub site needs ${DOCS_STARTER_MIN} or newer. Try again once it is released.`,
            );
        }
        return this.#version;
    }

    #isOlderThan(other) {
        const [have, need] = [this.#numbers, other.#numbers];
        const newer = have.findIndex((n, i) => n !== need[i]);
        return newer !== -1 && have[newer] < need[newer];
    }

    get #numbers() {
        return this.#version.split(/[.-]/).slice(0, 3).map(Number);
    }
}
