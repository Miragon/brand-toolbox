import { PFAD_DER_FUNCTION, Schutzregel } from "./schutzregel.mjs";

/** The rule while GESCHUETZT is empty: no more than the placeholder may be seen. */
export class Platzhalterregel extends Schutzregel {
    #platzhalter;

    /** @param {string} platzhalter what the build publishes while GESCHUETZT is empty */
    constructor(platzhalter) {
        super("ohneInhalt");
        this.#platzhalter = platzhalter;
    }

    /** One path: "offen", "unklar" or "ohneInhalt". */
    einordnen(url, pfad, antwort) {
        const { status, fehler } = antwort;
        const inhalt = pfad === PFAD_DER_FUNCTION ? this.#functionEinordnen(url, antwort) : this.#seiteEinordnen(url, antwort);
        if (inhalt) return inhalt;
        if (antwort.fremdesZiel) {
            return { schutz: "unklar", meldung: `${url} leitet ohne Passwort mit ${status} auf eine andere Adresse weiter: Was dort zu sehen ist, ruft diese Prüfung nicht ab.` };
        }
        const gesehen = status === null ? `antwortet nicht (${fehler})` : `antwortet ohne Passwort mit ${status}`;
        return { schutz: "ohneInhalt", meldung: `${url} ${gesehen}.` };
    }

    #functionEinordnen(url, antwort) {
        const { status, vollstaendig, fehler } = antwort;
        if (antwort.istAusDerFunction) {
            return { schutz: "offen", meldung: `${url} antwortet ohne Passwort aus der Function (HTTP ${status}).` };
        }
        if (status !== null && !vollstaendig) {
            return { schutz: "unklar", meldung: `${url} antwortet ohne Passwort mit ${status} und bricht dann ab (${fehler}): Ob das JSON der Function folgt, ist nicht zu entscheiden.` };
        }
        return undefined;
    }

    #seiteEinordnen(url, antwort) {
        const { status, vollstaendig, text, fehler } = antwort;
        if (!antwort.istErfolg) return undefined;
        if (vollstaendig && text.includes(this.#platzhalter.trim())) {
            return { schutz: "ohneInhalt", meldung: `${url} zeigt ohne Passwort den Platzhalter (HTTP ${status}).` };
        }
        if (vollstaendig || fehler === "ZuLang") {
            return { schutz: "offen", meldung: `${url} antwortet ohne Passwort mit ${status}, aber nicht mit dem Platzhalter${vollstaendig ? "" : " (länger als die Grenze der Prüfung)"}.` };
        }
        return { schutz: "unklar", meldung: `${url} antwortet ohne Passwort mit ${status} und bricht dann ab (${fehler}): Ob das der Platzhalter ist, ist nicht zu entscheiden.` };
    }
}
