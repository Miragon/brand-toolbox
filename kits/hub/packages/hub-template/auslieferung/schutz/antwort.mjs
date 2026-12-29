/** What one request without the password got. Nothing of the body and no Location ever goes into a message. */
export class Antwort {
    /** No answer at all: DNS, certificate, refused, timeout. */
    static keine(error) {
        return new Antwort({ status: null, vollstaendig: false, fremdesZiel: false, fehler: Antwort.#fehlerName(error) });
    }

    /** An answer that broke off after its status. */
    static abgebrochen(gesehen, error) {
        return new Antwort({ ...gesehen, vollstaendig: false, fehler: Antwort.#fehlerName(error) });
    }

    /** Only the code or class of an error, never its message. */
    static #fehlerName(error) {
        for (const kandidat of [error?.cause?.code, error?.code, error?.name]) {
            if (typeof kandidat === "string" && /^[A-Za-z0-9_]{1,40}$/.test(kandidat)) return kandidat;
        }
        return "Error";
    }

    /** `fremdesZiel` says only whether a 3xx leads to another origin, never where. */
    constructor({ status, vollstaendig, fremdesZiel, text, fehler }) {
        this.status = status;
        this.vollstaendig = vollstaendig;
        this.fremdesZiel = fremdesZiel;
        this.text = text;
        this.fehler = fehler;
    }

    get istErfolg() {
        return this.status !== null && this.status >= 200 && this.status <= 299;
    }

    /** The function's own JSON, read in full: an object with `fehler` or `termine`, as termine.mjs writes it. */
    get istAusDerFunction() {
        if (!this.vollstaendig) return false;
        try {
            const daten = JSON.parse(this.text);
            return typeof daten === "object" && daten !== null && !Array.isArray(daten) && ("fehler" in daten || "termine" in daten);
        } catch {
            return false;
        }
    }
}
