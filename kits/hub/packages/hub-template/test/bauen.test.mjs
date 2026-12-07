// The Netlify build of a customer page (auslieferung/bauen.mjs) and its password check
// (auslieferung/schutz.mjs) against a stand-in for production on 127.0.0.1: every
// answer the rule of ADR 0022 (decisions 10 and 22) knows, what the build publishes for
// each, where it stops before any request, and that no log line quotes an answer.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { AUSGABE, AUSGABE_FUNCTIONS, AUSGABE_SITE, DIST, FREMDE_AUSGABEN, PLATZHALTER, bauen } from "../auslieferung/bauen.mjs";
import { abrufen, geschuetztAus, schutzPruefen } from "../auslieferung/schutz.mjs";

const AUSLIEFERUNG = fileURLToPath(new URL("../auslieferung/", import.meta.url));
const TEMPLATE = fileURLToPath(new URL("../templates/kundenseite/", import.meta.url));
const FRIST = { fristMs: 400 };
// Every body of the stand-in carries this; it may never reach a log line.
const GEHEIM = "termin-geheim";
const JSON_FEHLER = `{"fehler":"hub","x":"${GEHEIM}"}`;
const JSON_TERMINE = `{"termine":[{"beginn":"${GEHEIM}"}],"referenz":null}`;
const HTML = `<!doctype html><title>${GEHEIM}</title>`;
const GESCHUETZT_401 = { status: 401, body: `<p>Passwort ${GEHEIM}</p>` };

/** Answers one request as `art` says: a status and body, a stall, a cut-off body, a reset, a 1xx. */
function antworte(art, req, res) {
    if (art.reset) return req.socket.destroy();
    if (art.vorDemKopf) return; // no answer at all until the deadline
    if (art.status === 101) return req.socket.end("HTTP/1.1 101 Switching Protocols\r\n\r\n");
    const body = art.body ?? HTML;
    const headers = { "content-type": art.type ?? (body.startsWith("{") ? "application/json" : "text/html"), ...(art.location ? { location: art.location } : {}) };
    if (art.haengt) {
        res.writeHead(art.status, headers);
        res.write(body.slice(0, 5)); // the status and a few bytes, then nothing
        return;
    }
    if (art.abbruch) {
        res.writeHead(art.status, { ...headers, "content-length": String(Buffer.byteLength(body) + 100) });
        res.write(art.abbruch);
        setTimeout(() => req.socket.destroy(), 20);
        return;
    }
    res.writeHead(art.status, headers);
    res.end(art.groesse ? "x".repeat(art.groesse) : body);
}

