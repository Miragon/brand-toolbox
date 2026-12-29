import { Antwort } from "./antwort.mjs";

const FRIST_MS = 20_000;
const HOECHSTENS_BYTES = 1_048_576;

/**
 * One GET of `pfad` under `adresse` without the password, without following a redirect
 * and without any cookie. Reads the whole body within the deadline.
 */
export class Abruf {
    #ziel;
    #fristMs;
    #hoechstensBytes;

    constructor(adresse, pfad, { fristMs = FRIST_MS, hoechstensBytes = HOECHSTENS_BYTES } = {}) {
        this.#ziel = new URL(pfad, adresse);
        this.#fristMs = fristMs;
        this.#hoechstensBytes = hoechstensBytes;
    }

    get url() {
        return this.#ziel.href;
    }

    /** @returns {Promise<Antwort>} */
    async antwort() {
        const signal = AbortSignal.timeout(this.#fristMs);
        let res;
        try {
            res = await fetch(this.#ziel, { redirect: "manual", signal, headers: { accept: "*/*" } });
        } catch (error) {
            return Antwort.keine(error);
        }
        const gesehen = { status: res.status, fremdesZiel: this.#fuehrtWoandersHin(res) };
        try {
            const text = await this.#textAus(res.body);
            if (text === null) return new Antwort({ ...gesehen, vollstaendig: false, fehler: "ZuLang" });
            return new Antwort({ ...gesehen, vollstaendig: true, text });
        } catch (error) {
            return Antwort.abgebrochen(gesehen, error);
        }
    }

    /** The whole body, or null when it is over the size limit. */
    async #textAus(body) {
        const teile = [];
        let laenge = 0;
        const reader = body?.getReader();
        while (reader) {
            const { done, value } = await reader.read();
            if (done) break;
            laenge += value.byteLength;
            if (laenge > this.#hoechstensBytes) {
                await reader.cancel().catch(() => {});
                return null;
            }
            teile.push(value);
        }
        return Buffer.concat(teile).toString("utf8");
    }

    /** A 3xx whose Location leads to another origin; one that cannot be read counts too. */
    #fuehrtWoandersHin(res) {
        const ort = res.headers.get("location");
        if (res.status < 300 || res.status > 399 || ort === null) return false;
        try {
            return new URL(ort, this.#ziel).origin !== this.#ziel.origin;
        } catch {
            return true;
        }
    }
}
