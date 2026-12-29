import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** One built page and the files of the same site it links or shows. */
export class HtmlSeite {
    #dist;
    #rel;

    constructor(dist, rel) {
        this.#dist = dist;
        this.#rel = rel;
    }

    /**
     * What a href or src names (absolute or relative, with an ending other than .html) but
     * the build does not have, or cannot be read as an address.
     */
    get fehlendeDateien() {
        return this.#verweise.flatMap((verweis) => {
            const pfad = this.#pfadVon(verweis);
            if (pfad === null) return [`${verweis} (auf ${this.#rel})`];
            return this.#istDatei(pfad) && !existsSync(join(this.#dist, pfad)) ? [`${pfad} (auf ${this.#rel})`] : [];
        });
    }

    /** Every href and src that stays on this site. */
    get #verweise() {
        const html = readFileSync(join(this.#dist, this.#rel), "utf8");
        const alle = [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map(([, verweis]) => verweis);
        return alle.filter((verweis) => verweis && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(verweis));
    }

    #pfadVon(verweis) {
        try {
            return decodeURIComponent(new URL(verweis.replaceAll("&amp;", "&"), `https://kundenseite.invalid/${this.#rel}`).pathname);
        } catch {
            return null;
        }
    }

    #istDatei(pfad) {
        const name = pfad.split("/").at(-1);
        return /\.[A-Za-z0-9]+$/.test(name) && !name.endsWith(".html");
    }
}
