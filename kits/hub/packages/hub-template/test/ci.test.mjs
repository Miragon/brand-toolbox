// The CI of a customer page (templates/kundenseite/.github/workflows/ci.yml, the same in
// kits/hub/example) and the rules of its repo (auslieferung/main-regel.json and
// push-regel.json): the probe on every run but the schedule, the daily check only on a
// schedule and by hand, no secret, the rule for main requiring exactly the check the
// probe job reports, and no push that touches files of a results repo.
// `ciFehler` and `regelFehler` list what is wrong; run on broken copies, every check
// finds its break, so a check that cannot fail is noticed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const CI = ".github/workflows/ci.yml";
const VORLAGE_CI = readFileSync(join(PACKAGE, "templates/kundenseite", CI), "utf8");
const BEISPIEL_CI = readFileSync(fileURLToPath(new URL(`../../../example/${CI}`, import.meta.url)), "utf8");
const REGEL_DATEI = "auslieferung/main-regel.json";
const REGEL = readFileSync(join(PACKAGE, REGEL_DATEI), "utf8");
const PUSH_REGEL_DATEI = "auslieferung/push-regel.json";
const PUSH_REGEL = readFileSync(join(PACKAGE, PUSH_REGEL_DATEI), "utf8");
const README = readFileSync(join(PACKAGE, "templates/kundenseite/README.md"), "utf8");

/** GitHub Actions, the only app whose check runs the rule accepts. */
const GITHUB_ACTIONS = 15368;
const BEFEHL = "node node_modules/@miragon/hub-template/bin/hub-template.mjs";
// The probe runs by hand too: a skipped job reports success, and a run by hand on the branch of a
// pull request would replace its red probe. Only the scheduled run on main leaves it out.
const PROBE_WENN = "github.event_name != 'schedule'";
const NACHPRUEFEN_WENN = "github.event_name == 'schedule' || github.event_name == 'workflow_dispatch'";

