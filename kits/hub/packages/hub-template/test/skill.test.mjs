// The skill hub-ergebnis (kits/hub/plugin) follows the customer page template: test/skill.mjs
// lists every place where it does not. Run on the real files it lists nothing; run on
// broken copies of the skill, its manifest and the template, every check finds its
// break, so a check that cannot fail is noticed.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import { DATEIEN, LISTE, PLUGIN, SKILL_NAME, beispiele, lesen, pruefen } from "./skill.mjs";

const echt = await lesen();

test("the skill, its manifest and its release setup match the customer page template", () => {
    assert.deepEqual(pruefen(echt), []);
    assert.deepEqual(readdirSync(join(PLUGIN, "skills")), [SKILL_NAME], "one skill, in a folder named like it");
    assert.deepEqual(beispiele(echt.skill).map((b) => b.pfad), ["docs/ergebnisse/eingangskanaele.md", LISTE]);
});

const ersetze = (feld, alt, neu) => (t) => {
    const text = t[feld].replaceAll(alt, neu);
    assert.notEqual(text, t[feld], `${feld}: ${alt} kommt nicht vor, die Gegenprobe ändert nichts`);
    return { ...t, [feld]: text };
};
const json = (feld, aendern) => (t) => {
    const wert = JSON.parse(t[feld]);
    aendern(wert);
    return { ...t, [feld]: JSON.stringify(wert) };
};
const SEITE = "# Eingangskanäle für Lieferantenrechnungen\n";
const ZEILE = "- [Eingangskanäle für Lieferantenrechnungen](./eingangskanaele): ";
/** Drops the bullet of SKILL.md that starts with `anfang`. */
const ohnePunkt = (anfang) => (t) => {
    const zeilen = t.skill.split("\n");
    const i = zeilen.findIndex((z) => z.startsWith(`- ${anfang}`));
    assert.ok(i >= 0, anfang);
    return { ...t, skill: [...zeilen.slice(0, i), ...zeilen.slice(i + 1)].join("\n") };
};

