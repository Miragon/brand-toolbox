import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";

import { checkDocsStarterVersion, HUB_INITIAL_VERSION, HUB_OVERRIDES, nextStepsText, writeHub } from "../scaffold.mjs";

const PACKAGE_DIR = join(import.meta.dirname, "..");
const REPO_ROOT = join(PACKAGE_DIR, "../../../..");
const DOCS_STARTER = JSON.parse(await readFile(join(REPO_ROOT, "kits/docs/packages/docs-starter/package.json"), "utf8"));
// No npm lookup in tests: the hub pins the docs-starter of this repo.
process.env.HUB_TEMPLATE_DOCS_STARTER_VERSION = DOCS_STARTER.version;

/** Install this package into `dir` the way npm does, as node_modules/@miragon/hub-template. */
async function installPackage(dir) {
    await mkdir(join(dir, "node_modules", "@miragon"), { recursive: true });
    await symlink(PACKAGE_DIR, join(dir, "node_modules", "@miragon", "hub-template"));
}

test("the hub scaffold writes a complete, consistent hub", async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "hub-scaffold-"));
    await installPackage(dir);
    const { config, written } = await writeHub(dir, { slug: "demo-training", title: "Demo Training", locale: "de" });
    assert.equal(config.cookieName, "demo_training_session");

    for (const rel of [
        "hub.config.mjs",
        "netlify.toml",
        "NETLIFY.md",
        "netlify/functions/login.mjs",
        "netlify/functions/logout.mjs",
        "netlify/edge-functions/auth.js",
        "scripts/build-login-pages.mjs",
        "scripts/build-slides.mjs",
        "site/package.json",
        "site/docs/.vitepress/config.mts",
        "site/docs/index.md",
        "site/docs/en/index.md",
        "site/docs/slides.md",
        "site/docs/en/slides.md",
        "site/docs/public/komet.svg",
        ".github/workflows/hub.yml",
        ".github/workflows/release-please.yml",
        ".github/workflows/pr-title.yml",
        "release-please-config.json",
        ".release-please-manifest.json",
    ]) {
        assert.ok(existsSync(join(dir, rel)), rel);
    }
    assert.ok(written.includes("hub.config.mjs"));
    assert.ok(!existsSync(join(dir, "netlify/lib")), "the sign-in code is imported from the package, never copied");

    // The login wrapper carries the static config Netlify reads, incl. the rate limit.
    const login = await readFile(join(dir, "netlify/functions/login.mjs"), "utf8");
    assert.match(login, /path: "\/api\/login"/);
    assert.match(login, /windowLimit: 10/);

    // The generated hub.config.mjs and the wrappers load and agree.
    const hub = (await import(join(dir, "hub.config.mjs"))).default;
    assert.equal(hub.slug, "demo-training");
    // The wrapper reads its environment like Netlify's runtime does, from process.env.
    process.env.SITE_PASSWORD = "p";
    process.env.SESSION_SECRET = "s";
    t.after(() => {
        delete process.env.SITE_PASSWORD;
        delete process.env.SESSION_SECRET;
    });
    const { default: loginHandler } = await import(join(dir, "netlify/functions/login.mjs"));
    const res = await loginHandler(
        new Request("https://x.test/api/login", {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: "user=training&password=p&to=/a&lang=de",
        }),
    );
    assert.equal(res.status, 303);
    assert.match(res.headers.get("set-cookie"), /^demo_training_session=/);

    // The sign-in pages are rendered by the package too.
    execFileSync("node", ["scripts/build-login-pages.mjs"], { cwd: dir, stdio: "pipe" });
    const loginPage = await readFile(join(dir, "site/docs/public/login/index.html"), "utf8");
    assert.match(loginPage, /Demo Training/);
    assert.doesNotMatch(loginPage, /@font-face/, "without the site's packages the page keeps its fallback fonts");

    // Nothing is left that would copy or compare the code.
    const ci = await readFile(join(dir, ".github/workflows/hub.yml"), "utf8");
    assert.doesNotMatch(ci, /hub:check/);

    // The checklist names what the user must do in Netlify.
    assert.match(nextStepsText(config), /SESSION_SECRET/);
    assert.match(nextStepsText(config), /NETLIFY_SITE_ID/);
    assert.match(nextStepsText(config), /add the repo to the org secret NETLIFY_AUTH_TOKEN/);
});

