/** What the placeholder pages of a new hub say. */
const TEXTS = {
    de: {
        nav: ["Start", "Setup", "Agenda", "Übungen", "Folien", "Ressourcen"],
        lang: "de-DE",
        description: "Setup, Agenda, Übungen, Folien und Ressourcen des Trainings.",
        index: (t, prefix) => `# ${t}\n\nWillkommen. Hier liegen Setup, Agenda, Übungen, Folien und Ressourcen für das Training.\n\n- [Setup](${prefix}/setup)\n- [Agenda](${prefix}/agenda)\n- [Übungen](${prefix}/exercises)\n- [Folien](${prefix}/slides)\n- [Ressourcen](${prefix}/resources)\n`,
        pages: {
            setup: ["Setup", "Was Teilnehmende vor dem Training installieren und einrichten müssen."],
            agenda: ["Agenda", "Der Ablauf des Trainings."],
            exercises: ["Übungen", "Die Aufgaben des Trainings."],
            resources: ["Ressourcen", "Downloads und weiterführende Links."],
        },
        slides: { frameTitle: "Folien des Trainings", openLabel: "Im Vollbild öffnen" },
    },
    en: {
        nav: ["Start", "Setup", "Agenda", "Exercises", "Slides", "Resources"],
        lang: "en-US",
        description: "Setup, agenda, exercises, slides and resources of the training.",
        index: (t, prefix) => `# ${t}\n\nWelcome. Setup, agenda, exercises, slides and resources for the training live here.\n\n- [Setup](${prefix}/setup)\n- [Agenda](${prefix}/agenda)\n- [Exercises](${prefix}/exercises)\n- [Slides](${prefix}/slides)\n- [Resources](${prefix}/resources)\n`,
        pages: {
            setup: ["Setup", "What participants have to install and set up before the training."],
            agenda: ["Agenda", "The schedule of the training."],
            exercises: ["Exercises", "The tasks of the training."],
            resources: ["Resources", "Downloads and further links."],
        },
        slides: { frameTitle: "Slides of the training", openLabel: "Open fullscreen" },
    },
};

const PAGE_ORDER = ["setup", "agenda", "exercises", "slides", "resources"];

/** One language of a new training hub: its navigation and its placeholder pages. */
export class HubLanguage {
    #texts;
    #prefix;

    /** @param {{locale: string}} config the hub config, whose root language has no prefix */
    constructor(config, code) {
        this.#texts = TEXTS[code];
        this.#prefix = code === config.locale ? "" : `/${code}`;
    }

    get navigation() {
        const [start, ...others] = this.#texts.nav;
        return [{ text: start, link: `${this.#prefix}/` }, ...PAGE_ORDER.map((page, i) => ({ text: others[i], link: `${this.#prefix}/${page}` }))];
    }

    get lang() {
        return this.#texts.lang;
    }

    get description() {
        return this.#texts.description;
    }

    /** The Markdown pages, as [path, content]. */
    pages(title) {
        const dir = `site/docs${this.#prefix}`;
        return [[`${dir}/index.md`, this.#texts.index(title, this.#prefix)], ...PAGE_ORDER.map((page) => [`${dir}/${page}.md`, this.#content(page)])];
    }

    #content(page) {
        if (page === "slides") return this.#slidesContent();
        const [title, body] = this.#texts.pages[page];
        return `# ${title}\n\n${body}\n`;
    }

    // The deck is built into public/deck/ (scripts/build-slides.mjs); the Slides page
    // shows it in place and links to the fullscreen version. It must NOT live at
    // /slides/: the hub page slides.md is served at /slides too, and on Netlify that
    // name clash serves the hub page instead of the deck.
    #slidesContent() {
        const title = this.#texts.nav[PAGE_ORDER.indexOf("slides") + 1];
        const { frameTitle, openLabel } = this.#texts.slides;
        return `---\npageClass: hub-slides-page\n---\n\n# ${title}\n\n<iframe class="hub-slides" src="/deck/" title="${frameTitle}" allowfullscreen></iframe>\n\n[${openLabel}](/deck/){target="_blank"}\n`;
    }
}
