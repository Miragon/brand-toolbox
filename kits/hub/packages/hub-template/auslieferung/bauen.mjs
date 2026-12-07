// `hub-template bauen`: the Netlify build of a customer page (profile "kunde").
// netlify.toml of every customer page runs it from the pinned @miragon/hub-template;
// Netlify publishes AUSGABE and the functions in FUNCTIONS, both written only here.
//
// The first rule that applies decides (ADR 0022 in the Miragon Hub, decisions 26 to 29
// and F10 to F13):
// 1. It stops outside Netlify's production context (no deploy previews, no branch
//    deploys), when KUNDENSEITE_SCHLUESSEL reaches the build, when netlify.toml is not
//    this package's (GESCHUETZT aside), when the repo has a netlify/ folder or versions
//    anything under .netlify/ (Netlify would publish functions, redirects, plugins and
//    settings from there with any deploy, the placeholder included) and when GESCHUETZT
//    is set but is not a 3xx or 4xx other than 404.
// 2. While GESCHUETZT is empty (a new site, until a person has set the password and
//    measured the status), the site gets the placeholder, without a function, without
//    a request and without anything of the repo. So the first build of a new site
//    already has a deploy, before it has its domain.
// 3. It stops when the site's main address is not https://<slug>.on.miragon.io, then
//    requests / and /api/termine without the password (schutz.mjs): provably open gives
//    the placeholder, unclear stops the build and Netlify keeps the deploy online.
// 4. Only when production is clearly protected: it stops on files of a results repo of
//    the Miragon Hub (rohmaterial/, hub.yml), which a customer page never takes over (a
//    new repo replaces such a repo, it is never converted), on a model file or an image
//    that carries its model under docs/, and on a page without index.html, with
//    _redirects or with a link to a file of its own it does not have. Else the page goes
//    out with the function /api/termine and the headers, both from this package.
//
// `--probe` (the repo's CI) checks the repo and builds the page, without Netlify,
// without a request and without AUSGABE. It is the only check of a netlify.toml that no
// longer runs this build at all. In GitHub Actions it also stops when the repo is not
// Miragon/hub-<slug> of package.json. It never prints an answer, the password or the key.
// `hub-template nachpruefen` (nachpruefen.mjs) repeats the requests of rule 3 once a day in
// the repo's CI, with the build's verdict while GESCHUETZT is set and a rule of its own for
// an empty one (platzhalterPruefen in schutz.mjs). The domain check of rule 3 is not
// repeated: it reads the domain from package.json, not from Netlify.

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { SLUG } from "../kundenseite.mjs";
import { geschuetztAus, schutzPruefen } from "./schutz.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SELF = JSON.parse(readFileSync(join(HERE, "..", "package.json"), "utf8"));
/** netlify.toml as `hub-template new` writes it. A customer page's own differs only in the value of GESCHUETZT. */
const VORLAGE_TOML = join(HERE, "..", "templates", "kundenseite", "netlify.toml");

/** Everything this build hands to Netlify; netlify.toml names the same two folders. */
export const AUSGABE = ".kundenseite";
export const AUSGABE_SITE = `${AUSGABE}/site`;
export const AUSGABE_FUNCTIONS = `${AUSGABE}/functions`;
/** Where VitePress writes the page. */
export const DIST = "docs/.vitepress/dist";
/**
 * Netlify bundles functions and takes configuration from these folders too, after the
 * build command (@netlify/build: functions-internal, edge-functions, the Frameworks API
 * in v1 and v2, and its first version, the Deploy Configuration API, in deploy). The
 * build leaves none of them.
 */
export const FREMDE_AUSGABEN = [".netlify/functions-internal", ".netlify/edge-functions", ".netlify/v1", ".netlify/v2", ".netlify/deploy"];
/** The only domain a customer page is built for. */
export const ZONE = "on.miragon.io";

/**
 * Model files: never on a customer page, only their image or PDF (README, „Inhalte
 * pflegen“; skill hub-ergebnis, whose model check names the same endings). A name with
 * .excalidraw. or .drawio. inside counts too: such an export usually carries its model.
 */
