import { Abruf } from "./abruf.mjs";

/** The path of the function; every other path shows a page. */
export const PFAD_DER_FUNCTION = "/api/termine";
const PFADE = ["/", PFAD_DER_FUNCTION];

/**
 * Judges what production shows without the password. Subclasses implement
 * `einordnen(url, pfad, antwort)`, which returns `{ schutz, meldung }` for one path;
 * the message quotes nothing of the body.
 */
export class Schutzregel {
    #sonst;

    /** @param {string} sonst what both paths come to when neither is "offen" or "unklar" */
    constructor(sonst) {
        this.#sonst = sonst;
    }

    /**
     * Both paths under `adresse`, judged together: offen wins, then unklar.
     * @param {object} [optionen] deadline and size limit for the requests
     * @returns {Promise<{schutz: string, meldungen: {schutz: string, meldung: string}[]}>}
     */
    async pruefen(adresse, optionen) {
        const meldungen = [];
        for (const pfad of PFADE) {
            const abruf = new Abruf(adresse, pfad, optionen);
            meldungen.push(this.einordnen(abruf.url, pfad, await abruf.antwort()));
        }
        const arten = meldungen.map((m) => m.schutz);
        const schutz = arten.includes("offen") ? "offen" : arten.includes("unklar") ? "unklar" : this.#sonst;
        return { schutz, meldungen };
    }
}