/** A plain or quoted scalar, without a trailing comment. */
function skalar(roh, nr) {
    const text = roh.trim();
    if (text.startsWith('"')) {
        const ende = text.indexOf('"', 1);
        if (ende < 0 || !/^(?:\s+#.*)?$/.test(text.slice(ende + 1))) throw new Error(`ci.yml, Zeile ${nr}: ${text}`);
        return JSON.parse(text.slice(0, ende + 1));
    }
    if (text.startsWith("'")) throw new Error(`ci.yml, Zeile ${nr}: der Test kennt nur "…"`);
    const ohne = text.replace(/\s+#.*$/, "");
    if (ohne.startsWith("[")) {
        if (!ohne.endsWith("]")) throw new Error(`ci.yml, Zeile ${nr}: ${text}`);
        return ohne.slice(1, -1).split(",").map((x) => x.trim()).filter(Boolean);
    }
    if (/^[|>&*!{]/.test(ohne)) throw new Error(`ci.yml, Zeile ${nr}: der Test kennt diese Form nicht: ${text}`);
    return ohne;
}

/**
 * The subset of YAML the workflow uses: block mappings, block sequences of mappings or
 * scalars, plain and "quoted" scalars, [flow, lists] and comments. Anything else fails.
 */
export function yaml(text) {
    const zeilen = text
        .split("\n")
        .map((roh, i) => ({ nr: i + 1, roh: roh.replace(/\r$/, "") }))
        .filter(({ roh }) => roh.trim() && !roh.trim().startsWith("#"))
        .map(({ nr, roh }) => {
            if (/\t/.test(roh.match(/^\s*/)[0])) throw new Error(`ci.yml, Zeile ${nr}: Tab im Einzug`);
            return { nr, einzug: roh.match(/^ */)[0].length, text: roh.trim() };
        });
    let i = 0;
    const SCHLUESSEL = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/;
    function block(einzug) {
        return zeilen[i].text.startsWith("- ") ? liste(einzug) : abbildung(einzug);
    }
    function abbildung(einzug) {
        const obj = {};
        while (i < zeilen.length && zeilen[i].einzug === einzug && !zeilen[i].text.startsWith("- ")) {
            const { text, nr } = zeilen[i];
            const m = text.match(SCHLUESSEL);
            if (!m || m[1] in obj) throw new Error(`ci.yml, Zeile ${nr}: ${text}`);
            i += 1;
            const wert = m[2] === undefined || m[2].startsWith("#") ? undefined : m[2];
            if (wert !== undefined) obj[m[1]] = skalar(wert, nr);
            else if (i < zeilen.length && zeilen[i].einzug > einzug) obj[m[1]] = block(zeilen[i].einzug);
            else obj[m[1]] = null;
        }
        if (i < zeilen.length && zeilen[i].einzug > einzug) throw new Error(`ci.yml, Zeile ${zeilen[i].nr}: Einzug`);
        return obj;
    }
    function liste(einzug) {
        const arr = [];
        while (i < zeilen.length && zeilen[i].einzug === einzug && zeilen[i].text.startsWith("- ")) {
            const z = zeilen[i];
            const rest = z.text.slice(2).trim();
            if (SCHLUESSEL.test(rest)) {
                zeilen[i] = { ...z, einzug: einzug + 2, text: rest };
                arr.push(abbildung(einzug + 2));
            } else {
                arr.push(skalar(rest, z.nr));
                i += 1;
            }
        }
        return arr;
    }
    const ergebnis = abbildung(0);
    if (i < zeilen.length) throw new Error(`ci.yml, Zeile ${zeilen[i].nr}: ${zeilen[i].text}`);
    return ergebnis;
}

/** The name of a job's check run: its `name`, else its id. */
const checkName = (id, job) => job?.name ?? id;
const runs = (job) => (job?.steps ?? []).filter((s) => "run" in s).map((s) => s.run);

/** What is wrong with the CI of a customer page, [] when all is well. */
export function ciFehler(text) {
    const fehler = [];
    const melde = (was) => fehler.push(was);
    let ci;
    try {
        ci = yaml(text);
    } catch (error) {
        return [`lesbar: ${error.message}`];
    }
    // Triggers: pull requests, main, the schedule and by hand.
    const an = ci.on ?? {};
    if (JSON.stringify(Object.keys(an).sort()) !== JSON.stringify(["pull_request", "push", "schedule", "workflow_dispatch"])) melde(`auslöser: on hat ${Object.keys(an)}`);
    if (an.pull_request !== null || an.workflow_dispatch !== null) melde("auslöser: pull_request und workflow_dispatch ohne Filter");
    if (JSON.stringify(an.push) !== JSON.stringify({ branches: ["main"] })) melde("auslöser: push nur auf main");
    const plan = an.schedule;
    if (!Array.isArray(plan) || plan.length !== 1 || Object.keys(plan[0] ?? {}).join() !== "cron") melde("zeitplan: genau ein cron");
    const cron = plan?.[0]?.cron ?? "";
    const teile = cron.split(" ");
    const [minute, stunde] = teile.map(Number);
    if (teile.length !== 5 || !/^\d{1,2}$/.test(teile[0]) || !/^\d{1,2}$/.test(teile[1]) || teile.slice(2).join(" ") !== "* * *" || minute < 1 || minute > 59 || stunde > 23) {
        melde(`zeitplan: einmal am Tag, nicht zur vollen Stunde, nicht ${JSON.stringify(cron)}`);
    } else {
        const uhrzeit = `${String(stunde).padStart(2, "0")}:${String(minute).padStart(2, "0")} UTC`;
        const zeilen = text.split("\n");
        const stelle = zeilen.findIndex((z) => z.includes(`cron: "${cron}"`));
        if (!zeilen[stelle - 2]?.includes(uhrzeit) && !zeilen[stelle - 1]?.includes(uhrzeit)) melde(`zeitplan: der Kommentar über dem cron nennt nicht ${uhrzeit}`);
    }
    // Least privilege, no secret, nothing that writes or deploys.
    if (JSON.stringify(ci.permissions) !== JSON.stringify({ contents: "read" })) melde("rechte: permissions ist nicht contents: read");
    if (/secrets\.|secrets\[|GITHUB_TOKEN|github\.token|NETLIFY|netlify deploy|pull_request_target/.test(text)) melde("rechte: nennt ein Secret, Netlify oder pull_request_target");
    const jobs = ci.jobs ?? {};
    if (JSON.stringify(Object.keys(jobs)) !== JSON.stringify(["probe", "nachpruefen"])) melde(`jobs: probe und nachpruefen, nicht ${Object.keys(jobs)}`);
    for (const [id, job] of Object.entries(jobs)) {
        if ("permissions" in job || "env" in job || "secrets" in job || "environment" in job) melde(`rechte: ${id} hat eigene permissions, env, secrets oder environment`);
        if (!/^\d+$/.test(job["timeout-minutes"] ?? "")) melde(`jobs: ${id} ohne timeout-minutes`);
        for (const schritt of job.steps ?? []) {
            if ("env" in schritt || ("with" in schritt && "token" in (schritt.with ?? {}))) melde(`rechte: ein Schritt in ${id} hat env oder token`);
            if ("uses" in schritt && !/@[0-9a-f]{40}$/.test(schritt.uses)) melde(`jobs: ${schritt.uses} nicht auf einen Commit gepinnt`);
            if (String(schritt.uses).startsWith("actions/checkout@") && schritt.with?.["persist-credentials"] !== "false") melde(`rechte: checkout in ${id} behält das Token`);
        }
        if (runs(job)[0] !== "npm ci") melde(`jobs: ${id} installiert nicht mit npm ci aus dem Lockfile`);
    }
    // The probe: every run but the scheduled one, so a run by hand never reports a skipped probe.
    const probe = jobs.probe;
    if (probe?.if !== PROBE_WENN) melde(`probe: if ist nicht ${PROBE_WENN}`);
    if (JSON.stringify(runs(probe)) !== JSON.stringify(["npm ci", `${BEFEHL} bauen --probe`])) melde("probe: läuft nicht npm ci und bauen --probe");
    // The daily check: only on the schedule and by hand.
    const nach = jobs.nachpruefen;
    if (nach?.if !== NACHPRUEFEN_WENN) melde(`nachpruefen: if ist nicht ${NACHPRUEFEN_WENN}`);
    if (JSON.stringify(runs(nach)) !== JSON.stringify(["npm ci", `${BEFEHL} nachpruefen`])) melde("nachpruefen: läuft nicht npm ci und hub-template nachpruefen");
    return fehler;
}

/** What is wrong with the rule for main against the CI it requires, [] when all is well. */
export function regelFehler(regelText, ciText) {
    const fehler = [];
    const melde = (was) => fehler.push(was);
    const regel = JSON.parse(regelText);
    // Exactly what the rule is: written down here, so any change to main-regel.json is a decision.
    const soll = {
        name: "main",
        target: "branch",
        enforcement: "active",
        bypass_actors: [],
        conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
        rules: [
            {
                type: "pull_request",
                parameters: {
                    required_approving_review_count: 0,
                    dismiss_stale_reviews_on_push: false,
                    require_code_owner_review: false,
                    require_last_push_approval: false,
                    required_review_thread_resolution: false,
                    allowed_merge_methods: ["merge", "squash", "rebase"],
                },
            },
            {
                type: "required_status_checks",
                parameters: {
                    strict_required_status_checks_policy: false,
                    do_not_enforce_on_create: false,
                    required_status_checks: [{ context: "probe", integration_id: GITHUB_ACTIONS }],
                },
            },
            { type: "deletion" },
            { type: "non_fast_forward" },
        ],
    };
    try {
        assert.deepStrictEqual(regel, soll);
    } catch {
        melde("regel: main-regel.json ist nicht die festgelegte Regel");
    }
    // The check the rule requires is the probe job's, reported by GitHub Actions only.
    const checks = regel.rules?.find((r) => r.type === "required_status_checks")?.parameters?.required_status_checks ?? [];
    let jobs = {};
    try {
        jobs = yaml(ciText).jobs ?? {};
    } catch {
        // ciFehler reports it
    }
    const probe = Object.entries(jobs).find(([, job]) => runs(job).includes(`${BEFEHL} bauen --probe`));
    if (!probe) melde("zusammen: kein Job in ci.yml führt bauen --probe aus");
    else if (checks.length !== 1 || checks[0].context !== checkName(...probe)) melde(`zusammen: die Regel verlangt ${checks.map((c) => c.context)}, der Probe-Job meldet ${checkName(...probe)}`);
    if (checks.some((c) => c.integration_id !== GITHUB_ACTIONS)) melde("zusammen: den Check darf nicht nur GitHub Actions setzen");
    for (const [id, job] of Object.entries(jobs)) {
        if (id !== probe?.[0] && checks.some((c) => c.context === checkName(id, job))) melde(`zusammen: ${id} meldet denselben Check wie die Probe`);
    }
    if ((regel.bypass_actors ?? []).length) melde("regel: niemand ist ausgenommen");
    // The README creates it from the package and checks it.
    if (!README.includes(`--input node_modules/@miragon/hub-template/${REGEL_DATEI}`)) melde(`readme: legt die Regel nicht aus ${REGEL_DATEI} an`);
    if (!README.includes("rules/branches/main")) melde("readme: prüft die Regel nicht");
    return fehler;
}

/** What is wrong with the push rule, [] when all is well. */
export function pushRegelFehler(regelText) {
    const fehler = [];
    const regel = JSON.parse(regelText);
    // A push whose commits touch the files every results repo has from its first commit: from an
    // old clone of the archive, this rejects its history on any branch, not only on main.
    const soll = {
        name: "rohmaterial",
        target: "push",
        enforcement: "active",
        bypass_actors: [],
        rules: [{ type: "file_path_restriction", parameters: { restricted_file_paths: ["rohmaterial/**/*", "hub.yml"] } }],
    };
    try {
        assert.deepStrictEqual(regel, soll);
    } catch {
        fehler.push("push: push-regel.json ist nicht die festgelegte Regel");
    }
    if (!README.includes(`--input node_modules/@miragon/hub-template/${PUSH_REGEL_DATEI}`)) fehler.push(`readme: legt die Regel nicht aus ${PUSH_REGEL_DATEI} an`);
    if (!README.includes("rulesets?targets=branch,push")) fehler.push("readme: prüft die Regel für Pushes nicht");
    return fehler;
}

test("the CI of the template and of the example: probe on every run but the schedule, the daily check only on a schedule and by hand, no secret", () => {
    assert.equal(BEISPIEL_CI, VORLAGE_CI);
    assert.deepEqual(ciFehler(VORLAGE_CI), []);
    const ci = yaml(VORLAGE_CI);
    assert.equal(ci.on.schedule[0].cron, "17 5 * * *");
    assert.equal(ci.jobs.nachpruefen.steps[0].with["persist-credentials"], "false");
});

test("main-regel.json: a pull request with a green probe, no review, no force push, no deletion, nobody exempt", () => {
    assert.deepEqual(regelFehler(REGEL, VORLAGE_CI), []);
    assert.deepEqual(regelFehler(REGEL, BEISPIEL_CI), []);
});

test("push-regel.json: no push whose commits touch rohmaterial/ or hub.yml, on any branch, nobody exempt", () => {
    assert.deepEqual(pushRegelFehler(PUSH_REGEL), []);
});

const ersetze = (text, alt, neu) => {
    const kaputt = text.replaceAll(alt, neu);
    assert.notEqual(kaputt, text, `${alt} kommt nicht vor, die Gegenprobe ändert nichts`);
    return kaputt;
};
const regel = (aendern) => {
    const wert = JSON.parse(REGEL);
    aendern(wert);
    return JSON.stringify(wert);
};
const checks = (r) => r.rules.find((x) => x.type === "required_status_checks").parameters.required_status_checks;
const pr = (r) => r.rules.find((x) => x.type === "pull_request").parameters;

/** [what breaks, the area that must report it, the broken CI]. */
const CI_GEGENPROBEN = [
    ["the daily check on every pull request", "nachpruefen", ersetze(VORLAGE_CI, `if: ${NACHPRUEFEN_WENN}`, "if: github.event_name != 'push'")],
    ["the daily check without a condition", "nachpruefen", ersetze(VORLAGE_CI, `    if: ${NACHPRUEFEN_WENN}\n`, "")],
    ["the probe on the schedule", "probe", ersetze(VORLAGE_CI, `if: ${PROBE_WENN}`, "if: github.event_name != 'workflow_dispatch'")],
    ["the probe skipped on a run by hand", "probe", ersetze(VORLAGE_CI, `if: ${PROBE_WENN}`, "if: github.event_name == 'pull_request' || github.event_name == 'push'")],
    ["the probe without a condition", "probe", ersetze(VORLAGE_CI, `    if: ${PROBE_WENN}\n`, "")],
    ["no schedule", "auslöser", ersetze(VORLAGE_CI, '  schedule:\n    # Täglich um 05:17 UTC (06:17 MEZ, 07:17 MESZ), nicht zur vollen Stunde, wenn GitHub geplante Läufe\n    # am ehesten verschiebt oder auslässt.\n    - cron: "17 5 * * *"\n', "")],
    ["no manual run", "auslöser", ersetze(VORLAGE_CI, "  workflow_dispatch:\n", "")],
    ["the probe only on main", "auslöser", ersetze(VORLAGE_CI, "  pull_request:\n", "")],
    ["push on every branch", "auslöser", ersetze(VORLAGE_CI, "    branches: [main]\n", "")],
    ["pull_request_target", "rechte", ersetze(VORLAGE_CI, "  pull_request:\n", "  pull_request_target:\n")],
    ["on the hour", "zeitplan", ersetze(VORLAGE_CI, 'cron: "17 5 * * *"', 'cron: "0 5 * * *"')],
    ["every hour", "zeitplan", ersetze(VORLAGE_CI, 'cron: "17 5 * * *"', 'cron: "17 * * * *"')],
    ["once a week", "zeitplan", ersetze(VORLAGE_CI, 'cron: "17 5 * * *"', 'cron: "17 5 * * 1"')],
    ["the comment names another time", "zeitplan", ersetze(VORLAGE_CI, 'cron: "17 5 * * *"', 'cron: "17 6 * * *"')],
    ["write permissions", "rechte", ersetze(VORLAGE_CI, "permissions:\n  contents: read\n", "permissions:\n  contents: write\n")],
    ["no permissions", "rechte", ersetze(VORLAGE_CI, "permissions:\n  contents: read\n\n", "")],
    ["a job with its own permissions", "rechte", ersetze(VORLAGE_CI, "    timeout-minutes: 5\n", "    timeout-minutes: 5\n    permissions:\n      actions: write\n")],
    ["a secret in the daily check", "rechte", ersetze(VORLAGE_CI, `      - run: ${BEFEHL} nachpruefen\n`, `      - run: ${BEFEHL} nachpruefen\n        env:\n          PASSWORT: \${{ secrets.KUNDENSEITE_PASSWORT }}\n`)],
    ["the token kept by checkout", "rechte", ersetze(VORLAGE_CI, "        with:\n          persist-credentials: false\n", "        with:\n          persist-credentials: true\n")],
    ["npm install instead of npm ci", "nachpruefen", ersetze(VORLAGE_CI, "      - run: npm ci\n      # Ruft", "      - run: npm install\n      # Ruft")],
    ["a package from npm instead of the pinned one", "nachpruefen", ersetze(VORLAGE_CI, `run: ${BEFEHL} nachpruefen`, "run: npx @miragon/hub-template@latest nachpruefen")],
    ["the daily check runs bauen", "nachpruefen", ersetze(VORLAGE_CI, `run: ${BEFEHL} nachpruefen`, `run: ${BEFEHL} bauen`)],
    ["the probe without --probe", "probe", ersetze(VORLAGE_CI, `run: ${BEFEHL} bauen --probe`, `run: ${BEFEHL} bauen`)],
    ["an action on a tag", "jobs", ersetze(VORLAGE_CI, "actions/setup-node@949feb2413d6458794dcd2491c4babbbce0c15c1", "actions/setup-node@v7")],
    ["no timeout", "jobs", ersetze(VORLAGE_CI, "    timeout-minutes: 5\n", "")],
    ["a third job", "jobs", `${VORLAGE_CI}\n  deploy:\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n      - run: npm ci\n`],
    ["a block scalar the test cannot read", "lesbar", ersetze(VORLAGE_CI, `      - run: ${BEFEHL} nachpruefen\n`, `      - run: |\n          ${BEFEHL} nachpruefen\n`)],
];

for (const [was, bereich, kaputt] of CI_GEGENPROBEN) {
    test(`broken CI, ${was}: the check reports ${bereich}`, () => {
        const fehler = ciFehler(kaputt);
        assert.ok(fehler.some((f) => f.startsWith(`${bereich}: `)), `${was}: ${JSON.stringify(fehler)}`);
    });
}

/** [what breaks, the area that must report it, the broken rule, the CI]. */
const REGEL_GEGENPROBEN = [
    ["a review required", "regel", regel((r) => (pr(r).required_approving_review_count = 1)), VORLAGE_CI],
    ["an admin exempt", "regel", regel((r) => r.bypass_actors.push({ actor_type: "OrganizationAdmin", actor_id: null, bypass_mode: "always" })), VORLAGE_CI],
    ["evaluate only", "regel", regel((r) => (r.enforcement = "evaluate")), VORLAGE_CI],
    ["another branch", "regel", regel((r) => (r.conditions.ref_name.include = ["refs/heads/master"])), VORLAGE_CI],
    ["force push allowed", "regel", regel((r) => (r.rules = r.rules.filter((x) => x.type !== "non_fast_forward"))), VORLAGE_CI],
    ["deletion allowed", "regel", regel((r) => (r.rules = r.rules.filter((x) => x.type !== "deletion"))), VORLAGE_CI],
    ["no pull request needed", "regel", regel((r) => (r.rules = r.rules.filter((x) => x.type !== "pull_request"))), VORLAGE_CI],
    ["no check needed", "zusammen", regel((r) => (r.rules = r.rules.filter((x) => x.type !== "required_status_checks"))), VORLAGE_CI],
    ["a check of another name", "zusammen", regel((r) => (checks(r)[0].context = "build")), VORLAGE_CI],
    ["the check settable by any app", "zusammen", regel((r) => delete checks(r)[0].integration_id), VORLAGE_CI],
    ["the check settable by another app", "zusammen", regel((r) => (checks(r)[0].integration_id = 1)), VORLAGE_CI],
    ["the daily check required too", "zusammen", regel((r) => checks(r).push({ context: "nachpruefen", integration_id: GITHUB_ACTIONS })), VORLAGE_CI],
    ["the probe job renamed in the CI", "zusammen", REGEL, ersetze(VORLAGE_CI, "\n  probe:\n", "\n  build:\n")],
    ["the probe job named otherwise in the CI", "zusammen", REGEL, ersetze(VORLAGE_CI, "\n  probe:\n", "\n  probe:\n    name: Probe\n")],
    ["another job reports the probe's check", "zusammen", REGEL, ersetze(VORLAGE_CI, "\n  nachpruefen:\n", "\n  nachpruefen:\n    name: probe\n")],
    ["no job runs the probe", "zusammen", REGEL, ersetze(VORLAGE_CI, `run: ${BEFEHL} bauen --probe`, "run: npm run build")],
];

for (const [was, bereich, kaputt, ci] of REGEL_GEGENPROBEN) {
    test(`broken rule, ${was}: the check reports ${bereich}`, () => {
        const fehler = regelFehler(kaputt, ci);
        assert.ok(fehler.some((f) => f.startsWith(`${bereich}: `)), `${was}: ${JSON.stringify(fehler)}`);
    });
}

/** [what breaks, the broken rule]: each one reported as push. */
const PUSH_GEGENPROBEN = [
    ["only on main", JSON.stringify({ ...JSON.parse(PUSH_REGEL), target: "branch" })],
    ["evaluate only", JSON.stringify({ ...JSON.parse(PUSH_REGEL), enforcement: "evaluate" })],
    ["an admin exempt", JSON.stringify({ ...JSON.parse(PUSH_REGEL), bypass_actors: [{ actor_type: "OrganizationAdmin", actor_id: null, bypass_mode: "always" }] })],
    ["hub.yml allowed", PUSH_REGEL.replace(', "hub.yml"', "")],
    ["rohmaterial/ allowed", PUSH_REGEL.replace('"rohmaterial/**/*", ', "")],
    ["rohmaterial/ only at one level", PUSH_REGEL.replace('"rohmaterial/**/*"', '"rohmaterial/*"')],
    ["an exception", PUSH_REGEL.replace('"hub.yml"]', '"hub.yml"], "ignored_file_paths": ["hub.yml"]')],
];

for (const [was, kaputt] of PUSH_GEGENPROBEN) {
    test(`broken push rule, ${was}: the check reports push`, () => {
        assert.notEqual(kaputt, PUSH_REGEL, `${was}: the counter-check changes nothing`);
        assert.ok(pushRegelFehler(kaputt).some((f) => f.startsWith("push: ")), was);
    });
}