test("production only changes on a release", async () => {
    const dir = await mkdtemp(join(tmpdir(), "hub-release-"));
    await writeHub(dir, { slug: "demo-training", title: "Demo Training", locale: "de" });
    const read = (rel) => readFile(join(dir, rel), "utf8");

    const releaseConfig = JSON.parse(await read("release-please-config.json"));
    assert.equal(releaseConfig["release-type"], "node");
    assert.equal(releaseConfig.packages["."]["package-name"], "demo-training");
    assert.deepEqual(JSON.parse(await read(".release-please-manifest.json")), { ".": HUB_INITIAL_VERSION });

    assert.match(await read("netlify.toml"), /\[context\.production\]\s+ignore = "exit 0"/);

    const workflow = await read(".github/workflows/release-please.yml");
    assert.match(workflow, /if: needs\.release-please\.outputs\.release_created == 'true'/);
    assert.match(workflow, /netlify-cli@\d+\.\d+\.\d+ deploy --no-build --prod/);
    assert.match(workflow, /NETLIFY_SITE_ID: \$\{\{ vars\.NETLIFY_SITE_ID \}\}/);
    for (const staged of ["netlify", "netlify.toml", "hub.config.mjs", "site/docs/.vitepress/dist"]) {
        assert.ok(workflow.includes(staged), `the deploy copy is missing ${staged}`);
    }

    const netlify = await read("NETLIFY.md");
    assert.match(netlify, /Production only on release/);
    // The token reaches only repos added to the org secret, and never a customer page.
    assert.match(netlify, /adds this repository to it/);
    assert.match(netlify, /never a customer page \(`hub-<slug>`\)/);
});

test("the staged deploy copy carries everything the functions import", async () => {
    const dir = await mkdtemp(join(tmpdir(), "hub-stage-"));
    await installPackage(dir);
    await writeHub(dir, { slug: "demo-training", title: "Demo Training", locale: "de" });
    const workflow = await readFile(join(dir, ".github/workflows/release-please.yml"), "utf8");
    const stageScript = workflow
        .split("\n")
        .filter((line) => /^\s+(mkdir|cp) /.test(line))
        .map((line) => line.trim())
        .join("\n");
    const stage = await mkdtemp(join(tmpdir(), "hub-stage-out-"));
    await mkdir(join(dir, "site/docs/.vitepress/dist"), { recursive: true });
    execFileSync("bash", ["-euc", stageScript], { cwd: dir, env: { ...process.env, HUB_STAGE: stage } });

    // Outside the repo nothing above the stage has node_modules: the package must be in it.
    assert.ok(existsSync(join(stage, "node_modules/@miragon/hub-template/package.json")));
    const { default: login } = await import(join(stage, "netlify/functions/login.mjs"));
    const { default: gate } = await import(join(stage, "netlify/edge-functions/auth.js"));
    assert.equal(typeof login, "function");
    assert.equal(typeof gate, "function");
    assert.ok(existsSync(join(stage, "netlify.toml")));
    assert.ok(existsSync(join(stage, "site/docs/.vitepress/dist")));
});

test("the deploy copy takes the package alone, so the package has no runtime dependencies", async () => {
    const manifest = JSON.parse(await readFile(join(PACKAGE_DIR, "package.json"), "utf8"));
    assert.equal(manifest.dependencies, undefined, "a dependency would be missing from the staged deploy");
});

test("the README's migration copies the package into the deploy copy the way the workflow does", async () => {
    const dir = await mkdtemp(join(tmpdir(), "hub-stage-readme-"));
    await writeHub(dir, { slug: "demo-training", title: "Demo Training", locale: "de" });
    const workflow = await readFile(join(dir, ".github/workflows/release-please.yml"), "utf8");
    const readme = await readFile(join(PACKAGE_DIR, "README.md"), "utf8");
    const migration = readme.slice(readme.indexOf("### Moving a hub off netlify/lib/hub"));
    const readmeStageLines = migration
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => /^(mkdir|cp) .*\$HUB_STAGE/.test(line));
    assert.equal(readmeStageLines.length, 3);
    for (const line of readmeStageLines) assert.ok(workflow.includes(line), line);
});

