import { cp, mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/** A repo being scaffolded: writes below its root only and remembers every file it wrote. */
export class OutputFolder {
    #root;
    #written = [];

    constructor(root) {
        this.#root = root;
    }

    /** The files written so far, relative to the root, with / on every system. */
    get written() {
        return [...this.#written];
    }

    async write(rel, content) {
        await writeFile(await this.#place(rel), content);
        this.#remember(rel);
    }

    async writeJson(rel, value) {
        await this.write(rel, `${JSON.stringify(value, null, 2)}\n`);
    }

    async copy(source, rel) {
        await cp(source, await this.#place(rel));
        this.#remember(rel);
    }

    async #place(rel) {
        const file = join(this.#root, rel);
        await mkdir(dirname(file), { recursive: true });
        return file;
    }

    #remember(rel) {
        this.#written.push(rel.split("\\").join("/"));
    }
}
