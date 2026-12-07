// Is production of a customer page behind Netlify's password? The rule of ADR 0022 in
// the Miragon Hub (decisions 10, 22, 27 and 29): request / and /api/termine without
// the password and judge both answers together.
//
// - offen (provably open): either path answers 2xx, or /api/termine answers with the
//   function's own JSON (an object with `fehler` or `termine`), whatever the status
//   and whatever the other path answers. Only this puts up the placeholder.
// - geschuetzt: both paths answer GESCHUETZT, each read in full.
// - unklar: anything else, also on one path only: no answer (DNS, certificate,
//   refused, timeout), an answer cut off after its status (the function's JSON may
//   be behind it), a 5xx, any other 3xx or 4xx (404, 410, 429 …). The build stops,
//   and Netlify keeps the deploy that is online.
//
// An open customer page always answers 2xx on /, because every deploy has an
// index.html (bauen.mjs checks it). A 404 proves nothing: a site without a deploy
// may answer it with or without the password, so GESCHUETZT is never 404.
//
// The answers are only judged here, never printed: a message names the address, the
// status and the class of an error, nothing of the body.

export const PFADE = ["/", "/api/termine"];
export const FRIST_MS = 20_000;
export const HOECHSTENS_BYTES = 1_048_576;

/**
 * GESCHUETZT from the environment: `null` while it is empty (the page shows only the
 * placeholder), else the status as a number. Throws a German message for anything
 * but a 3xx or 4xx other than 404.
 */
export function geschuetztAus(wert) {
    const text = typeof wert === "string" ? wert.trim() : "";
    if (text === "") return null;
    if (text === "404") {
        throw new Error("GESCHUETZT darf nicht 404 sein: So antwortet womöglich auch eine Site ohne Deploy und ohne Passwort (README, „Einrichten“).");
    }
    if (!/^[34][0-9]{2}$/.test(text)) {
        throw new Error(`GESCHUETZT (${JSON.stringify(text.slice(0, 20))}) muss ein 3xx oder 4xx sein, gemessen ohne Passwort (README, „Einrichten“).`);
    }
    return Number(text);
}

/**
 * GET `pfad` under `adresse` without the password, without following a redirect and
 * without any cookie. Reads the whole body within the deadline.
 * @returns {Promise<{status: number|null, vollstaendig: boolean, text?: string, fehler?: string}>}
 */
export async function abrufen(adresse, pfad, { fristMs = FRIST_MS, hoechstensBytes = HOECHSTENS_BYTES } = {}) {
    const signal = AbortSignal.timeout(fristMs);
    let res;
    try {
        res = await fetch(new URL(pfad, adresse), { redirect: "manual", signal, headers: { accept: "*/*" } });
    } catch (error) {
        return { status: null, vollstaendig: false, fehler: fehlerName(error) };
    }
    const teile = [];
    let laenge = 0;
    const reader = res.body?.getReader();
    try {
        while (reader) {
            const { done, value } = await reader.read();
            if (done) break;
            laenge += value.byteLength;
            if (laenge > hoechstensBytes) {
                await reader.cancel().catch(() => {});
                return { status: res.status, vollstaendig: false, fehler: "ZuLang" };
            }
            teile.push(value);
        }
    } catch (error) {
        return { status: res.status, vollstaendig: false, fehler: fehlerName(error) };
    }
    return { status: res.status, vollstaendig: true, text: Buffer.concat(teile).toString("utf8") };
}

/** The function's own JSON: an object with `fehler` or `termine`, as termine.mjs writes it. */
export function ausDerFunction(text) {
    try {
        const daten = JSON.parse(text);
        return typeof daten === "object" && daten !== null && !Array.isArray(daten) && ("fehler" in daten || "termine" in daten);
    } catch {
        return false;
    }
}

/** One path: "offen", "geschuetzt" or "unklar", with a message that quotes nothing of the body. */
export function einordnen(url, pfad, antwort, geschuetzt) {
    const { status, vollstaendig, text, fehler } = antwort;
    if (pfad === "/api/termine" && vollstaendig && ausDerFunction(text)) {
        return { schutz: "offen", meldung: `${url} antwortet ohne Passwort aus der Function (HTTP ${status}).` };
    }
    if (status !== null && status >= 200 && status <= 299) {
        return { schutz: "offen", meldung: `${url} antwortet ohne Passwort mit ${status} statt ${geschuetzt}.` };
    }
    if (status === geschuetzt && vollstaendig) {
        return { schutz: "geschuetzt", meldung: `${url} antwortet ohne Passwort mit ${status}.` };
    }
    const grund = [status === null ? "keine Antwort" : `HTTP ${status}`, fehler].filter(Boolean).join(", ");
    return { schutz: "unklar", meldung: `${url} antwortet nicht eindeutig geschützt (${grund}).` };
}

/**
 * Both paths under `adresse`, judged together: offen wins, then unklar.
 * @returns {Promise<{schutz: "offen"|"geschuetzt"|"unklar", meldungen: {schutz: string, meldung: string}[]}>}
 */
export async function schutzPruefen(adresse, geschuetzt, optionen) {
    const meldungen = [];
    for (const pfad of PFADE) {
        const url = new URL(pfad, adresse).href;
        meldungen.push(einordnen(url, pfad, await abrufen(adresse, pfad, optionen), geschuetzt));
    }
    const arten = meldungen.map((m) => m.schutz);
    const schutz = arten.includes("offen") ? "offen" : arten.includes("unklar") ? "unklar" : "geschuetzt";
    return { schutz, meldungen };
}

/** Only the code or class of an error, never its message. */
function fehlerName(error) {
    for (const kandidat of [error?.cause?.code, error?.code, error?.name]) {
        if (typeof kandidat === "string" && /^[A-Za-z0-9_]{1,40}$/.test(kandidat)) return kandidat;
    }
    return "Error";
}
