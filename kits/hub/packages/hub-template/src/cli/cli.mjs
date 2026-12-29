import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Loaded on demand, so the build of a customer page loads nothing of the training hub. */
const COMMANDS = {
    init: async () => (await import("./init-command.mjs")).InitCommand,
    new: async () => (await import("./new-command.mjs")).NewCommand,
    bauen: async () => (await import("./bauen-command.mjs")).BauenCommand,
    nachpruefen: async () => (await import("./nachpruefen-command.mjs")).NachpruefenCommand,
    sync: async () => (await import("./removed-command.mjs")).RemovedCommand,
    check: async () => (await import("./removed-command.mjs")).RemovedCommand,
};

/** One call of `hub-template`. */
export class Cli {
    #script;
    #command;
    #args;

    constructor([, script, command, ...args]) {
        this.#script = script;
        this.#command = command;
        this.#args = args;
    }

    /**
     * Compares real paths, so every command also runs through the node_modules/.bin
     * link (npx, npm run), which is a symlink to the script.
     */
    wasStartedAs(moduleUrl) {
        try {
            return realpathSync(this.#script) === fileURLToPath(moduleUrl);
        } catch {
            return false;
        }
    }

    /** Runs the command the arguments name. Returns the exit code. */
    async run() {
        if (!Object.hasOwn(COMMANDS, this.#command)) return this.#showUsage();
        const Command = await COMMANDS[this.#command]();
        return new Command(this.#args).run();
    }

    #showUsage() {
        console.log("Usage: hub-template <init|new|bauen|nachpruefen>");
        return this.#command ? 1 : 0;
    }
}
