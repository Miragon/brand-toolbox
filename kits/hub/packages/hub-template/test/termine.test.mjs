// The function of a customer page (auslieferung/termine.mjs) against a stand-in
// for the Miragon Hub on 127.0.0.1: what it hands on, what it sends, how it fails,
// and that no log line carries a secret.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";

import termine, { config } from "../auslieferung/termine.mjs";

const SCHLUESSEL = "ks_k7_c2VocmdlaGVpbV9uaWNodF9lY2h0";
const REFERENZ = `eyJ2IjoyLCJrdW5kZSI6InRlc3QifQ.${"a".repeat(43)}`;
const UID = "uid-4711-geheim";
const MAIL = "gast@stadtwerke-musterstadt.example";

/** Starts the stand-in; `antworte(req, res)` answers, every request is recorded. */
async function hub(antworte) {
    const anfragen = [];
    const server = createServer((req, res) => {
        anfragen.push({ method: req.method, url: req.url, headers: req.headers });
        antworte(req, res);
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    return { url: `http://127.0.0.1:${port}`, anfragen, close: () => new Promise((resolve) => server.close(resolve)) };
}

const json = (status, body) => (_req, res) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(typeof body === "string" ? body : JSON.stringify(body));
};

/** Calls the function with the given environment and records everything it logs. */
async function aufruf(env, request = new Request("https://stadtwerke-musterstadt.kunden.miragon.io/api/termine")) {
    const vorher = { ...process.env };
    const log = [];
    const original = {};
    for (const level of ["log", "info", "warn", "error", "debug"]) {
        original[level] = console[level];
        console[level] = (...args) => log.push(args.map(String).join(" "));
    }
    Object.assign(process.env, env);
    for (const [key, value] of Object.entries(env)) if (value === undefined) delete process.env[key];
    try {
        const res = await termine(request);
        return { res, body: await res.text(), log };
    } finally {
        Object.assign(console, original);
        for (const key of Object.keys(env)) {
            if (vorher[key] === undefined) delete process.env[key];
            else process.env[key] = vorher[key];
        }
    }
}

function ohneGeheimnisse(text, hubBody = "") {
    for (const geheim of [SCHLUESSEL, "c2VocmdlaGVpbV9uaWNodF9lY2h0", REFERENZ, UID, MAIL, hubBody].filter(Boolean)) {
        assert.ok(!text.includes(geheim), `must not contain ${geheim.slice(0, 12)}…: ${text}`);
    }
}

test("hands on at most 20 appointments with exactly beginn, ende and berater, and the reference", async () => {
    const viele = Array.from({ length: 25 }, (_, i) => ({
        beginn: `2026-12-${String(i + 7).padStart(2, "0")}T09:00:00+01:00`,
        ende: `2026-12-${String(i + 7).padStart(2, "0")}T09:30:00+01:00`,
        berater: "Dominik Horn",
        uid: UID,
        links: { umbuchen: `https://cal.miragon.io/reschedule/${UID}` },
        gaeste: [{ email: MAIL }],
        email: MAIL,
    }));
    const stelle = await hub(json(200, { termine: viele, referenz: REFERENZ, kunde: "intern", schluesselId: "x" }));
    try {
        const { res, body, log } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: stelle.url });
        assert.equal(res.status, 200);
        assert.equal(res.headers.get("cache-control"), "no-store");
        assert.match(res.headers.get("content-type"), /^application\/json/);
        const daten = JSON.parse(body);
        assert.deepEqual(Object.keys(daten), ["termine", "referenz"]);
        assert.equal(daten.referenz, REFERENZ);
        assert.equal(daten.termine.length, 20);
        for (const termin of daten.termine) assert.deepEqual(Object.keys(termin), ["beginn", "ende", "berater"]);
        assert.deepEqual(daten.termine[0], { beginn: viele[0].beginn, ende: viele[0].ende, berater: "Dominik Horn" });
        assert.ok(!body.includes(UID) && !body.includes(MAIL) && !body.includes("intern"));
        assert.deepEqual(log, []);

        // What reached the hub: the bearer, nothing from the visitor's request.
        assert.equal(stelle.anfragen.length, 1);
        const [anfrage] = stelle.anfragen;
        assert.equal(anfrage.method, "GET");
        assert.equal(anfrage.url, "/api/kundenseite/termine");
        assert.equal(anfrage.headers.authorization, `Bearer ${SCHLUESSEL}`);
        assert.equal(anfrage.headers.origin, undefined);
        assert.equal(anfrage.headers.cookie, undefined);
        assert.equal(anfrage.headers.referer, undefined);
    } finally {
        await stelle.close();
    }
});

