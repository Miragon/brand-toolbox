// `hub-template bauen`: the Netlify build of a customer page (profile "kunde").
// netlify.toml of every customer page runs it from the pinned @miragon/hub-template;
// Netlify publishes AUSGABE and the functions in FUNCTIONS, both written only here.
//
// The first rule that applies decides (ADR 0022 in the Miragon Hub, decisions 26 to 29
// and F10 to F13):
// 1. It stops outside Netlify's production context (no deploy previews, no branch
//    deploys), when KUNDENSEITE_SCHLUESSEL reaches the build, when netlify.toml is not
//    this package's (GESCHUETZT aside), when the repo has a netlify/ folder or versions
//    anything under .netlify/ (Netlify would publish functions, redirects, plugins and
//    settings from there with any deploy, the placeholder included) and when GESCHUETZT
//    is set but is not a 3xx or 4xx other than 404.
// 2. While GESCHUETZT is empty (a new site, until a person has set the password and
//    measured the status), the site gets the placeholder, without a function, without
//    a request and without anything of the repo. So the first build of a new site
//    already has a deploy, before it has its domain.
// 3. It stops when the site's main address is not https://<slug>.on.miragon.io, then
//    requests / and /api/termine without the password (schutz.mjs): provably open gives
//    the placeholder, unclear stops the build and Netlify keeps the deploy online.
// 4. Only when production is clearly protected: it stops on files of a results repo of
//    the Miragon Hub (rohmaterial/, hub.yml), which a customer page never takes over (a
//    new repo replaces such a repo, it is never converted), on a model file or an image
//    that carries its model under docs/, and on a page without index.html, with
//    _redirects or with a link to a file of its own it does not have. Else the page goes
//    out with the function /api/termine and the headers, both from this package.
//
// `--probe` (the repo's CI) checks the repo and builds the page, without Netlify,
// without a request and without AUSGABE. It is the only check of a netlify.toml that no
// longer runs this build at all. In GitHub Actions it also stops when the repo is not
// Miragon/hub-<slug> of package.json. It never prints an answer, the password or the key.
// `hub-template nachpruefen` (nachpruefen.mjs) repeats the requests of rule 3 once a day in
// the repo's CI, with the build's verdict while GESCHUETZT is set and a rule of its own for
// an empty one (Platzhalterregel in schutz.mjs). The domain check of rule 3 is not
// repeated: it reads the domain from package.json, not from Netlify.

import { spawnSync } from "node:child_process";

import { Abbruch } from "./bau/abbruch.mjs";
import { Ausgabe } from "./bau/ausgabe.mjs";
import { BuildUmgebung } from "./bau/build-umgebung.mjs";
import { Kundenrepo } from "./bau/kundenrepo.mjs";
import { Protokoll } from "./bau/protokoll.mjs";
import { Stand } from "./bau/stand.mjs";

/** One build of a customer page. */
export class Bau {
    #cwd;
    #env;
    #probe;
    #produktion;
    #abruf;
    #seiteBauen;
    #log;
    #repo;
    #umgebung;
    #stand;
    #ausgabe;

    /**
     * @param {object} optionen
     * @param {string} [optionen.cwd] the repo of the customer page
     * @param {Record<string, string|undefined>} [optionen.env] Netlify's environment: CONTEXT, URL, GESCHUETZT
     * @param {boolean} [optionen.probe] only check the repo and build the page (CI)
     * @param {string} [optionen.adresse] tests only: where production is requested instead of https://<slug>.on.miragon.io
     * @param {(o: {cwd: string, env: object}) => number|Promise<number>} [optionen.seiteBauen] tests only: instead of `npm run build`
     * @param {{info: (s: string) => void, fehler: (s: string) => void}} [optionen.log]
     * @param {object} [optionen.abruf] deadline and size limit for the requests (schutz.mjs)
     */
    constructor({ cwd = process.cwd(), env = process.env, probe = false, adresse, seiteBauen, log, abruf } = {}) {
        this.#cwd = cwd;
        this.#env = env;
        this.#probe = probe;
        this.#produktion = adresse;
        this.#abruf = abruf;
        this.#seiteBauen = seiteBauen ?? this.#npmBuild;
        this.#log = new Protokoll(log);
        this.#repo = new Kundenrepo(cwd);
        this.#umgebung = new BuildUmgebung(env);
        this.#stand = new Stand(cwd);
        this.#ausgabe = new Ausgabe(cwd, this.#log);
    }