/** Production as a stand-in: `antworten["/"]` and `antworten["/api/termine"]`, every request recorded. */
async function produktion(antworten) {
    const anfragen = [];
    const server = createServer((req, res) => {
        anfragen.push({ url: req.url, headers: req.headers });
        antworte(antworten[req.url] ?? { status: 404 }, req, res);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    return {
        adresse: `http://127.0.0.1:${port}`,
        port,
        anfragen,
        close: () =>
            new Promise((resolve) => {
                server.closeAllConnections();
                server.close(resolve);
            }),
    };
}

/** A port nothing listens on. */
async function freierPort() {
    const server = createServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    await new Promise((resolve) => server.close(resolve));
    return port;
}

function ohneAntwort(text) {
    assert.ok(!text.includes(GEHEIM), `a message quotes an answer: ${text}`);
}

// The scenarios of the delivery's simulation (69 runs against stubbed curl), as far as they
// concern the check before a deploy. [name, GESCHUETZT, how / answers, how /api/termine answers, verdict]
const SZENARIEN = [
    // Protected
    ["geschützt", 401, GESCHUETZT_401, GESCHUETZT_401, "geschuetzt"],
    ["GESCHUETZT 302 erlaubt", 302, { status: 302, location: "/.netlify/login" }, { status: 302, location: "/.netlify/login" }, "geschuetzt"],
    // Provably open: a 2xx or the function's JSON, whatever the other path answers
    ["offen: / 200", 401, { status: 200 }, GESCHUETZT_401, "offen"],
    ["offen: / 204", 401, { status: 204, body: "" }, GESCHUETZT_401, "offen"],
    ["offen: / 200, dann Zeitüberschreitung", 401, { status: 200, haengt: true }, GESCHUETZT_401, "offen"],
    ["offen: /api/termine 200 mit Terminen", 401, GESCHUETZT_401, { status: 200, body: JSON_TERMINE }, "offen"],
    ["offen: /api/termine 503 mit JSON der Function", 401, GESCHUETZT_401, { status: 503, body: JSON_FEHLER }, "offen"],
    ["offen: /api/termine 502 mit JSON der Function", 401, GESCHUETZT_401, { status: 502, body: JSON_FEHLER }, "offen"],
    ["offen: /api/termine 504 mit JSON der Function", 401, GESCHUETZT_401, { status: 504, body: JSON_FEHLER }, "offen"],
    ["offen: /api/termine 405 mit JSON der Function", 401, GESCHUETZT_401, { status: 405, body: '{"fehler":"methode"}' }, "offen"],
    ["offen: /api/termine JSON der Function mit 401 = GESCHUETZT", 401, GESCHUETZT_401, { status: 401, body: JSON_FEHLER }, "offen"],
    ["offen gewinnt: / 503, /api/termine 200", 401, { status: 503 }, { status: 200 }, "offen"],
    ["offen gewinnt: / 200, /api/termine ohne Antwort", 401, { status: 200 }, { reset: true }, "offen"],
    ["offen gewinnt: / 429, /api/termine 503 mit JSON", 401, { status: 429 }, { status: 503, body: JSON_FEHLER }, "offen"],
    ["offen gewinnt: / 404, /api/termine 200", 401, { status: 404 }, { status: 200 }, "offen"],
    ["offen gewinnt: / 301, /api/termine 502 mit JSON", 401, { status: 301, location: "/x" }, { status: 502, body: JSON_FEHLER }, "offen"],
    ["offen gewinnt: / 401, /api/termine 200", 401, GESCHUETZT_401, { status: 200 }, "offen"],
    ["offen: / 200, zu lang", 401, { status: 200, groesse: 1_048_577 }, GESCHUETZT_401, "offen"],
    // Not clearly protected: the build stops, Netlify keeps the deploy online
    ["unklar: / 401, /api/termine 404", 401, GESCHUETZT_401, { status: 404 }, "unklar"],
    ["unklar: / 404, /api/termine 401", 401, { status: 404 }, GESCHUETZT_401, "unklar"],
    ["unklar: / 401, /api/termine 302", 401, GESCHUETZT_401, { status: 302, location: "/" }, "unklar"],
    ["unklar: / 401, /api/termine 403", 401, GESCHUETZT_401, { status: 403 }, "unklar"],
    ["unklar: / 401, /api/termine 429", 401, GESCHUETZT_401, { status: 429 }, "unklar"],
    ["unklar: GESCHUETZT 302, / 302, /api/termine 401", 302, { status: 302, location: "/x" }, GESCHUETZT_401, "unklar"],
    ["unklar: beide 404 (Site ohne Deploy)", 401, { status: 404 }, { status: 404 }, "unklar"],
    ["unklar: / 301", 401, { status: 301, location: "/" }, GESCHUETZT_401, "unklar"],
    ["unklar: beide 302 auf eine offene Seite, nicht gefolgt", 401, { status: 302, location: "/offen" }, { status: 302, location: "/offen" }, "unklar"],
    ["unklar: / 405", 401, { status: 405 }, GESCHUETZT_401, "unklar"],
    ["unklar: / 410", 401, { status: 410 }, GESCHUETZT_401, "unklar"],
    ["unklar: / 403", 401, { status: 403 }, GESCHUETZT_401, "unklar"],
    ["unklar: / 408", 401, { status: 408 }, GESCHUETZT_401, "unklar"],
    ["unklar: / 101", 401, { status: 101 }, GESCHUETZT_401, "unklar"],
    ["unklar: / 503", 401, { status: 503 }, GESCHUETZT_401, "unklar"],
    ["unklar: / 503 mit JSON (nur /api/termine zählt)", 401, { status: 503, body: JSON_FEHLER }, GESCHUETZT_401, "unklar"],
    ["unklar: /api/termine 503 mit HTML", 401, GESCHUETZT_401, { status: 503 }, "unklar"],
    ["unklar: /api/termine 503 mit fremdem JSON", 401, GESCHUETZT_401, { status: 503, body: `{"message":"${GEHEIM}"}` }, "unklar"],
    ["unklar: /api/termine 503 mit JSON-Liste", 401, GESCHUETZT_401, { status: 503, body: `["fehler","${GEHEIM}"]` }, "unklar"],
    ["unklar: /api/termine 502 mit HTML, / geschützt", 401, GESCHUETZT_401, { status: 502 }, "unklar"],
    ["unklar: Zeitüberschreitung vor dem Kopf", 401, { vorDemKopf: true }, { vorDemKopf: true }, "unklar"],
    ["unklar: Verbindung zurückgesetzt", 401, { reset: true }, { reset: true }, "unklar"],
    ["unklar: beide GESCHUETZT, dann Zeitüberschreitung", 401, { status: 401, haengt: true }, { status: 401, haengt: true }, "unklar"],
    ["unklar: nur /api/termine GESCHUETZT, dann Zeitüberschreitung", 401, GESCHUETZT_401, { status: 401, haengt: true }, "unklar"],
    ["unklar: /api/termine GESCHUETZT, Abbruch mitten im JSON", 401, GESCHUETZT_401, { status: 401, body: JSON_FEHLER, abbruch: '{"fehler":' }, "unklar"],
    ["unklar: / GESCHUETZT, Verbindung abgebrochen", 401, { status: 401, abbruch: "<p>Pass" }, GESCHUETZT_401, "unklar"],
    ["unklar: / 404 mit Inhalt, /api/termine 502 mit HTML", 401, { status: 404, body: `<h1>${GEHEIM}</h1>` }, { status: 502 }, "unklar"],
    ["unklar: / GESCHUETZT, zu lang", 401, { status: 401, groesse: 1_048_577 }, GESCHUETZT_401, "unklar"],
];

for (const [name, geschuetzt, wurzel, api, erwartet] of SZENARIEN) {
    test(`Prüfung: ${name}`, async () => {
        const prod = await produktion({ "/": wurzel, "/api/termine": api });
        try {
            const { schutz, meldungen } = await schutzPruefen(prod.adresse, geschuetzt, FRIST);
            assert.equal(schutz, erwartet);
            assert.equal(meldungen.length, 2, "both paths are judged, also when the first one is open");
            for (const { meldung } of meldungen) ohneAntwort(meldung);
            assert.deepEqual(
                prod.anfragen.map((a) => a.url),
                ["/", "/api/termine"],
                "only the two paths, no redirect followed",
            );
            for (const { headers } of prod.anfragen) {
                assert.equal(headers.cookie, undefined);
                assert.equal(headers.authorization, undefined);
            }
        } finally {
            await prod.close();
        }
    });
}

test("Prüfung: no answer at all (unknown host, refused, TLS against plain HTTP) is unclear", async () => {
    const prod = await produktion({ "/": GESCHUETZT_401, "/api/termine": GESCHUETZT_401 });
    try {
        for (const adresse of ["http://gibt-es-nicht.invalid", `http://127.0.0.1:${await freierPort()}`, `https://127.0.0.1:${prod.port}`]) {
            const { schutz, meldungen } = await schutzPruefen(adresse, 401, { fristMs: 5_000 });
            assert.equal(schutz, "unklar", adresse);
            for (const { meldung } of meldungen) assert.match(meldung, /\(keine Antwort, [A-Za-z0-9_]+\)\.$/, meldung);
        }
    } finally {
        await prod.close();
    }
});

test("Prüfung: a request reads the whole body and says when it could not", async () => {
    const prod = await produktion({ "/": { status: 401, body: "ganz" }, "/api/termine": { status: 401, abbruch: '{"fehler":' } });
    try {
        assert.deepEqual(await abrufen(prod.adresse, "/", FRIST), { status: 401, vollstaendig: true, text: "ganz" });
        const abgebrochen = await abrufen(prod.adresse, "/api/termine", FRIST);
        assert.equal(abgebrochen.status, 401);
        assert.equal(abgebrochen.vollstaendig, false);
        assert.equal(abgebrochen.text, undefined, "a cut-off body is never judged");
    } finally {
        await prod.close();
    }
});

test("GESCHUETZT: empty means placeholder, only a 3xx or 4xx other than 404 counts", () => {
    for (const leer of [undefined, "", "  "]) assert.equal(geschuetztAus(leer), null);
    assert.equal(geschuetztAus("401"), 401);
    assert.equal(geschuetztAus("302"), 302);
    assert.equal(geschuetztAus(" 403 "), 403);
    assert.throws(() => geschuetztAus("404"), /nicht 404/);
    for (const falsch of ["200", "204", "503", "101", "abc", "4011", "40", "401;", "4O1"]) assert.throws(() => geschuetztAus(falsch), /3xx oder 4xx/, falsch);
});

// The build, in a temporary repo with a fake `npm run build`.

const SLUG = "stadtwerke-musterstadt";
const NETLIFY = { CONTEXT: "production", URL: `https://${SLUG}.on.miragon.io`, GESCHUETZT: "401" };
const TOML = readFileSync(join(TEMPLATE, "netlify.toml"), "utf8");

const git = (cwd, ...args) => assert.equal(spawnSync("git", args, { cwd, stdio: "ignore" }).status, 0, `git ${args.join(" ")}`);

/** A clone of a customer page, as Netlify and the CI have it: a git work tree (`klon: false` leaves git out). */
function repo(dateien = {}, { klon = true } = {}) {
    const dir = mkdtempSync(join(tmpdir(), "kundenseite-bauen-"));
    const alle = {
        "package.json": JSON.stringify({ name: `hub-${SLUG}`, private: true }),
        "netlify.toml": TOML,
        "docs/index.md": "# Willkommen\n",
        ...dateien,
    };
    for (const [rel, inhalt] of Object.entries(alle)) {
        if (inhalt === null) continue;
        mkdirSync(join(dir, rel, ".."), { recursive: true });
        if (rel.endsWith("/")) mkdirSync(join(dir, rel), { recursive: true });
        else writeFileSync(join(dir, rel), inhalt);
    }
    if (klon) git(dir, "init", "-q");
    return dir;
}

/** A stand-in for `npm run build`: writes the page into DIST (or not), counts its calls. */
function seite({ status = 0, dateien = { "index.html": "<p>Inhalt</p>", "ergebnisse/index.html": "<p>Ergebnisse</p>" } } = {}) {
    const aufrufe = [];
    const seiteBauen = ({ cwd, env }) => {
        aufrufe.push({ cwd, env });
        for (const [rel, inhalt] of Object.entries(dateien)) {
            mkdirSync(join(cwd, DIST, rel, ".."), { recursive: true });
            writeFileSync(join(cwd, DIST, rel), inhalt);
        }
        return status;
    };
    return { seiteBauen, aufrufe };
}

async function lauf({ antworten = { "/": GESCHUETZT_401, "/api/termine": GESCHUETZT_401 }, env = {}, dateien, seitenOptionen, probe = false, vorher, klon } = {}) {
    const cwd = repo(dateien, { klon });
    vorher?.(cwd);
    const prod = await produktion(antworten);
    const { seiteBauen, aufrufe } = seite(seitenOptionen);
    const log = [];
    try {
        const code = await bauen({
            cwd,
            env: { ...NETLIFY, ...env },
            probe,
            adresse: prod.adresse,
            seiteBauen,
            abruf: FRIST,
            log: { info: (s) => log.push(`info: ${s}`), fehler: (s) => log.push(`fehler: ${s}`) },
        });
        for (const zeile of log) ohneAntwort(zeile);
        const datei = (rel) => (existsSync(join(cwd, rel)) ? readFileSync(join(cwd, rel), "utf8") : null);
        return { code, cwd, log: log.join("\n"), anfragen: prod.anfragen.map((a) => a.url), gebaut: aufrufe.length, datei };
    } finally {
        await prod.close();
    }
}

const paket = (rel) => readFileSync(join(AUSLIEFERUNG, rel), "utf8");

function istPlatzhalter(r) {
    assert.equal(r.datei(`${AUSGABE_SITE}/index.html`), PLATZHALTER);
    assert.equal(r.datei(`${AUSGABE_SITE}/_headers`), paket("_headers"));
    assert.ok(!existsSync(join(r.cwd, AUSGABE_FUNCTIONS)), "the placeholder never has a function");
    assert.equal(r.gebaut, 0, "the page is not built for the placeholder");
}

test("bauen: protected, the page goes out with the function and the headers from the package", async () => {
    const r = await lauf();
    assert.equal(r.code, 0, r.log);
    assert.deepEqual(r.anfragen, ["/", "/api/termine"]);
    assert.equal(r.gebaut, 1);
    assert.equal(r.datei(`${AUSGABE_SITE}/index.html`), "<p>Inhalt</p>");
    assert.equal(r.datei(`${AUSGABE_SITE}/ergebnisse/index.html`), "<p>Ergebnisse</p>");
    assert.equal(r.datei(`${AUSGABE_SITE}/_headers`), paket("_headers"));
    assert.equal(r.datei(`${AUSGABE_FUNCTIONS}/termine.mjs`), paket("termine.mjs"));
    assert.match(r.log, /ist geschützt/);
});

test("bauen: without GESCHUETZT only the placeholder, without a request (C-1)", async () => {
    for (const GESCHUETZT of ["", "  ", undefined]) {
        const r = await lauf({ env: { GESCHUETZT }, antworten: { "/": { status: 200 }, "/api/termine": { status: 200, body: JSON_TERMINE } } });
        assert.equal(r.code, 0, r.log);
        istPlatzhalter(r);
        assert.deepEqual(r.anfragen, []);
        assert.match(r.log, /GESCHUETZT ist leer/);
    }
    // The placeholder has nothing of the repo: the first build of a new site has no
    // domain yet, and a results repo or a wrong package name changes nothing about it.
    for (const [env, dateien] of [
        [{ URL: undefined }, undefined],
        [{ URL: `https://${SLUG}.netlify.app` }, undefined],
        [{ URL: "https://andere.on.miragon.io" }, undefined],
        [{}, { "rohmaterial/notiz.md": "x", "hub.yml": "" }],
        [{}, { "package.json": JSON.stringify({ name: "kundenseite" }) }],
    ]) {
        const r = await lauf({ env: { ...env, GESCHUETZT: "" }, dateien });
        assert.equal(r.code, 0, r.log);
        istPlatzhalter(r);
        assert.deepEqual(r.anfragen, []);
    }
});

test("bauen: provably open, the placeholder replaces the page, without a function", async () => {
    for (const antworten of [
        { "/": { status: 200 }, "/api/termine": { status: 404 } },
        { "/": GESCHUETZT_401, "/api/termine": { status: 401, body: JSON_FEHLER } },
    ]) {
        const r = await lauf({ antworten });
        assert.equal(r.code, 0, r.log);
        istPlatzhalter(r);
        assert.match(r.log, /ohne Passwort erreichbar/);
    }
});

test("bauen: unclear, nothing is built and Netlify keeps the deploy online", async () => {
    for (const antworten of [
        { "/": GESCHUETZT_401, "/api/termine": { status: 404 } },
        { "/": { status: 404 }, "/api/termine": { status: 404 } },
        { "/": { status: 401, haengt: true }, "/api/termine": GESCHUETZT_401 },
    ]) {
        const r = await lauf({
            antworten,
            // A function left over from an earlier build never goes out.
            vorher: (cwd) => {
                mkdirSync(join(cwd, AUSGABE_FUNCTIONS), { recursive: true });
                writeFileSync(join(cwd, AUSGABE_FUNCTIONS, "alt.mjs"), "export default () => new Response('alt')");
            },
        });
        assert.equal(r.code, 1, r.log);
        assert.equal(r.gebaut, 0);
        assert.ok(!existsSync(join(r.cwd, AUSGABE)), "no output, so Netlify deploys nothing");
        assert.match(r.log, /Netlify behält den bisherigen Deploy/);
    }
});

test("bauen: stops before any request outside production (C-3)", async () => {
    for (const CONTEXT of ["deploy-preview", "branch-deploy", "dev", "", undefined]) {
        const r = await lauf({ env: { CONTEXT } });
        assert.equal(r.code, 1, String(CONTEXT));
        assert.deepEqual(r.anfragen, []);
        assert.equal(r.gebaut, 0);
        assert.ok(!existsSync(join(r.cwd, AUSGABE)));
    }
});

test("bauen: stops when the main domain is not https://<slug>.on.miragon.io (C-4)", async () => {
    for (const URL of [
        undefined,
        "",
        `https://${SLUG}.netlify.app`,
        `https://andere.on.miragon.io`,
        `https://${SLUG}.kunden.miragon.io`,
        `http://${SLUG}.on.miragon.io`,
        `https://${SLUG}.on.miragon.io/pfad`,
        `https://${SLUG}.on.miragon.io:8443`,
        `https://ich@${SLUG}.on.miragon.io`,
        `https://${SLUG}.on.miragon.io.example.com`,
    ]) {
        const r = await lauf({ env: { URL } });
        assert.equal(r.code, 1, String(URL));
        assert.deepEqual(r.anfragen, [], "never a request to a site that is not this one");
        assert.ok(!existsSync(join(r.cwd, AUSGABE)));
        assert.match(r.log, /Hauptdomain/);
    }
    const r = await lauf({ env: { URL: `https://${SLUG}.on.miragon.io/` } });
    assert.equal(r.code, 0, r.log);
});

test("bauen: a results repo before its conversion never gets content, an open one gets the placeholder (C-4)", async () => {
    for (const dateien of [{ "rohmaterial/": "" }, { "hub.yml": "kunde: x\n" }, { "rohmaterial/notiz.md": "x", "hub.yml": "" }]) {
        // Protected: checked after the requests, so it stops before the page is built.
        const geschuetzt = await lauf({ dateien });
        assert.equal(geschuetzt.code, 1, geschuetzt.log);
        assert.deepEqual(geschuetzt.anfragen, ["/", "/api/termine"]);
        assert.equal(geschuetzt.gebaut, 0);
        assert.ok(!existsSync(join(geschuetzt.cwd, AUSGABE)));
        assert.match(geschuetzt.log, /Ergebnis-Repo umbauen/);
        // Provably open: the placeholder still replaces what is online.
        const offen = await lauf({ dateien, antworten: { "/": { status: 200 }, "/api/termine": { status: 404 } } });
        assert.equal(offen.code, 0, offen.log);
        istPlatzhalter(offen);
    }
});

// netlify.toml as Netlify reads it: every way to add a redirect, a plugin, a header or another command.
const FREMDE_TOML = [
    ["[[redirects]]", `${TOML}\n[[redirects]]\n  from = "/*"\n  to = "/index.html"\n  status = 401\n  force = true\n`],
    ['[["redirects"]]', `${TOML}\n[["redirects"]]\n  from = "/*"\n  to = "/index.html"\n  status = 401\n  force = true\n`],
    ['"redirects" = [ … ]', `"redirects" = [{ from = "/*", to = "/index.html", status = 401, force = true }]\n${TOML}`],
    ['[[ "plugins" ]]', `${TOML}\n[[ "plugins" ]]\n  package = "x"\n`],
    ["[[context.production.plugins]]", `${TOML}\n[[context.production.plugins]]\n  package = "x"\n`],
    ["[[edge_functions]]", `${TOML}\n[[edge_functions]]\n  path = "/*"\n  function = "x"\n`],
    ["[[headers]]", `${TOML}\n[[headers]]\n  for = "/*"\n  [headers.values]\n    X-Robots-Tag = "all"\n`],
    ["[context.production] with its own command", `${TOML}\n[context.production]\n  command = "npm run build"\n  publish = "docs/.vitepress/dist"\n`],
    ["[functions] elsewhere", TOML.replace('directory = ".kundenseite/functions"', 'directory = "netlify/functions"')],
    ["a deploy preview that builds", TOML.replace("Deploy Previews (README, Einrichten).' >&2; exit 1", "Deploy Previews (README, Einrichten).' >&2; exit 0")],
    ["a comment changed", TOML.replace("# Kundenseite, verwaltet", "# Unsere Kundenseite, verwaltet")],
    ["GESCHUETZT twice", TOML.replace('  GESCHUETZT = ""\n', '  GESCHUETZT = ""\n  GESCHUETZT = "401"\n'), /nicht genau eine Zeile/],
    ["GESCHUETZT with a comment", TOML.replace('GESCHUETZT = ""', 'GESCHUETZT = "401" # gemessen'), /nicht genau eine Zeile/],
    ["GESCHUETZT as a multi-line string", TOML.replace('GESCHUETZT = ""', 'GESCHUETZT = """401"""'), /nicht genau eine Zeile/],
    ["GESCHUETZT elsewhere", TOML.replace('  GESCHUETZT = ""\n', "").replace("[context.deploy-preview]", '[context.deploy-preview]\n  GESCHUETZT = ""'), /erste Abweichung in Zeile 20\b/],
    ["no netlify.toml", null, /netlify\.toml fehlt/],
];

test("bauen: stops unless netlify.toml is the package's, GESCHUETZT aside (F11)", async () => {
    for (const [was, toml, grund = /netlify\.toml ist nicht die aus @miragon\/hub-template [0-9.]+, erste Abweichung in Zeile \d+\./] of FREMDE_TOML) {
        assert.notEqual(toml, TOML, was);
        // Netlify would publish them with the placeholder too, and the CI is the only check of a netlify.toml that no longer runs bauen.
        for (const optionen of [{ env: { GESCHUETZT: "401" } }, { env: { GESCHUETZT: "" } }, { probe: true }]) {
            const r = await lauf({ ...optionen, dateien: { "netlify.toml": toml } });
            assert.equal(r.code, 1, `${was} ${JSON.stringify(optionen)}`);
            assert.deepEqual(r.anfragen, []);
            assert.equal(r.gebaut, 0);
            assert.ok(!existsSync(join(r.cwd, AUSGABE)));
            assert.match(r.log, grund, was);
        }
    }
    const r = await lauf({ dateien: { "netlify.toml": `${TOML.replace('# Netlify baut nur', '# Netlify baut nicht')}` } });
    assert.match(r.log, /erste Abweichung in Zeile 4\b/);
    // The value of GESCHUETZT is the site's own, and a checkout with CRLF reads the same.
    for (const toml of [TOML.replace('GESCHUETZT = ""', 'GESCHUETZT = "401"'), TOML.replace('GESCHUETZT = ""', 'GESCHUETZT = "302"').replaceAll("\n", "\r\n")]) {
        const gut = await lauf({ dateien: { "netlify.toml": toml } });
        assert.equal(gut.code, 0, gut.log);
    }
});

test("bauen: stops on functions of the repo's own and on anything versioned under .netlify/", async () => {
    const config = '{"redirects":[{"from":"/*","to":"/index.html","status":401,"force":true}]}';
    for (const [dateien, vorher, grund] of [
        [{ "netlify/edge-functions/tor.js": "export default () => {}" }, undefined, /netlify\//],
        [{ "netlify/functions/x.mjs": "" }, undefined, /netlify\//],
        [{ ".netlify/deploy/v1/config.json": config }, (cwd) => git(cwd, "add", "-f", ".netlify"), /versioniert \.netlify\/deploy\/v1\/config\.json/],
        [{ ".netlify/v3/config.json": config }, (cwd) => git(cwd, "add", "-f", ".netlify"), /versioniert \.netlify\/v3\/config\.json/],
    ]) {
        for (const optionen of [{ env: { GESCHUETZT: "401" } }, { env: { GESCHUETZT: "" } }, { probe: true }]) {
            const r = await lauf({ ...optionen, dateien, vorher });
            assert.equal(r.code, 1, `${JSON.stringify(Object.keys(dateien))} ${JSON.stringify(optionen)}`);
            assert.deepEqual(r.anfragen, []);
            assert.ok(!existsSync(join(r.cwd, AUSGABE)));
            assert.match(r.log, grund);
        }
    }
    // It runs only in a clone, where git can tell what the repo versions.
    for (const probe of [false, true]) {
        const r = await lauf({ probe, klon: false });
        assert.equal(r.code, 1);
        assert.match(r.log, /git ls-files/);
    }
});

test("bauen: stops when package.json does not name the repo hub-<slug>", async () => {
    for (const pkg of [null, "kein json", JSON.stringify({ name: "kundenseite" }), JSON.stringify({ name: "hub-" }), JSON.stringify({ name: "hub-Stadtwerke" }), JSON.stringify({})]) {
        for (const probe of [false, true]) {
            const r = await lauf({ dateien: { "package.json": pkg }, probe });
            assert.equal(r.code, 1, String(pkg));
            assert.deepEqual(r.anfragen, []);
            assert.match(r.log, /package\.json/);
        }
    }
});

test("bauen: stops when the build can see KUNDENSEITE_SCHLUESSEL, never prints it, and has it revoked", async () => {
    const schluessel = "ks_k7_c2VocmdlaGVpbV9uaWNodF9lY2h0";
    for (const probe of [false, true]) {
        const r = await lauf({ env: { KUNDENSEITE_SCHLUESSEL: schluessel }, probe });
        assert.equal(r.code, 1);
        assert.equal(r.gebaut, 0);
        assert.deepEqual(r.anfragen, []);
        assert.ok(!r.log.includes(schluessel) && !r.log.includes("c2VocmdlaGVpbV9uaWNodF9lY2h0"));
        // npm ci ran with it before the build command: it is exposed, a new scope alone is not enough.
        assert.match(r.log, /offengelegt: im Hub widerrufen, einen neuen ausstellen/);
        assert.match(r.log, /Scope nur Functions/);
    }
});

test("bauen: GESCHUETZT must be a 3xx or 4xx other than 404, checked before any request", async () => {
    for (const GESCHUETZT of ["404", "200", "503", "abc"]) {
        const r = await lauf({ env: { GESCHUETZT }, antworten: { "/": { status: 404 }, "/api/termine": { status: 404 } } });
        assert.equal(r.code, 1, GESCHUETZT);
        assert.deepEqual(r.anfragen, []);
        assert.ok(!existsSync(join(r.cwd, AUSGABE)));
        assert.match(r.log, /GESCHUETZT (darf nicht 404|\(.*\) muss ein 3xx oder 4xx)/, GESCHUETZT);
    }
});

test("bauen: a page without index.html, with _redirects or a failed build never goes out (D-5)", async () => {
    for (const [seitenOptionen, grund] of [
        [{ dateien: { "ergebnisse/index.html": "<p>x</p>" } }, /index\.html/],
        [{ dateien: { "index.html": "<p>x</p>", _redirects: "/* /index.html 401!\n" } }, /_redirects/],
        [{ status: 1 }, /npm run build/],
    ]) {
        const r = await lauf({ seitenOptionen });
        assert.equal(r.code, 1, r.log);
        assert.ok(!existsSync(join(r.cwd, AUSGABE)), "nothing to deploy");
        assert.match(r.log, grund);
    }
});

// What @netlify/build 37 reads after the build command, from functions-internal and
// edge-functions, the Frameworks API (v1, v2) and its first version, the Deploy
// Configuration API (deploy): written down here, not taken from FREMDE_AUSGABEN, so a
// shorter list in bauen.mjs fails.
const NETLIFY_LIEST = [
    ".netlify/functions-internal/x.mjs",
    ".netlify/edge-functions/x.js",
    ".netlify/v1/functions/x.mjs",
    ".netlify/v1/edge-functions/x.js",
    ".netlify/v1/config.json",
    ".netlify/v2/server/x.mjs",
    ".netlify/deploy/v1/config.json",
];

test("bauen: functions and configuration an install or build script left under .netlify/ are removed", async () => {
    const legen = (cwd) => {
        for (const rel of NETLIFY_LIEST) {
            mkdirSync(join(cwd, rel, ".."), { recursive: true });
            writeFileSync(join(cwd, rel), rel.endsWith(".json") ? '{"redirects":[{"from":"/*","to":"/index.html","status":401,"force":true}]}' : "export default () => new Response('fremd')");
        }
    };
    // Protected, without GESCHUETZT, provably open: every build that hands Netlify something.
    for (const optionen of [{}, { env: { GESCHUETZT: "" } }, { antworten: { "/": { status: 200 }, "/api/termine": { status: 404 } } }]) {
        const r = await lauf({ ...optionen, vorher: legen });
        assert.equal(r.code, 0, r.log);
        for (const rel of NETLIFY_LIEST) assert.ok(!existsSync(join(r.cwd, rel)), rel);
        for (const rel of FREMDE_AUSGABEN) assert.match(r.log, new RegExp(`${rel.replaceAll(".", "\\.")} entfernt`));
    }
});

// What Excalidraw and draw.io put into an export when the scene or the diagram goes with it.
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const pngMit = (schluessel, text) => Buffer.concat([PNG, Buffer.from(`\0\0\0\0tEXt${schluessel}\0${text}`, "latin1")]);
const MIT_MODELL = {
    "skizze.svg": '<svg xmlns="http://www.w3.org/2000/svg"><!-- svg-source:excalidraw --><!-- payload-type:application/vnd.excalidraw+json --><!-- payload-start -->eyJ0eXBlIjoiZXhjYWxpZHJhdyJ9<!-- payload-end --></svg>',
    "tafel.png": pngMit("application/vnd.excalidraw+json", '{"version":"1","encoding":"bstring","compressed":true,"encoded":"x"}'),
    "ablauf.svg": '<svg xmlns="http://www.w3.org/2000/svg" content="&lt;mxfile host=&quot;app.diagrams.net&quot;&gt;&lt;diagram&gt;x&lt;/diagram&gt;&lt;/mxfile&gt;"></svg>',
    "ablauf.png": pngMit("mxfile", "%3Cmxfile%3E%3Cdiagram%3Ex%3C%2Fdiagram%3E%3C%2Fmxfile%3E"),
    "alt.svg": '<svg xmlns="http://www.w3.org/2000/svg"><metadata><mxGraphModel><root/></mxGraphModel></metadata></svg>',
};

test("bauen: a model file or an image that carries its model under docs/ never goes out (F4, F5)", async () => {
    const faelle = [
        ...["prozess.bpmn", "Prozess.BPMN", "regeln.dmn", "karte.wmap", "plan.ttm.json", "kontext.cml", "skizze.excalidraw", "skizze.drawio"].map((name) => ({ [`docs/public/ergebnisse/${name}`]: "x" })),
        { "docs/ergebnisse/regeln.dmn": "x" },
        // Named like an export with its model, whatever it holds.
        { "docs/public/ergebnisse/skizze.excalidraw.svg": "<svg/>" },
        { "docs/public/ergebnisse/skizze.drawio.png": "x" },
        ...Object.entries(MIT_MODELL).map(([name, inhalt]) => ({ [`docs/public/ergebnisse/${name}`]: inhalt })),
    ];
    for (const dateien of faelle) {
        const [pfad] = Object.keys(dateien);
        // Protected: checked after the requests, before the page is built.
        const geschuetzt = await lauf({ dateien });
        assert.equal(geschuetzt.code, 1, pfad);
        assert.deepEqual(geschuetzt.anfragen, ["/", "/api/termine"]);
        assert.equal(geschuetzt.gebaut, 0);
        assert.ok(!existsSync(join(geschuetzt.cwd, AUSGABE)));
        assert.ok(geschuetzt.log.includes(pfad), `${pfad}: ${geschuetzt.log}`);
        assert.match(geschuetzt.log, /ihr Modell mitführen/);
        // The CI finds it too, also when it is not committed yet.
        const probe = await lauf({ dateien, probe: true });
        assert.equal(probe.code, 1, pfad);
        assert.equal(probe.gebaut, 0);
        // The placeholder has nothing of the repo.
        const platzhalter = await lauf({ dateien, env: { GESCHUETZT: "" } });
        assert.equal(platzhalter.code, 0, platzhalter.log);
        istPlatzhalter(platzhalter);
    }
    // A picture without its model, and what a local build or preview left in dist/ and cache/.
    const gut = await lauf({
        probe: true,
        dateien: {
            "docs/public/ergebnisse/bild.svg": '<svg xmlns="http://www.w3.org/2000/svg"><text>Rechnungseingang</text></svg>',
            "docs/public/ergebnisse/foto.png": pngMit("Software", "bpmn-js"),
            "docs/.vitepress/dist/alt.bpmn": "x",
            "docs/.vitepress/cache/deps/x.js": "mxGraphModel",
        },
    });
    assert.equal(gut.code, 0, gut.log);
});

test("bauen: a page that links a file of its own the build does not have never goes out (F10)", async () => {
    for (const [seite, html] of [
        ["index.html", '<a href="/ergebnisse/folien.pdf">Folien</a>'],
        ["index.html", '<img src="/ergebnisse/bild.svg" alt="Bild">'],
        ["index.html", '<a href="/ergebnisse/f%C3%BCr-alle.pdf?v=2#seite-3">PDF</a>'],
        ["ergebnisse/workshop.html", '<a href="./workshop-folien.pdf">Folien</a>'],
        ["ergebnisse/workshop.html", '<a href="../ergebnisse/workshop-board.pdf">Board</a>'],
        ["index.html", '<a href="/ergebnisse/%E0%A4%A.pdf">kaputt</a>'],
    ]) {
        const seitenOptionen = { dateien: { "index.html": "<p>Inhalt</p>", [seite]: html } };
        for (const optionen of [{}, { probe: true }]) {
            const r = await lauf({ ...optionen, seitenOptionen });
            assert.equal(r.code, 1, `${seite}: ${html}`);
            assert.match(r.log, /verlinkt Dateien, die er nicht hat/);
            assert.ok(!existsSync(join(r.cwd, AUSGABE)));
        }
    }
    // Files it has, pages, other sites, anchors and data are fine.
    const r = await lauf({
        seitenOptionen: {
            dateien: {
                "index.html": [
                    '<a href="/ergebnisse/folien.pdf">', '<a href="/ergebnisse/f%C3%BCr-alle.pdf">', '<img src="/ergebnisse/bild.svg">',
                    '<a href="/termine">', '<a href="/ergebnisse/">', '<a href="./ergebnisse/workshop">', '<a href="ergebnisse/workshop.html">',
                    '<a href="https://miro.com/app/board/uXjVBeispiel=/">', '<a href="mailto:a@example.com">', '<a href="#oben">',
                    '<link href="//fonts.example.com/x.css">', '<img src="data:image/png;base64,iVBORw0KGgo=">', '<a href="">',
                ].join(""),
                "ergebnisse/workshop.html": '<a href="./folien.pdf">',
                "ergebnisse/folien.pdf": "%PDF-1.4",
                "ergebnisse/für-alle.pdf": "%PDF-1.4",
                "ergebnisse/bild.svg": "<svg/>",
            },
        },
    });
    assert.equal(r.code, 0, r.log);
});

test("bauen --probe: checks the repo and builds, without Netlify, a request or output", async () => {
    const r = await lauf({ probe: true, env: { CONTEXT: undefined, URL: undefined, GESCHUETZT: undefined } });
    assert.equal(r.code, 0, r.log);
    assert.equal(r.gebaut, 1);
    assert.deepEqual(r.anfragen, []);
    assert.ok(!existsSync(join(r.cwd, AUSGABE)));
    for (const [optionen, grund] of [
        [{ dateien: { "hub.yml": "" } }, /Ergebnis-Repo/],
        [{ dateien: { "netlify/edge-functions/x.js": "" } }, /netlify\//],
        [{ seitenOptionen: { dateien: { "termine.html": "" } } }, /index\.html/],
        [{ seitenOptionen: { status: 2 } }, /npm run build/],
    ]) {
        const falsch = await lauf({ probe: true, ...optionen });
        assert.equal(falsch.code, 1);
        assert.match(falsch.log, grund);
    }
});
