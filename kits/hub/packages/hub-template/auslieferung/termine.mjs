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
const KOPFZEILEN = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

/** One request of the page for the customer's appointments. */
class Terminabruf {
    #ziel;
    #schluessel;

    constructor({ HUB_URL: basis, KUNDENSEITE_SCHLUESSEL: schluessel = "" }) {
        this.#ziel = this.#hubAdresse(basis);
        this.#schluessel = schluessel;
    }

    async antwort() {
        if (!this.#ziel || !SCHLUESSEL.test(this.#schluessel)) {
            console.error("termine: not configured");
            return this.#json(503, { fehler: "nicht-eingerichtet" });
        }
        let res;
        let daten;
        try {
            res = await this.#hubFragen();
            daten = res.ok ? await this.#gelesen(res) : await res.body?.cancel();
        } catch (error) {
            return this.#gescheitert(error);
        }
        if (!res.ok) {
            console.error(`termine: hub answered ${res.status}`);
            return this.#json(502, { fehler: "hub" });
        }
        if (!Array.isArray(daten?.termine)) {
            console.error("termine: hub answer has no list");
            return this.#json(502, { fehler: "hub" });
        }
        return this.#json(200, this.#nurFelder(daten));
    }

    /** The hub endpoint: https only, plain http only on the loopback (tests). */
    #hubAdresse(basis) {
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

    #hubFragen() {
        return fetch(this.#ziel, {
            headers: { authorization: `Bearer ${this.#schluessel}`, accept: "application/json" },
            redirect: "error",
            signal: AbortSignal.timeout(FRIST_MS),
        });
    }

    async #gelesen(res) {
        const text = await res.text();
        return text.length <= ANTWORT_MAX ? JSON.parse(text) : null;
    }

    #gescheitert(error) {
        const frist = error?.name === "TimeoutError" || error?.name === "AbortError";
        console.error(`termine: hub ${frist ? "timed out" : "failed"} (${this.#fehlerName(error)})`);
        return this.#json(frist ? 504 : 502, { fehler: "hub" });
    }

    /** Only the class of an error, never its message: that may quote the request. */
    #fehlerName(error) {
        return typeof error?.name === "string" && /^[A-Za-z]{1,40}$/.test(error.name) ? error.name : "Error";
    }

    #nurFelder({ termine, referenz }) {
        return {
            termine: termine.flatMap((termin) => this.#termin(termin)).slice(0, HOECHSTENS),
            referenz: typeof referenz === "string" && REFERENZ.test(referenz) ? referenz : null,
        };
    }

    /** A new object with the three fields, or nothing when one is missing or odd. */
    #termin(termin) {
        if (typeof termin !== "object" || termin === null) return [];
        const { beginn, ende, berater } = termin;
        if (!this.#istZeitpunkt(beginn) || !this.#istZeitpunkt(ende)) return [];
        if (typeof berater !== "string" || !berater.trim() || berater.length > BERATER_MAX) return [];
        return [{ beginn, ende, berater }];
    }

    #istZeitpunkt(wert) {
        return typeof wert === "string" && wert.length <= 40 && !Number.isNaN(Date.parse(wert));
    }

    #json(status, body) {
        return new Response(JSON.stringify(body), { status, headers: KOPFZEILEN });
    }
}

export default async function termine(request) {
    if (request.method === "GET") return new Terminabruf(process.env).antwort();
    return new Response(JSON.stringify({ fehler: "methode" }), { status: 405, headers: { ...KOPFZEILEN, allow: "GET" } });
}

// Netlify reads this statically. With its own path the function answers only
// there, not under /.netlify/functions/termine. Frankfurt overrides the site's
// region; the rate limit counts per IP and domain.
export const config = {
    path: "/api/termine",
    region: "fra",
    rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