    /** Runs the build. Returns the exit code. */
    async laufen() {
        try {
            if (!this.#probe) {
                this.#ausgabe.verwerfen();
                this.#umgebung.produktionPruefen();
            }
            this.#umgebung.schluesselPruefen();
            this.#repo.eigenesPruefen();
            await (this.#probe ? this.#proben() : this.#veroeffentlichen());
            return 0;
        } catch (error) {
            if (!(error instanceof Abbruch)) throw error;
            if (!this.#probe) this.#ausgabe.verwerfen();
            this.#log.fehler(error.message);
            return 1;
        }
    }

    /** What the repo's CI runs: no request, nothing for Netlify. */
    async #proben() {
        this.#repo.namenPruefen(this.#env);
        await this.#inhaltBauen("npm run build ist gescheitert.");
        this.#log.info("Probe bestanden: Das Repo baut als Kundenseite. Veröffentlicht wird nur aus dem Build bei Netlify.");
    }

    /** Content only behind the password, else the placeholder or a stop. */
    async #veroeffentlichen() {
        const regel = this.#umgebung.passwortregel;
        if (regel === null) {
            this.#ausgabe.platzhalterAblegen();
            this.#log.info("GESCHUETZT ist leer: Die Site zeigt nach diesem Build nur den Platzhalter, ohne Inhalt und ohne Function, ohne Abruf und ohne Prüfung der Domain. Domain und Passwort setzen, Status messen und GESCHUETZT in netlify.toml eintragen (README, „Einrichten“).");
            return;
        }
        const domain = this.#repo.adresse;
        this.#umgebung.hauptdomainPruefen(domain);
        const { schutz, meldungen } = await regel.pruefen(this.#produktion ?? domain, this.#abruf);
        this.#log.meldungen(meldungen, "geschuetzt");
        if (schutz === "offen") {
            this.#ausgabe.platzhalterAblegen();
            this.#log.fehler(`${domain} ist ohne Passwort erreichbar. Nach diesem Build zeigt die Site nur den Platzhalter, ohne Inhalt und ohne Function. Passwort der Site prüfen (README, „Einrichten“), dann neu bauen.`);
            return;
        }
        if (schutz === "unklar") {
            throw new Abbruch("Nicht gebaut, Netlify behält den bisherigen Deploy. Domain, Passwort und Status von Netlify prüfen, dann neu bauen. Hat die Site noch keinen Deploy, GESCHUETZT leeren: Dann kommt erst der Platzhalter (README, „Einrichten“).");
        }
        await this.#inhaltBauen("npm run build ist gescheitert. Netlify behält den bisherigen Deploy.");
        this.#ausgabe.inhaltAblegen(this.#stand.ordner);
        this.#log.info(`${domain} ist geschützt: Inhalt, Function /api/termine und Header aus @miragon/hub-template sind gebaut.`);
    }

    /** Checks the content, builds the page and checks the result. */
    async #inhaltBauen(gescheitert) {
        this.#repo.inhaltPruefen();
        const seiteBauen = this.#seiteBauen;
        if ((await seiteBauen({ cwd: this.#cwd, env: this.#env })) !== 0) throw new Abbruch(gescheitert);
        this.#stand.pruefen();
    }

    /** The page's own build. */
    #npmBuild({ cwd, env }) {
        return spawnSync("npm", ["run", "build"], { cwd, env, stdio: "inherit" }).status ?? 1;
    }
}
