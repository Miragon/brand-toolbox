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
// While GESCHUETZT is empty the build publishes only the placeholder, open on purpose
// (PLATZHALTER in bauen.mjs). The daily check (nachpruefen.mjs, decision 37) then
// requests the same two paths the same way and asks only whether more than the
// placeholder is to be seen (platzhalterEinordnen):
// - offen: / answers 2xx with a body, read in full, that does not contain the
//   placeholder (as text, so a snippet Netlify inserts before or after it changes
//   nothing; one inserted inside it fails the check, on the safe side), or with a body
//   over the size limit, which the placeholder never is; or /api/termine answers with
//   the function's own JSON, read in full, whatever the status.
// - unklar: a 2xx of / cut off for another reason (deadline, network), or any answer of
//   /api/termine cut off, the size limit included (on the safe side: the function's JSON
//   stays far below it): content may be behind it. Or a 3xx on either path whose Location
//   leads to another origin, such as the new main domain once <slug>.on.miragon.io is
//   only an alias, or <site>.netlify.app: what is shown there is not requested here.
// - ohneInhalt: anything else: the placeholder, a 3xx within the same origin or a 4xx
//   (the password), 404, 5xx, no answer (a new site without its domain, but also a
//   domain removed later: content then only under netlify.app is not seen).
//
// The answers are only judged here, never printed: a message names the address, the
// status and the class of an error, nothing of the body and not where a 3xx leads.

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
 * without any cookie. Reads the whole body within the deadline. `fremdesZiel` says only
 * whether a 3xx leads to another origin, never where.
 * @returns {Promise<{status: number|null, vollstaendig: boolean, fremdesZiel: boolean, text?: string, fehler?: string}>}
 */
export async function abrufen(adresse, pfad, { fristMs = FRIST_MS, hoechstensBytes = HOECHSTENS_BYTES } = {}) {
    const signal = AbortSignal.timeout(fristMs);
    const ziel = new URL(pfad, adresse);
    let res;
    try {
        res = await fetch(ziel, { redirect: "manual", signal, headers: { accept: "*/*" } });
    } catch (error) {
        return { status: null, vollstaendig: false, fremdesZiel: false, fehler: fehlerName(error) };
    }
    const fremdesZiel = fuehrtWoandersHin(res, ziel);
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
                return { status: res.status, vollstaendig: false, fremdesZiel, fehler: "ZuLang" };
            }
            teile.push(value);
        }
    } catch (error) {
        return { status: res.status, vollstaendig: false, fremdesZiel, fehler: fehlerName(error) };
    }
    return { status: res.status, vollstaendig: true, fremdesZiel, text: Buffer.concat(teile).toString("utf8") };
}

/** A 3xx whose Location leads to another origin than `ziel`; one that cannot be read counts too. */
function fuehrtWoandersHin(res, ziel) {
    const ort = res.headers.get("location");
    if (res.status < 300 || res.status > 399 || ort === null) return false;
    try {
        return new URL(ort, ziel).origin !== ziel.origin;
    } catch {
        return true;
    }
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
 * One path while GESCHUETZT is empty: "offen", "unklar" or "ohneInhalt", with a message
 * that quotes nothing of the body. `platzhalter` is what the build publishes then.
 */
export function platzhalterEinordnen(url, pfad, antwort, platzhalter) {
    const { status, vollstaendig, text, fehler, fremdesZiel } = antwort;
    if (pfad === "/api/termine") {
        if (vollstaendig && ausDerFunction(text)) {
            return { schutz: "offen", meldung: `${url} antwortet ohne Passwort aus der Function (HTTP ${status}).` };
        }
        if (status !== null && !vollstaendig) {
            return { schutz: "unklar", meldung: `${url} antwortet ohne Passwort mit ${status} und bricht dann ab (${fehler}): Ob das JSON der Function folgt, ist nicht zu entscheiden.` };
        }
    } else if (status !== null && status >= 200 && status <= 299) {
        if (vollstaendig && text.includes(platzhalter.trim())) {
            return { schutz: "ohneInhalt", meldung: `${url} zeigt ohne Passwort den Platzhalter (HTTP ${status}).` };
        }
        if (vollstaendig || fehler === "ZuLang") {
            return { schutz: "offen", meldung: `${url} antwortet ohne Passwort mit ${status}, aber nicht mit dem Platzhalter${vollstaendig ? "" : " (länger als die Grenze der Prüfung)"}.` };
        }
        return { schutz: "unklar", meldung: `${url} antwortet ohne Passwort mit ${status} und bricht dann ab (${fehler}): Ob das der Platzhalter ist, ist nicht zu entscheiden.` };
    }
    if (fremdesZiel) {
        return { schutz: "unklar", meldung: `${url} leitet ohne Passwort mit ${status} auf eine andere Adresse weiter: Was dort zu sehen ist, ruft diese Prüfung nicht ab.` };
    }
    const gesehen = status === null ? `antwortet nicht (${fehler})` : `antwortet ohne Passwort mit ${status}`;
    return { schutz: "ohneInhalt", meldung: `${url} ${gesehen}.` };
}

/** Both paths under `adresse`, each judged by `regel`: offen wins, then unklar, else `sonst`. */
async function beidePfade(adresse, regel, sonst, optionen) {
    const meldungen = [];
    for (const pfad of PFADE) {
        const url = new URL(pfad, adresse).href;
        meldungen.push(regel(url, pfad, await abrufen(adresse, pfad, optionen)));
    }
    const arten = meldungen.map((m) => m.schutz);
    const schutz = arten.includes("offen") ? "offen" : arten.includes("unklar") ? "unklar" : sonst;
    return { schutz, meldungen };
}

/**
 * Both paths under `adresse`, judged together against GESCHUETZT.
 * @returns {Promise<{schutz: "offen"|"geschuetzt"|"unklar", meldungen: {schutz: string, meldung: string}[]}>}
 */
export function schutzPruefen(adresse, geschuetzt, optionen) {
    return beidePfade(adresse, (url, pfad, antwort) => einordnen(url, pfad, antwort, geschuetzt), "geschuetzt", optionen);
}

/**
 * Both paths under `adresse` while GESCHUETZT is empty, judged together: is more than
 * `platzhalter` to be seen without the password?
 * @returns {Promise<{schutz: "offen"|"ohneInhalt"|"unklar", meldungen: {schutz: string, meldung: string}[]}>}
 */
export function platzhalterPruefen(adresse, platzhalter, optionen) {
    return beidePfade(adresse, (url, pfad, antwort) => platzhalterEinordnen(url, pfad, antwort, platzhalter), "ohneInhalt", optionen);
}

/** Only the code or class of an error, never its message. */
function fehlerName(error) {
    for (const kandidat of [error?.cause?.code, error?.code, error?.name]) {
        if (typeof kandidat === "string" && /^[A-Za-z0-9_]{1,40}$/.test(kandidat)) return kandidat;
    }
    return "Error";
}
