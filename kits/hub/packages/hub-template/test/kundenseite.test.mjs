// The customer page profile: what `hub-template new` writes, that the example in
// kits/hub/example is its output, what its netlify.toml lets Netlify do, and that the
// packed package runs `new` and `bauen` through the node_modules/.bin link like npx
// does, and `bauen` through the command in netlify.toml.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { AUSGABE_FUNCTIONS, AUSGABE_SITE, PLATZHALTER } from "../auslieferung/bauen.mjs";
import { NAME_MAX, checkKunde, writeKundenseite } from "../kundenseite.mjs";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const EXAMPLE = fileURLToPath(new URL("../../../example/", import.meta.url));
const DOCS_EXAMPLE = fileURLToPath(new URL("../../../../docs/example/", import.meta.url));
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

/** The subset of TOML that netlify.toml uses: [tables], key = "string" and comments. Anything else fails the test. */
function toml(text) {
    const result = {};
    let table = result;
    for (const raw of text.split("\n")) {
        const line = raw.trim();
        if (!line || line.startsWith("#")) continue;
        const kopf = line.match(/^\[([A-Za-z0-9_.-]+)\]$/);
        const wert = line.match(/^([A-Za-z0-9_]+) = "((?:[^"\\]|\\.)*)"$/);
        if (kopf) table = kopf[1].split(".").reduce((t, key) => (t[key] ??= {}), result);
        else if (wert) table[wert[1]] = JSON.parse(`"${wert[2]}"`);
        else throw new Error(`netlify.toml: the test does not know this line: ${line}`);
    }
    return result;
}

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
        "netlify.toml",
        "package.json",
    ]);
    for (const rel of written.filter((rel) => !INHALT.includes(rel))) {
        assert.equal(readFileSync(join(EXAMPLE, rel), "utf8"), readFileSync(join(dir, rel), "utf8"), `kits/hub/example/${rel} is not the output of new`);
    }
    for (const rel of INHALT) assert.ok(existsSync(join(EXAMPLE, rel)), rel);

    // No function of its own and no gate: the build brings the function from the package.
    assert.ok(!existsSync(join(dir, "netlify")) && !existsSync(join(dir, "hub.config.mjs")));
    assert.ok(!files(EXAMPLE).some((rel) => rel.startsWith("netlify/") || rel.endsWith(".bpmn")), "example: no function, no raw BPMN");

    const readme = await readFile(join(dir, "README.md"), "utf8");
    assert.match(readme, /^# Kundenseite Stadtwerke Musterstadt$/m);
    assert.match(readme, /https:\/\/stadtwerke-musterstadt\.on\.miragon\.io/);
    assert.doesNotMatch(readme, /__KUNDE_|kunden\.miragon\.io|ausliefern\.yml|kundenseiten\.json|zentrale/);
    // The build's messages point to these sections.
    for (const abschnitt of ["Veröffentlichen", "Einrichten", "Ergebnis-Repo umbauen", "Schutz prüfen", "Kundenseite löschen", "Aktualisieren"]) {
        assert.match(readme, new RegExp(`^## ${abschnitt}$`, "m"), abschnitt);
    }
});

