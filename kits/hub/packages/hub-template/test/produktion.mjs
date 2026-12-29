// A stand-in for production of a customer page on 127.0.0.1, for the build's password
// check (bauen.test.mjs) and the daily check after publishing (nachpruefen.test.mjs):
// both judge the same answers with the same measurement (auslieferung/schutz.mjs).
import assert from "node:assert/strict";
import { createServer } from "node:http";

export const FRIST = { fristMs: 400 };
// Every body of the stand-in carries this, right at its start too, so a message that
// quotes even the first bytes of an answer fails; it may never reach a log line. The
// function's JSON is known by its keys only (`Antwort.istAusDerFunction`), so it may lead.
export const GEHEIM = "termin-geheim";
export const JSON_FEHLER = `{"${GEHEIM}":0,"fehler":"hub"}`;
export const JSON_TERMINE = `{"${GEHEIM}":0,"termine":[{"beginn":"${GEHEIM}"}],"referenz":null}`;
export const HTML = `<!--${GEHEIM}--><!doctype html><title>${GEHEIM}</title>`;
export const GESCHUETZT_401 = { status: 401, body: `<!--${GEHEIM}--><p>Passwort ${GEHEIM}</p>` };

/** Answers one request as `art` says: a status and body, a stall, a cut-off body, a reset, a 1xx. */
export function antworte(art, req, res) {
    if (art.reset) return req.socket.destroy();
    if (art.vorDemKopf) return; // no answer at all until the deadline
    if (art.status === 101) return req.socket.end("HTTP/1.1 101 Switching Protocols\r\n\r\n");
    const body = art.body ?? HTML;
    // `location` as a function gets the host the request went to, for a redirect within the same origin.
    const location = typeof art.location === "function" ? art.location(req.headers.host) : art.location;
    const headers = { "content-type": art.type ?? (body.startsWith("{") ? "application/json" : "text/html"), ...(location ? { location } : {}) };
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
export async function produktion(antworten) {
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
export async function freierPort() {
    const server = createServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    await new Promise((resolve) => server.close(resolve));
    return port;
}

export function ohneAntwort(text) {
    assert.ok(!text.includes(GEHEIM), `a message quotes an answer: ${text}`);
    // Nor the first bytes of any body, before GEHEIM: the stand-in's JSON and HTML, and the placeholder,
    // which carries no GEHEIM (its sentence is checked in nachpruefen.test.mjs).
    assert.doesNotMatch(text, /\{"|\["|<!--|<!doctype/i, `a message quotes the start of an answer or the placeholder: ${text}`);
}

// The scenarios of the delivery's simulation (69 runs against stubbed curl), as far as they
// concern the check before a deploy. [name, GESCHUETZT, how / answers, how /api/termine answers, verdict]
export const SZENARIEN = [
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
    ["offen: /api/termine 405 mit JSON der Function", 401, GESCHUETZT_401, { status: 405, body: `{"${GEHEIM}":0,"fehler":"methode"}` }, "offen"],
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
    ["unklar: /api/termine 503 mit fremdem JSON", 401, GESCHUETZT_401, { status: 503, body: `{"${GEHEIM}":0,"message":"x"}` }, "unklar"],
    ["unklar: /api/termine 503 mit JSON-Liste", 401, GESCHUETZT_401, { status: 503, body: `["${GEHEIM}","fehler"]` }, "unklar"],
    ["unklar: /api/termine 502 mit HTML, / geschützt", 401, GESCHUETZT_401, { status: 502 }, "unklar"],
    ["unklar: Zeitüberschreitung vor dem Kopf", 401, { vorDemKopf: true }, { vorDemKopf: true }, "unklar"],
    ["unklar: Verbindung zurückgesetzt", 401, { reset: true }, { reset: true }, "unklar"],
    ["unklar: beide GESCHUETZT, dann Zeitüberschreitung", 401, { status: 401, haengt: true }, { status: 401, haengt: true }, "unklar"],
    ["unklar: nur /api/termine GESCHUETZT, dann Zeitüberschreitung", 401, GESCHUETZT_401, { status: 401, haengt: true }, "unklar"],
    ["unklar: /api/termine GESCHUETZT, Abbruch mitten im JSON", 401, GESCHUETZT_401, { status: 401, body: JSON_FEHLER, abbruch: '{"fehler":' }, "unklar"],
    ["unklar: / GESCHUETZT, Verbindung abgebrochen", 401, { status: 401, abbruch: "<p>Pass" }, GESCHUETZT_401, "unklar"],
    ["unklar: / 404 mit Inhalt, /api/termine 502 mit HTML", 401, { status: 404, body: `<!--${GEHEIM}--><h1>${GEHEIM}</h1>` }, { status: 502 }, "unklar"],
    ["unklar: / GESCHUETZT, zu lang", 401, { status: 401, groesse: 1_048_577 }, GESCHUETZT_401, "unklar"],
];
