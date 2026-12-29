// The customer page profile: what `hub-template new` writes, that the example in
// kits/hub/example is its output, what its netlify.toml lets Netlify do, how its README
// replaces a results repo and protects main, and that the packed package runs `new`,
// `bauen` and `nachpruefen` through the node_modules/.bin link like npx does, `bauen`
// through the command in netlify.toml and `nachpruefen` through the one in ci.yml.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { after } from "node:test";

import { AUSGABE_FUNCTIONS, AUSGABE_SITE, PLATZHALTER } from "../auslieferung/bau/ausgabe.mjs";
import { Kundenseite } from "../kundenseite.mjs";
import { Kunde, NAME_MAX } from "../src/kundenseite/kunde.mjs";

const checkKunde = (raw) => ({ ...Kunde.aus(raw) });
const writeKundenseite = async (target, raw) => {
    const kunde = Kunde.aus(raw);
    return { kunde: { ...kunde }, written: await new Kundenseite(kunde).writeTo(target) };
};

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const EXAMPLE = fileURLToPath(new URL("../../../example/", import.meta.url));
const DOCS_EXAMPLE = fileURLToPath(new URL("../../../../docs/example/", import.meta.url));
const MUSTERSTADT = { slug: "stadtwerke-musterstadt", name: "Stadtwerke Musterstadt" };
// What a customer page fills in itself; every other file stays as `new` wrote it.
const INHALT = ["docs/index.md", "docs/ergebnisse/index.md", "docs/.vitepress/kundenseite.ts"];

// Every folder a test makes goes again when the file is done, the packed install included.
const angelegt = [];
after(() => Promise.all(angelegt.map((dir) => rm(dir, { recursive: true, force: true }))));
async function temp(prefix) {
    const dir = await mkdtemp(join(tmpdir(), prefix));
    angelegt.push(dir);
    return dir;
}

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
    const dir = await temp("kundenseite-");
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
    for (const abschnitt of ["Veröffentlichen", "Einrichten", "Ergebnis-Repo ablösen", "Schutz prüfen", "Kundenseite löschen", "Aktualisieren"]) {
        assert.match(readme, new RegExp(`^## ${abschnitt}$`, "m"), abschnitt);
    }
});

