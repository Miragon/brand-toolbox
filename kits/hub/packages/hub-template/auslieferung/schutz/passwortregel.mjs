import { PFAD_DER_FUNCTION, Schutzregel } from "./schutzregel.mjs";

/** The rule while GESCHUETZT is set: both paths have to answer that status. */
export class Passwortregel extends Schutzregel {
    /**
     * GESCHUETZT from the environment: `null` while it is empty (the page shows only the
     * placeholder), else the rule for its status. Throws a German message for anything
     * but a 3xx or 4xx other than 404.
     */
    static aus(wert) {
        const text = typeof wert === "string" ? wert.trim() : "";
        if (text === "") return null;
        if (text === "404") {
            throw new Error("GESCHUETZT darf nicht 404 sein: So antwortet womöglich auch eine Site ohne Deploy und ohne Passwort (README, „Einrichten“).");
        }
        if (!/^[34][0-9]{2}$/.test(text)) {
            throw new Error(`GESCHUETZT (${JSON.stringify(text.slice(0, 20))}) muss ein 3xx oder 4xx sein, gemessen ohne Passwort (README, „Einrichten“).`);
        }
        return new Passwortregel(Number(text));
    }

    #geschuetzt;

    constructor(geschuetzt) {
        super("geschuetzt");
        this.#geschuetzt = geschuetzt;
    }

    /** The status both paths answer while the password protects them. */
    get status() {
        return this.#geschuetzt;
    }

    /** One path: "offen", "geschuetzt" or "unklar". */
    einordnen(url, pfad, antwort) {
        const { status, vollstaendig, fehler } = antwort;
        if (pfad === PFAD_DER_FUNCTION && antwort.istAusDerFunction) {
            return { schutz: "offen", meldung: `${url} antwortet ohne Passwort aus der Function (HTTP ${status}).` };
        }
        if (antwort.istErfolg) {
            return { schutz: "offen", meldung: `${url} antwortet ohne Passwort mit ${status} statt ${this.#geschuetzt}.` };
        }
        if (status === this.#geschuetzt && vollstaendig) {
            return { schutz: "geschuetzt", meldung: `${url} antwortet ohne Passwort mit ${status}.` };
        }
        const grund = [status === null ? "keine Antwort" : `HTTP ${status}`, fehler].filter(Boolean).join(", ");
        return { schutz: "unklar", meldung: `${url} antwortet nicht eindeutig geschützt (${grund}).` };
    }
}
