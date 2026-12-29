import { readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

import { Kundenseite } from "../../kundenseite.mjs";
import { Kunde } from "../kundenseite/kunde.mjs";

const USAGE = 'Aufruf: hub-template new <slug> --name "<Name des Kunden>"';

/** `hub-template new`: writes ./hub-<slug>. */
export class NewCommand {
    #args;

    constructor(args) {
        this.#args = args;
    }

    async run() {
        let kunde;
        try {
            kunde = this.#kunde();
        } catch (error) {
            console.error(error.message);
            return 1;
        }
        const target = resolve(kunde.repo);
        if (this.#isTaken(target)) {
            console.error(`${kunde.repo} gibt es schon und ist nicht leer. Nichts geschrieben.`);
            return 1;
        }
        await new Kundenseite(kunde).writeTo(target);
        console.log(`Kundenseite für ${kunde.name} angelegt in ${kunde.repo}/. Weiter in ${kunde.repo}/README.md, Abschnitt „Einrichten“.`);
        return 0;
    }

    #kunde() {
        const { positionals, values } = this.#parsed();
        const [slug, ...rest] = positionals;
        if (!slug || rest.length || values.name === undefined) throw new Error(USAGE);
        return Kunde.aus({ slug, name: values.name });
    }

    #parsed() {
        try {
            return parseArgs({ args: this.#args, options: { name: { type: "string" } }, allowPositionals: true });
        } catch (error) {
            throw new Error(`${error.message}\n${USAGE}`, { cause: error });
        }
    }

    #isTaken(dir) {
        try {
            return !statSync(dir).isDirectory() || readdirSync(dir).length > 0;
        } catch {
            return false;
        }
    }
}