export const MODELL_ENDUNGEN = ["bpmn", "dmn", "wmap", "owm", "storm", "tt", "ttm.json", "cm", "cm.json", "cml", "vc", "vc.json", "c4", "excalidraw", "drawio"];
export const MODELLDATEI = new RegExp(`\\.(?:${MODELL_ENDUNGEN.map((e) => e.replaceAll(".", "\\.")).join("|")})$|\\.(?:excalidraw|drawio)\\.`, "i");
/** An image that carries its model: the scene Excalidraw embeds, the copy of the diagram draw.io includes. */
export const EINGEBETTETES_MODELL = /vnd\.excalidraw|mxfile|mxGraphModel/;

export const PLATZHALTER =
    '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Nicht verfügbar</title><p>Diese Seite ist gerade nicht verfügbar.</p></html>\n';

const USAGE = "Aufruf: hub-template bauen [--probe]";

/** A stop with a German message for the log, never an answer, the password or the key. */
export class Abbruch extends Error {}

/** The slug from package.json, which `hub-template new` names hub-<slug>. */
export function slugAus(cwd) {
    let name;
    try {
        name = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8")).name;
    } catch {
        throw new Abbruch("package.json fehlt oder ist kein JSON.");
    }
    const slug = typeof name === "string" && name.startsWith("hub-") ? name.slice(4) : "";
    if (!SLUG.test(slug)) throw new Abbruch(`package.json heißt ${JSON.stringify(name)}, nicht hub-<slug> wie das Repo der Kundenseite.`);
    return slug;
}

/**
 * In GitHub Actions (GITHUB_REPOSITORY set) the repo must be Miragon/hub-<slug> of the
 * slug in package.json. A slug copied from another customer page would otherwise pass
 * the probe, and the daily check would measure that customer's site instead.
 */
export function repoPruefen(env, slug) {
    const repo = env.GITHUB_REPOSITORY;
    if (repo === undefined || repo === "") return;
    if (repo.toLowerCase() !== `miragon/hub-${slug}`) {
        throw new Abbruch(`package.json heißt hub-${slug}, das Repo aber ${JSON.stringify(repo)}. Beide gehören zusammen: name in package.json ist hub-<slug> des Repos Miragon/hub-<slug>, nach ihm prüft der Build die Domain und misst die Nachprüfung die Seite.`);
    }
}

/** Every file under `dir`, as paths relative to it with /, without the folders `ohne` names. */
function dateienUnter(dir, ohne = [], rel = "") {
    return readdirSync(join(dir, rel), { withFileTypes: true }).flatMap((eintrag) => {
        const pfad = rel ? `${rel}/${eintrag.name}` : eintrag.name;
        if (eintrag.isDirectory()) return ohne.includes(pfad) ? [] : dateienUnter(dir, ohne, pfad);
        return [pfad];
    });
}

const liste = (pfade, n = 10) => `${pfade.slice(0, n).join(", ")}${pfade.length > n ? ` und ${pfade.length - n} weitere` : ""}`;

/**
 * What only content needs: none of the files of a results repo of the Miragon Hub (in
 * case someone copies them over from the archive), and under docs/ no model file and no
 * image that carries its model.
 */
function inhaltPruefen(cwd) {
    if (existsSync(join(cwd, "rohmaterial")) || existsSync(join(cwd, "hub.yml"))) {
        throw new Abbruch(
            "Das Repo enthält rohmaterial/ oder hub.yml aus einem Ergebnis-Repo des Miragon Hub. Auf eine Kundenseite kommen nur die freigegebenen Ergebnisse als Seiten, nie Dateien wie diese: entfernen. Stammt das Repo vom Ergebnis-Repo ab, mit dessen Historie, ein neues ohne Historie anlegen (README, „Ergebnis-Repo ablösen“).",
        );
    }
    const docs = join(cwd, "docs");
    if (!existsSync(docs)) return;
    const modelle = dateienUnter(docs, [".vitepress/cache", ".vitepress/dist"]).filter((rel) => {
        if (MODELLDATEI.test(rel.split("/").at(-1))) return true;
        try {
            return statSync(join(docs, rel)).isFile() && EINGEBETTETES_MODELL.test(readFileSync(join(docs, rel), "latin1"));
        } catch {
            return false;
        }
    });
    if (modelle.length) {
        throw new Abbruch(
            `Unter docs/ liegen Modelldateien oder Bilder, die ihr Modell mitführen: ${liste(modelle.map((rel) => `docs/${rel}`))}. Auf die Kundenseite kommt ein Modell nur als Bild oder PDF ohne Modell: BPMN als SVG, Excalidraw ohne „Embed scene“, draw.io ohne „Include a copy of my diagram“ (README, „Inhalte pflegen“).`,
        );
    }
}

