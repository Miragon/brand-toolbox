import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { PACKAGE_DIR } from "../../src/package.mjs";

/** Everything this build hands to Netlify; netlify.toml names the same two folders. */
export const AUSGABE = ".kundenseite";
export const AUSGABE_SITE = `${AUSGABE}/site`;
export const AUSGABE_FUNCTIONS = `${AUSGABE}/functions`;
/**
 * Netlify bundles functions and takes configuration from these folders too, after the
 * build command (@netlify/build: functions-internal, edge-functions, the Frameworks API
 * in v1 and v2, and its first version, the Deploy Configuration API, in deploy). The
 * build leaves none of them.
 */
export const FREMDE_AUSGABEN = [".netlify/functions-internal", ".netlify/edge-functions", ".netlify/v1", ".netlify/v2", ".netlify/deploy"];

export const PLATZHALTER =
    '<!doctype html><html lang="de"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Nicht verfügbar</title><p>Diese Seite ist gerade nicht verfügbar.</p></html>\n';

const AUSLIEFERUNG = join(PACKAGE_DIR, "auslieferung");

/** What one build hands to Netlify. */
export class Ausgabe {
    #cwd;
    #log;

    constructor(cwd, log) {
        this.#cwd = cwd;
        this.#log = log;
    }

    verwerfen() {
        rmSync(join(this.#cwd, AUSGABE), { recursive: true, force: true });
    }

    /** Only the placeholder: no content, no function. */
    platzhalterAblegen() {
        mkdirSync(this.#site, { recursive: true });
        writeFileSync(join(this.#site, "index.html"), PLATZHALTER);
        this.#headersAblegen();
        this.#fremdesEntfernen();
    }

    /** The built page from `dist`, with the function /api/termine and the headers. */
    inhaltAblegen(dist) {
        cpSync(dist, this.#site, { recursive: true });
        this.#headersAblegen();
        const functions = join(this.#cwd, AUSGABE_FUNCTIONS);
        mkdirSync(functions, { recursive: true });
        cpSync(join(AUSLIEFERUNG, "termine.mjs"), join(functions, "termine.mjs"));
        this.#fremdesEntfernen();
    }

    get #site() {
        return join(this.#cwd, AUSGABE_SITE);
    }

    #headersAblegen() {
        cpSync(join(AUSLIEFERUNG, "_headers"), join(this.#site, "_headers"));
    }

    #fremdesEntfernen() {
        for (const rel of FREMDE_AUSGABEN) {
            if (existsSync(join(this.#cwd, rel))) {
                rmSync(join(this.#cwd, rel), { recursive: true, force: true });
                this.#log.info(`${rel} entfernt: Kundenseiten haben nur Function und Einstellungen aus @miragon/hub-template.`);
            }
        }
    }
}