test("netlify.toml lets Netlify build only main, with the check first, into folders only the build writes", () => {
    const { build, functions, context, ...rest } = toml(readFileSync(join(EXAMPLE, "netlify.toml"), "utf8"));
    assert.deepEqual(rest, {}, "no redirects, headers, plugins or edge functions");
    assert.deepEqual(build, {
        command: "node node_modules/@miragon/hub-template/bin/hub-template.mjs bauen",
        publish: AUSGABE_SITE,
        // A new site starts with the placeholder until a person measured the status (C-1).
        environment: { NODE_VERSION: "24", GESCHUETZT: "" },
    });
    assert.deepEqual(functions, { directory: AUSGABE_FUNCTIONS });
    // Deploy previews and branch deploys fail even when someone switches them on (C-3); production has no override.
    assert.deepEqual(Object.keys(context).sort(), ["branch-deploy", "deploy-preview"]);
    for (const [name, { command, ...sonst }] of Object.entries(context)) {
        assert.deepEqual(sonst, {}, name);
        const lauf = spawnSync("sh", ["-c", command], { encoding: "utf8" });
        assert.equal(lauf.status, 1, name);
        assert.match(lauf.stderr, /Kundenseiten haben keine/, name);
    }
    // The repo's CI builds to try, without Netlify and without a secret; only the build at Netlify publishes.
    const ci = readFileSync(join(EXAMPLE, ".github/workflows/ci.yml"), "utf8");
    assert.match(ci, /^\s+- run: node node_modules\/@miragon\/hub-template\/bin\/hub-template\.mjs bauen --probe$/m);
    assert.doesNotMatch(ci, /secrets\.|NETLIFY|netlify deploy/);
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
    for (const name of ["@miragon/docs-starter", "@miragon/hub-template"]) {
        assert.equal(pkg.devDependencies[name], undefined, `${name}: installed with npm i -D -E, release-please cannot bump a pin here`);
    }
    const ignored = readFileSync(join(EXAMPLE, ".gitignore"), "utf8").split("\n");
    for (const entry of ["node_modules/", "docs/.vitepress/dist/", "docs/.vitepress/cache/", ".kundenseite/", ".netlify/", ".env", ".env.*"]) assert.ok(ignored.includes(entry), entry);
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

test("the packed package ships the profile and runs new and bauen through the .bin link, as npx does", async () => {
    const work = await mkdtemp(join(tmpdir(), "kundenseite-pack-"));
    const [packed] = JSON.parse(execFileSync("npm", ["pack", "--json", "--pack-destination", work], { cwd: PACKAGE, encoding: "utf8" }));
    const shipped = packed.files.map((file) => file.path);
    for (const rel of files(join(PACKAGE, "templates/kundenseite"))) assert.ok(shipped.includes(`templates/kundenseite/${rel}`), rel);
    for (const rel of ["kundenseite.mjs", "auslieferung/bauen.mjs", "auslieferung/schutz.mjs", "auslieferung/termine.mjs", "auslieferung/_headers", "bin/hub-template.mjs"]) {
        assert.ok(shipped.includes(rel), rel);
    }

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

    // `bauen` in the new repo as Netlify runs it, with the command from its netlify.toml, and through the .bin link.
    // Without GESCHUETZT both write the placeholder without a request (C-1); a deploy preview stops (C-3).
    const repo = join(work, "hub-stadtwerke-musterstadt");
    await symlink(join(work, "node_modules"), join(repo, "node_modules"), "dir");
    // Netlify builds a clone; bauen asks git what the repo versions under .netlify/.
    execFileSync("git", ["init", "-q"], { cwd: repo });
    const { build } = toml(readFileSync(join(repo, "netlify.toml"), "utf8"));
    const { KUNDENSEITE_SCHLUESSEL: _, ...ohneSchluessel } = env;
    const netlify = { ...ohneSchluessel, ...build.environment, CONTEXT: "production", URL: "https://stadtwerke-musterstadt.on.miragon.io" };
    const laeufe = [
        () => spawnSync("sh", ["-c", build.command], { cwd: repo, env: netlify, encoding: "utf8" }),
        () => spawnSync(bin, ["bauen"], { cwd: repo, env: netlify, encoding: "utf8" }),
    ];
    for (const lauf of laeufe) {
        const gebaut = lauf();
        assert.equal(gebaut.status, 0, gebaut.stderr);
        assert.match(gebaut.stdout, /GESCHUETZT ist leer/);
        assert.equal(readFileSync(join(repo, build.publish, "index.html"), "utf8"), PLATZHALTER);
        assert.ok(!existsSync(join(repo, AUSGABE_FUNCTIONS)));
    }
    const preview = spawnSync(bin, ["bauen"], { cwd: repo, env: { ...netlify, CONTEXT: "deploy-preview" }, encoding: "utf8" });
    assert.equal(preview.status, 1);
    assert.match(preview.stderr, /nur für Production/);
    const unbekannt = spawnSync(bin, ["bauen", "--schnell"], { cwd: repo, env: netlify, encoding: "utf8" });
    assert.equal(unbekannt.status, 1);
    assert.match(unbekannt.stderr, /Aufruf: hub-template bauen/);
});
