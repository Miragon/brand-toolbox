import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Model files: never on a customer page, only their image or PDF (README, „Inhalte
 * pflegen“; skill hub-ergebnis, whose model check names the same endings). A name with
 * .excalidraw. or .drawio. inside counts too: such an export usually carries its model.
 */
export const MODELL_ENDUNGEN = ["bpmn", "dmn", "wmap", "owm", "storm", "tt", "ttm.json", "cm", "cm.json", "cml", "vc", "vc.json", "c4", "excalidraw", "drawio"];
export const MODELLDATEI = new RegExp(`\\.(?:${MODELL_ENDUNGEN.map((e) => e.replaceAll(".", "\\.")).join("|")})$|\\.(?:excalidraw|drawio)\\.`, "i");
/** An image that carries its model: the scene Excalidraw embeds, the copy of the diagram draw.io includes. */
const EINGEBETTETES_MODELL = /vnd\.excalidraw|mxfile|mxGraphModel/;

/** One file under docs/ of a customer page. */
export class Dokument {
    #docs;
    #rel;

    constructor(docs, rel) {
        this.#docs = docs;
        this.#rel = rel;
    }

    /** The path in the repo. */
    get pfad() {
        return `docs/${this.#rel}`;
    }

    /** Is it a model file, or an image that carries its model? */
    get enthaeltModell() {
        if (MODELLDATEI.test(this.#rel.split("/").at(-1))) return true;
        try {
            const datei = join(this.#docs, this.#rel);
            return statSync(datei).isFile() && EINGEBETTETES_MODELL.test(readFileSync(datei, "latin1"));
        } catch {
            return false;
        }
    }
}