test("netlify.toml lets Netlify build only main, with the check first, into folders only the build writes", () => {
    const { build, functions, context, ...rest } = toml(readFileSync(join(EXAMPLE, "netlify.toml"), "utf8"));
    assert.deepEqual(rest, {}, "no redirects, headers, plugins or edge functions");
    assert.deepEqual(build, {
        command: "node node_modules/@miragon/hub-template/bin/hub-template.mjs bauen",
        publish: AUSGABE_SITE,
        // A new site starts with the placeholder until a person measured the status (F10 in ADR 0022).
        environment: { NODE_VERSION: "26", GESCHUETZT: "" },
    });
    assert.deepEqual(functions, { directory: AUSGABE_FUNCTIONS });
    // Deploy previews and branch deploys fail even when someone switches them on (F12 in ADR 0022); production has no override.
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

/** The command of "Einrichten", step 1, for the repo R: one line, each part only when the one before succeeded. */
const schrittEins = (R) =>
    [
        "test -f netlify.toml && test ! -e .git",
        "npm install --save-dev --save-exact @miragon/docs-starter @miragon/hub-template",
        "npm run build",
        'git init -b main && git add -A && git commit -m "Kundenseite angelegt"',
        'test "$(git rev-list --all --count)" = 1',
        `gh repo create ${R} --private --source . --push`,
        `gh api repos/${R}/rulesets --method POST --silent --input node_modules/@miragon/hub-template/auslieferung/main-regel.json`,
        `gh api repos/${R}/rulesets --method POST --silent --input node_modules/@miragon/hub-template/auslieferung/push-regel.json`,
    ].join(" && ");
/** The first bash block of a step, its continued lines joined as the shell joins them. */
const befehlAus = (schritt) => (schritt.match(/```bash\n([\s\S]*?)```/)?.[1] ?? "").trim().replace(/ \\\n\s*/g, " ");

test("the README replaces a results repo with a new repo without history and puts both rules on at once (decisions 35 and 36)", () => {
    const readme = readFileSync(join(EXAMPLE, "README.md"), "utf8");
    const abschnitt = readme.match(/^## Ergebnis-Repo ablösen\n([\s\S]*?)(?=^## )/m)?.[1] ?? "";
    const R = "Miragon/hub-stadtwerke-musterstadt";
    // The old repo: renamed, archived, never at Netlify, its clones pointed at the archive.
    const befehle = abschnitt.split("\n").map((z) => z.trim());
    const stelle = (zeile) => befehle.indexOf(zeile);
    assert.ok(stelle(`gh repo rename hub-stadtwerke-musterstadt-archiv -R ${R} --yes`) >= 0, "rename");
    assert.ok(stelle(`gh repo archive ${R}-archiv --yes`) > stelle(`gh repo rename hub-stadtwerke-musterstadt-archiv -R ${R} --yes`), "then archive");
    assert.ok(stelle(`git remote set-url origin https://github.com/${R}-archiv.git`) >= 0, "old clones");
    assert.match(abschnitt, /wird es nicht umgebaut und nie mit Netlify verbunden/);
    assert.match(abschnitt, /Das Archiv kommt nie zur GitHub App von Netlify/);
    assert.match(abschnitt, /nie `\.git`, `rohmaterial\/`, `hub\.yml` oder `ergebnisse\/`, und nie seine Commits/);
    assert.match(abschnitt, /`publish: true`/);
    // The new repo: from this folder, without history, both rules on right after the first push, as one command.
    const schritt = readme.match(/^1\. \*\*Repo und Regeln:\*\*[\s\S]*?(?=^2\. )/m)?.[0] ?? "";
    assert.match(schritt, /zuerst „Ergebnis-Repo ablösen“ unten, Schritte 1 bis 3/);
    assert.equal(befehlAus(schritt), schrittEins(R));
    const zeilen = schritt.split("\n").map((z) => z.trim());
    const pruefen = [
        `gh api "repos/${R}/rulesets?targets=branch,push" --jq '.[] | "\\(.name) \\(.target) \\(.enforcement)"'`,
        `gh api repos/${R}/rules/branches/main --jq '[.[].type] | sort | join(" ")'`,
    ].map((zeile) => zeilen.indexOf(zeile));
    assert.ok(pruefen.every((n, i) => n >= 0 && (i === 0 || n === pruefen[i - 1] + 1)), `the check, in this order: ${pruefen}`);
    assert.match(schritt, /nennt `main branch active` und `rohmaterial push active`, die zweite `deletion non_fast_forward pull_request required_status_checks`, oder `deletion file_path_restriction non_fast_forward pull_request required_status_checks`, wenn GitHub hier auch die Regel für Pushes nennt/);
    // Who gets the mail of a failed daily check, and how that changes.
    assert.ok(zeilen.includes(`gh workflow disable ci.yml -R ${R}`) && zeilen.includes(`gh workflow enable ci.yml -R ${R}`));
    assert.match(schritt, /Settings → Notifications → System → Actions „Email“/);
    // Nothing of a conversion is left.
    assert.doesNotMatch(readme, /umbau|git rm -r|filter-repo|Name und Historie bleiben/i);
    // Schutz prüfen: the rules per customer; at the throwaway site a direct push and a force push are refused, a red
    // probe cannot be merged, not after a run by hand, a status set by hand or with --admin, an old history cannot be
    // pushed; the daily check runs by hand, and its mail on a schedule goes to whoever switched the workflow on.
    const punkt = (name) => readme.match(new RegExp(`^- \\[ \\] \\*\\*${name}:\\*\\* .*$`, "m"))?.[0] ?? "";
    assert.match(punkt("Regeln, je Kunde"), /nennt `main branch active` und `rohmaterial push active`.*nennt `deletion non_fast_forward pull_request required_status_checks`, an der Wegwerf-Site festhalten, ob auch `file_path_restriction` dabei ist.*nennt `probe 15368`/);
    assert.match(punkt("`main` geschützt"), /git push origin HEAD:main`\. Erwartet: GitHub lehnt den Push ab.*git push --force origin HEAD:main`\. Erwartet: wieder `GH013`/);
    assert.match(punkt("Rote Probe"), /Erwartet: Die Probe scheitert.*gh workflow run ci\.yml -R "\$R" --ref test\/rote-probe`\. Erwartet: Auch in diesem Lauf scheitert `probe`.*statuses\/\$\(git rev-parse HEAD\)" -f state=success -f context=probe`\. Erwartet: weiter gesperrt.*--squash --admin`\. Erwartet: abgelehnt/);
    assert.match(punkt("Alte Historie, kein Push"), /git push origin HEAD`\. Erwartet: GitHub lehnt den Push ab.*hub\.yml weg" && git push origin HEAD`\. Erwartet: wieder abgelehnt.*`rohmaterial\/notiz\.md`/);
    assert.match(punkt("Nachprüfung, je Kunde"), /^- \[ \] \*\*Nachprüfung, je Kunde:\*\* `gh workflow run ci\.yml -R "\$R"`.*„GESCHUETZT ist leer, und … zeigt ohne Passwort keinen Inhalt“.*`probe` ist auch grün/);
    assert.match(punkt("Offen"), /Der Job `nachpruefen` scheitert mit „OFFEN“\. Die Mail dazu geht an den, der den Lauf gestartet hat/);
    assert.match(punkt("Leer, Inhalt online"), /`GESCHUETZT` per Pull Request leeren.*Nachprüfung grün.*Passwort abschalten.*grün, das Log nennt den Platzhalter.*Snippet injection.*vor `<\/head>`.*vor `<\/body>`.*Erwartet: grün\. Festhalten, wo die Snippets stehen.*dann beide löschen.*Publish deploy.*grep -c 'Nicht verfügbar'` nennt 0.*scheitert mit „OFFEN“ und „obwohl GESCHUETZT leer ist“.*Passwort wieder setzen.*Auto publishing.*festhalten, ob Publish deploy es abgeschaltet hatte/);
    assert.match(punkt("Unklar"), /die Mail dazu bekommt, wer den Lauf gestartet hat/);
    assert.match(punkt("Mail der Nachprüfung"), /gh workflow disable ci\.yml -R "\$R"`.*gh workflow enable ci\.yml -R "\$R"`.*--event schedule.*Erwartet: Die Mail ist bei der Person angekommen, die den Workflow eingeschaltet hat, nicht bei der, die testet/);
    assert.doesNotMatch(readme, /\*\*`main` geschützt, je Kunde:/);
});

test("the README says what the daily check does while GESCHUETZT is empty (decision 37)", () => {
    const readme = readFileSync(join(EXAMPLE, "README.md"), "utf8");
    const absatz = readme.match(/^\*\*Nachprüfung, einmal am Tag:\*\* .*$/m)?.[0] ?? "";
    assert.match(absatz, /Ist `GESCHUETZT` gesetzt, misst sie wie der Build/);
    assert.match(absatz, /Ist `GESCHUETZT` leer, zeigt die Seite ohne Passwort gewollt den Platzhalter, und der Lauf scheitert nur, wenn mehr zu sehen ist: Die Seite antwortet mit 2xx, aber nicht mit dem Platzhalter, oder `\/api\/termine` mit dem JSON der Function, gleich mit welchem Status\./);
    assert.match(absatz, /ein Build scheitert und Netlify den Deploy mit Inhalt behält, oder wenn jemand einen älteren Deploy veröffentlicht/);
    assert.match(absatz, /Als nicht eindeutig scheitert er, wenn eine Antwort abbricht, hinter der Inhalt stehen könnte: ein 2xx der Seite vor seinem Ende \(Frist, Netz\) oder jede Antwort von `\/api\/termine`, auch an der Grenze von 1 MiB/);
    assert.match(absatz, /Ein 2xx der Seite über 1 MiB ist nie der Platzhalter und gilt als offen\./);
    assert.match(absatz, /Ebenso nicht eindeutig ist ein 3xx auf eine andere Adresse, etwa auf eine neue Hauptdomain, wenn `stadtwerke-musterstadt\.on\.miragon\.io` nur noch Alias ist/);
    assert.match(absatz, /Alles andere ist grün, auch keine Antwort, etwa solange die Domain noch nicht gesetzt ist/);
    // What it does not see: only the domain, so content open only under netlify.app keeps it green.
    assert.match(absatz, /Wird die Domain später entfernt, bleibt er bei leerem `GESCHUETZT` grün, auch wenn dann unter `<site>\.netlify\.app` Inhalt offen ist\./);
    // After a rollback Netlify may not publish the next build.
    assert.match(readme, /^Zurückrollen auf einen älteren Deploy .*Vor dem nächsten Build unter Deploys prüfen, dass das Auto publishing an ist/m);
    assert.doesNotMatch(readme, /nichts zu prüfen/i);
});

test("the command of step 1 stops in a folder with history and pushes only a repo with one new commit (decision 35)", async () => {
    const readme = readFileSync(join(EXAMPLE, "README.md"), "utf8");
    const R = "Miragon/hub-stadtwerke-musterstadt";
    const befehl = befehlAus(readme.match(/^1\. \*\*Repo und Regeln:\*\*[\s\S]*?(?=^2\. )/m)?.[0] ?? "");
    // npm and gh as stand-ins that only note their call; git is real.
    const werkzeuge = await temp("kundenseite-schritt1-bin-");
    const protokoll = join(werkzeuge, "aufrufe.log");
    for (const name of ["npm", "gh"]) {
        await writeFile(join(werkzeuge, name), `#!/bin/sh\necho "${name} $*" >> "${protokoll}"\n`);
        await chmod(join(werkzeuge, name), 0o755);
    }
    const env = {
        ...process.env,
        PATH: `${werkzeuge}${delimiter}${process.env.PATH}`,
        GIT_AUTHOR_NAME: "Test",
        GIT_AUTHOR_EMAIL: "test@example.com",
        GIT_COMMITTER_NAME: "Test",
        GIT_COMMITTER_EMAIL: "test@example.com",
        GIT_CONFIG_GLOBAL: "/dev/null",
    };
    const ausfuehren = async (cwd, text = befehl) => {
        await rm(protokoll, { force: true });
        const lauf = spawnSync("bash", ["-c", text], { cwd, env, encoding: "utf8" });
        const aufrufe = existsSync(protokoll) ? readFileSync(protokoll, "utf8").trim().split("\n") : [];
        return { status: lauf.status, gh: aufrufe.filter((z) => z.startsWith("gh ")) };
    };
    const git = (cwd, ...args) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();
    // An old clone of a results repo, with a copy of the new files on top: its history must never be pushed.
    const alterKlon = async () => {
        const dir = await temp("kundenseite-schritt1-alt-");
        git(dir, "init", "-q", "-b", "main");
        await writeFile(join(dir, "hub.yml"), "kunde: stadtwerke-musterstadt\n");
        await mkdir(join(dir, "rohmaterial"));
        await writeFile(join(dir, "rohmaterial/notiz.md"), "Rohmaterial\n");
        git(dir, "add", "-A");
        git(dir, "commit", "-q", "-m", "alt mit Rohmaterial");
        await writeFile(join(dir, "netlify.toml"), readFileSync(join(EXAMPLE, "netlify.toml"), "utf8"));
        return dir;
    };

    // In the folder new wrote: one commit, then the repo and both rules.
    const neu = await temp("kundenseite-schritt1-neu-");
    await writeKundenseite(neu, MUSTERSTADT);
    const gut = await ausfuehren(neu);
    assert.equal(gut.status, 0);
    assert.equal(git(neu, "rev-list", "--all", "--count"), "1");
    assert.deepEqual(gut.gh, [
        `gh repo create ${R} --private --source . --push`,
        `gh api repos/${R}/rulesets --method POST --silent --input node_modules/@miragon/hub-template/auslieferung/main-regel.json`,
        `gh api repos/${R}/rulesets --method POST --silent --input node_modules/@miragon/hub-template/auslieferung/push-regel.json`,
    ]);
    // Run again in the same folder: it has .git now, nothing more happens.
    const nochmal = await ausfuehren(neu);
    assert.notEqual(nochmal.status, 0);
    assert.deepEqual(nochmal.gh, []);

    // In an old clone: git init would keep its history, so it stops before anything else.
    const alt = await alterKlon();
    const gestoppt = await ausfuehren(alt);
    assert.notEqual(gestoppt.status, 0);
    assert.deepEqual(gestoppt.gh, []);
    assert.equal(git(alt, "rev-list", "--all", "--count"), "1", "nothing committed on top of the old history");
    // And if the first guard were gone, the count of commits still stops it before gh repo create.
    const ohneErsteWache = befehl.replace("test -f netlify.toml && test ! -e .git && ", "");
    assert.notEqual(ohneErsteWache, befehl);
    const zweiteWache = await ausfuehren(await alterKlon(), ohneErsteWache);
    assert.notEqual(zweiteWache.status, 0);
    assert.deepEqual(zweiteWache.gh, []);

    // Without netlify.toml (any other folder) it does nothing either.
    const leer = await temp("kundenseite-schritt1-leer-");
    const nichts = await ausfuehren(leer);
    assert.notEqual(nichts.status, 0);
    assert.ok(!existsSync(join(leer, ".git")));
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
    assert.equal(readFileSync(join(EXAMPLE, ".npmrc"), "utf8"), "save-exact=true\n# Supply chain: install no package version younger than 7 days (matches the Dependabot cooldown).\nmin-release-age=7\n# Refuse to install on a Node older than the engines field allows (Node 26).\nengine-strict=true\n");
});

test("the customer's name never reaches Markdown that VitePress compiles", async () => {
    const name = 'Werke {{ 1 + 1 }} "A&B": #1 $& $1 &lt;';
    const dir = await temp("kundenseite-name-");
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
    const work = await temp("kundenseite-pack-");
    const [packed] = JSON.parse(execFileSync("npm", ["pack", "--json", "--pack-destination", work], { cwd: PACKAGE, encoding: "utf8" }));
    const shipped = packed.files.map((file) => file.path);
    for (const rel of files(join(PACKAGE, "templates/kundenseite"))) assert.ok(shipped.includes(`templates/kundenseite/${rel}`), rel);
    for (const rel of ["kundenseite.mjs", "auslieferung/bauen.mjs", "auslieferung/schutz.mjs", "auslieferung/nachpruefen.mjs", "auslieferung/main-regel.json", "auslieferung/push-regel.json", "auslieferung/termine.mjs", "auslieferung/_headers", "bin/hub-template.mjs"]) {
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
    // Without GESCHUETZT both write the placeholder without a request (F10 in ADR 0022); a deploy preview stops (F12).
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

    // `nachpruefen` as the repo's CI runs it, with the command from its ci.yml, and through the .bin link (decision 37).
    // Even without GESCHUETZT it requests the site; in another repo it reads netlify.toml and package.json and stops
    // before any request, so this test never reaches the network (nachpruefen.test.mjs judges the answers). Both rules
    // ship where the README takes them from.
    const ci = readFileSync(join(repo, ".github/workflows/ci.yml"), "utf8");
    const befehl = ci.match(/^\s+- run: (node \S+ nachpruefen)$/m)?.[1];
    assert.ok(befehl, "ci.yml runs nachpruefen");
    const fremd = { ...env, GITHUB_REPOSITORY: "Miragon/hub-anderer-kunde" };
    for (const lauf of [() => spawnSync("sh", ["-c", befehl], { cwd: repo, env: fremd, encoding: "utf8" }), () => spawnSync(bin, ["nachpruefen"], { cwd: repo, env: fremd, encoding: "utf8" })]) {
        const geprueft = lauf();
        assert.equal(geprueft.status, 1, geprueft.stderr);
        assert.match(geprueft.stderr, /^Nicht geprüft: package\.json heißt hub-stadtwerke-musterstadt, das Repo aber "Miragon\/hub-anderer-kunde"\./);
    }
    const falsch = spawnSync(bin, ["nachpruefen", "--schnell"], { cwd: repo, env: fremd, encoding: "utf8" });
    assert.equal(falsch.status, 1);
    assert.match(falsch.stderr, /Aufruf: hub-template nachpruefen/);
    const regel = (name) => JSON.parse(readFileSync(join(repo, "node_modules/@miragon/hub-template/auslieferung", name), "utf8"));
    assert.deepEqual(regel("main-regel.json").rules.map((r) => r.type).sort(), ["deletion", "non_fast_forward", "pull_request", "required_status_checks"]);
    assert.deepEqual(regel("push-regel.json").rules.map((r) => r.type), ["file_path_restriction"]);
});