test("the site is @miragon/docs-starter: pinned, with the docs kit's pins and no repo", async () => {
    const dir = await mkdtemp(join(tmpdir(), "hub-scaffold-site-"));
    await writeHub(dir, { slug: "x", title: "X" }, { docsStarterVersion: "9.9.9" });
    const site = JSON.parse(await readFile(join(dir, "site/package.json"), "utf8"));
    const docsExample = JSON.parse(await readFile(join(REPO_ROOT, "kits/docs/example/package.json"), "utf8"));
    assert.deepEqual(site.devDependencies, { "@miragon/docs-starter": "9.9.9", ...docsExample.devDependencies });
    const config = await readFile(join(dir, "site/docs/.vitepress/config.mts"), "utf8");
    assert.match(config, /import \{ miragonDocs \} from "@miragon\/docs-starter"/);
    assert.doesNotMatch(config, /^\s+repo:/m, "the hub's repo is private: no edit link, no GitHub icon");
    assert.match(await readFile(join(dir, "site/docs/.vitepress/theme/index.ts"), "utf8"), /from "@miragon\/docs-starter\/theme"/);
    assert.doesNotMatch(await readFile(join(dir, "site/docs/.vitepress/theme/custom.css"), "utf8"), /--vp-c-brand|#[0-9a-f]{3,6}\b/i, "no colours of its own");
});

for (const locale of ["de", "en"]) {
    test(`with a ${locale} root, the site builds in both languages in the Miragon look`, async () => {
        // Inside the repo, so the config finds the workspace's docs-starter and VitePress.
        await mkdir(join(PACKAGE_DIR, "test/.build"), { recursive: true });
        const dir = await mkdtemp(join(PACKAGE_DIR, "test/.build", `hub-site-${locale}-`));
        after(() => rm(dir, { recursive: true, force: true }));
        const { config } = await writeHub(dir, { slug: "x", title: "Demo Training", locale });
        execFileSync(process.execPath, ["scripts/build-login-pages.mjs"], { cwd: dir, stdio: "pipe" });
        execFileSync(process.execPath, [join(REPO_ROOT, "node_modules/vitepress/bin/vitepress.js"), "build", "docs"], {
            cwd: join(dir, "site"),
            stdio: "pipe",
            env: { ...process.env, URL: "https://x.netlify.app" },
        });
        const dist = join(dir, "site/docs/.vitepress/dist");
        const page = (rel) => readFile(join(dist, rel), "utf8");
        const langs = { de: "de-DE", en: "en-US" };
        for (const [rel, lang] of [["index.html", langs[locale]], [`${config.other}/index.html`, langs[config.other]], [`${config.other}/agenda.html`, langs[config.other]]]) {
            const html = await page(rel);
            assert.match(html, new RegExp(`<html lang="${lang}"`), rel);
            assert.match(html, /class="miragon-legal/, `${rel}: the legal row`);
            assert.match(html, /class="miragon-komet"/, `${rel}: the comet in the title`);
            assert.doesNotMatch(html, /github\.com/, `${rel}: no link to the private repo`);
        }
        assert.match(await page("slides.html"), /<iframe class="hub-slides" src="\/deck\/"/);
        assert.ok(existsSync(join(dist, "logo/miragon-komet-blau.svg")), "the favicon of the kit");
        // Before sign-in the gate lets no font file through: Geist is inside the page.
        assert.match(await page("login/index.html"), /@font-face \{ font-family: Geist; src: url\(data:font\/woff2;base64,[A-Za-z0-9+/]{1000,}={0,2}\) format\("woff2"\)/);
    });
}

test("init refuses a docs-starter on npm without locales", () => {
    for (const version of ["2.2.1", "1.9.0", "2.2.99"]) assert.throws(() => checkDocsStarterVersion(version), /needs 2\.3\.0 or newer/, version);
    for (const version of ["2.3.0", "2.10.0", "3.0.0"]) assert.equal(checkDocsStarterVersion(version), version);
});

test("an English root puts German under /de/", async () => {
    const dir = await mkdtemp(join(tmpdir(), "hub-scaffold-en-"));
    await writeHub(dir, { slug: "x", title: "X", locale: "en" });
    assert.ok(existsSync(join(dir, "site/docs/de/index.md")));
    assert.ok(!existsSync(join(dir, "site/docs/en")));
    assert.match(await readFile(join(dir, "site/docs/.vitepress/config.mts"), "utf8"), /\/de\//);
});

for (const locale of ["de", "en"]) {
    test(`with a ${locale} root, every link on both start pages leads to a page`, async () => {
        const dir = await mkdtemp(join(tmpdir(), `hub-scaffold-links-${locale}-`));
        const { config } = await writeHub(dir, { slug: "x", title: "X", locale });
        for (const folder of ["site/docs", `site/docs/${config.other}`]) {
            const index = await readFile(join(dir, folder, "index.md"), "utf8");
            const links = [...index.matchAll(/\]\((\/[^)]*)\)/g)].map((match) => match[1]);
            assert.equal(links.length, 5, folder);
            for (const link of links) {
                assert.ok(existsSync(join(dir, "site/docs", `${link}.md`)), `${folder}/index.md links to ${link}`);
            }
        }
    });
}

// ---- hub-template init: the hub next to a deck --------------------------------

const CLI = join(import.meta.dirname, "..", "bin", "hub-template.mjs");
const SELF = JSON.parse(await readFile(join(import.meta.dirname, "..", "package.json"), "utf8"));

/** A deck as create-slidev-deck leaves it: a package.json and a .gitignore. */
async function deck() {
    const dir = await mkdtemp(join(tmpdir(), "hub-init-"));
    const pkg = { name: "demo-training", type: "module", private: true, scripts: { build: "slidev build", verify: "slidev-validator" }, devDependencies: { portless: "1.0.0" } };
    await writeFile(join(dir, "package.json"), JSON.stringify(pkg, null, 2) + "\n");
    await writeFile(join(dir, ".gitignore"), "node_modules/\n");
    return dir;
}
const init = (dir, args = []) => execFileSync("node", [CLI, "init", ...args], { cwd: dir, encoding: "utf8", stdio: "pipe" });

test("init adds the hub to the deck in the current directory", async () => {
    const dir = await deck();
    const log = init(dir, ["--title", "Demo Training", "--locale", "en"]);

    const hub = (await import(join(dir, "hub.config.mjs"))).default;
    assert.deepEqual([hub.slug, hub.title, hub.locale], ["demo-training", "Demo Training", "en"]);
    assert.ok(!existsSync(join(dir, "netlify/lib")));

    const pkg = JSON.parse(await readFile(join(dir, "package.json"), "utf8"));
    assert.deepEqual(Object.keys(pkg).slice(0, 2), ["name", "version"]);
    assert.equal(pkg.version, HUB_INITIAL_VERSION, "release-please starts from the version in package.json");
    assert.deepEqual(pkg.workspaces, ["site"]);
    assert.deepEqual(pkg.overrides, HUB_OVERRIDES, "scoped to VitePress, so Slidev keeps its own vite");
    assert.equal(pkg.devDependencies["@miragon/hub-template"], SELF.version, "the hub pins the hub-template that wrote it");
    assert.equal(pkg.devDependencies.portless, "1.0.0");
    assert.equal(pkg.scripts.build, "npm run build:site");
    assert.equal(pkg.scripts["build:deck"], "slidev build deck/slides.md --out ../dist");
    assert.equal(pkg.scripts.verify, "slidev-validator");
    assert.equal(pkg.scripts["hub:sync"], undefined);
    assert.equal(pkg.scripts["hub:check"], undefined);

    const ignore = await readFile(join(dir, ".gitignore"), "utf8");
    assert.match(ignore, /^node_modules\/$/m);
    assert.match(ignore, /^site\/docs\/public\/deck\/$/m);

    // What is left to do in Netlify is spelled out at the end of the run.
    assert.match(log, /SESSION_SECRET/);
    assert.match(log, /NETLIFY\.md/);
});

test("init takes the slug from package.json and the title from the slug", async () => {
    const dir = await deck();
    init(dir);
    const hub = (await import(join(dir, "hub.config.mjs"))).default;
    assert.deepEqual([hub.slug, hub.title, hub.locale], ["demo-training", "demo-training", "de"]);
});

test("init refuses a bad locale and a directory without a deck", async () => {
    const withDeck = await deck();
    assert.throws(() => init(withDeck, ["--locale", "fr"]), /locale/);
    const empty = await mkdtemp(join(tmpdir(), "hub-init-empty-"));
    assert.throws(() => init(empty), /package\.json/);
    assert.deepEqual(await readdir(empty), [], "nothing is written next to no deck");
});