/** The one line of netlify.toml a customer page sets itself, with its value. */
const GESCHUETZT_ZEILE = /^ {2}GESCHUETZT = "([^"\\\n]*)"$/gm;

/**
 * The value of GESCHUETZT in netlify.toml as Netlify hands it to the build, or null
 * without exactly one line `  GESCHUETZT = "<Status>"`. Read by `nachpruefen` as well.
 */
export function geschuetztInToml(text) {
    const treffer = [...text.replaceAll("\r\n", "\n").matchAll(GESCHUETZT_ZEILE)];
    return treffer.length === 1 ? treffer[0][1] : null;
}

/** netlify.toml without the value of GESCHUETZT, or null without exactly one such line. */
function ohneGeschuetzt(text) {
    return geschuetztInToml(text) === null ? null : text.replace(GESCHUETZT_ZEILE, '  GESCHUETZT = ""');
}

/**
 * netlify.toml decides what Netlify builds, runs and publishes, redirects and plugins
 * included, also under quoted keys or per context. So it must be this package's,
 * byte for byte but for the value of GESCHUETZT.
 */
function netlifyTomlPruefen(cwd) {
    const vorlage = `@miragon/hub-template ${SELF.version}`;
    const hinweis = `Die Datei aus \`npx @miragon/hub-template@${SELF.version} new\` übernehmen und den eigenen Wert von GESCHUETZT behalten (README, „Aktualisieren“).`;
    const datei = join(cwd, "netlify.toml");
    if (!existsSync(datei)) throw new Abbruch(`netlify.toml fehlt. ${hinweis}`);
    const soll = ohneGeschuetzt(readFileSync(VORLAGE_TOML, "utf8"));
    const ist = ohneGeschuetzt(readFileSync(datei, "utf8").replaceAll("\r\n", "\n"));
    if (ist === null) {
        throw new Abbruch(`netlify.toml hat nicht genau eine Zeile \`  GESCHUETZT = "<Status>"\` wie die aus ${vorlage}. Von Hand geändert wird nur ihr Wert. ${hinweis}`);
    }
    if (ist !== soll) {
        const [a, b] = [ist.split("\n"), soll.split("\n")];
        const zeile = a.findIndex((z, i) => z !== b[i]) + 1 || Math.min(a.length, b.length) + 1;
        throw new Abbruch(`netlify.toml ist nicht die aus ${vorlage}, erste Abweichung in Zeile ${zeile}. Netlify liest daraus, was es baut und veröffentlicht: Von Hand geändert wird nur der Wert von GESCHUETZT. ${hinweis}`);
    }
}

/** Functions, redirects, plugins or settings of the repo's own: Netlify would publish them with any deploy, the placeholder included. */
function eigenesPruefen(cwd) {
    netlifyTomlPruefen(cwd);
    if (existsSync(join(cwd, "netlify"))) {
        throw new Abbruch("Das Repo enthält netlify/. Kundenseiten haben keine eigenen Functions oder Edge Functions: /api/termine kommt aus @miragon/hub-template.");
    }
    const git = spawnSync("git", ["ls-files", "-z", "--", ".netlify"], { cwd, encoding: "utf8" });
    if (git.error || git.status !== 0) throw new Abbruch("git ls-files ist gescheitert: hub-template bauen läuft nur in einem Klon des Repos der Kundenseite.");
    const versioniert = git.stdout.split("\0").filter(Boolean);
    if (versioniert.length) {
        throw new Abbruch(`Das Repo versioniert ${liste(versioniert)}. Unter .netlify/ legt nur Netlify selbst ab, Functions und Einstellungen von dort veröffentlichte es mit jedem Deploy: git rm -r --cached .netlify`);
    }
}

function schluesselPruefen(env) {
    if (env.KUNDENSEITE_SCHLUESSEL !== undefined && env.KUNDENSEITE_SCHLUESSEL !== "") {
        throw new Abbruch(
            "KUNDENSEITE_SCHLUESSEL ist im Build sichtbar. Netlify hat die Abhängigkeiten vor dem Build mit dieser Variable installiert, der Schlüssel gilt darum als offengelegt: im Hub widerrufen, einen neuen ausstellen, bei Netlify mit Scope nur Functions, nie Builds, und nur für Production eintragen, dann neu bauen (README, „Einrichten“, Schritt 7).",
        );
    }
}

