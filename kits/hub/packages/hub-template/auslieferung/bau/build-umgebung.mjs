import { Passwortregel } from "../schutz.mjs";
import { Abbruch } from "./abbruch.mjs";

/** The environment variables a build runs with. Every check throws an Abbruch. */
export class BuildUmgebung {
    #env;

    constructor(env) {
        this.#env = env;
    }

    /** Netlify builds customer pages only in its production context. */
    produktionPruefen() {
        const { CONTEXT } = this.#env;
        if (CONTEXT === "production") return;
        throw new Abbruch(
            CONTEXT
                ? `Kundenseiten baut Netlify nur für Production (main), nicht für ${JSON.stringify(CONTEXT)}. Deploy Previews und Branch Deploys bleiben aus (README, „Einrichten“).`
                : "Kein Build bei Netlify (CONTEXT fehlt). Zur Probe ohne Netlify: hub-template bauen --probe.",
        );
    }

    /** The key of the site belongs to the function only, never to the build. */
    schluesselPruefen() {
        const { KUNDENSEITE_SCHLUESSEL } = this.#env;
        if (KUNDENSEITE_SCHLUESSEL !== undefined && KUNDENSEITE_SCHLUESSEL !== "") {
            throw new Abbruch(
                "KUNDENSEITE_SCHLUESSEL ist im Build sichtbar. Netlify hat die Abhängigkeiten vor dem Build mit dieser Variable installiert, der Schlüssel gilt darum als offengelegt: im Hub widerrufen, einen neuen ausstellen, bei Netlify mit Scope nur Functions, nie Builds, und nur für Production eintragen, dann neu bauen (README, „Einrichten“, Schritt 7).",
            );
        }
    }

    /** The site's main address from Netlify (URL) must be `adresse`. */
    hauptdomainPruefen(adresse) {
        const { URL: hauptdomain } = this.#env;
        if (this.#href(hauptdomain) !== `${adresse}/`) {
            throw new Abbruch(`Die Hauptdomain der Site ist ${hauptdomain ? JSON.stringify(hauptdomain) : "nicht gesetzt"}, nicht ${adresse}. Domain bei Netlify als Primary domain eintragen (README, „Einrichten“).`);
        }
    }

    /** The rule for GESCHUETZT, null while it is empty. */
    get passwortregel() {
        try {
            return Passwortregel.aus(this.#env.GESCHUETZT);
        } catch (error) {
            throw new Abbruch(error.message);
        }
    }

    #href(adresse) {
        try {
            return new URL(adresse ?? "").href;
        } catch {
            return null;
        }
    }
}
