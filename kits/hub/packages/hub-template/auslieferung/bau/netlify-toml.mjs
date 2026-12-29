/** The one line of netlify.toml a customer page sets itself, with its value. */
const GESCHUETZT_ZEILE = /^ {2}GESCHUETZT = "([^"\\\n]*)"$/gm;

/** The netlify.toml of a customer page. It differs from the template only in the value of GESCHUETZT. */
export class NetlifyToml {
    #text;

    constructor(text) {
        this.#text = text.replaceAll("\r\n", "\n");
    }

    /**
     * The value of GESCHUETZT as Netlify hands it to the build, or null without exactly
     * one line `  GESCHUETZT = "<Status>"`.
     */
    get geschuetzt() {
        const treffer = [...this.#text.matchAll(GESCHUETZT_ZEILE)];
        return treffer.length === 1 ? treffer[0][1] : null;
    }

    /** The number of the first line that differs from `vorlage` in more than the value of GESCHUETZT, or 0. */
    ersteAbweichungVon(vorlage) {
        const [ist, soll] = [this.#ohneWert, vorlage.#ohneWert];
        if (ist === soll) return 0;
        const [a, b] = [ist.split("\n"), soll.split("\n")];
        return a.findIndex((zeile, i) => zeile !== b[i]) + 1 || Math.min(a.length, b.length) + 1;
    }

    get #ohneWert() {
        return this.#text.replace(GESCHUETZT_ZEILE, '  GESCHUETZT = ""');
    }
}
