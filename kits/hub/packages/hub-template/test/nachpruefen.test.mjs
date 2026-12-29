// The daily check of a published customer page (auslieferung/nachpruefen.mjs) against a
// stand-in for production on 127.0.0.1: the same verdict as the build's check for every
// scenario it knows, its own exit code and message for open and unclear, with GESCHUETZT
// empty whether more than the placeholder is to be seen, GESCHUETZT and the slug read
// from the repo, and no log line that quotes an answer or the placeholder.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test, { after } from "node:test";

import { PLATZHALTER } from "../auslieferung/bau/ausgabe.mjs";
import { Nachpruefung, OFFEN, UNKLAR } from "../auslieferung/nachpruefen.mjs";
import { FRIST, GEHEIM, GESCHUETZT_401, HTML, JSON_FEHLER, JSON_TERMINE, SZENARIEN, freierPort, ohneAntwort, produktion } from "./produktion.mjs";

const nachpruefen = (optionen) => new Nachpruefung(optionen).laufen();
const adresseAus = (cwd, env = {}) => new Nachpruefung({ cwd, env }).adresse;

const TEMPLATE = fileURLToPath(new URL("../templates/kundenseite/", import.meta.url));
const EXAMPLE = fileURLToPath(new URL("../../../example/", import.meta.url));
const SLUG = "stadtwerke-musterstadt";
const TOML = readFileSync(join(TEMPLATE, "netlify.toml"), "utf8");
const mitStatus = (status) => TOML.replace('GESCHUETZT = ""', `GESCHUETZT = "${status}"`);
const CODE = { geschuetzt: 0, offen: OFFEN, unklar: UNKLAR };
// GESCHUETZT empty, as `new` writes it.
const LEER = { "netlify.toml": TOML };
const PH = { status: 200, body: PLATZHALTER };
// A repo that is not this customer page's: the command stops before any request, so a test of it never reaches the network.
const FREMD = { GITHUB_REPOSITORY: "Miragon/hub-anderer-kunde" };

