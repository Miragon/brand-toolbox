import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/hub-template.mjs", import.meta.url));
const README = fileURLToPath(new URL("../README.md", import.meta.url));

// A hub made before 0.7.0 runs `npm run hub:check` in CI and `hub:sync` after an
// update. Both must fail and say how to drop the copy, never pass silently.
for (const command of ["sync", "check"]) {
    test(`${command} fails through the node_modules/.bin link and points to the migration`, async () => {
        const repo = await mkdtemp(join(tmpdir(), "hub-removed-"));
        const binLink = join(repo, "node_modules", ".bin", "hub-template");
        await mkdir(join(repo, "node_modules", ".bin"), { recursive: true });
        await symlink(BIN, binLink);

        const run = spawnSync(process.execPath, [binLink, command], { cwd: repo, encoding: "utf8" });

        assert.equal(run.status, 1);
        assert.match(run.stderr, /netlify\/lib\/hub/);
        assert.match(run.stderr, /Moving a hub off netlify\/lib\/hub/, "names the README section");
        assert.match(run.stderr, /#moving-a-hub-off-netlifylibhub$/m, "links the section's anchor");
        assert.match(await readFile(README, "utf8"), /^### Moving a hub off netlify\/lib\/hub$/m, "the section exists");
        assert.deepEqual(await readdir(repo), ["node_modules"], "writes nothing");
    });
}
