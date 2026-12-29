import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { OutputFolder } from "../src/output-folder.mjs";

test("every written and copied file is remembered in order, and its folders are created", async (t) => {
    const root = await mkdtemp(join(tmpdir(), "output-folder-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    await writeFile(join(root, "source.svg"), "<svg/>");
    const output = new OutputFolder(join(root, "new"));

    await output.write("site/docs/index.md", "# Hub\n");
    await output.copy(join(root, "source.svg"), "site/public/logo.svg");

    assert.deepEqual(output.written, ["site/docs/index.md", "site/public/logo.svg"]);
    assert.equal(await readFile(join(root, "new/site/docs/index.md"), "utf8"), "# Hub\n");
    assert.equal(await readFile(join(root, "new/site/public/logo.svg"), "utf8"), "<svg/>");
});

test("the list it hands out cannot be changed from outside", () => {
    const output = new OutputFolder("anywhere");
    output.written.push("x");
    assert.deepEqual(output.written, []);
});
