// Builds kits/hub/example, the customer page of the fictional Stadtwerke Musterstadt,
// with a key and a hub address in the environment, and searches every built file:
// neither the key nor the variables nor the hub nor the private repo reach the
// site. Then runs the Netlify build of the example (`hub-template bauen`, with its real
// `npm run build`) against a stand-in for production that answers with the password's
// status, and builds what `new` writes for a customer whose name has `&`, quotes and
// braces, and one with `<` in its name, and the example page of the skill hub-ergebnis
// (kits/hub/plugin) in a new customer page. `npm run test:beispiel`, after
// @miragon/docs-starter is built (its dist/ is what the pages import); CI runs it in
// scaffold-test.yml.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { after } from "node:test";

import { AUSGABE, AUSGABE_FUNCTIONS, AUSGABE_SITE } from "../auslieferung/bau/ausgabe.mjs";
import { Bau } from "../auslieferung/bauen.mjs";
import { Kundenseite } from "../kundenseite.mjs";
import { Kunde } from "../src/kundenseite/kunde.mjs";
import { DATEIEN, LISTE, PLUGIN, SKILL_NAME, STATUS_ZEILE, URL_DATEIEN, beispiele, verweise } from "./skill.mjs";

const bauen = (optionen) => new Bau(optionen).laufen();
const writeKundenseite = async (target, raw) => {
    const kunde = Kunde.aus(raw);
    return { kunde: { ...kunde }, written: await new Kundenseite(kunde).writeTo(target) };
};