// Every repo a test makes goes again when the file is done.
const angelegt = [];
after(() => angelegt.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

/** A checkout of a customer page as the CI has it: package.json and netlify.toml (null leaves a file out). */
function repo(dateien = {}) {
    const dir = mkdtempSync(join(tmpdir(), "kundenseite-nachpruefen-"));
    angelegt.push(dir);
    const alle = { "package.json": JSON.stringify({ name: `hub-${SLUG}`, private: true }), "netlify.toml": mitStatus(401), ...dateien };
    for (const [rel, inhalt] of Object.entries(alle)) {
        if (inhalt === null) continue;
        mkdirSync(join(dir, rel, ".."), { recursive: true });
        writeFileSync(join(dir, rel), inhalt);
    }
    return dir;
}

// The CI's environment: without GITHUB_REPOSITORY unless a test sets it, also when the tests run in GitHub Actions.
async function lauf({ antworten = { "/": GESCHUETZT_401, "/api/termine": GESCHUETZT_401 }, dateien, cwd = repo(dateien), abruf = FRIST, adresse, env = {} } = {}) {
    const prod = await produktion(antworten);
    const log = [];
    try {
        const code = await nachpruefen({
            cwd,
            env,
            adresse: adresse ?? prod.adresse,
            abruf,
            log: { info: (s) => log.push(`info: ${s}`), fehler: (s) => log.push(`fehler: ${s}`) },
        });
        for (const zeile of log) ohneAntwort(zeile);
        return { code, log: log.join("\n"), anfragen: prod.anfragen.map((a) => a.url) };
    } finally {
        await prod.close();
    }
}

// The build's scenarios (test/produktion.mjs): nachpruefen judges each one as the build does.
for (const [name, geschuetzt, wurzel, api, erwartet] of SZENARIEN) {
    test(`nachpruefen, wie der Build: ${name}`, async () => {
        const r = await lauf({ dateien: { "netlify.toml": mitStatus(geschuetzt) }, antworten: { "/": wurzel, "/api/termine": api } });
        assert.equal(r.code, CODE[erwartet], r.log);
        assert.deepEqual(r.anfragen, ["/", "/api/termine"], "only the two paths, no redirect followed");
    });
}

test("nachpruefen: its exit codes tell open, unclear and cannot check apart", () => {
    assert.deepEqual([OFFEN, UNKLAR], [2, 3]);
});

test("nachpruefen: protected, exit 0 and the message says so", async () => {
    const r = await lauf();
    assert.equal(r.code, 0, r.log);
    assert.match(r.log, new RegExp(`info: https://${SLUG}\\.on\\.miragon\\.io ist geschützt: Beide Pfade antworten ohne Passwort mit 401\\.`));
    assert.doesNotMatch(r.log, /^fehler:/m);
});

test("nachpruefen: provably open fails with its own message: set the password, then build", async () => {
    for (const antworten of [
        { "/": { status: 200 }, "/api/termine": { status: 404 } },
        { "/": GESCHUETZT_401, "/api/termine": { status: 503, body: JSON_FEHLER } },
        { "/": GESCHUETZT_401, "/api/termine": { status: 200, body: JSON_TERMINE } },
    ]) {
        const r = await lauf({ antworten });
        assert.equal(r.code, OFFEN, r.log);
        assert.match(r.log, new RegExp(`fehler: OFFEN: https://${SLUG}\\.on\\.miragon\\.io ist ohne Passwort erreichbar\\.`));
        assert.match(r.log, /Sofort bei Netlify das Passwort der Site setzen \(README, „Einrichten“, Schritt 6\), dann neu bauen \(Deploys → Trigger deploy → Deploy site\)\./);
        assert.match(r.log, /der Inhalt des letzten geschützten Builds/);
        assert.match(r.log, /Diese Prüfung baut nichts neu\.$/m);
        assert.doesNotMatch(r.log, /NICHT EINDEUTIG/);
    }
});

test("nachpruefen: unclear fails with a message of its own, also on a stall or no answer", async () => {
    const faelle = [
        { antworten: { "/": GESCHUETZT_401, "/api/termine": { status: 404 } } },
        { antworten: { "/": { status: 503 }, "/api/termine": GESCHUETZT_401 } },
        { antworten: { "/": GESCHUETZT_401, "/api/termine": { status: 401, haengt: true } } },
        { antworten: { "/": { vorDemKopf: true }, "/api/termine": { vorDemKopf: true } } },
        { antworten: {}, adresse: `http://127.0.0.1:${await freierPort()}` },
    ];
    for (const fall of faelle) {
        const beginn = Date.now();
        const r = await lauf(fall);
        assert.equal(r.code, UNKLAR, r.log);
        assert.ok(Date.now() - beginn < 5_000, "a stall ends with the deadline of each request");
        assert.match(r.log, new RegExp(`fehler: NICHT EINDEUTIG GESCHÜTZT: https://${SLUG}\\.on\\.miragon\\.io antwortet nicht mit 401 auf beiden Pfaden`));
        assert.match(r.log, /Domain, Passwort und Status bei Netlify prüfen und von Hand messen \(README, „Einrichten“, Schritt 8\)\./);
        assert.match(r.log, /Auch eine Störung bei Netlify oder ein Rate Limit kann das auslösen: Dann ist der nächste Lauf wieder grün\.$/m);
        assert.doesNotMatch(r.log, /OFFEN:|ist geschützt/);
    }
});

// GESCHUETZT empty: the build publishes only the placeholder, open on purpose. The check fails only when more than the
// placeholder is to be seen (offen) or an answer that may be more is cut off (unklar). [name, /, /api/termine, verdict]
const LEER_SZENARIEN = [
    // Nothing but the placeholder, or nothing at all
    ["Platzhalter, /api/termine 404", PH, { status: 404 }, 0],
    ["Platzhalter mit Snippets von Netlify davor und danach", { status: 200, body: `<!--${GEHEIM}--><script>${GEHEIM}</script>${PLATZHALTER.trim()}<script>x</script>` }, { status: 404 }, 0],
    ["Passwort: beide 401", GESCHUETZT_401, GESCHUETZT_401, 0],
    ["Passwort: beide 302", { status: 302, location: "/.netlify/login" }, { status: 302, location: "/.netlify/login" }, 0],
    ["Passwort: beide 302 auf dieselbe Adresse, absolut", { status: 302, location: (host) => `http://${host}/.netlify/login` }, { status: 302, location: (host) => `http://${host}/.netlify/login` }, 0],
    ["beide 404 (Site ohne Deploy)", { status: 404 }, { status: 404 }, 0],
    ["/ 404 mit HTML", { status: 404, body: HTML }, { status: 404 }, 0],
    ["5xx: / 503, /api/termine 502 mit HTML", { status: 503 }, { status: 502 }, 0],
    ["/ 503 mit JSON (nur /api/termine zählt)", { status: 503, body: JSON_FEHLER }, { status: 404 }, 0],
    ["/api/termine 200 ohne JSON der Function", PH, { status: 200 }, 0],
    ["/api/termine 503 mit fremdem JSON", PH, { status: 503, body: `{"${GEHEIM}":0,"message":"x"}` }, 0],
    ["/ 401, Verbindung abgebrochen", { status: 401, abbruch: "<p>Pass" }, { status: 404 }, 0],
    ["/ 401 zu lang", { status: 401, groesse: 1_048_577 }, { status: 404 }, 0],
    ["keine Antwort: Zeitüberschreitung vor dem Kopf", { vorDemKopf: true }, { vorDemKopf: true }, 0],
    ["keine Antwort: Verbindung zurückgesetzt", { reset: true }, { reset: true }, 0],
    // More than the placeholder
    ["Inhalt auf /", { status: 200 }, { status: 404 }, OFFEN],
    ["Inhalt auf /, Passwort auf /api/termine", { status: 200 }, GESCHUETZT_401, OFFEN],
    ["/ 204 ohne Body", { status: 204, body: "" }, { status: 404 }, OFFEN],
    ["/ 200 mit einem Teil des Platzhalters", { status: 200, body: PLATZHALTER.slice(0, -20) }, { status: 404 }, OFFEN],
    ["/ 200, Inhalt und das Ende des Platzhalters", { status: 200, body: HTML + PLATZHALTER.slice(PLATZHALTER.indexOf("<p>")) }, { status: 404 }, OFFEN],
    ["/ 200, Platzhalter ohne <!doctype html> am Anfang", { status: 200, body: PLATZHALTER.replace("<!doctype html>", "") }, { status: 404 }, OFFEN],
    // A snippet inside the placeholder, such as before </html>, fails too, on the safe side ("Leer, Inhalt online" in the README).
    ["/ 200, Snippet mitten im Platzhalter", { status: 200, body: PLATZHALTER.replace("</html>", `<script>${GEHEIM}</script></html>`) }, { status: 404 }, OFFEN],
    ["/ 200 über 1 MiB", { status: 200, groesse: 1_048_577 }, { status: 404 }, OFFEN],
    ["Platzhalter, /api/termine 200 mit Terminen", PH, { status: 200, body: JSON_TERMINE }, OFFEN],
    ["Platzhalter, /api/termine 401 mit JSON der Function", PH, { status: 401, body: JSON_FEHLER }, OFFEN],
    ["Platzhalter, /api/termine 502 mit JSON der Function", PH, { status: 502, body: JSON_FEHLER }, OFFEN],
    ["Passwort auf /, /api/termine 200 mit Terminen", GESCHUETZT_401, { status: 200, body: JSON_TERMINE }, OFFEN],
    ["keine Antwort auf /, /api/termine 503 mit JSON der Function", { reset: true }, { status: 503, body: JSON_FEHLER }, OFFEN],
    ["offen gewinnt: Inhalt auf /, /api/termine abgebrochen", { status: 200 }, { status: 401, haengt: true }, OFFEN],
    ["offen gewinnt: / abgebrochen, /api/termine mit JSON der Function", { status: 200, haengt: true }, { status: 200, body: JSON_TERMINE }, OFFEN],
    ["offen gewinnt: Inhalt auf /, /api/termine auf eine andere Adresse", { status: 200 }, { status: 301, location: `https://${GEHEIM}.example/api/termine` }, OFFEN],
    // Cut off where content may follow
    ["/ 200, dann Zeitüberschreitung", { status: 200, haengt: true }, { status: 404 }, UNKLAR],
    ["/ 200, Verbindung abgebrochen", { status: 200, body: PLATZHALTER, abbruch: "<!doctype" }, { status: 404 }, UNKLAR],
    ["Platzhalter, /api/termine 401, dann Zeitüberschreitung", PH, { status: 401, haengt: true }, UNKLAR],
    ["Platzhalter, /api/termine 200, Abbruch mitten im JSON", PH, { status: 200, body: JSON_TERMINE, abbruch: '{"termine":' }, UNKLAR],
    ["Platzhalter, /api/termine 502, Abbruch mitten im JSON", PH, { status: 502, body: JSON_FEHLER, abbruch: '{"fehler":' }, UNKLAR],
    ["Platzhalter, /api/termine 404, Verbindung abgebrochen", PH, { status: 404, abbruch: "<p>" }, UNKLAR],
    ["Platzhalter, /api/termine zu lang", PH, { status: 200, groesse: 1_048_577 }, UNKLAR],
    ["Passwort auf /, /api/termine abgebrochen", GESCHUETZT_401, { status: 401, haengt: true }, UNKLAR],
    // A 3xx to another origin: what is shown there is not requested
    ["beide 301 auf die neue Hauptdomain (Domain nur noch Alias)", { status: 301, location: `https://${GEHEIM}.example/` }, { status: 301, location: `https://${GEHEIM}.example/api/termine` }, UNKLAR],
    ["/ 302 auf <site>.netlify.app", { status: 302, location: `https://${GEHEIM}.netlify.app/` }, { status: 404 }, UNKLAR],
    ["Platzhalter, /api/termine 307 auf eine andere Adresse", PH, { status: 307, location: `https://${GEHEIM}.example/api/termine` }, UNKLAR],
    ["/ 302 mit unlesbarem Ziel", { status: 302, location: "http://[" }, { status: 404 }, UNKLAR],
];

for (const [name, wurzel, api, erwartet] of LEER_SZENARIEN) {
    test(`nachpruefen, GESCHUETZT leer: ${name}`, async () => {
        const r = await lauf({ dateien: LEER, antworten: { "/": wurzel, "/api/termine": api } });
        assert.equal(r.code, erwartet, r.log);
        assert.deepEqual(r.anfragen, ["/", "/api/termine"], "both paths, no redirect followed");
        assert.ok(!r.log.includes("nicht verfügbar"), "no message quotes the placeholder");
        if (erwartet === 0) {
            assert.match(r.log, new RegExp(`^info: GESCHUETZT ist leer, und https://${SLUG}\\.on\\.miragon\\.io zeigt ohne Passwort keinen Inhalt: `));
            assert.equal(r.log.split("\n").length, 1, "one line of what it saw");
        }
    });
}

test("nachpruefen, GESCHUETZT leer: exit 0 with one line that names what each path showed, status and class of error only", async () => {
    for (const [fall, erwartet] of [
        [{ antworten: { "/": PH, "/api/termine": { status: 404 } } }, ["/ zeigt ohne Passwort den Platzhalter (HTTP 200).", "/api/termine antwortet ohne Passwort mit 404."]],
        [{ antworten: { "/": GESCHUETZT_401, "/api/termine": GESCHUETZT_401 } }, ["/ antwortet ohne Passwort mit 401.", "/api/termine antwortet ohne Passwort mit 401."]],
        [{ antworten: { "/": { status: 503 }, "/api/termine": { vorDemKopf: true } } }, ["/ antwortet ohne Passwort mit 503.", "/api/termine antwortet nicht (TimeoutError)."]],
        // The domain is not set yet, as while setting up a new site.
        [{ antworten: {}, adresse: `http://127.0.0.1:${await freierPort()}` }, ["/ antwortet nicht (ECONNREFUSED).", "/api/termine antwortet nicht (ECONNREFUSED)."]],
    ]) {
        const r = await lauf({ dateien: LEER, ...fall });
        assert.equal(r.code, 0, r.log);
        for (const teil of erwartet) assert.ok(r.log.includes(teil), `${teil} in ${r.log}`);
        assert.doesNotMatch(r.log, /^fehler:/m);
    }
});

test("nachpruefen, GESCHUETZT leer: more than the placeholder fails with its own message: set the password, then measure or build", async () => {
    for (const antworten of [
        { "/": { status: 200 }, "/api/termine": { status: 404 } },
        { "/": { status: 200, groesse: 1_048_577 }, "/api/termine": { status: 404 } },
        { "/": PH, "/api/termine": { status: 200, body: JSON_TERMINE } },
        { "/": PH, "/api/termine": { status: 401, body: JSON_FEHLER } },
    ]) {
        const r = await lauf({ dateien: LEER, antworten });
        assert.equal(r.code, OFFEN, r.log);
        assert.match(r.log, new RegExp(`fehler: OFFEN: https://${SLUG}\\.on\\.miragon\\.io zeigt ohne Passwort Inhalt, obwohl GESCHUETZT leer ist`));
        assert.match(r.log, /Online ist also ein Deploy mit Inhalt, etwa weil ein Build danach scheiterte oder jemand einen älteren veröffentlicht hat\./);
        assert.match(r.log, /Sofort bei Netlify das Passwort der Site setzen \(README, „Einrichten“, Schritt 6\)/);
        assert.match(r.log, /GESCHUETZT in netlify\.toml eintragen \(Schritt 8\) oder neu bauen \(Deploys → Trigger deploy → Deploy site\), damit der Platzhalter kommt\./);
        assert.match(r.log, /Nach einem Publish deploy zuerst unter Deploys prüfen, dass das Auto publishing an ist, sonst veröffentlicht Netlify den neuen Build nicht\./);
        assert.match(r.log, /Scheitert der Build, nennt sein Log unter Deploys den Grund\. Diese Prüfung baut nichts neu\.$/m);
        assert.match(r.log, /^fehler: http:\/\/127\.0\.0\.1:\d+\/(api\/termine)? antwortet ohne Passwort (aus der Function|mit 200, aber nicht mit dem Platzhalter)/m);
        assert.doesNotMatch(r.log, /NICHT EINDEUTIG|keinen Inhalt/);
    }
});

test("nachpruefen, GESCHUETZT leer: an answer cut off where content may follow fails as unclear, within the deadline", async () => {
    for (const antworten of [
        { "/": { status: 200, haengt: true }, "/api/termine": { status: 404 } },
        { "/": PH, "/api/termine": { status: 401, haengt: true } },
        { "/": PH, "/api/termine": { status: 502, body: JSON_FEHLER, abbruch: '{"fehler":' } },
    ]) {
        const beginn = Date.now();
        const r = await lauf({ dateien: LEER, antworten });
        assert.equal(r.code, UNKLAR, r.log);
        assert.ok(Date.now() - beginn < 5_000, "a stall ends with the deadline of each request");
        assert.match(r.log, /und bricht dann ab \((TimeoutError|UND_ERR_SOCKET)\): Ob (das der Platzhalter ist|das JSON der Function folgt), ist nicht zu entscheiden\./);
        unklarLeer(r.log);
    }
});

test("nachpruefen, GESCHUETZT leer: a 3xx to another origin fails as unclear and never names where it leads", async () => {
    for (const antworten of [
        { "/": { status: 301, location: `https://${GEHEIM}.example/` }, "/api/termine": { status: 301, location: `https://${GEHEIM}.example/api/termine` } },
        { "/": PH, "/api/termine": { status: 302, location: `https://${GEHEIM}.netlify.app/api/termine` } },
    ]) {
        const r = await lauf({ dateien: LEER, antworten });
        assert.equal(r.code, UNKLAR, r.log);
        assert.match(r.log, /^fehler: http:\/\/127\.0\.0\.1:\d+\/(api\/termine)? leitet ohne Passwort mit 30[12] auf eine andere Adresse weiter: Was dort zu sehen ist, ruft diese Prüfung nicht ab\.$/m);
        unklarLeer(r.log);
    }
});

/** The message of an unclear run while GESCHUETZT is empty, with all of its advice. */
function unklarLeer(log) {
    assert.match(log, new RegExp(`fehler: NICHT EINDEUTIG: GESCHUETZT ist leer, aber https://${SLUG}\\.on\\.miragon\\.io bricht ohne Passwort eine Antwort ab, hinter der Inhalt stehen könnte, oder leitet auf eine andere Adresse weiter, die diese Prüfung nicht abruft\\.`));
    assert.match(log, /Von Hand messen, was die Site ohne Passwort zeigt \(README, „Einrichten“, Schritt 8\)/);
    assert.match(log, new RegExp(`unter Domain management prüfen, dass ${SLUG}\\.on\\.miragon\\.io die Primary domain ist \\(Schritt 5\\), und unter Deploys nachsehen, welcher Deploy veröffentlicht ist\\.`));
    assert.match(log, /Auch eine Störung bei Netlify kann einen Abbruch auslösen: Dann ist der nächste Lauf wieder grün\.$/m);
    assert.doesNotMatch(log, /OFFEN:|keinen Inhalt/);
}

test("nachpruefen, GESCHUETZT leer: also blank, and in the example in kits/hub/example, which has no status yet", async () => {
    const blank = await lauf({ dateien: { "netlify.toml": TOML.replace('GESCHUETZT = ""', 'GESCHUETZT = "  "') }, antworten: { "/": { status: 200 }, "/api/termine": { status: 404 } } });
    assert.equal(blank.code, OFFEN, blank.log);
    for (const [antworten, code] of [
        [{ "/": PH, "/api/termine": { status: 404 } }, 0],
        [{ "/": { status: 200 }, "/api/termine": { status: 404 } }, OFFEN],
    ]) {
        const beispiel = await lauf({ cwd: EXAMPLE, antworten });
        assert.equal(beispiel.code, code, beispiel.log);
        assert.deepEqual(beispiel.anfragen, ["/", "/api/termine"]);
    }
});

test("nachpruefen: what it cannot read stops it with 1, before any request", async () => {
    for (const [dateien, grund] of [
        [{ "netlify.toml": null }, /netlify\.toml fehlt/],
        [{ "netlify.toml": TOML.replace('  GESCHUETZT = ""\n', "") }, /nicht genau eine Zeile/],
        [{ "netlify.toml": TOML.replace('  GESCHUETZT = ""\n', '  GESCHUETZT = "401"\n  GESCHUETZT = "401"\n') }, /nicht genau eine Zeile/],
        [{ "netlify.toml": TOML.replace('GESCHUETZT = ""', 'GESCHUETZT = "401" # gemessen') }, /nicht genau eine Zeile/],
        [{ "netlify.toml": TOML.replace('GESCHUETZT = ""', "GESCHUETZT = 401") }, /nicht genau eine Zeile/],
        [{ "netlify.toml": mitStatus(404) }, /darf nicht 404 sein/],
        [{ "netlify.toml": mitStatus(200) }, /muss ein 3xx oder 4xx sein/],
        [{ "netlify.toml": mitStatus("abc") }, /muss ein 3xx oder 4xx sein/],
        [{ "package.json": null }, /package\.json fehlt/],
        [{ "package.json": "kein json" }, /package\.json fehlt oder ist kein JSON/],
        [{ "package.json": JSON.stringify({ name: "kundenseite" }) }, /package\.json heißt "kundenseite"/],
        [{ "package.json": JSON.stringify({ name: "hub-Stadtwerke" }) }, /nicht hub-<slug>/],
        [{ "package.json": JSON.stringify({}) }, /nicht hub-<slug>/],
        // GESCHUETZT empty reads package.json too: every run but this one requests the site.
        [{ ...LEER, "package.json": null }, /package\.json fehlt/],
        [{ ...LEER, "package.json": JSON.stringify({ name: "kundenseite" }) }, /package\.json heißt "kundenseite"/],
    ]) {
        const r = await lauf({ dateien, antworten: { "/": { status: 200 }, "/api/termine": { status: 200 } } });
        assert.equal(r.code, 1, `${JSON.stringify(dateien)}: ${r.log}`);
        assert.deepEqual(r.anfragen, []);
        assert.match(r.log, /^fehler: Nicht geprüft: /);
        assert.match(r.log, grund);
    }
});

test("nachpruefen: in GitHub Actions only in the repo Miragon/hub-<slug> of package.json, else 1 before any request", async () => {
    for (const GITHUB_REPOSITORY of [`Miragon/hub-${SLUG}`, `miragon/HUB-${SLUG}`, "", undefined]) {
        const r = await lauf({ env: { GITHUB_REPOSITORY } });
        assert.equal(r.code, 0, `${GITHUB_REPOSITORY}: ${r.log}`);
        assert.deepEqual(r.anfragen, ["/", "/api/termine"]);
    }
    for (const GITHUB_REPOSITORY of ["Miragon/hub-anderer-kunde", `Miragon/hub-${SLUG}-archiv`, `Andere/hub-${SLUG}`, "Miragon/brand-toolbox", `hub-${SLUG}`]) {
        const r = await lauf({ env: { GITHUB_REPOSITORY }, antworten: { "/": { status: 200 }, "/api/termine": { status: 200 } } });
        assert.equal(r.code, 1, `${GITHUB_REPOSITORY}: ${r.log}`);
        assert.deepEqual(r.anfragen, []);
        assert.match(r.log, new RegExp(`^fehler: Nicht geprüft: package\\.json heißt hub-${SLUG}, das Repo aber "${GITHUB_REPOSITORY}"\\.`));
    }
    // With GESCHUETZT empty too: another repo never measures this site, nor the placeholder of another.
    for (const GITHUB_REPOSITORY of ["Miragon/hub-anderer-kunde", "Miragon/brand-toolbox"]) {
        const leer = await lauf({ env: { GITHUB_REPOSITORY }, dateien: LEER, antworten: { "/": { status: 200 }, "/api/termine": { status: 200, body: JSON_TERMINE } } });
        assert.equal(leer.code, 1, leer.log);
        assert.deepEqual(leer.anfragen, []);
        assert.match(leer.log, /^fehler: Nicht geprüft: package\.json heißt hub-stadtwerke-musterstadt, das Repo aber /);
    }
    const eigenes = await lauf({ env: { GITHUB_REPOSITORY: `Miragon/hub-${SLUG}` }, dateien: LEER, antworten: { "/": PH, "/api/termine": { status: 404 } } });
    assert.equal(eigenes.code, 0, eigenes.log);
    assert.deepEqual(eigenes.anfragen, ["/", "/api/termine"]);
});

test("nachpruefen: reads a checkout with CRLF and a status other than 401", async () => {
    const r = await lauf({
        dateien: { "netlify.toml": mitStatus(302).replaceAll("\n", "\r\n") },
        antworten: { "/": { status: 302, location: "/.netlify/login" }, "/api/termine": { status: 302, location: "/.netlify/login" } },
    });
    assert.equal(r.code, 0, r.log);
});

test("nachpruefen: the address is https://<slug>.on.miragon.io from package.json, as the build's", () => {
    assert.equal(adresseAus(repo()), `https://${SLUG}.on.miragon.io`);
    assert.equal(adresseAus(EXAMPLE), "https://stadtwerke-musterstadt.on.miragon.io");
    assert.throws(() => adresseAus(repo({ "package.json": JSON.stringify({ name: "hub-a.example.com/x" }) })), /nicht hub-<slug>/);
    assert.equal(adresseAus(repo(), { GITHUB_REPOSITORY: `Miragon/hub-${SLUG}` }), `https://${SLUG}.on.miragon.io`);
    assert.throws(() => adresseAus(repo(), { GITHUB_REPOSITORY: "Miragon/hub-anderer-kunde" }), /das Repo aber "Miragon\/hub-anderer-kunde"/);
});

test("nachpruefen: the command takes no arguments", () => {
    const bin = fileURLToPath(new URL("../bin/hub-template.mjs", import.meta.url));
    // In another repo, so a run that took the arguments after all would request nothing.
    const env = { ...process.env, ...FREMD };
    for (const args of [["--schnell"], ["stadtwerke-musterstadt"]]) {
        const r = spawnSync(process.execPath, [bin, "nachpruefen", ...args], { cwd: repo(LEER), env, encoding: "utf8", timeout: 30_000 });
        assert.equal(r.status, 1, r.stderr);
        assert.match(r.stderr, /Aufruf: hub-template nachpruefen/);
    }
    // In the example, as its CI runs it, but in another repo: it reads netlify.toml and package.json, then stops before any request.
    const r = spawnSync(process.execPath, [bin, "nachpruefen"], { cwd: EXAMPLE, env, encoding: "utf8", timeout: 30_000 });
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /^Nicht geprüft: package\.json heißt hub-stadtwerke-musterstadt, das Repo aber "Miragon\/hub-anderer-kunde"\./);
});

test("nachpruefen: the command takes GITHUB_REPOSITORY from its environment, as the CI sets it", () => {
    const bin = fileURLToPath(new URL("../bin/hub-template.mjs", import.meta.url));
    // Another repo stops it before any request, so this run never reaches the network.
    const r = spawnSync(process.execPath, [bin, "nachpruefen"], { cwd: repo(), env: { ...process.env, ...FREMD }, encoding: "utf8", timeout: 30_000 });
    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stderr, /^Nicht geprüft: package\.json heißt hub-stadtwerke-musterstadt, das Repo aber "Miragon\/hub-anderer-kunde"\./);
});
