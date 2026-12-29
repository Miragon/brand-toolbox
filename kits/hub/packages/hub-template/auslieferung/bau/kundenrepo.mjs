import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { Ordner } from "../../src/kundenseite/ordner.mjs";
import { SLUG } from "../../src/kundenseite/kunde.mjs";
import { SELF, TEMPLATES } from "../../src/package.mjs";
import { Abbruch } from "./abbruch.mjs";
import { Aufzaehlung } from "./aufzaehlung.mjs";
import { Dokument } from "./dokument.mjs";
import { NetlifyToml } from "./netlify-toml.mjs";

/** The only domain a customer page is built for. */
const ZONE = "on.miragon.io";
/** netlify.toml as `hub-template new` writes it. */
const VORLAGE_TOML = join(TEMPLATES, "kundenseite", "netlify.toml");

/** The repo of one customer page. Every check throws an Abbruch. */
export class Kundenrepo {
    #cwd;

    constructor(cwd) {
        this.#cwd = cwd;
    }

    /** The slug from package.json, which `hub-template new` names hub-<slug>. */
    get slug() {
        let name;
        try {
            name = JSON.parse(readFileSync(join(this.#cwd, "package.json"), "utf8")).name;
        } catch {
            throw new Abbruch("package.json fehlt oder ist kein JSON.");
        }
        const slug = typeof name === "string" && name.startsWith("hub-") ? name.slice(4) : "";
        if (!SLUG.test(slug)) throw new Abbruch(`package.json heißt ${JSON.stringify(name)}, nicht hub-<slug> wie das Repo der Kundenseite.`);
        return slug;
    }

    /** The only address this customer page is published at. */
    get adresse() {
        return `https://${this.slug}.${ZONE}`;
    }

    /** netlify.toml, or null when the repo has none. */
    get netlifyToml() {
        const datei = join(this.#cwd, "netlify.toml");
        return existsSync(datei) ? new NetlifyToml(readFileSync(datei, "utf8")) : null;
    }

    /**
     * In GitHub Actions (GITHUB_REPOSITORY set) the repo must be Miragon/hub-<slug> of the
     * slug in package.json. A slug copied from another customer page would otherwise pass
     * the probe, and the daily check would measure that customer's site instead.
     */
    namenPruefen({ GITHUB_REPOSITORY: repo }) {
        const { slug } = this;
        if (repo === undefined || repo === "") return;
        if (repo.toLowerCase() !== `miragon/hub-${slug}`) {
            throw new Abbruch(`package.json heißt hub-${slug}, das Repo aber ${JSON.stringify(repo)}. Beide gehören zusammen: name in package.json ist hub-<slug> des Repos Miragon/hub-<slug>, nach ihm prüft der Build die Domain und misst die Nachprüfung die Seite.`);
        }
    }

    /** Functions, redirects, plugins or settings of the repo's own: Netlify would publish them with any deploy, the placeholder included. */
    eigenesPruefen() {
        this.#netlifyTomlPruefen();
        if (existsSync(join(this.#cwd, "netlify"))) {
            throw new Abbruch("Das Repo enthält netlify/. Kundenseiten haben keine eigenen Functions oder Edge Functions: /api/termine kommt aus @miragon/hub-template.");
        }
        const git = spawnSync("git", ["ls-files", "-z", "--", ".netlify"], { cwd: this.#cwd, encoding: "utf8" });
        if (git.error || git.status !== 0) throw new Abbruch("git ls-files ist gescheitert: hub-template bauen läuft nur in einem Klon des Repos der Kundenseite.");
        const versioniert = git.stdout.split("\0").filter(Boolean);
        if (versioniert.length) {
            throw new Abbruch(`Das Repo versioniert ${new Aufzaehlung(versioniert)}. Unter .netlify/ legt nur Netlify selbst ab, Functions und Einstellungen von dort veröffentlichte es mit jedem Deploy: git rm -r --cached .netlify`);
        }
    }

    /**
     * What only content needs: none of the files of a results repo of the Miragon Hub (in
     * case someone copies them over from the archive), and under docs/ no model file and no
     * image that carries its model.
     */
    inhaltPruefen() {
        if (existsSync(join(this.#cwd, "rohmaterial")) || existsSync(join(this.#cwd, "hub.yml"))) {
            throw new Abbruch(
                "Das Repo enthält rohmaterial/ oder hub.yml aus einem Ergebnis-Repo des Miragon Hub. Auf eine Kundenseite kommen nur die freigegebenen Ergebnisse als Seiten, nie Dateien wie diese: entfernen. Stammt das Repo vom Ergebnis-Repo ab, mit dessen Historie, ein neues ohne Historie anlegen (README, „Ergebnis-Repo ablösen“).",
            );
        }
        const docs = join(this.#cwd, "docs");
        if (!existsSync(docs)) return;
        const dokumente = new Ordner(docs).dateien([".vitepress/cache", ".vitepress/dist"]).map((rel) => new Dokument(docs, rel));
        const modelle = dokumente.filter((dokument) => dokument.enthaeltModell).map((dokument) => dokument.pfad);
        if (modelle.length) {
            throw new Abbruch(
                `Unter docs/ liegen Modelldateien oder Bilder, die ihr Modell mitführen: ${new Aufzaehlung(modelle)}. Auf die Kundenseite kommt ein Modell nur als Bild oder PDF ohne Modell: BPMN als SVG, Excalidraw ohne „Embed scene“, draw.io ohne „Include a copy of my diagram“ (README, „Inhalte pflegen“).`,
            );
        }
    }

    /**
     * netlify.toml decides what Netlify builds, runs and publishes, redirects and plugins
     * included, also under quoted keys or per context. So it must be this package's,
     * byte for byte but for the value of GESCHUETZT.
     */
    #netlifyTomlPruefen() {
        const vorlage = `@miragon/hub-template ${SELF.version}`;
        const hinweis = `Die Datei aus \`npx @miragon/hub-template@${SELF.version} new\` übernehmen und den eigenen Wert von GESCHUETZT behalten (README, „Aktualisieren“).`;
        const toml = this.netlifyToml;
        if (toml === null) throw new Abbruch(`netlify.toml fehlt. ${hinweis}`);
        if (toml.geschuetzt === null) {
            throw new Abbruch(`netlify.toml hat nicht genau eine Zeile \`  GESCHUETZT = "<Status>"\` wie die aus ${vorlage}. Von Hand geändert wird nur ihr Wert. ${hinweis}`);
        }
        const zeile = toml.ersteAbweichungVon(new NetlifyToml(readFileSync(VORLAGE_TOML, "utf8")));
        if (zeile) {
            throw new Abbruch(`netlify.toml ist nicht die aus ${vorlage}, erste Abweichung in Zeile ${zeile}. Netlify liest daraus, was es baut und veröffentlicht: Von Hand geändert wird nur der Wert von GESCHUETZT. ${hinweis}`);
        }
    }
}
