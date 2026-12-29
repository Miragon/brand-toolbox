// `hub-template nachpruefen`: the daily check of a customer page after publishing, run
// by the CI of its repo on a schedule and on manual dispatch, without a secret (ADR 0022
// in the Miragon Hub). The build checks the password only before it publishes; a site
// that loses its password between two builds is noticed here within about a day.
//
// It reads GESCHUETZT from netlify.toml, as Netlify hands it to the build, and the slug
// from package.json. In GitHub Actions the repo must be Miragon/hub-<slug> (`Kundenrepo.namenPruefen`,
// as in the probe), so it never measures another site. What it cannot read (netlify.toml,
// GESCHUETZT, package.json) or another repo: exit 1, before any request. Every other run
// requests / and /api/termine of https://<slug>.on.miragon.io without the password, with
// the build's own requests (schutz.mjs).
//
// GESCHUETZT set: the build's own measurement (Passwortregel), no second rule.
// - geschuetzt: exit 0.
// - offen: exit 2. The site answers without the password: whatever it shows is open,
//   the content of the last protected build included, until a person sets the password
//   and a new build replaces the deploy. This rebuilds nothing.
// - unklar: exit 3, with a message of its own.
//
// GESCHUETZT empty: the build publishes only the placeholder, open on purpose until a
// person sets the password. Yet content may still be online: a build that fails after
// GESCHUETZT was emptied keeps the deploy before it, and a person may publish an older
// deploy at Netlify. So it asks whether more than the placeholder is to be seen
// (Platzhalterregel, next to the build's rule in schutz.mjs, with the same requests and
// the same test for the function's JSON):
// - offen: exit 2, content on / or the function's JSON on /api/termine.
// - unklar: exit 3, only when an answer that may be content is cut off, or a 3xx leads
//   to another origin (the domain is only an alias, say), which it does not request.
// - Anything else (the placeholder, the password's 3xx within the same origin or 4xx,
//   404, 5xx, no answer, as on a new site without its domain): exit 0, with one line of
//   what it saw. It sees only https://<slug>.on.miragon.io: no answer there is green,
//   also when the domain was removed and content is open under <site>.netlify.app.
// Like the build, it never prints an answer.

import { Abbruch } from "./bau/abbruch.mjs";
import { PLATZHALTER } from "./bau/ausgabe.mjs";
import { Kundenrepo } from "./bau/kundenrepo.mjs";
import { Protokoll } from "./bau/protokoll.mjs";
import { Passwortregel, Platzhalterregel } from "./schutz.mjs";

/** Exit codes besides 0 (protected, or no content while GESCHUETZT is empty) and 1 (cannot check). */
export const OFFEN = 2;
export const UNKLAR = 3;

/** One check of a published customer page. */
export class Nachpruefung {
    #repo;
    #env;
    #produktion;
    #abruf;
    #log;

    /**
     * @param {object} optionen
     * @param {string} [optionen.cwd] the repo of the customer page
     * @param {Record<string, string|undefined>} [optionen.env] the CI's environment: GITHUB_REPOSITORY
     * @param {string} [optionen.adresse] tests only: where production is requested instead of https://<slug>.on.miragon.io
     * @param {object} [optionen.abruf] deadline and size limit for the requests (schutz.mjs)
     * @param {{info: (s: string) => void, fehler: (s: string) => void}} [optionen.log]
     */
    constructor({ cwd = process.cwd(), env = process.env, adresse, abruf, log } = {}) {
        this.#repo = new Kundenrepo(cwd);
        this.#env = env;
        this.#produktion = adresse;
        this.#abruf = abruf;
        this.#log = new Protokoll(log);
    }

    /** Runs the check. Returns the exit code. */
    async laufen() {
        let regel;
        let domain;
        try {
            regel = this.#passwortregel();
            domain = this.adresse;
        } catch (error) {
            if (!(error instanceof Abbruch)) throw error;
            this.#log.fehler(`Nicht geprüft: ${error.message}`);
            return 1;
        }
        return regel === null ? this.#platzhalterPruefen(domain) : this.#passwortPruefen(domain, regel);
    }

    /**
     * The address the build requests: https://<slug>.on.miragon.io, with the slug from
     * package.json. Throws an Abbruch when GITHUB_REPOSITORY names another repo.
     */
    get adresse() {
        this.#repo.namenPruefen(this.#env);
        return this.#repo.adresse;
    }