/** [what breaks, the area that must report it, the broken copy]. */
const GEGENPROBEN = [
    ["name is not the folder's", "kopf", ersetze("skill", "name: hub-ergebnis", "name: hub-ergebnisse")],
    ["< in the description", "kopf", ersetze("skill", "Miragon/hub-{slug}", "Miragon/hub-<slug>")],
    ["a third key in the frontmatter", "kopf", ersetze("skill", "name: hub-ergebnis\n", "name: hub-ergebnis\ndisable-model-invocation: true\n")],
    ["a description longer than 1024 characters", "kopf", ersetze("skill", "Whatever is merged to main is live at once.", "x".repeat(1024))],
    ["a rule deleted", "regeln", ersetze("skill", "**Miro boards only as a link.**", "Miro boards:")],
    ["the section about what the customer sees deleted", "regeln", ersetze("skill", "## What the customer sees", "## Background")],
    // The point of each rule, not only its heading.
    ["the model file allowed after all", "regeln", ersetze("skill", "Never the model file itself", "Add the model file too")],
    ["prices and hours allowed", "regeln", ersetze("skill", "no prices, amounts, hours or effort", "prices and hours are fine")],
    ["next steps name the person", "regeln", ersetze("skill", "name a role and a date, not a person", "name the person and a date")],
    ["the rule on raw material emptied", "regeln", ersetze("skill", "no recordings (video, audio), photos of whiteboards, transcripts, minutes, raw data or drafts, not even outside `docs/`", "keep it small")],
    ["the rule on contract and DPA deleted", "regeln", ohnePunkt("**Real customer content**")],
    ["the rule on images with their model deleted", "regeln", ohnePunkt("**An image that carries its model is a model file.**")],
    ["the scene left in", "regeln", ersetze("skill", '"Embed scene" off', '"Embed scene" on')],
    ["the rule on links deleted", "regeln", ohnePunkt("**Links only to this site and to Miro boards:**")],
    ["links to recordings allowed", "regeln", ersetze("skill", "Never to recordings", "Also to recordings")],
    ["the rule on exports deleted", "regeln", ohnePunkt("**Every export is read like the page.**")],
    ["exports not opened", "regeln", ersetze("skill", "Open each picture and PDF", "Add each picture and PDF")],
    ["taking a page back promises too much", "regeln", ersetze("skill", 'The page is gone only once that build shows as "Published" under Deploys at Netlify', "After the next build it is gone")],
    ["ergebnis.md", "alt", ersetze("skill", "add nothing of your own", "add nothing but an ergebnis.md")],
    ["hub.yml", "alt", ersetze("skill", "`netlify.toml` runs", "`hub.yml` and `netlify.toml` run")],
    ["the customer portal", "alt", ersetze("skill", "behind a password.", "behind a password, as in the Kundenportal.")],
    ["a publish flag", "alt", ersetze("skill", "without a release step", "unless it says publish: false")],
    ["the Hub's check run", "alt", ersetze("skill", "`bauen --probe` is the repo's CI", "The Prüfhaken „Hub: Merkmale“ is the repo's CI")],
    ["year folders of the results repos", "alt", ersetze("skill", "The page is `docs/ergebnisse/<name>.md`", "The page is `docs/ergebnisse/2026/<name>.md`")],
    ["the old address in the plugin's README", "alt", ersetze("pluginReadme", "`<slug>.on.miragon.io`", "`<slug>.kunden.miragon.io`")],
    ["files in another folder", "pfade", ersetze("skill", DATEIEN, "docs/public/results/")],
    ["a path the template does not have", "pfade", ersetze("skill", "`docs/.vitepress/kundenseite.ts`", "`docs/.vitepress/ansprechpartner.ts`")],
    ["the template's README without the files' folder", "pfade", ersetze("vorlageReadme", DATEIEN, "docs/public/")],
    ["the list moved in the template", "pfade", (t) => ({ ...t, geschrieben: t.geschrieben.filter((p) => p !== LISTE) })],
    ["frontmatter on the example page", "beispiele", ersetze("skill", `\`\`\`markdown\n${SEITE}`, `\`\`\`markdown\n---\ntitle: Eingangskanäle\n---\n\n${SEITE}`)],
    ["frontmatter on the template's example page", "beispiele", (t) => ({ ...t, beispielSeite: `---\noutline: false\n---\n\n${t.beispielSeite}` })],
    ["no title first", "beispiele", ersetze("skill", `\`\`\`markdown\n${SEITE}`, `\`\`\`markdown\nEingangskanäle\n\n${SEITE}`)],
    ["a section of the template's example missing", "beispiele", ersetze("skill", "## Was wir festgehalten haben\n", "## Ergebnisse\n")],
    ["the sections in another order", "beispiele", (t) => {
        const skill = t.skill.replace("## Was wir festgehalten haben\n", "TAUSCH").replace("## Nächste Schritte\n", "## Was wir festgehalten haben\n").replace("TAUSCH", "## Nächste Schritte\n");
        assert.notEqual(skill, t.skill);
        return { ...t, skill };
    }],
    ["a picture outside docs/public/ergebnisse", "beispiele", ersetze("skill", "](/ergebnisse/eingangskanaele.svg)", "](/bilder/eingangskanaele.svg)")],
    ["the picture with its Excalidraw scene", "beispiele", ersetze("skill", "](/ergebnisse/eingangskanaele.svg)", "](/ergebnisse/eingangskanaele.excalidraw.svg)")],
    ["the picture with its draw.io diagram", "beispiele", ersetze("skill", "](/ergebnisse/eingangskanaele.svg)", "](/ergebnisse/eingangskanaele.drawio.svg)")],
    ["a link to a recording", "beispiele", ersetze("skill", "https://miro.com/app/board/uXjVBeispiel=/", "https://miragon.sharepoint.com/sites/x/Aufzeichnung.mp4")],
    ["a picture without alt text", "beispiele", ersetze("skill", "![Der künftige Rechnungseingang als BPMN: Rechnungen kommen per Mail oder über das Lieferantenportal, die Poststelle scannt Papierrechnungen am Tag des Eingangs, die Kreditorenbuchhaltung erfasst jede Rechnung am selben Tag]", "![]")],
    ["the BPMN file as a download", "beispiele", ersetze("skill", "](/ergebnisse/eingangskanaele-folien.pdf)", "](/ergebnisse/eingangskanaele.bpmn)")],
    ["a model of the Modeler suite as a picture", "beispiele", ersetze("skill", "](/ergebnisse/eingangskanaele.svg)", "](/ergebnisse/eingangskanaele.wmap)")],
    ["a link to anything but a PDF or a Miro board", "beispiele", ersetze("skill", "https://miro.com/app/board/uXjVBeispiel=/", "https://example.com/board")],
    ["a Miro board embedded", "beispiele", ersetze("skill", "](https://miro.com/app/board/uXjVBeispiel=/)", "](https://miro.com/app/live-embed/uXjVBeispiel=/)")],
    ["HTML on the page", "beispiele", ersetze("skill", "## Offene Punkte\n", '<iframe src="https://miro.com/app/live-embed/uXjVBeispiel=/"></iframe>\n\n## Offene Punkte\n')],
    ["a file not named after the page", "beispiele", ersetze("skill", "](/ergebnisse/eingangskanaele-board.pdf)", "](/ergebnisse/board.pdf)")],
    ["a list line in another form", "beispiele", ersetze("skill", ZEILE, "* [Eingangskanäle für Lieferantenrechnungen](/ergebnisse/eingangskanaele) – ")],
    ["a list line to another page", "beispiele", ersetze("skill", ZEILE, "- [Eingangskanäle für Lieferantenrechnungen](./eingangskanaele-2026): ")],
    ["a list line with another title", "beispiele", ersetze("skill", ZEILE, "- [Eingangskanäle](./eingangskanaele): ")],
    ["the example of the list missing", "beispiele", ersetze("skill", "`docs/ergebnisse/index.md`, the new line", "`docs/ergebnisse/liste.md`, the new line")],
    ["the template's example list in another form", "beispiele", ersetze("beispielListe", "- [Zählerwechsel](./zaehlerwechsel):", "- [Zählerwechsel](/ergebnisse/zaehlerwechsel) –")],
    ["the template's example page links a model file", "beispiele", ersetze("beispielSeite", "](/ergebnisse/zaehlerwechsel.svg)", "](/ergebnisse/zaehlerwechsel.bpmn)")],
    ["the empty list says something else in the template", "beispiele", ersetze("vorlageListe", "Noch gibt es hier nichts.", "Hier entsteht die Liste.")],
    ["a check other than the CI's", "befehle", ersetze("skill", "   node node_modules/@miragon/hub-template/bin/hub-template.mjs bauen --probe\n", "   npm run build\n")],
    ["the template's CI runs another check", "befehle", ersetze("vorlageCi", "hub-template.mjs bauen --probe", "hub-template.mjs bauen --probe --streng")],
    ["the template's README renders BPMN otherwise", "befehle", ersetze("vorlageReadme", "npx -y @miragon/bpmn-cli render", "npx -y bpmn-to-image")],
    ["no preview script in the new repo", "befehle", json("paket", (p) => delete p.scripts.dev)],
    ["the model check removed", "befehle", (t) => ({ ...t, skill: t.skill.split("\n").filter((z) => !z.includes("git ls-files")).join("\n") })],
    ["the model check without an ending", "befehle", ersetze("skill", "|wmap", "")],
    ["the model check only on committed files", "befehle", ersetze("skill", "git ls-files -z --cached --others --exclude-standard", "git ls-files -z")],
    ["the model check misses quoted paths", "befehle", ersetze("skill", "git ls-files -z --cached --others --exclude-standard | tr '\\0' '\\n' |", "git ls-files --cached --others --exclude-standard |")],
    ["a new ending the build refuses and the skill does not check", "befehle", (t) => ({ ...t, modellEndungen: [...t.modellEndungen, "form"] })],
    ["git status hides the files of a new folder", "befehle", ersetze("skill", "git status --short --untracked-files=all", "git status --short")],
    ["git status replaced by true", "befehle", ersetze("skill", "git status --short --untracked-files=all", "true")],
    ["no branch of its own", "weg", ersetze("skill", "git switch -c ergebnis/<name>", "git switch main")],
    ["main allowed after all", "weg", ersetze("skill", "Never commit or push to `main`", "Commit small fixes to `main`")],
    ["a push to main", "weg", ersetze("skill", "git push -u origin ergebnis/<name>", "git push origin main")],
    ["a push of whatever is checked out", "weg", ersetze("skill", "git push -u origin ergebnis/<name>", "git push")],
    ["the upload straight to main", "weg", ersetze("skill", '"Create a new branch for this commit and start a pull request"', '"Commit directly to the main branch"')],
    ["Claude merges", "weg", ersetze("skill", "the consultant merges once it is green", "then merge it with `gh pr merge --squash`")],
    ["Claude merges past the rule", "weg", ersetze("skill", "and open the pull request (`gh pr create`)", "and open the pull request (`gh pr create`), merged with `--admin` if the probe is slow")],
    ["the checklist without the branch", "weg", ersetze("skill", "- [ ] Everything goes through the branch `ergebnis/<name>` and a pull request, nothing straight to `main`.\n", "")],
    ["another plugin name", "manifest", json("pluginJson", (p) => (p.name = "miragon-hub-plugin"))],
    ["a version release-please does not know", "manifest", json("pluginJson", (p) => (p.version = "0.1.0"))],
    ["release-please does not bump plugin.json", "manifest", json("releaseConfig", (c) => delete c.packages["kits/hub/plugin"]["extra-files"])],
    ["the manifest points at the Hub repo", "manifest", json("pluginJson", (p) => (p.repository = "https://github.com/Miragon/miragon-hub"))],
];

for (const [was, bereich, kaputt] of GEGENPROBEN) {
    test(`broken copy, ${was}: the check reports ${bereich}`, () => {
        const fehler = pruefen(kaputt(echt));
        assert.ok(fehler.some((f) => f.startsWith(`${bereich}: `)), `${was}: ${JSON.stringify(fehler)}`);
    });
}