test("reads nothing from the visitor's request: no cookie, origin or query reaches the hub", async () => {
    const stelle = await hub(json(200, { termine: [], referenz: REFERENZ }));
    try {
        const request = new Request("https://stadtwerke-musterstadt.kunden.miragon.io/api/termine?kunde=anderer", {
            headers: { cookie: "nf_jwt=passwort-cookie", origin: "https://evil.example", "x-forwarded-for": "203.0.113.9" },
        });
        const { res } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: stelle.url }, request);
        assert.equal(res.status, 200);
        const [anfrage] = stelle.anfragen;
        assert.equal(anfrage.url, "/api/kundenseite/termine");
        for (const header of ["cookie", "origin", "x-forwarded-for"]) assert.equal(anfrage.headers[header], undefined, header);
    } finally {
        await stelle.close();
    }
});

test("drops appointments with missing or odd fields and an invalid reference", async () => {
    const termine_ = [
        { beginn: "2026-12-08T10:00:00+01:00", ende: "2026-12-08T10:30:00+01:00", berater: "Dominik Horn" },
        { beginn: "morgen", ende: "2026-12-08T10:30:00+01:00", berater: "X" },
        { beginn: "2026-12-08T10:00:00+01:00", ende: "2026-12-08T10:30:00+01:00", berater: "" },
        { beginn: "2026-12-08T10:00:00+01:00", ende: "2026-12-08T10:30:00+01:00", berater: "B".repeat(201) },
        { beginn: 1765184400000, ende: "2026-12-08T10:30:00+01:00", berater: "X" },
        null,
        "termin",
    ];
    for (const referenz of [`${REFERENZ}"<script>`, "a".repeat(501), 42, null, undefined]) {
        const stelle = await hub(json(200, { termine: termine_, referenz }));
        try {
            const { res, body } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: stelle.url });
            assert.equal(res.status, 200);
            assert.deepEqual(JSON.parse(body), { termine: [termine_[0]], referenz: null });
        } finally {
            await stelle.close();
        }
    }
});

test("hub errors become 502 without the hub's body, and the log carries only the status", async () => {
    const hubBody = `Fehler: Schlüssel ${SCHLUESSEL} widerrufen, Referenz ${REFERENZ}, Gast ${MAIL}`;
    for (const [status, body] of [
        [401, hubBody],
        [500, hubBody],
        [200, `${hubBody} kein JSON`],
        [200, JSON.stringify({ fehler: hubBody })],
        [200, JSON.stringify({ termine: "nein", referenz: REFERENZ })],
        [200, JSON.stringify({ termine: [], gross: "x".repeat(100_001) })],
    ]) {
        const stelle = await hub(json(status, body));
        try {
            const { res, body: antwort, log } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: stelle.url });
            assert.equal(res.status, 502, `${status} ${body.slice(0, 40)}`);
            assert.equal(res.headers.get("cache-control"), "no-store");
            assert.deepEqual(JSON.parse(antwort), { fehler: "hub" });
            assert.equal(log.length, 1);
            ohneGeheimnisse(log.join("\n"), hubBody);
            if (status !== 200) assert.equal(log[0], `termine: hub answered ${status}`);
        } finally {
            await stelle.close();
        }
    }
});

