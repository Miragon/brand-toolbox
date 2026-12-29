import { parseArgs } from "node:util";

import { Nachpruefung } from "../../auslieferung/nachpruefen.mjs";

const USAGE = "Aufruf: hub-template nachpruefen";

/** `hub-template nachpruefen`: the daily check of a published customer page. */
export class NachpruefenCommand {
    #args;

    constructor(args) {
        this.#args = args;
    }

    async run() {
        try {
            parseArgs({ args: this.#args, options: {}, allowPositionals: false });
        } catch (error) {
            console.error(`${error.message}\n${USAGE}`);
            return 1;
        }
        return new Nachpruefung().laufen();
    }
}
