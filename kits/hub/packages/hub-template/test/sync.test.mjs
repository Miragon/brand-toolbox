import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { check, sync } from "../bin/hub-template.mjs";

const BIN = fileURLToPath(new URL("../bin/hub-template.mjs", import.meta.url));

test("sync copies the managed files and check notices drift", async () => {
    const target = join(await mkdtemp(join(tmpdir(), "hub-sync-")), "netlify", "lib", "hub");
    assert.equal((await check(target)).ok, false, "missing target");
    const version = await sync(target);
    assert.match((await readFile(join(target, "VERSION"), "utf8")).trim(), new RegExp(`^${version}$`));
    assert.deepEqual(await check(target), { ok: true });
    await writeFile(join(target, "session.mjs"), "// edited by hand\n");
    const drift = await check(target);
    assert.equal(drift.ok, false);
    assert.match(drift.reason, /session\.mjs/);
    await sync(target);
    assert.deepEqual(await check(target), { ok: true });
});

test("sync and check run through the node_modules/.bin link", async () => {
    const repo = await mkdtemp(join(tmpdir(), "hub-bin-"));
    const binLink = join(repo, "node_modules", ".bin", "hub-template");
    await mkdir(join(repo, "node_modules", ".bin"), { recursive: true });
    await symlink(BIN, binLink);
    const run = (command) => spawnSync(process.execPath, [binLink, command], { cwd: repo, encoding: "utf8" });

    const missing = run("check");
    assert.equal(missing.status, 1, "check fails while netlify/lib/hub is missing");
    assert.match(missing.stderr, /is missing/);

    assert.equal(run("sync").status, 0);
    assert.deepEqual(await check(join(repo, "netlify", "lib", "hub")), { ok: true }, "sync wrote netlify/lib/hub");
    assert.equal(run("check").status, 0);

    await writeFile(join(repo, "netlify", "lib", "hub", "session.mjs"), "// edited by hand\n");
    const drift = run("check");
    assert.equal(drift.status, 1, "check fails when a file differs");
    assert.match(drift.stderr, /session\.mjs/);
});
