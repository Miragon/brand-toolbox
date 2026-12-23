// Scaffolds a customer page (profile "kunde"): one VitePress site per customer,
// built with @miragon/docs-starter, with the results of the work with Miragon, the
// contacts at Miragon and the customer's appointments. Run by
// `hub-template new <slug> --name "<customer>"`. The training profile (scaffold.mjs,
// lib/hub) uses none of this.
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

import { readdirSync, statSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = join(HERE, "templates", "kundenseite");
const SELF = JSON.parse(await readFile(join(HERE, "package.json"), "utf8"));

/** The slug as in the Miragon Hub: lower case letters, digits, single hyphens, at most 63 characters. */
export const SLUG = /^(?=.{1,63}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** As long as a customer's name may be in the Miragon Hub. */
export const NAME_MAX = 120;

const USAGE = 'Aufruf: hub-template new <slug> --name "<Name des Kunden>"';

const GITIGNORE = `node_modules/
docs/.vitepress/dist/
docs/.vitepress/cache/
.kundenseite/
.netlify/
.env
.env.*
`;

// The same overrides as kits/docs/example (test/kundenseite.test.mjs). npm honours
// overrides only in the root manifest, which the customer's package.json is.
const OVERRIDES = { vite: "6.4.6", "vitepress-plugin-mermaid": { mermaid: "$mermaid" } };

/** The customer, checked: throws a German message for the terminal. */
export function checkKunde({ slug, name } = {}) {
    if (typeof slug !== "string" || !SLUG.test(slug)) {
        throw new Error(
            `Der Slug ${JSON.stringify(slug)} passt nicht: Kleinbuchstaben, Ziffern und einzelne Bindestriche, höchstens 63 Zeichen, wie im Miragon Hub.`,
        );
    }
    const clean = typeof name === "string" ? name.trim() : "";
    if (!clean || clean.length > NAME_MAX || /[\p{Cc}<>]/u.test(clean)) {
        throw new Error(`Der Name fehlt oder passt nicht: 1 bis ${NAME_MAX} Zeichen, ohne Zeilenumbruch, ohne < und >.`);
    }
    return { slug, name: clean };
}

async function templateFiles(dir, base = dir) {
    const files = [];
    for (const entry of await readdir(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) files.push(...(await templateFiles(path, base)));
        else files.push(relative(base, path));
    }
    return files;
}

function packageJson(kunde) {
    const pkg = {
        name: `hub-${kunde.slug}`,
        private: true,
        type: "module",
        scripts: { dev: "vitepress dev docs", build: "vitepress build docs", preview: "vitepress preview docs" },
        devDependencies: { ...SELF.devDependencies },
        overrides: OVERRIDES,
    };
    return `${JSON.stringify(pkg, null, 2)}\n`;
}

function kundenseiteTs(kunde) {
    return `// Inhalt dieser Kundenseite: der Kunde und seine Ansprechpartner bei Miragon. Die Startseite zeigt die
// Ansprechpartner, „Termine“ bietet dieselben zum Buchen an (README.md, „Inhalte pflegen“).

export const kunde = ${JSON.stringify(kunde)}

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

/**
 * Write a customer page repo into `target`.
 * @param {string} target the new repo's root
 * @param {{slug: string, name: string}} raw the customer
 * @returns {Promise<{kunde: {slug: string, name: string}, written: string[]}>}
 */
export async function writeKundenseite(target, raw) {
    const kunde = checkKunde(raw);
    const written = [];
    const put = async (rel, content) => {
        const file = join(target, rel);
        await mkdir(dirname(file), { recursive: true });
        await writeFile(file, content);
        written.push(rel.split("\\").join("/"));
    };
    for (const rel of await templateFiles(TEMPLATE)) {
        let content = await readFile(join(TEMPLATE, rel), "utf8");
        // Only the README, which VitePress does not build, names the customer in Markdown.
        if (rel === "README.md") {
            content = content.replaceAll("__KUNDE_NAME__", () => kunde.name).replaceAll("__KUNDE_SLUG__", () => kunde.slug);
        }
        await put(rel, content);
    }
    await put(".gitignore", GITIGNORE);
    await put(".npmrc", "save-exact=true\n# Supply chain: install no package version younger than 7 days (matches the Dependabot cooldown).\nmin-release-age=7\n# Refuse to install on a Node older than the engines field allows (Node 26).\nengine-strict=true\n");
    await put("package.json", packageJson(kunde));
    await put("docs/.vitepress/kundenseite.ts", kundenseiteTs(kunde));
    return { kunde, written: written.sort() };
}

function notEmpty(dir) {
    try {
        return !statSync(dir).isDirectory() || readdirSync(dir).length > 0;
    } catch {
        return false;
    }
}

/** `hub-template new`: writes ./hub-<slug>. Returns the exit code. */
export async function runNew(args, cwd = process.cwd()) {
    let parsed;
    try {
        parsed = parseArgs({ args, options: { name: { type: "string" } }, allowPositionals: true });
    } catch (error) {
        console.error(`${error.message}\n${USAGE}`);
        return 1;
    }
    const [slug, ...rest] = parsed.positionals;
    if (!slug || rest.length || parsed.values.name === undefined) {
        console.error(USAGE);
        return 1;
    }
    let kunde;
    try {
        kunde = checkKunde({ slug, name: parsed.values.name });
    } catch (error) {
        console.error(error.message);
        return 1;
    }
    const target = resolve(cwd, `hub-${kunde.slug}`);
    const shown = relative(cwd, target);
    if (notEmpty(target)) {
        console.error(`${shown} gibt es schon und ist nicht leer. Nichts geschrieben.`);
        return 1;
    }
    await writeKundenseite(target, kunde);
    console.log(`Kundenseite für ${kunde.name} angelegt in ${shown}/. Weiter in ${shown}/README.md, Abschnitt „Einrichten“.`);
    return 0;
}
