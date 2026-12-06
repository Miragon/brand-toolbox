// Builds kits/hub/example, the customer page of the fictional Stadtwerke Musterstadt,
// with a key and a hub address in the environment, and searches every built file:
// neither the key nor the variables nor the hub nor the private repo reach the
// site. Then builds what `new` writes for a customer whose name has `&`, quotes and
// braces, and one with `<` in its name. `npm run test:beispiel`, after
// @miragon/docs-starter is built (its dist/ is what the pages import); CI runs it in
// scaffold-test.yml.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { after } from "node:test";

import { writeKundenseite } from "../kundenseite.mjs";

const EXAMPLE = fileURLToPath(new URL("../../../example/", import.meta.url));
const DIST = join(EXAMPLE, "docs/.vitepress/dist");
const NODE_MODULES = fileURLToPath(new URL("../../../../../node_modules", import.meta.url));
const VITEPRESS = join(NODE_MODULES, "vitepress/bin/vitepress.js");
const SCHLUESSEL = `ks_lecktest_${randomBytes(18).toString("base64url")}`;

const files = (dir) =>
    readdirSync(dir, { withFileTypes: true, recursive: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name));

test("the example builds with secrets in the environment, and none of them reaches the site", () => {
    rmSync(DIST, { recursive: true, force: true });
    const build = spawnSync(process.execPath, [VITEPRESS, "build", "docs"], {
        cwd: EXAMPLE,
        encoding: "utf8",
        env: { ...process.env, KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: "https://lecktest.invalid" },
    });
    assert.equal(build.status, 0, `${build.stdout}\n${build.stderr}`);

    const built = files(DIST);
    assert.ok(built.length > 10, "the site was built");
    for (const file of built) {
        const text = readFileSync(file, "latin1");
        for (const verboten of [SCHLUESSEL, "ks_lecktest", "KUNDENSEITE_SCHLUESSEL", "HUB_URL", "lecktest.invalid", "hub.miragon.io", "/api/kundenseite", "github.com/Miragon/hub-"]) {
            assert.ok(!text.includes(verboten), `${file.slice(DIST.length)} contains ${verboten}`);
        }
        // Any key of the form ks_<id>_<secret>; Mermaid's minified grammar has names like links_statement.
        assert.doesNotMatch(text, /(?<![\w$])ks_[A-Za-z0-9-]+_/, file.slice(DIST.length));
        assert.ok(!file.endsWith(".bpmn"), `${file} is a raw model`);
    }
    assert.ok(!files(join(EXAMPLE, "docs")).some((file) => file.endsWith(".bpmn")), "BPMN only as SVG");
});

test("the pages show what the customer page promises and nothing of the repo", () => {
    const page = (path) => readFileSync(join(DIST, path), "utf8");
    const termine = page("termine.html");
    assert.match(termine, /<h2[^>]*>Eure nächsten Termine<\/h2>/);
    assert.match(termine, /Eure Termine laden …/, "while building there is only the loading state");
    assert.match(termine, /Umbuchen oder absagen: über den Link in eurer Einladung\./);
    assert.doesNotMatch(termine, /<iframe/, "no booking frame before /api/termine has answered");

    const start = page("index.html");
    assert.match(start, /Dominik Horn/);
    assert.match(start, /href="mailto:dominik\.horn@example\.com"/);
    assert.match(start, /<title>Willkommen \| Stadtwerke Musterstadt<\/title>/);
    assert.match(page("ergebnisse/zaehlerwechsel.html"), /<img src="\/ergebnisse\/zaehlerwechsel\.svg"/);

    for (const path of ["index.html", "termine.html", "ergebnisse/index.html", "ergebnisse/zaehlerwechsel.html", "404.html"]) {
        const html = page(path);
        assert.doesNotMatch(html, /miragon-github|miragon-star-prompt|auf GitHub bearbeiten|VPSocialLink/, path);
        assert.match(html, /lang="de-DE"/, path);
    }
});

const tempDirs = [];
// rmSync removes the node_modules link, not the workspace's node_modules.
after(() => tempDirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** What `new` writes for this name, with the workspace's node_modules, built. */
async function baueNeu(name, kundenseiteTs) {
    const dir = await mkdtemp(join(tmpdir(), "kundenseite-bau-"));
    tempDirs.push(dir);
    await writeKundenseite(dir, { slug: "werke", name: kundenseiteTs ? "Werke" : name });
    if (kundenseiteTs) writeFileSync(join(dir, "docs/.vitepress/kundenseite.ts"), kundenseiteTs);
    symlinkSync(NODE_MODULES, join(dir, "node_modules"), "dir");
    const build = spawnSync(process.execPath, [VITEPRESS, "build", "docs"], { cwd: dir, encoding: "utf8" });
    return { build, page: (path) => readFileSync(join(dir, "docs/.vitepress/dist", path), "utf8") };
}

test("a name with &, quotes and braces stays text on every page", async () => {
    const { build, page } = await baueNeu('Müller & Söhne "Nord" {{ 7*7 }}');
    assert.equal(build.status, 0, `${build.stdout}\n${build.stderr}`);
    const html = page("index.html");
    assert.match(html, /<title>Willkommen \| Müller &amp; Söhne &quot;Nord&quot; \{\{ 7\*7 \}\}<\/title>/);
    // The name at the top left: VitePress renders siteTitle as HTML, config.mts hands it & as &amp;.
    assert.ok(html.includes('>Müller &amp; Söhne "Nord" {{ 7*7 }}</span>'), "site title as text");
    assert.match(html, /<meta name="description" content="[^"<>]*">/, "the description is one attribute");
    assert.doesNotMatch(html, /<meta name="description"[^>]*Müller/, "and does not name the customer");
});

test("a name with < or > in kundenseite.ts stops the build", async () => {
    const { build } = await baueNeu(null, 'export const kunde = {"slug":"werke","name":"Werke </script><script>alert(1)"}\nexport const ansprechpartner = []\n');
    assert.notEqual(build.status, 0);
    assert.match(`${build.stdout}${build.stderr}`, /weder < noch >/);
});
