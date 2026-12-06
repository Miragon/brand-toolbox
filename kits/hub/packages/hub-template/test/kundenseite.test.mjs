// The customer page profile: what `hub-template new` writes, that the example in
// kits/hub/example is its output, and that the packed package runs it through the
// node_modules/.bin link like npx does.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { NAME_MAX, checkKunde, writeKundenseite } from "../kundenseite.mjs";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const EXAMPLE = fileURLToPath(new URL("../../../example/", import.meta.url));
const DOCS_EXAMPLE = fileURLToPath(new URL("../../../../docs/example/", import.meta.url));
const AUSLIEFERUNG = fileURLToPath(new URL("../../../templates/auslieferung/", import.meta.url));
const MUSTERSTADT = { slug: "stadtwerke-musterstadt", name: "Stadtwerke Musterstadt" };
// What a customer page fills in itself; every other file stays as `new` wrote it.
const INHALT = ["docs/index.md", "docs/ergebnisse/index.md", "docs/.vitepress/kundenseite.ts"];

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const files = (dir, base = dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        if (["node_modules", "dist", "cache"].includes(entry.name)) return [];
        const path = join(dir, entry.name);
        return entry.isDirectory() ? files(path, base) : [path.slice(base.length + 1)];
    });

test("new writes the customer page repo, and kits/hub/example is its output", async () => {
    const dir = await mkdtemp(join(tmpdir(), "kundenseite-"));
    const { kunde, written } = await writeKundenseite(dir, MUSTERSTADT);
    assert.deepEqual(kunde, MUSTERSTADT);
    assert.deepEqual(written, [
        ".github/workflows/ci.yml",
        ".gitignore",
        ".npmrc",
        "README.md",
        "docs/.vitepress/config.mts",
        "docs/.vitepress/kundenseite.ts",
        "docs/.vitepress/theme/Ansprechpartner.vue",
        "docs/.vitepress/theme/Termine.vue",
        "docs/.vitepress/theme/index.ts",
        "docs/ergebnisse/index.md",
        "docs/index.md",
        "docs/termine.md",
        "package.json",
    ]);
    for (const rel of written.filter((rel) => !INHALT.includes(rel))) {
        assert.equal(readFileSync(join(EXAMPLE, rel), "utf8"), readFileSync(join(dir, rel), "utf8"), `kits/hub/example/${rel} is not the output of new`);
    }
    for (const rel of INHALT) assert.ok(existsSync(join(EXAMPLE, rel)), rel);

    // No Netlify function, no netlify.toml, no gate: the central delivery brings the function.
    assert.ok(!existsSync(join(dir, "netlify")) && !existsSync(join(dir, "netlify.toml")) && !existsSync(join(dir, "hub.config.mjs")));
    assert.ok(!files(EXAMPLE).some((rel) => rel.startsWith("netlify") || rel.endsWith(".bpmn")), "example: no function, no raw BPMN");

    const readme = await readFile(join(dir, "README.md"), "utf8");
    assert.match(readme, /^# Kundenseite Stadtwerke Musterstadt$/m);
    assert.match(readme, /https:\/\/stadtwerke-musterstadt\.kunden\.miragon\.io/);
    assert.doesNotMatch(readme, /__KUNDE_/);
});

test("the customer page pins what the docs kit pins, is private and ignores local secrets", async () => {
    const self = readJson(join(PACKAGE, "package.json"));
    const docs = readJson(join(DOCS_EXAMPLE, "package.json"));
    assert.deepEqual(self.devDependencies, docs.devDependencies, "hub-template's devDependencies are the pins of kits/docs/example");
    const pkg = readJson(join(EXAMPLE, "package.json"));
    assert.equal(pkg.private, true);
    assert.equal(pkg.name, "hub-stadtwerke-musterstadt");
    assert.deepEqual(pkg.devDependencies, docs.devDependencies);
    assert.deepEqual(pkg.overrides, docs.overrides);
    assert.equal(pkg.devDependencies["@miragon/docs-starter"], undefined, "installed with npm i -D -E, release-please cannot bump a pin here");
    const ignored = readFileSync(join(EXAMPLE, ".gitignore"), "utf8").split("\n");
    for (const entry of ["node_modules/", "docs/.vitepress/dist/", "docs/.vitepress/cache/", ".netlify/", ".env", ".env.*"]) assert.ok(ignored.includes(entry), entry);
    assert.equal(readFileSync(join(EXAMPLE, ".npmrc"), "utf8"), "save-exact=true\n");
});

test("the customer's name never reaches Markdown that VitePress compiles", async () => {
    const name = 'Werke {{ 1 + 1 }} "A&B": #1 $& $1 &lt;';
    const dir = await mkdtemp(join(tmpdir(), "kundenseite-name-"));
    const { written } = await writeKundenseite(dir, { slug: "werke", name: ` ${name} ` });
    for (const rel of written.filter((rel) => rel.endsWith(".md") && rel !== "README.md")) {
        assert.ok(!readFileSync(join(dir, rel), "utf8").includes("Werke"), rel);
    }
    assert.ok(readFileSync(join(dir, "README.md"), "utf8").includes(`# Kundenseite ${name}\n`), "the README takes the name as it is, $& included");
    const ts = readFileSync(join(dir, "docs/.vitepress/kundenseite.ts"), "utf8");
    const literal = ts.match(/^export const kunde = (.*)$/m)[1];
    assert.deepEqual(JSON.parse(literal), { slug: "werke", name });
});

test("new refuses a slug the Miragon Hub would refuse, and a name with a line break, < or >", () => {
    for (const slug of ["", "Stadtwerke", "a--b", "-a", "a-", "a_b", "a.b", "a/b", "a".repeat(64), undefined]) {
        assert.throws(() => checkKunde({ slug, name: "X" }), /Slug/, String(slug));
    }
    for (const name of ["", "  ", "a\nb", "a\tb", "x".repeat(NAME_MAX + 1), undefined, "Werke <script>", "a > b", "</script>"]) {
        assert.throws(() => checkKunde({ slug: "x", name }), /Name/, JSON.stringify(name));
    }
    assert.deepEqual(checkKunde({ slug: "a".repeat(63), name: "x".repeat(NAME_MAX) }), { slug: "a".repeat(63), name: "x".repeat(NAME_MAX) });
});

test("the central delivery never runs the customer's code next to a secret, and checks production", () => {
    const workflow = readFileSync(join(AUSLIEFERUNG, "ausliefern.yml"), "utf8");
    const jobs = Object.fromEntries(
        workflow
            .split(/^jobs:\n/m)[1]
            .split(/^ {2}(?=[a-z]+:\n)/m)
            .filter((chunk) => /^[a-z]+:\n/.test(chunk))
            .map((job) => [job.slice(0, job.indexOf(":")), job]),
    );
    assert.deepEqual(Object.keys(jobs), ["holen", "bauen", "ausliefern"]);
    assert.match(jobs.bauen, /npm ci && npm run build/);
    assert.doesNotMatch(jobs.bauen, /secrets\.|environment:/, "bauen runs the repo's code and has no secret");
    for (const name of ["holen", "ausliefern"]) {
        assert.doesNotMatch(jobs[name], /npm run|npm ci(?! --ignore-scripts)|vitepress build/, `${name} has a secret and runs nothing of the repo`);
    }
    assert.match(jobs.ausliefern, /\.custom_domain/, "the site from the list must have the customer's domain");
    assert.equal(jobs.ausliefern.match(/gesperrt \|\| sperren/g)?.length, 2, "production is checked before and after the deploy");
});

test("the packed package ships the profile and runs new through the .bin link, as npx does", async () => {
    const work = await mkdtemp(join(tmpdir(), "kundenseite-pack-"));
    const [packed] = JSON.parse(execFileSync("npm", ["pack", "--json", "--pack-destination", work], { cwd: PACKAGE, encoding: "utf8" }));
    const shipped = packed.files.map((file) => file.path);
    for (const rel of files(join(PACKAGE, "templates/kundenseite"))) assert.ok(shipped.includes(`templates/kundenseite/${rel}`), rel);
    for (const rel of ["kundenseite.mjs", "auslieferung/termine.mjs", "auslieferung/_headers", "bin/hub-template.mjs"]) assert.ok(shipped.includes(rel), rel);
    // The central delivery copies these two out of the pinned package.
    const workflow = readFileSync(join(AUSLIEFERUNG, "ausliefern.yml"), "utf8");
    for (const rel of ["auslieferung/termine.mjs", "auslieferung/_headers"]) assert.ok(workflow.includes(`node_modules/@miragon/hub-template/${rel}`), rel);

    const env = { ...process.env, PATH: `${dirname(process.execPath)}${delimiter}${process.env.PATH}` };
    await writeFile(join(work, "package.json"), JSON.stringify({ name: "project", private: true }));
    execFileSync("npm", ["install", "--no-audit", "--no-fund", "--offline", join(work, packed.filename)], { cwd: work, env, stdio: "ignore" });
    const bin = join(work, "node_modules/.bin/hub-template");
    const run = (...args) => spawnSync(bin, args, { cwd: work, env, encoding: "utf8" });

    const created = run("new", "stadtwerke-musterstadt", "--name", "Stadtwerke Musterstadt");
    assert.equal(created.status, 0, created.stderr);
    assert.match(created.stdout, /hub-stadtwerke-musterstadt\/README\.md/);
    assert.equal(
        readFileSync(join(work, "hub-stadtwerke-musterstadt/docs/termine.md"), "utf8"),
        readFileSync(join(EXAMPLE, "docs/termine.md"), "utf8"),
    );

    const again = run("new", "stadtwerke-musterstadt", "--name", "Stadtwerke Musterstadt");
    assert.equal(again.status, 1);
    assert.match(again.stderr, /nicht leer/);
    const wrong = run("new", "Stadtwerke", "--name", "X");
    assert.equal(wrong.status, 1);
    assert.match(wrong.stderr, /Slug/);
    const incomplete = run("new", "x");
    assert.equal(incomplete.status, 1);
    assert.match(incomplete.stderr, /Aufruf: hub-template new/);
    assert.ok(!existsSync(join(work, "hub-x")) && !existsSync(join(work, "hub-Stadtwerke")));
});
