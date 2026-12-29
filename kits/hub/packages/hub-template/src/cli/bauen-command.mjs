import { parseArgs } from "node:util";

import { Bau } from "../../auslieferung/bauen.mjs";

const USAGE = "Aufruf: hub-template bauen [--probe]";

/** `hub-template bauen [--probe]`: the Netlify build of a customer page. */
export class BauenCommand {
    #args;

    constructor(args) {
        this.#args = args;
    }

    async run() {
        let parsed;
        try {
            parsed = parseArgs({ args: this.#args, options: { probe: { type: "boolean" } }, allowPositionals: false });
        } catch (error) {
            console.error(`${error.message}\n${USAGE}`);
            return 1;
        }
        return new Bau({ probe: parsed.values.probe === true }).laufen();
    }
}