/** The site's main address from Netlify (URL) must be https://<slug>.on.miragon.io. */
function domainPruefen(env, slug) {
    const soll = `https://${slug}.${ZONE}/`;
    let ist = null;
    try {
        ist = new URL(env.URL ?? "").href;
    } catch {
        // stays null
    }
    if (ist !== soll) {
        throw new Abbruch(`Die Hauptdomain der Site ist ${env.URL ? JSON.stringify(env.URL) : "nicht gesetzt"}, nicht ${soll.slice(0, -1)}. Domain bei Netlify als Primary domain eintragen (README, „Einrichten“).`);
    }
    return soll.slice(0, -1);
}

/** The page's own build. */
function npmBuild({ cwd, env }) {
    return spawnSync("npm", ["run", "build"], { cwd, env, stdio: "inherit" }).status ?? 1;
}

/**
 * Every file of this site a page links or shows (href or src, absolute or relative,
 * with an ending other than .html) is part of the build. VitePress checks links between
 * pages and pictures, not a PDF under /ergebnisse/.
 */
function verweisePruefen(dist) {
    const fehlend = [];
    for (const seite of dateienUnter(dist).filter((rel) => rel.endsWith(".html"))) {
        for (const [, roh] of readFileSync(join(dist, seite), "utf8").matchAll(/\s(?:href|src)="([^"]*)"/g)) {
            if (!roh || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(roh)) continue;
            let pfad;
            try {
                pfad = decodeURIComponent(new URL(roh.replaceAll("&amp;", "&"), `https://kundenseite.invalid/${seite}`).pathname);
            } catch {
                fehlend.push(`${roh} (auf ${seite})`);
                continue;
            }
            const name = pfad.split("/").at(-1);
            if (!/\.[A-Za-z0-9]+$/.test(name) || name.endsWith(".html")) continue;
            if (!existsSync(join(dist, pfad))) fehlend.push(`${pfad} (auf ${seite})`);
        }
    }
    if (fehlend.length) {
        throw new Abbruch(`Der Stand verlinkt Dateien, die er nicht hat: ${liste([...new Set(fehlend)])}. Die Datei unter docs/public ablegen (/ergebnisse/x.pdf ist docs/public/ergebnisse/x.pdf) oder den Link entfernen.`);
    }
}

function standPruefen(cwd) {
    const index = join(cwd, DIST, "index.html");
    if (!existsSync(index) || !statSync(index).isFile()) {
        throw new Abbruch(`Der Stand hat keine ${DIST}/index.html. Jede Kundenseite braucht docs/index.md als Startseite: Ohne sie erkennt die Prüfung eine offene Seite nicht.`);
    }
    if (existsSync(join(cwd, DIST, "_redirects"))) {
        throw new Abbruch("Der Stand enthält _redirects. Kundenseiten haben keine Weiterleitungen: die Datei aus docs/public entfernen.");
    }
    verweisePruefen(join(cwd, DIST));
}

function aufraeumen(cwd, log) {
    for (const rel of FREMDE_AUSGABEN) {
        if (existsSync(join(cwd, rel))) {
            rmSync(join(cwd, rel), { recursive: true, force: true });
            log.info(`${rel} entfernt: Kundenseiten haben nur Function und Einstellungen aus @miragon/hub-template.`);
        }
    }
}

function headers(site) {
    cpSync(join(HERE, "_headers"), join(site, "_headers"));
}

function platzhalterAblegen(cwd, log) {
    const site = join(cwd, AUSGABE_SITE);
    mkdirSync(site, { recursive: true });
    writeFileSync(join(site, "index.html"), PLATZHALTER);
    headers(site);
    aufraeumen(cwd, log);
}

function inhaltAblegen(cwd, log) {
    const site = join(cwd, AUSGABE_SITE);
    cpSync(join(cwd, DIST), site, { recursive: true });
    headers(site);
    const functions = join(cwd, AUSGABE_FUNCTIONS);
    mkdirSync(functions, { recursive: true });
    cpSync(join(HERE, "termine.mjs"), join(functions, "termine.mjs"));
    aufraeumen(cwd, log);
}