const EXAMPLE = fileURLToPath(new URL("../../../example/", import.meta.url));
const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(EXAMPLE, "docs/.vitepress/dist");
const NODE_MODULES = fileURLToPath(new URL("../../../../../node_modules", import.meta.url));
const VITEPRESS = join(NODE_MODULES, "vitepress/bin/vitepress.js");
const SCHLUESSEL = `ks_lecktest_${randomBytes(18).toString("base64url")}`;
const VERBOTEN = [SCHLUESSEL, "ks_lecktest", "KUNDENSEITE_SCHLUESSEL", "HUB_URL", "lecktest.invalid", "hub.miragon.io", "/api/kundenseite", "github.com/Miragon/hub-"];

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
        for (const verboten of VERBOTEN) {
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
    // siteUrl is the customer page's own address (decision 25): canonical, og:url and the sitemap name it, never another site.
    assert.match(start, /<link rel="canonical" href="https:\/\/stadtwerke-musterstadt\.on\.miragon\.io\/">/);
    assert.match(page("ergebnisse/zaehlerwechsel.html"), /<meta property="og:url" content="https:\/\/stadtwerke-musterstadt\.on\.miragon\.io\/ergebnisse\/zaehlerwechsel">/);
    const sitemap = page("sitemap.xml");
    assert.deepEqual([...new Set([...sitemap.matchAll(/<loc>(https:\/\/[^/<]+)\//g)].map((m) => m[1]))], ["https://stadtwerke-musterstadt.on.miragon.io"]);

    for (const path of ["index.html", "termine.html", "ergebnisse/index.html", "ergebnisse/zaehlerwechsel.html", "404.html"]) {
        const html = page(path);
        assert.doesNotMatch(html, /miragon-github|miragon-star-prompt|auf GitHub bearbeiten|VPSocialLink/, path);
        assert.match(html, /lang="de-DE"/, path);
    }
});

test("the Netlify build of the example: protected, the built page with the function and the headers", async () => {
    const anfragen = [];
    const server = createServer((req, res) => {
        anfragen.push(req.url);
        res.writeHead(401, { "content-type": "text/html" });
        res.end("<p>Passwort</p>");
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { KUNDENSEITE_SCHLUESSEL: _, ...ohneSchluessel } = process.env;
    const env = { ...ohneSchluessel, HUB_URL: "https://lecktest.invalid", CONTEXT: "production", URL: "https://stadtwerke-musterstadt.on.miragon.io", GESCHUETZT: "401" };
    const log = [];
    const optionen = { cwd: EXAMPLE, env, adresse: `http://127.0.0.1:${server.address().port}`, log: { info: (s) => log.push(s), fehler: (s) => log.push(s) } };
    try {
        // The key in the build's environment stops it before anything is requested or built.
        assert.equal(await bauen({ ...optionen, env: { ...env, KUNDENSEITE_SCHLUESSEL: SCHLUESSEL } }), 1);
        assert.deepEqual(anfragen, []);
        assert.ok(!log.join("\n").includes(SCHLUESSEL));

        assert.equal(await bauen(optionen), 0, log.join("\n"));
        assert.deepEqual(anfragen, ["/", "/api/termine"]);
        const site = join(EXAMPLE, AUSGABE_SITE);
        assert.match(readFileSync(join(site, "index.html"), "utf8"), /Dominik Horn/);
        assert.ok(existsSync(join(site, "termine.html")) && existsSync(join(site, "ergebnisse/zaehlerwechsel.svg")));
        assert.equal(readFileSync(join(site, "_headers"), "utf8"), readFileSync(join(PACKAGE, "auslieferung/_headers"), "utf8"));
        assert.equal(readFileSync(join(EXAMPLE, AUSGABE_FUNCTIONS, "termine.mjs"), "utf8"), readFileSync(join(PACKAGE, "auslieferung/termine.mjs"), "utf8"));
        for (const file of files(site)) {
            const text = readFileSync(file, "latin1");
            for (const verboten of VERBOTEN) assert.ok(!text.includes(verboten), `${file.slice(site.length)} contains ${verboten}`);
        }
    } finally {
        server.closeAllConnections();
        server.close();
        rmSync(join(EXAMPLE, AUSGABE), { recursive: true, force: true });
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

test("the skill's example page builds in a new customer page, and the skill's checks find what it says they find", async () => {
    const skill = readFileSync(join(PLUGIN, "skills", SKILL_NAME, "SKILL.md"), "utf8");
    const [seite, liste] = beispiele(skill);
    const dir = await mkdtemp(join(tmpdir(), "kundenseite-skill-"));
    tempDirs.push(dir);
    await writeKundenseite(dir, { slug: "werke", name: "Werke" });
    symlinkSync(NODE_MODULES, join(dir, "node_modules"), "dir");
    // A clone with the customer page committed, as the consultant has it.
    const git = (...args) => spawnSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], { cwd: dir, encoding: "utf8" });
    git("init", "-q");
    writeFileSync(join(dir, ".git/info/exclude"), "node_modules\n");
    git("add", "-A");
    assert.equal(git("commit", "-qm", "Kundenseite").status, 0);
    // As the skill says: the page, its line in place of the empty list's last line, its files in docs/public/ergebnisse.
    writeFileSync(join(dir, seite.pfad), `${seite.text}\n`);
    const leer = readFileSync(join(dir, LISTE), "utf8");
    writeFileSync(join(dir, LISTE), leer.replace(leer.trim().split("\n").at(-1), liste.text));
    mkdirSync(join(dir, DATEIEN), { recursive: true });
    const dateien = verweise(seite.text).filter((v) => v.ziel.startsWith(URL_DATEIEN)).map((v) => join(dir, "docs/public", v.ziel));
    assert.ok(dateien.some((d) => d.endsWith(".svg")) && dateien.some((d) => d.endsWith(".pdf")));
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"/>\n';
    for (const datei of dateien) writeFileSync(datei, datei.endsWith(".svg") ? svg : "%PDF-1.4\n");

    // Step 8 of the skill: the probe as the repo's CI runs it, the model check and git status.
    // As in the repo Miragon/hub-werke, also when this runs in the CI of another repo.
    const { KUNDENSEITE_SCHLUESSEL: _, ...ohneSchluessel } = process.env;
    const env = { ...ohneSchluessel, GITHUB_REPOSITORY: "Miragon/hub-werke" };
    let ausgabe = "";
    const probe = () => {
        ausgabe = "";
        return bauen({
            cwd: dir,
            env,
            probe: true,
            log: { info: () => {}, fehler: (s) => (ausgabe += s) },
            seiteBauen: ({ cwd }) => {
                const build = spawnSync(process.execPath, [VITEPRESS, "build", "docs"], { cwd, encoding: "utf8" });
                ausgabe = `${build.stdout}\n${build.stderr}`;
                return build.status;
            },
        });
    };
    const zeile = (anfang) => {
        const gefunden = skill.split("\n").map((z) => z.trim()).find((z) => z.startsWith(anfang));
        assert.ok(gefunden, anfang);
        return () => spawnSync("bash", ["-c", gefunden], { cwd: dir, encoding: "utf8" });
    };
    const modelle = zeile("git ls-files");
    const status = zeile(STATUS_ZEILE);

    assert.equal(await probe(), 0, ausgabe);
    assert.deepEqual([modelle().status, modelle().stdout], [1, ""], "grep finds nothing and says so with 1");
    // Every new file on its own line, also in the new folder docs/public/ergebnisse.
    const neu = dateien.map((d) => `?? ${d.slice(dir.length + 1)}`);
    assert.deepEqual(status().stdout.trimEnd().split("\n").sort(), [` M ${LISTE}`, `?? ${seite.pfad}`, ...neu].sort());
    const page = (path) => readFileSync(join(dir, "docs/.vitepress/dist", path), "utf8");
    const html = page("ergebnisse/eingangskanaele.html");
    assert.match(html, /<h1[^>]*>Eingangskanäle für Lieferantenrechnungen/);
    assert.match(html, /<img src="\/ergebnisse\/eingangskanaele\.svg" alt="Der künftige Rechnungseingang als BPMN: /);
    assert.match(html, /<a href="\/ergebnisse\/eingangskanaele-folien\.pdf">/);
    // Miro only as a link, which VitePress opens in a new tab without a referrer.
    assert.match(html, /<a href="https:\/\/miro\.com\/app\/board\/uXjVBeispiel=\/" target="_blank" rel="noreferrer">/);
    assert.doesNotMatch(html, /<iframe/);
    assert.match(page("ergebnisse/index.html"), /<a href="\.\/eingangskanaele">Eingangskanäle für Lieferantenrechnungen<\/a>/);
    assert.doesNotMatch(page("ergebnisse/index.html"), /Noch gibt es hier nichts/);

    // Model files, not added yet: under docs/ the probe stops, anywhere in the repo the model check names them.
    for (const [rel, unterDocs] of [
        [`${DATEIEN}eingangskanaele.bpmn`, true],
        [`${DATEIEN}eingangskanaele.wmap`, true],
        [`${DATEIEN}Prozessübersicht.ttm.json`, true],
        [`${DATEIEN}eingangskanaele.excalidraw.svg`, true],
        ["rohdaten/Prozessübersicht.BPMN", false],
        ["skizzen/tafel.drawio.png", false],
    ]) {
        mkdirSync(join(dir, rel, ".."), { recursive: true });
        writeFileSync(join(dir, rel), "x");
        assert.equal(modelle().stdout, `${rel}\n`, rel);
        if (unterDocs) {
            assert.equal(await probe(), 1, rel);
            assert.match(ausgabe, /ihr Modell mitführen/);
        }
        rmSync(join(dir, rel));
    }
    // The picture as Excalidraw exports it with its scene: the probe stops.
    const bild = dateien.find((d) => d.endsWith(".svg"));
    writeFileSync(bild, '<svg xmlns="http://www.w3.org/2000/svg"><!-- payload-type:application/vnd.excalidraw+json --><!-- payload-start -->eyJ9<!-- payload-end --></svg>\n');
    assert.equal(await probe(), 1);
    assert.match(ausgabe, /eingangskanaele\.svg/);
    writeFileSync(bild, svg);

    // A missing PDF: the probe names it.
    const pdf = dateien.find((d) => d.endsWith("-folien.pdf"));
    rmSync(pdf);
    assert.equal(await probe(), 1, ausgabe);
    assert.match(ausgabe, /verlinkt Dateien, die er nicht hat: \/ergebnisse\/eingangskanaele-folien\.pdf \(auf ergebnisse\/eingangskanaele\.html\)/);
    // A missing picture and a dead link between pages: the probe fails.
    rmSync(bild);
    assert.equal(await probe(), 1);
    assert.match(ausgabe, /eingangskanaele\.svg/);
    for (const datei of dateien) writeFileSync(datei, "x");
    writeFileSync(join(dir, LISTE), leer.replace(leer.trim().split("\n").at(-1), liste.text.replace("(./eingangskanaele)", "(./eingangskanaele-alt)")));
    assert.equal(await probe(), 1);
    assert.match(ausgabe, /dead link/i);
});
