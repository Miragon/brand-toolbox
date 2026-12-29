// Scaffolds a customer page (profile "kunde"): one VitePress site per customer,
// built with @miragon/docs-starter, with the results of the work with Miragon, the
// contacts at Miragon and the customer's appointments. Run by
// `hub-template new <slug> --name "<customer>"`. The training profile (scaffold.mjs,
// lib/hub) shares only src/package.mjs and src/output-folder.mjs with it.
//
// The repo's files are copied from templates/kundenseite/. Four are written here:
// - .gitignore and .npmrc, because npm pack leaves both out of this package;
// - package.json, pinned to this package's own devDependencies, which a test keeps
//   equal to kits/docs/example, so Dependabot moves both together;
// - docs/.vitepress/kundenseite.ts, where the customer's name goes in as a JSON
//   string. No Markdown file gets the name: VitePress compiles Markdown as a Vue
//   template, so `{{ … }}` or `<…>` in a name would run or break the build. The
//   name may not contain `<` or `>` either: VitePress puts the title unescaped into
//   an inline script of every page (config.mts refuses such a name as well).
// netlify.toml (the same for every customer, GESCHUETZT aside) lets Netlify build the
// page with `hub-template bauen` (auslieferung/bauen.mjs) from the @miragon/hub-template
// the repo pins: the password check first, then the page with the function and the
// headers from auslieferung/. Neither is part of the repo.

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { Ordner } from "./src/kundenseite/ordner.mjs";
import { OutputFolder } from "./src/output-folder.mjs";
import { SELF, TEMPLATES } from "./src/package.mjs";

const TEMPLATE = join(TEMPLATES, "kundenseite");

const GITIGNORE = `node_modules/
docs/.vitepress/dist/
docs/.vitepress/cache/
.kundenseite/
.netlify/
.env
.env.*
`;

const NPMRC =
    "save-exact=true\n# Supply chain: install no package version younger than 7 days (matches the Dependabot cooldown).\nmin-release-age=7\n# Refuse to install on a Node older than the engines field allows (Node 26).\nengine-strict=true\n";

// The same overrides as kits/docs/example (test/kundenseite.test.mjs). npm honours
// overrides only in the root manifest, which the customer's package.json is.
const OVERRIDES = { vite: "6.4.6", "vitepress-plugin-mermaid": { mermaid: "$mermaid" } };

/** The repo of a new customer page. */
export class Kundenseite {
    #kunde;

    constructor(kunde) {
        this.#kunde = kunde;
    }

    /**
     * Writes the repo into `target`.
     * @param {string} target the new repo's root
     * @returns {Promise<string[]>} the written files
     */
    async writeTo(target) {
        const output = new OutputFolder(target);
        for (const rel of new Ordner(TEMPLATE).dateien()) await output.write(rel, await this.#fromTemplate(rel));
        await output.write(".gitignore", GITIGNORE);
        await output.write(".npmrc", NPMRC);
        await output.writeJson("package.json", this.#packageJson());
        await output.write("docs/.vitepress/kundenseite.ts", this.#kundenseiteTs());
        return output.written.sort();
    }

    async #fromTemplate(rel) {
        const content = await readFile(join(TEMPLATE, rel), "utf8");
        // Only the README, which VitePress does not build, names the customer in Markdown.
        if (rel !== "README.md") return content;
        return content.replaceAll("__KUNDE_NAME__", () => this.#kunde.name).replaceAll("__KUNDE_SLUG__", () => this.#kunde.slug);
    }

    #packageJson() {
        return {
            name: this.#kunde.repo,
            private: true,
            type: "module",
            scripts: { dev: "vitepress dev docs", build: "vitepress build docs", preview: "vitepress preview docs" },
            devDependencies: { ...SELF.devDependencies },
            overrides: OVERRIDES,
        };
    }

    #kundenseiteTs() {
        return `// Inhalt dieser Kundenseite: der Kunde und seine Ansprechpartner bei Miragon. Die Startseite zeigt die
// Ansprechpartner, „Termine“ bietet dieselben zum Buchen an (README.md, „Inhalte pflegen“).

export const kunde = ${JSON.stringify(this.#kunde)}

export type Ansprechpartner = {
  name: string
  role: string
  mail: string
  /** Benutzername auf cal.miragon.io. */
  calUser: string
  /** Terminarten: slug wie im Link von Cal, label für den Knopf. */
  events: { slug: string; label: string }[]
  /** Foto unter docs/public, etwa "/team/vorname-nachname.webp". */
  photo?: string
}

export const ansprechpartner: Ansprechpartner[] = [
  // { name: "Vorname Nachname", role: "Rolle", mail: "vorname.nachname@miragon.io", calUser: "vorname-nachname",
  //   events: [{ slug: "30min", label: "30 Min" }] },
]
`;
    }
}