/**
 * The build. Returns the exit code.
 * @param {object} optionen
 * @param {string} [optionen.cwd] the repo of the customer page
 * @param {Record<string, string|undefined>} [optionen.env] Netlify's environment: CONTEXT, URL, GESCHUETZT
 * @param {boolean} [optionen.probe] only check the repo and build the page (CI)
 * @param {string} [optionen.adresse] tests only: where production is requested instead of https://<slug>.on.miragon.io
 * @param {(o: {cwd: string, env: object}) => number|Promise<number>} [optionen.seiteBauen] the page's own build, `npm run build`
 * @param {{info: (s: string) => void, fehler: (s: string) => void}} [optionen.log]
 * @param {object} [optionen.abruf] deadline and size limit for the requests (schutz.mjs)
 */
export async function bauen({ cwd = process.cwd(), env = process.env, probe = false, adresse, seiteBauen = npmBuild, log = { info: console.log, fehler: console.error }, abruf } = {}) {
    try {
        if (!probe) rmSync(join(cwd, AUSGABE), { recursive: true, force: true });
        if (!probe && env.CONTEXT !== "production") {
            throw new Abbruch(
                env.CONTEXT
                    ? `Kundenseiten baut Netlify nur für Production (main), nicht für ${JSON.stringify(env.CONTEXT)}. Deploy Previews und Branch Deploys bleiben aus (README, „Einrichten“).`
                    : "Kein Build bei Netlify (CONTEXT fehlt). Zur Probe ohne Netlify: hub-template bauen --probe.",
            );
        }
        schluesselPruefen(env);
        eigenesPruefen(cwd);
        if (probe) {
            repoPruefen(env, slugAus(cwd));
            inhaltPruefen(cwd);
            if ((await seiteBauen({ cwd, env })) !== 0) throw new Abbruch("npm run build ist gescheitert.");
            standPruefen(cwd);
            log.info("Probe bestanden: Das Repo baut als Kundenseite. Veröffentlicht wird nur aus dem Build bei Netlify.");
            return 0;
        }
        let geschuetzt;
        try {
            geschuetzt = geschuetztAus(env.GESCHUETZT);
        } catch (error) {
            throw new Abbruch(error.message);
        }
        if (geschuetzt === null) {
            platzhalterAblegen(cwd, log);
            log.info("GESCHUETZT ist leer: Die Site zeigt nach diesem Build nur den Platzhalter, ohne Inhalt und ohne Function, ohne Abruf und ohne Prüfung der Domain. Domain und Passwort setzen, Status messen und GESCHUETZT in netlify.toml eintragen (README, „Einrichten“).");
            return 0;
        }
        const domain = domainPruefen(env, slugAus(cwd));
        const { schutz, meldungen } = await schutzPruefen(adresse ?? domain, geschuetzt, abruf);
        for (const { schutz: art, meldung } of meldungen) (art === "geschuetzt" ? log.info : log.fehler)(meldung);
        if (schutz === "offen") {
            platzhalterAblegen(cwd, log);
            log.fehler(`${domain} ist ohne Passwort erreichbar. Nach diesem Build zeigt die Site nur den Platzhalter, ohne Inhalt und ohne Function. Passwort der Site prüfen (README, „Einrichten“), dann neu bauen.`);
            return 0;
        }
        if (schutz === "unklar") {
            throw new Abbruch("Nicht gebaut, Netlify behält den bisherigen Deploy. Domain, Passwort und Status von Netlify prüfen, dann neu bauen. Hat die Site noch keinen Deploy, GESCHUETZT leeren: Dann kommt erst der Platzhalter (README, „Einrichten“).");
        }
        inhaltPruefen(cwd);
        if ((await seiteBauen({ cwd, env })) !== 0) throw new Abbruch("npm run build ist gescheitert. Netlify behält den bisherigen Deploy.");
        standPruefen(cwd);
        inhaltAblegen(cwd, log);
        log.info(`${domain} ist geschützt: Inhalt, Function /api/termine und Header aus @miragon/hub-template sind gebaut.`);
        return 0;
    } catch (error) {
        if (!(error instanceof Abbruch)) throw error;
        if (!probe) rmSync(join(cwd, AUSGABE), { recursive: true, force: true });
        log.fehler(error.message);
        return 1;
    }
}

/** `hub-template bauen [--probe]`. Returns the exit code. */
export async function runBauen(args) {
    let parsed;
    try {
        parsed = parseArgs({ args, options: { probe: { type: "boolean" } }, allowPositionals: false });
    } catch (error) {
        console.error(`${error.message}\n${USAGE}`);
        return 1;
    }
    return bauen({ probe: parsed.values.probe === true });
}
