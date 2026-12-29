import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { Ordner } from "../../src/kundenseite/ordner.mjs";
import { Abbruch } from "./abbruch.mjs";
import { Aufzaehlung } from "./aufzaehlung.mjs";
import { HtmlSeite } from "./html-seite.mjs";

/** Where VitePress writes the page. */
export const DIST = "docs/.vitepress/dist";

/** The page as VitePress built it, before it goes to Netlify. */
export class Stand {
    #dist;

    constructor(cwd) {
        this.#dist = join(cwd, DIST);
    }

    get ordner() {
        return this.#dist;
    }

    /** Throws an Abbruch when the page must not go out like this. */
    pruefen() {
        const index = join(this.#dist, "index.html");
        if (!existsSync(index) || !statSync(index).isFile()) {
            throw new Abbruch(`Der Stand hat keine ${DIST}/index.html. Jede Kundenseite braucht docs/index.md als Startseite: Ohne sie erkennt die Prüfung eine offene Seite nicht.`);
        }
        if (existsSync(join(this.#dist, "_redirects"))) {
            throw new Abbruch("Der Stand enthält _redirects. Kundenseiten haben keine Weiterleitungen: die Datei aus docs/public entfernen.");
        }
        this.#verweisePruefen();
    }

    /**
     * Every file of this site a page links or shows is part of the build. VitePress checks
     * links between pages and pictures, not a PDF under /ergebnisse/.
     */
    #verweisePruefen() {
        const seiten = new Ordner(this.#dist).dateien().filter((rel) => rel.endsWith(".html"));
        const fehlend = seiten.flatMap((rel) => new HtmlSeite(this.#dist, rel).fehlendeDateien);
        if (fehlend.length) {
            throw new Abbruch(`Der Stand verlinkt Dateien, die er nicht hat: ${new Aufzaehlung([...new Set(fehlend)])}. Die Datei unter docs/public ablegen (/ergebnisse/x.pdf ist docs/public/ergebnisse/x.pdf) oder den Link entfernen.`);
        }
    }
}