    /** The rule for GESCHUETZT from netlify.toml, null while it is empty. Throws an Abbruch. */
    #passwortregel() {
        const toml = this.#repo.netlifyToml;
        if (toml === null) throw new Abbruch("netlify.toml fehlt: Die Nachprüfung läuft nur im Repo einer Kundenseite.");
        if (toml.geschuetzt === null) {
            throw new Abbruch('netlify.toml hat nicht genau eine Zeile `  GESCHUETZT = "<Status>"`. Die Datei aus dem gepinnten @miragon/hub-template übernehmen und den eigenen Wert von GESCHUETZT behalten (README, „Aktualisieren“).');
        }
        try {
            return Passwortregel.aus(toml.geschuetzt);
        } catch (error) {
            throw new Abbruch(error.message);
        }
    }

    /** While GESCHUETZT is set: the build's own measurement. */
    async #passwortPruefen(domain, regel) {
        const { schutz, meldungen } = await regel.pruefen(this.#produktion ?? domain, this.#abruf);
        this.#log.meldungen(meldungen, "geschuetzt");
        if (schutz === "geschuetzt") {
            this.#log.info(`${domain} ist geschützt: Beide Pfade antworten ohne Passwort mit ${regel.status}.`);
            return 0;
        }
        if (schutz === "offen") {
            this.#log.fehler(
                `OFFEN: ${domain} ist ohne Passwort erreichbar. Sofort bei Netlify das Passwort der Site setzen (README, „Einrichten“, Schritt 6), dann neu bauen (Deploys → Trigger deploy → Deploy site). Bis dahin ist offen, was die Site zeigt: der Inhalt des letzten geschützten Builds mit /api/termine, solange kein neuer Build den Platzhalter gebracht hat. Diese Prüfung baut nichts neu.`,
            );
            return OFFEN;
        }
        this.#log.fehler(
            `NICHT EINDEUTIG GESCHÜTZT: ${domain} antwortet nicht mit ${regel.status} auf beiden Pfaden, offen ist sie aber nicht nachweislich. Domain, Passwort und Status bei Netlify prüfen und von Hand messen (README, „Einrichten“, Schritt 8). Auch eine Störung bei Netlify oder ein Rate Limit kann das auslösen: Dann ist der nächste Lauf wieder grün.`,
        );
        return UNKLAR;
    }

    /** While GESCHUETZT is empty: only the placeholder may be seen without the password. */
    async #platzhalterPruefen(domain) {
        const { schutz, meldungen } = await new Platzhalterregel(PLATZHALTER).pruefen(this.#produktion ?? domain, this.#abruf);
        if (schutz === "ohneInhalt") {
            this.#log.info(`GESCHUETZT ist leer, und ${domain} zeigt ohne Passwort keinen Inhalt: ${meldungen.map((m) => m.meldung).join(" ")}`);
            return 0;
        }
        this.#log.meldungen(meldungen, "ohneInhalt");
        if (schutz === "offen") {
            this.#log.fehler(
                `OFFEN: ${domain} zeigt ohne Passwort Inhalt, obwohl GESCHUETZT leer ist und jeder Build nur den Platzhalter baut. Online ist also ein Deploy mit Inhalt, etwa weil ein Build danach scheiterte oder jemand einen älteren veröffentlicht hat. Sofort bei Netlify das Passwort der Site setzen (README, „Einrichten“, Schritt 6). Dann den Status messen und GESCHUETZT in netlify.toml eintragen (Schritt 8) oder neu bauen (Deploys → Trigger deploy → Deploy site), damit der Platzhalter kommt. Nach einem Publish deploy zuerst unter Deploys prüfen, dass das Auto publishing an ist, sonst veröffentlicht Netlify den neuen Build nicht. Scheitert der Build, nennt sein Log unter Deploys den Grund. Diese Prüfung baut nichts neu.`,
            );
            return OFFEN;
        }
        this.#log.fehler(
            `NICHT EINDEUTIG: GESCHUETZT ist leer, aber ${domain} bricht ohne Passwort eine Antwort ab, hinter der Inhalt stehen könnte, oder leitet auf eine andere Adresse weiter, die diese Prüfung nicht abruft. Von Hand messen, was die Site ohne Passwort zeigt (README, „Einrichten“, Schritt 8), unter Domain management prüfen, dass ${new URL(domain).host} die Primary domain ist (Schritt 5), und unter Deploys nachsehen, welcher Deploy veröffentlicht ist. Auch eine Störung bei Netlify kann einen Abbruch auslösen: Dann ist der nächste Lauf wieder grün.`,
        );
        return UNKLAR;
    }
}
