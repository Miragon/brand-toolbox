/** The log of a build or a check: what is fine and what is not. */
export class Protokoll {
    #ziel;

    /** @param {{info: (s: string) => void, fehler: (s: string) => void}} [ziel] */
    constructor(ziel = { info: console.log, fehler: console.error }) {
        this.#ziel = ziel;
    }

    info(text) {
        this.#ziel.info(text);
    }

    fehler(text) {
        this.#ziel.fehler(text);
    }

    /** One line per path; only the ones judged as `inOrdnung` are no error. */
    meldungen(meldungen, inOrdnung) {
        for (const { schutz, meldung } of meldungen) {
            if (schutz === inOrdnung) this.info(meldung);
            else this.fehler(meldung);
        }
    }
}