test("never follows a redirect, so the bearer stays with the hub", async () => {
    const fremd = await hub(json(200, { termine: [], referenz: REFERENZ }));
    const stelle = await hub((_req, res) => {
        res.writeHead(302, { location: `${fremd.url}/sammeln` });
        res.end();
    });
    try {
        const { res, log } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: stelle.url });
        assert.equal(res.status, 502);
        assert.equal(fremd.anfragen.length, 0, "the other host saw nothing");
        ohneGeheimnisse(log.join("\n"));
    } finally {
        await stelle.close();
        await fremd.close();
    }
});

test("gives up after 8 seconds with 504, and an unreachable hub is 502", async (t) => {
    t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort(new DOMException("The operation timed out.", "TimeoutError")));
    const stelle = await hub(() => {});
    try {
        const { res, body, log } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: stelle.url });
        assert.equal(res.status, 504);
        assert.deepEqual(JSON.parse(body), { fehler: "hub" });
        assert.deepEqual(log, ["termine: hub timed out (TimeoutError)"]);
    } finally {
        await stelle.close();
    }
    t.mock.restoreAll();

    const frist = [];
    t.mock.method(AbortSignal, "timeout", (ms) => (frist.push(ms), AbortSignal.abort()));
    await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: "http://127.0.0.1:9" });
    assert.deepEqual(frist, [8_000]);
    t.mock.restoreAll();

    const geschlossen = await hub(() => {});
    await geschlossen.close();
    const { res, log } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: geschlossen.url });
    assert.equal(res.status, 502);
    assert.deepEqual(log, ["termine: hub failed (TypeError)"]);
});

test("without a valid key or with an insecure hub address it answers 503 and calls nobody", async () => {
    const stelle = await hub(json(200, { termine: [], referenz: REFERENZ }));
    try {
        for (const env of [
            { KUNDENSEITE_SCHLUESSEL: undefined, HUB_URL: stelle.url },
            { KUNDENSEITE_SCHLUESSEL: "", HUB_URL: stelle.url },
            { KUNDENSEITE_SCHLUESSEL: "geheim", HUB_URL: stelle.url },
            { KUNDENSEITE_SCHLUESSEL: `${SCHLUESSEL}\r\nx-evil: 1`, HUB_URL: stelle.url },
            { KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: "http://hub.example" },
            { KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: "https://user:pass@hub.example" },
            { KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: "kein url" },
        ]) {
            const { res, body, log } = await aufruf(env);
            assert.equal(res.status, 503, JSON.stringify(env));
            assert.deepEqual(JSON.parse(body), { fehler: "nicht-eingerichtet" });
            assert.deepEqual(log, ["termine: not configured"]);
        }
        assert.equal(stelle.anfragen.length, 0);
    } finally {
        await stelle.close();
    }
});

test("answers only GET and asks the production hub by default", async (t) => {
    for (const method of ["POST", "PUT", "DELETE"]) {
        const { res, body } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL }, new Request("https://x.test/api/termine", { method }));
        assert.equal(res.status, 405);
        assert.equal(res.headers.get("allow"), "GET");
        assert.deepEqual(JSON.parse(body), { fehler: "methode" });
    }
    const gerufen = [];
    t.mock.method(globalThis, "fetch", async (url) => (gerufen.push(String(url)), Response.json({ termine: [], referenz: null })));
    const { res } = await aufruf({ KUNDENSEITE_SCHLUESSEL: SCHLUESSEL, HUB_URL: undefined });
    assert.equal(res.status, 200);
    assert.deepEqual(gerufen, ["https://hub.miragon.io/api/kundenseite/termine"]);
});

test("Netlify config: its own path, Frankfurt, a rate limit", () => {
    assert.deepEqual(config, {
        path: "/api/termine",
        region: "fra",
        rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
    });
});
