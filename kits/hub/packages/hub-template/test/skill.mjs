// The skill hub-ergebnis of the miragon-hub plugin (kits/hub/plugin) against the customer
// page template: `pruefen` lists every place where the skill no longer matches what
// `hub-template new` writes, its README, its CI and the example in kits/hub/example, or
// still names the Miragon Hub's former results repos. test/skill.test.mjs runs it on
// the real files and on broken copies; test/beispiel.check.mjs builds the skill's
// example page in a new customer page.
import { readFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { MODELL_ENDUNGEN, MODELLDATEI } from "../auslieferung/bau/dokument.mjs";
import { Kundenseite } from "../kundenseite.mjs";
import { Kunde } from "../src/kundenseite/kunde.mjs";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const VORLAGE = join(PACKAGE, "templates/kundenseite");
const EXAMPLE = fileURLToPath(new URL("../../../example/", import.meta.url));
export const PLUGIN = fileURLToPath(new URL("../../../plugin/", import.meta.url));
const ROOT = fileURLToPath(new URL("../../../../../", import.meta.url));
export const SKILL_NAME = "hub-ergebnis";

/** Where a result goes, as the template has it: the list `new` writes, its folder, and the files under docs/public. */
export const LISTE = "docs/ergebnisse/index.md";
export const SEITEN = "docs/ergebnisse/";
export const DATEIEN = "docs/public/ergebnisse/";
/** docs/public is the site's root: docs/public/ergebnisse/x.svg is /ergebnisse/x.svg. */
export const URL_DATEIEN = `/${DATEIEN.slice("docs/public/".length)}`;
/** One line of the list, as in the template's comment and the example: `- [Titel](./name): what and when`. */
export const LISTENZEILE = /^- \[([^\]\n]+)\]\(\.\/([a-z0-9]+(?:-[a-z0-9]+)*)\): \S.*$/;
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BILD = /\.(svg|png|jpe?g|webp)$/;
const PDF = /\.pdf$/;
const MIRO = /^https:\/\/miro\.com\/app\/board\/[^/?#\s]+=?\/?$/;
/**
 * Another page of the site: ./name or /path, without an ending. Segments joined by one /,
 * so every string has one way to match (no exponential backtracking, CodeQL js/redos).
 */
const SEITE = /^(?:\.\/|\/)(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*\/?)?$/;

/**
 * The skill's model check: every file of the repo, also outside docs/ and not added yet,
 * against the endings `hub-template bauen` refuses under docs/ (MODELL_ENDUNGEN). With
 * -z and tr, because git quotes a path with an umlaut and the $ would miss it.
 */
export function modellZeile(endungen) {
    return `git ls-files -z --cached --others --exclude-standard | tr '\\0' '\\n' | grep -iE '\\.(${endungen.map((e) => e.replaceAll(".", "\\.")).join("|")})$|\\.(excalidraw|drawio)\\.'`;
}
/** Lists every new file on its own line, also in a new folder. */
export const STATUS_ZEILE = "git status --short --untracked-files=all";
/** The skill's branch, and the only push it knows: `main` takes changes only through a pull request with a green probe. */
export const BRANCH = "ergebnis/<name>";
export const PUSH_ZEILE = `git push -u origin ${BRANCH}`;
/** What github.com offers on an upload; the skill's way without a shell takes it. */
export const UPLOAD_ZWEIG = '"Create a new branch for this commit and start a pull request"';

/**
 * The rules that keep a result page fit for the customer: per section of SKILL.md, the
 * rule in bold and what it must still say. A rule that loses its point is reported.
 */
export const REGELN = {
    "What the customer sees": [
        ["Merged to `main` is live.", ["publishes it a few minutes later"]],
        ["Everything under `docs/` goes out.", ["linked or not"]],
        ["Taking a page back:", ['shows as "Published"', "If the build fails, the page stays online", "Older deploys"]],
    ],
    Rules: [
        ["Only what the customer may read.", ["no prices, amounts, hours or effort", "no assessments"]],
        ["People:", ["name a role and a date, not a person", "No list of participants"]],
        ["Every export is read like the page.", ["Open each picture and PDF", "the PDF's properties", "only the frames for the customer"]],
        ["Links only to this site and to Miro boards:", ["Never to recordings", "internal tools"]],
        ["Models only as an image or PDF.", ["Never the model file itself", "step 8 checks every ending"]],
        ["An image that carries its model is a model file.", ['"Embed scene" off', '"Include a copy of my diagram" off']],
        ["Miro boards only as a link.", ["Never embed a board."]],
        ["No raw material in the repo:", ["no recordings (video, audio)", "photos of whiteboards", "not even outside `docs/`"]],
        ["The content is the consultant's.", ["Do not invent"]],
        ["Real customer content", ["contract and the data processing agreement allow it", "Until then only invented content."]],
    ],
};

/** The text of a section `## name` of SKILL.md, up to the next one. */
const abschnitt = (text, name) => text.match(new RegExp(`^## ${name}\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m"))?.[1] ?? "";

/** Terms of the Miragon Hub's results repos and customer portal (ADR 0014): none of it exists for a customer page. */
export const ALT = [
    /hub\.yml/i,
    /ergebnis\.md/i,
    /kundenportal/i,
    /customer portal/i,
    /kunden-mcp/i,
    /\bpublish:/i,
    /\bhub: ?1\b/i,
    /merkmale/i,
    /prüfhaken/i,
    /modellansicht/i,
    /nicht mehr verfügbar/i,
    /\bzuordnung/i,
    /\bbeteiligte\b/i,
    /rohmaterial\//i,
    /ergebnisse\/(?:<jjjj>|\d{4})\//i,
    /kunden\.miragon\.io/i,
];

/** Everything the check compares. */
export async function lesen() {
    const dir = await mkdtemp(join(tmpdir(), "skill-vorlage-"));
    try {
        const written = await new Kundenseite(new Kunde("stadtwerke-musterstadt", "Stadtwerke Musterstadt")).writeTo(dir);
        return {
            skill: readFileSync(join(PLUGIN, "skills", SKILL_NAME, "SKILL.md"), "utf8"),
            pluginJson: readFileSync(join(PLUGIN, ".claude-plugin/plugin.json"), "utf8"),
            pluginReadme: readFileSync(join(PLUGIN, "README.md"), "utf8"),
            geschrieben: written,
            paket: await readFile(join(dir, "package.json"), "utf8"),
            vorlageReadme: readFileSync(join(VORLAGE, "README.md"), "utf8"),
            vorlageCi: readFileSync(join(VORLAGE, ".github/workflows/ci.yml"), "utf8"),
            vorlageListe: readFileSync(join(VORLAGE, LISTE), "utf8"),
            beispielListe: readFileSync(join(EXAMPLE, LISTE), "utf8"),
            beispielSeite: readFileSync(join(EXAMPLE, SEITEN, "zaehlerwechsel.md"), "utf8"),
            modellEndungen: [...MODELL_ENDUNGEN],
            releaseConfig: readFileSync(join(ROOT, "release-please-config.json"), "utf8"),
            releaseManifest: readFileSync(join(ROOT, ".release-please-manifest.json"), "utf8"),
        };
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
}

/** The examples of SKILL.md: a line `` `path`: `` or `` `path`, … ``, an empty line, then a ```markdown block. */
export function beispiele(skill) {
    return [...skill.matchAll(/^`([^`\n]+)`[^\n]*:\n\n```markdown\n([\s\S]*?)\n```$/gm)].map(([, pfad, text]) => ({ pfad, text }));
}

/** The keys of a frontmatter block at the very top, [] without one. */
export function frontmatter(text) {
    const kopf = text.match(/^---\n([\s\S]*?)\n---\n/);
    if (!kopf) return [];
    return kopf[1].split("\n").map((zeile) => zeile.match(/^([A-Za-z][\w-]*):/)?.[1] ?? `(${zeile})`);
}

const ueberschriften = (text, ebene) => [...text.matchAll(new RegExp(`^${"#".repeat(ebene)} (.+)$`, "gm"))].map((m) => m[1]);
/** Links and pictures of a Markdown text, outside code. */
export const verweise = (text) =>
    [...text.replace(/```[\s\S]*?```/g, "").matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)\)/g)].map(([, bild, text, ziel]) => ({ bild: bild === "!", text, ziel }));

/** What is wrong with a link or picture on a result page, or null. */
function verweisFehler({ bild, text, ziel }) {
    if (MODELLDATEI.test(ziel)) return `${ziel}: eine Modelldatei oder ein Bild mit seinem Modell, nur ein Bild oder PDF ohne Modell`;
    if (bild) {
        if (!text.trim()) return `${ziel}: Bild ohne Alternativtext`;
        return ziel.startsWith(URL_DATEIEN) && BILD.test(ziel) ? null : `${ziel}: Bilder liegen als SVG, PNG, JPG oder WebP unter ${URL_DATEIEN}`;
    }
    if (ziel.startsWith(URL_DATEIEN) && PDF.test(ziel)) return null;
    if (MIRO.test(ziel) || SEITE.test(ziel)) return null;
    return `${ziel}: Links gehen nur auf PDFs unter ${URL_DATEIEN}, auf Seiten der Kundenseite oder auf Boards in Miro`;
}

/**
 * Lists what does not match, each entry as "<area>: <what>", [] when all is well.
 * Areas: kopf, regeln, alt, pfade, beispiele, befehle, weg, manifest.
 */
export function pruefen(t) {
    const fehler = [];
    const melde = (bereich, was) => fehler.push(`${bereich}: ${was}`);

    // kopf: the skill's frontmatter, as Claude Code and claude.ai accept it.
    const kopf = t.skill.match(/^---\n([\s\S]*?)\n---\n/);
    const felder = Object.fromEntries((kopf?.[1] ?? "").split("\n").map((zeile) => zeile.match(/^([a-z-]+): (.*)$/)?.slice(1) ?? [zeile, undefined]));
    if (JSON.stringify(Object.keys(felder).sort()) !== JSON.stringify(["description", "name"])) melde("kopf", `nur name und description, nicht ${Object.keys(felder)}`);
    if (felder.name !== SKILL_NAME) melde("kopf", `name ist ${felder.name}, der Ordner heißt ${SKILL_NAME}`);
    const beschreibung = felder.description ?? "";
    if (!beschreibung || beschreibung.length > 1024 || /[<>]/.test(beschreibung)) melde("kopf", "description fehlt, ist länger als 1024 Zeichen oder hat < oder >");

    // regeln: what the customer sees and the rules a result page keeps (ADR 0022 in the Miragon Hub, decision 28 and F9), each with its point.
    for (const name of ["What the customer sees", "Rules", "Steps", "Checklist"]) if (!new RegExp(`^## ${name}$`, "m").test(t.skill)) melde("regeln", `kein Abschnitt ${name}`);
    for (const [name, regeln] of Object.entries(REGELN)) {
        const text = abschnitt(t.skill, name);
        for (const [regel, kern] of regeln) {
            const zeile = text.split("\n- ").find((punkt) => punkt.startsWith(`**${regel}**`));
            if (!zeile) melde("regeln", `${name}: keine Regel ${regel}`);
            else for (const satz of kern) if (!zeile.includes(satz)) melde("regeln", `${name}: ${regel} sagt nicht mehr „${satz}“`);
        }
    }

    // alt: nothing of the former results repos, in the skill, its manifest and the plugin's README.
    for (const [name, text] of [["SKILL.md", t.skill], ["plugin.json", t.pluginJson], ["README.md des Plugins", t.pluginReadme]]) {
        for (const muster of ALT) if (muster.test(text)) melde("alt", `${name} nennt ${muster}`);
    }

    // pfade: where a result goes is where the template puts it.
    if (!t.geschrieben.includes(LISTE)) melde("pfade", `new schreibt ${LISTE} nicht`);
    for (const pfad of [LISTE, DATEIEN]) if (!t.vorlageReadme.includes(`\`${pfad}`)) melde("pfade", `das README der Vorlage nennt ${pfad} nicht`);
    if (!verweise(t.beispielSeite).some((v) => v.bild && v.ziel.startsWith(URL_DATEIEN))) melde("pfade", `das Beispiel zeigt kein Bild unter ${URL_DATEIEN}`);
    for (const pfad of [LISTE, SEITEN, DATEIEN]) if (!t.skill.includes(`\`${pfad}`)) melde("pfade", `SKILL.md nennt ${pfad} nicht`);
    const imReadme = new Set([...t.vorlageReadme.matchAll(/`(docs\/[^`\s]*)`/g)].map((m) => m[1]));
    for (const [, roh] of t.skill.matchAll(/`(docs\/[^`\s]*)`/g)) {
        const pfad = roh.replace(/<[^>]+>/g, "x");
        const unterSeiten = pfad.startsWith(SEITEN) && !pfad.slice(SEITEN.length).includes("/") && (pfad.endsWith(".md") || pfad === SEITEN);
        const unterDateien = pfad.startsWith(DATEIEN) && !pfad.slice(DATEIEN.length).includes("/") && (pfad === DATEIEN || BILD.test(pfad) || PDF.test(pfad));
        const bekannt = t.geschrieben.includes(pfad) || imReadme.has(pfad) || (pfad.endsWith("/") && t.geschrieben.some((g) => g.startsWith(pfad)));
        if (!unterSeiten && !unterDateien && !bekannt) melde("pfade", `SKILL.md nennt ${roh}, das gibt es in der Vorlage nicht`);
    }

    // beispiele: the example page and its line in the list are written like the template's example.
    const alle = beispiele(t.skill);
    const seiten = alle.filter((b) => b.pfad.startsWith(SEITEN) && b.pfad !== LISTE);
    const listen = alle.filter((b) => b.pfad === LISTE);
    if (seiten.length < 1 || listen.length < 1 || seiten.length + listen.length !== alle.length) {
        melde("beispiele", `je ein Beispiel für eine Seite unter ${SEITEN} und für ${LISTE}, nicht ${alle.map((b) => b.pfad)}`);
    }
    const vorbildH2 = ueberschriften(t.beispielSeite, 2);
    for (const { pfad, text } of seiten) {
        const name = pfad.slice(SEITEN.length, -".md".length);
        if (!NAME.test(name) || !pfad.endsWith(".md")) melde("beispiele", `${pfad}: der Name einer Seite ist klein, mit Ziffern und Bindestrichen`);
        const fm = frontmatter(text);
        if (JSON.stringify(fm) !== JSON.stringify(frontmatter(t.beispielSeite))) melde("beispiele", `${pfad}: Frontmatter ${fm}, das Beispiel der Vorlage hat ${frontmatter(t.beispielSeite)}`);
        if (!/^# \S/.test(text) || !/^# \S/.test(t.beispielSeite) || ueberschriften(text, 1).length !== 1) melde("beispiele", `${pfad}: beginnt mit genau einem # Titel, wie das Beispiel der Vorlage`);
        const h2 = ueberschriften(text, 2);
        const stellen = vorbildH2.map((u) => h2.indexOf(u));
        if (stellen.some((s, i) => s < 0 || (i > 0 && s < stellen[i - 1]))) melde("beispiele", `${pfad}: hat nicht die Abschnitte ${vorbildH2} des Beispiels der Vorlage, in dieser Reihenfolge`);
        for (const u of h2) if (!t.skill.replace(/```[\s\S]*?```/g, "").includes(`\`## ${u}\``)) melde("beispiele", `${pfad}: der Abschnitt ${u} steht nicht in den Schritten`);
        if (/<[a-zA-Z/!]|\{\{/.test(text)) melde("beispiele", `${pfad}: kein HTML, keine Komponente, kein {{ }}`);
        const v = verweise(text);
        if (!v.some((x) => x.bild)) melde("beispiele", `${pfad}: zeigt kein Bild`);
        for (const x of v) {
            const problem = verweisFehler(x);
            if (problem) melde("beispiele", `${pfad}: ${problem}`);
            else if (x.ziel.startsWith(URL_DATEIEN) && !x.ziel.slice(URL_DATEIEN.length).startsWith(name)) melde("beispiele", `${pfad}: ${x.ziel} beginnt nicht mit dem Namen der Seite`);
        }
        for (const { pfad: lp, text: zeile } of listen) {
            const treffer = zeile.match(LISTENZEILE);
            if (!treffer || zeile.includes("\n")) melde("beispiele", `${lp}: eine Zeile - [Titel](./name): …, nicht ${JSON.stringify(zeile)}`);
            else if (treffer[2] !== name || treffer[1] !== ueberschriften(text, 1)[0]) melde("beispiele", `${lp}: verlinkt ${treffer[2]} als ${treffer[1]}, nicht die Seite ${name} mit ihrem Titel`);
        }
    }
    // The rules come from the template's example: if they did not hold there, the rules would be wrong.
    for (const x of verweise(t.beispielSeite)) {
        const problem = verweisFehler(x);
        if (problem) melde("beispiele", `das Beispiel der Vorlage: ${problem}`);
    }
    const zeilenImBeispiel = t.beispielListe.split("\n").filter((z) => z.startsWith("- "));
    if (!zeilenImBeispiel.length || !zeilenImBeispiel.every((z) => LISTENZEILE.test(z))) melde("beispiele", `die Liste des Beispiels folgt nicht ${LISTENZEILE}`);
    if (!t.vorlageListe.includes("- [Titel](./titel)")) melde("beispiele", "der Kommentar in der Liste der Vorlage nennt die Form - [Titel](./titel) nicht");
    const leer = t.vorlageListe.trim().split("\n").at(-1);
    if (!t.skill.includes(`"${leer}"`)) melde("beispiele", `SKILL.md nennt die letzte Zeile der leeren Liste nicht wörtlich: ${leer}`);

    // befehle: what the skill runs is what the repo runs.
    const probe = t.vorlageCi.match(/^\s+- run: (.*hub-template\.mjs bauen.*)$/m)?.[1];
    if (!probe || !t.skill.split("\n").some((z) => z.trim() === probe)) melde("befehle", `SKILL.md führt die Probe nicht aus wie die CI: ${probe}`);
    if (!/^\s+- run: npm ci$/m.test(t.vorlageCi) || !t.skill.split("\n").some((z) => z.trim() === "npm ci")) melde("befehle", "npm ci wie die CI");
    const bpmn = "npx -y @miragon/bpmn-cli render";
    if (!t.skill.includes(`${bpmn} <model>.bpmn -o ${DATEIEN}<name>.svg`) || !t.vorlageReadme.includes(bpmn)) melde("befehle", `BPMN als SVG mit ${bpmn}, wie im README der Vorlage, nach ${DATEIEN}`);
    if (!JSON.parse(t.paket).scripts?.dev || !t.skill.includes("`npm run dev`")) melde("befehle", "die Vorschau mit npm run dev");
    // The model check covers every ending the build refuses, untracked files too; git status shows each new file.
    const zeilen = t.skill.split("\n").map((z) => z.trim());
    const modell = zeilen.filter((z) => z.includes("git ls-files"));
    if (!modell.length || modell.some((z) => z !== modellZeile(t.modellEndungen))) melde("befehle", `die Prüfung auf Modelldateien ist nicht ${modellZeile(t.modellEndungen)}`);
    const status = zeilen.filter((z) => z.startsWith("git status"));
    if (!status.length || status.some((z) => z !== STATUS_ZEILE)) melde("befehle", `git status nur als ${STATUS_ZEILE}`);

    // weg: on both paths, with a shell and on claude.ai, a branch and a pull request, never main; the consultant merges.
    const schritte = abschnitt(t.skill, "Steps");
    if (!schritte.includes(`git switch -c ${BRANCH}`)) melde("weg", `kein eigener Branch ${BRANCH}`);
    if (!schritte.includes("Never commit or push to `main`")) melde("weg", "SKILL.md verbietet Commit und Push auf main nicht");
    const pushes = [...t.skill.matchAll(/git push[^`\n]*/g)].map((m) => m[0].trim());
    if (!pushes.length || pushes.some((p) => p !== PUSH_ZEILE)) melde("weg", `git push nur als ${PUSH_ZEILE}, nicht ${pushes}`);
    if (!schritte.includes(UPLOAD_ZWEIG)) melde("weg", `der Weg ohne Shell lädt nicht mit ${UPLOAD_ZWEIG} hoch`);
    if (/gh pr merge|--admin|(?:directly|straight) to (?:the )?`?main/i.test(t.skill.replace("nothing straight to `main`.", ""))) melde("weg", "SKILL.md merged selbst oder schreibt direkt auf main");
    if (!schritte.includes("the consultant merges")) melde("weg", "SKILL.md sagt nicht, dass die Beraterin oder der Berater merged");
    if (!abschnitt(t.skill, "Checklist").includes(`the branch \`${BRANCH}\` and a pull request, nothing straight to \`main\``)) melde("weg", "die Checkliste fragt nicht nach Branch und Pull Request");

    // manifest: the plugin is miragon-hub, released by release-please like miragon-slidev.
    const plugin = JSON.parse(t.pluginJson);
    const eintrag = JSON.parse(t.releaseConfig).packages?.["kits/hub/plugin"];
    if (plugin.name !== "miragon-hub") melde("manifest", `das Plugin heißt ${plugin.name}: Wer miragon-hub@miragon-agent-skills installiert hat, behielte den alten Skill`);
    if (plugin.version !== JSON.parse(t.releaseManifest)["kits/hub/plugin"]) melde("manifest", "die Version in plugin.json ist nicht die im Manifest von release-please");
    if (!eintrag?.["extra-files"]?.some((f) => f.path === ".claude-plugin/plugin.json" && f.jsonpath === "$.version")) melde("manifest", "release-please hebt die Version in plugin.json nicht");
    for (const feld of ["homepage", "repository"]) if (!String(plugin[feld]).includes("/brand-toolbox/tree/main/kits/hub/plugin")) melde("manifest", `${feld} zeigt nicht auf kits/hub/plugin`);
    return fehler;
}
