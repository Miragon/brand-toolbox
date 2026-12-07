// The appointments of a customer page: GET /api/termine.
//
// The only function of a customer page (profile "kunde"). The build of every customer
// page (`hub-template bauen`, bauen.mjs) copies this file into the site's functions
// folder, from the @miragon/hub-template its repo pins, and only when production is
// clearly behind the password: an open site never has it. A fix reaches a site with
// its next build after the pin is raised.
//
// It asks the Miragon Hub server-side, GET <HUB_URL>/api/kundenseite/termine with
// the site's key as bearer, and hands on exactly
//
//   { termine: [{ beginn, ende, berater }], referenz }
//
// at most 20 appointments and nothing else of the hub's answer: no UID, no links,
// no guests. The page passes `referenz` to Cal as metadata[hubRef]; with it the hub
// assigns a booking to this customer.
//
// It never reads more of the request than its method, never forwards a header
// (cookie, origin), never follows a redirect (the bearer would go along) and never
// logs the key, the reference or the hub's answer: a log line is a fixed text with
// a status or an error name.
//
// KUNDENSEITE_SCHLUESSEL  site variable: scope Functions only, never Builds (the build
//                         runs the repo's dependencies), "Contains secret values", a
//                         value for Production only
// HUB_URL                 only for tests and test sites (hub-dev); default below

const HUB_URL = "https://hub.miragon.io";
const PFAD = "/api/kundenseite/termine";
const FRIST_MS = 8_000;
const HOECHSTENS = 20;
const ANTWORT_MAX = 100_000;
const BERATER_MAX = 200;
const SCHLUESSEL = /^ks_[A-Za-z0-9-]+_[A-Za-z0-9_-]+$/;
const REFERENZ = /^[A-Za-z0-9._-]{1,500}$/;

export default async function termine(request) {
    if (request.method !== "GET") return antwort(405, { fehler: "methode" }, { allow: "GET" });
    const ziel = hubAdresse(process.env.HUB_URL);
    const schluessel = process.env.KUNDENSEITE_SCHLUESSEL ?? "";
    if (!ziel || !SCHLUESSEL.test(schluessel)) {
        console.error("termine: not configured");
        return antwort(503, { fehler: "nicht-eingerichtet" });
    }

    let daten;
    try {
        const res = await fetch(ziel, {
            headers: { authorization: `Bearer ${schluessel}`, accept: "application/json" },
            redirect: "error",
            signal: AbortSignal.timeout(FRIST_MS),
        });
        if (!res.ok) {
            await res.body?.cancel();
            console.error(`termine: hub answered ${res.status}`);
            return antwort(502, { fehler: "hub" });
        }
        const text = await res.text();
        daten = text.length <= ANTWORT_MAX ? JSON.parse(text) : null;
    } catch (error) {
        const frist = error?.name === "TimeoutError" || error?.name === "AbortError";
        console.error(`termine: hub ${frist ? "timed out" : "failed"} (${fehlerName(error)})`);
        return antwort(frist ? 504 : 502, { fehler: "hub" });
    }

    if (!Array.isArray(daten?.termine)) {
        console.error("termine: hub answer has no list");
        return antwort(502, { fehler: "hub" });
    }
    return antwort(200, {
        termine: daten.termine.flatMap(nurFelder).slice(0, HOECHSTENS),
        referenz: typeof daten.referenz === "string" && REFERENZ.test(daten.referenz) ? daten.referenz : null,
    });
}

// Netlify reads this statically. With its own path the function answers only
// there, not under /.netlify/functions/termine. Frankfurt overrides the site's
// region; the rate limit counts per IP and domain.
export const config = {
    path: "/api/termine",
    region: "fra",
    rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

/** The hub endpoint: https only, plain http only on the loopback (tests). */
function hubAdresse(basis) {
    let url;
    try {
        url = new URL(PFAD, basis || HUB_URL);
    } catch {
        return null;
    }
    const lokal = url.protocol === "http:" && url.hostname === "127.0.0.1";
    if ((url.protocol !== "https:" && !lokal) || url.username || url.password) return null;
    return url;
}

/** A new object with the three fields, or nothing when one is missing or odd. */
function nurFelder(termin) {
    if (typeof termin !== "object" || termin === null) return [];
    const { beginn, ende, berater } = termin;
    if (!zeitpunkt(beginn) || !zeitpunkt(ende)) return [];
    if (typeof berater !== "string" || !berater.trim() || berater.length > BERATER_MAX) return [];
    return [{ beginn, ende, berater }];
}

function zeitpunkt(wert) {
    return typeof wert === "string" && wert.length <= 40 && !Number.isNaN(Date.parse(wert));
}

/** Only the class of an error, never its message: that may quote the request. */
function fehlerName(error) {
    return typeof error?.name === "string" && /^[A-Za-z]{1,40}$/.test(error.name) ? error.name : "Error";
}

function antwort(status, body, headers = {}) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
    });
}
