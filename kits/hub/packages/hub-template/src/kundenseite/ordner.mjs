import { readdirSync } from "node:fs";
import { join } from "node:path";

/** A folder with everything below it. */
export class Ordner {
    #wurzel;

    constructor(wurzel) {
        this.#wurzel = wurzel;
    }

    /** Every file, as paths relative to the folder with /, without the folders `ohne` names. */
    dateien(ohne = [], rel = "") {
        return readdirSync(join(this.#wurzel, rel), { withFileTypes: true }).flatMap((eintrag) => {
            const pfad = rel ? `${rel}/${eintrag.name}` : eintrag.name;
            if (eintrag.isDirectory()) return ohne.includes(pfad) ? [] : this.dateien(ohne, pfad);
            return [pfad];
        });
    }
}
