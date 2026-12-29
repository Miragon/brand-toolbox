import { HubLanguage } from "./hub-language.mjs";

/** The VitePress config of a new hub's site. */
export class SiteConfig {
    #root;
    #other;
    #otherLanguage;

    constructor(config) {
        this.#root = new HubLanguage(config, config.locale);
        this.#other = config.other;
        this.#otherLanguage = new HubLanguage(config, config.other);
    }

    toString() {
        return `import { miragonDocs } from "@miragon/docs-starter";
import hub from "../../../hub.config.mjs";

// The training hub in the Miragon look of @miragon/docs-starter. Titles come from
// hub.config.mjs; the pages are plain Markdown under site/docs/ (root language)
// and site/docs/${this.#other}/. No repo: the hub's repo is private, so there is
// no edit link and no GitHub icon.
export default miragonDocs({
    // Netlify sets URL to the site's primary address at build time.
    siteUrl: process.env.URL ?? \`https://\${hub.slug}.netlify.app\`,
    title: hub.title,
    siteTitle: hub.title,
    description: ${JSON.stringify(this.#root.description)},
    lang: ${JSON.stringify(this.#root.lang)},
    nav: ${this.#indented(this.#root.navigation, 4)},
    sidebar: ${this.#indented(this.#root.navigation, 4)},
    ${this.#localesBlock()}
    // /deck/ is the Slidev deck, built into public/ by scripts/build-slides.mjs.
    ignoreDeadLinks: [/^\\/deck\\//, /^https?:\\/\\/localhost/],
    vite: { server: { allowedHosts: [".localhost"] } },
});
`;
    }

    #localesBlock() {
        const { navigation, lang, description } = this.#otherLanguage;
        return `locales: {
        ${this.#other}: {
            lang: ${JSON.stringify(lang)},
            description: ${JSON.stringify(description)},
            nav: ${this.#indented(navigation, 12)},
            sidebar: ${this.#indented(navigation, 12)},
        },
    },`;
    }

    #indented(value, spaces) {
        return JSON.stringify(value, null, 4).replace(/\n/g, `\n${" ".repeat(spaces)}`);
    }
}
