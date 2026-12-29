import { parseArgs } from "node:util";

import { addHubToDeck, nextStepsText } from "../../scaffold.mjs";

/** `hub-template init`: adds the training hub to the deck in the current directory. */
export class InitCommand {
    #args;

    constructor(args) {
        this.#args = args;
    }

    async run() {
        try {
            const { values } = parseArgs({
                args: this.#args,
                options: { title: { type: "string" }, locale: { type: "string" }, slug: { type: "string" } },
            });
            const { config } = await addHubToDeck(process.cwd(), values);
            console.log(nextStepsText(config));
            return 0;
        } catch (err) {
            console.error(err instanceof Error ? err.message : err);
            return 1;
        }
    }
}
