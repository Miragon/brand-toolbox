import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { OutputFolder } from "../output-folder.mjs";
import { TEMPLATES } from "../package.mjs";
import { HubLanguage } from "./hub-language.mjs";
import { HUB_INITIAL_VERSION, SITE_PINS } from "./hub-pins.mjs";
import { SiteConfig } from "./site-config.mjs";

/** Where each template goes in the hub's repo. */
const NETLIFY_FILES = {
    "netlify/functions/login.mjs": "netlify/functions-login.mjs",
    "netlify/functions/logout.mjs": "netlify/functions-logout.mjs",
    "netlify/edge-functions/auth.js": "netlify/edge-auth.js",
    "scripts/build-login-pages.mjs": "scripts/build-login-pages.mjs",
    "scripts/build-slides.mjs": "scripts/build-slides.mjs",
    "netlify.toml": "training/netlify.toml",
    "NETLIFY.md": "training/NETLIFY.md",
    ".github/workflows/hub.yml": "training/.github/workflows/hub.yml",
    ".github/workflows/release-please.yml": "training/.github/workflows/release-please.yml",
    ".github/workflows/pr-title.yml": "training/.github/workflows/pr-title.yml",
};
const THEME_FILES = {
    "site/docs/.vitepress/theme/index.ts": "training/site/docs/.vitepress/theme/index.ts",
    "site/docs/.vitepress/theme/custom.css": "training/site/docs/.vitepress/theme/custom.css",
};

/** A new training hub, as the files it adds to a repo. */
export class TrainingHub {
    #config;
    #docsStarterVersion;

    /** @param {object} config the resolved hub config */
    constructor(config, docsStarterVersion) {
        this.#config = config;
        this.#docsStarterVersion = docsStarterVersion;
    }

    /** Writes the hub into `target`, the repo root. Returns the written files. */
    async writeTo(target) {
        const output = new OutputFolder(target);
        await output.write("hub.config.mjs", this.#hubConfig());
        await this.#writeTemplates(output, NETLIFY_FILES);
        await output.writeJson("release-please-config.json", this.#releasePleaseConfig());
        await output.writeJson(".release-please-manifest.json", { ".": HUB_INITIAL_VERSION });
        await output.writeJson("site/package.json", this.#sitePackageJson());
        await output.write("site/docs/.vitepress/config.mts", `${new SiteConfig(this.#config)}`);
        await this.#writeTemplates(output, THEME_FILES);
        await output.copy(join(TEMPLATES, "komet.svg"), "site/docs/public/komet.svg");
        for (const [rel, content] of this.#pages()) await output.write(rel, content);
        return output.written;
    }

    async #writeTemplates(output, files) {
        const values = { __TITLE__: this.#config.title, __SITE_USER__: this.#config.siteUser };
        for (const [rel, template] of Object.entries(files)) {
            const content = await readFile(join(TEMPLATES, template), "utf8");
            await output.write(rel, content.replace(/__(?:TITLE|SITE_USER)__/g, (placeholder) => values[placeholder]));
        }
    }

    #pages() {
        const { locale, other, title } = this.#config;
        return [locale, other].flatMap((code) => new HubLanguage(this.#config, code).pages(title));
    }

    #hubConfig() {
        const { slug, title, locale, siteUser } = this.#config;
        return `// The settings of this training hub. Read by the Netlify functions, the edge gate
// and the build scripts. See @miragon/hub-template for what each field does.
export default ${JSON.stringify({ slug, title, locale, siteUser }, null, 4)};
`;
    }

    #releasePleaseConfig() {
        return {
            $schema: "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
            "release-type": "node",
            "bump-minor-pre-major": true,
            "include-component-in-tag": false,
            packages: { ".": { "package-name": this.#config.slug, "changelog-path": "CHANGELOG.md" } },
        };
    }

    #sitePackageJson() {
        return {
            name: `${this.#config.slug}-site`,
            version: "0.1.0",
            private: true,
            type: "module",
            scripts: {
                "dev:app": "vitepress dev docs --port ${PORT:-5173} --host 127.0.0.1 --strictPort",
                build: "node ../scripts/build-login-pages.mjs && vitepress build docs",
                preview: "vitepress preview docs",
            },
            devDependencies: { "@miragon/docs-starter": this.#docsStarterVersion, ...SITE_PINS },
        };
    }
}
