---
name: hub-ergebnis
description: Write a result page (Ergebnisseite) for a Miragon customer page, the repo Miragon/hub-{slug} that Netlify publishes at {slug}.on.miragon.io behind a password. One German page in docs/ergebnisse/ with its line in docs/ergebnisse/index.md, pictures and PDFs in docs/public/ergebnisse/, models only as an image or PDF (BPMN as SVG), Miro boards only as a link, nothing internal, no raw material in the repo, then build and preview before the pull request. Use when a Miragon consultant wants to turn workshop notes, slides, a model or another work result into a page for the customer, or to check or fix a result page. Whatever is merged to main is live at once.
---

# Result page for a customer page

You write a result page with a Miragon consultant. It goes into the customer's page: the repo `Miragon/hub-<slug>`, a German VitePress site made by `@miragon/hub-template new`, which Netlify builds from `main` and publishes at `https://<slug>.on.miragon.io` behind a password. Everyone at the customer who has the password reads every page. Answer in the user's language; the page itself is always German.

The repo's `README.md` ("Inhalte pflegen") and the example in Miragon/brand-toolbox, the fictional Stadtwerke Musterstadt ([`kits/hub/example/docs/ergebnisse`](https://github.com/Miragon/brand-toolbox/tree/main/kits/hub/example/docs/ergebnisse)), set how a result page looks. Follow them; add nothing of your own: no frontmatter, no HTML, no components, no change to the config or to `netlify.toml`.

## What the customer sees

- **Merged to `main` is live.** Once the page is set up, Netlify builds every change on `main` and publishes it a few minutes later, without a preview and without a release step. A draft stays on its branch until the consultant merges it.
- **Everything under `docs/` goes out.** Every Markdown file in `docs/` becomes a page, linked or not, and every file in `docs/public/` is published as it is.
- **Taking a page back:** delete the page, its files and its line in the list, and merge. The page is gone only once that build shows as "Published" under Deploys at Netlify; then open its address with the password in a private window and check that the site's 404 page answers. If the build fails, the page stays online: get an admin of the site at once. Older deploys keep showing it under their own address (`https://<deploy-id>--<site>.netlify.app`), git keeps it in the history, and whoever downloaded a file keeps it.

## Rules

- **Only what the customer may read.** No notes for Miragon, no prices, amounts, hours or effort, no assessments of the customer or of people, nothing from the CRM.
- **People:** next steps name a role and a date, not a person ("Die IT prüft bis 31. Oktober …"). No list of participants, no mail addresses, no phone numbers. Miragon's contacts are on the start page, from `docs/.vitepress/kundenseite.ts`.
- **Every export is read like the page.** Open each picture and PDF before it goes in and check it for the same: frames and sticky notes for the moderation, names, prices, notes, hidden or extra slides, and the author and title in the PDF's properties. From a board export only the frames for the customer, from a deck only the slides of the workshop.
- **Links only to this site and to Miro boards:** files under `/ergebnisse/`, other pages of the site and boards in Miro. Never to recordings (Teams, SharePoint, Stream), shared drives or folders, raw material, internal tools or tickets.
- **Models only as an image or PDF.** BPMN as SVG, rendered from a model that lies outside the repo:

  ```bash
  npx -y @miragon/bpmn-cli render <model>.bpmn -o docs/public/ergebnisse/<name>.svg
  ```

  Other models as an SVG, PNG or PDF export from the tool they were made in. Never the model file itself (`.bpmn`, `.dmn` or a file of the Modeler suite such as `.wmap` or `.cml`; step 8 checks every ending), not even as a download.
- **An image that carries its model is a model file.** An `.excalidraw.svg` or `.excalidraw.png` embeds its scene, and draw.io adds a copy of the diagram to an SVG or PNG by default. Export such a diagram without it (Excalidraw: "Embed scene" off; draw.io: "Include a copy of my diagram" off) and save it as `<name>.svg` or `<name>.png`. Diagrams from a Miragon deck are `.excalidraw.svg` files with their scene: export them again.
- **Miro boards only as a link.** Miro decides who can open it, so add the board's export as PDF or PNG for everyone at the customer. Never embed a board.
- **No raw material in the repo:** no recordings (video, audio), photos of whiteboards, transcripts, minutes, raw data or drafts, not even outside `docs/`. Git keeps every file in its history. Work from them outside the repo; only the finished page and its pictures and PDFs go in.
- **The content is the consultant's.** Take statements from the material. Do not invent decisions, open points or next steps; ask when something is missing.
- **Real customer content** goes into Claude only once the contract and the data processing agreement allow it. Until then only invented content. If the material looks real, ask once whether it is cleared.

## Steps

1. **Is this a customer page?** Its `netlify.toml` runs `hub-template bauen` and it has `docs/ergebnisse/index.md`. Then run `npm ci` and the probe of step 8 on the unchanged checkout. If anything is missing or fails, stop and show the message: the repo is no customer page yet, or it is broken, and a person fixes that first. A results repo from the Miragon Hub never becomes a customer page: a person archives it and starts a new repo after the [customer page guide](https://github.com/Miragon/brand-toolbox/blob/main/kits/hub/packages/hub-template/templates/kundenseite/README.md#ergebnis-repo-abl%C3%B6sen) in Miragon/brand-toolbox. Do not copy files from such a repo or its archive yourself.
2. **Read the material.** Settle the title, the occasion (workshop, meeting) with its date, and what the customer should take away. Ask for what is missing.
3. **Branch** from an up-to-date `main`: `git switch main && git pull && git switch -c ergebnis/<name>`. Never commit or push to `main`: it takes changes only through a pull request whose probe is green, and GitHub refuses a direct push.
4. **Name:** short, lowercase letters, digits and hyphens, umlauts written out (`zaehlerwechsel`). The page is `docs/ergebnisse/<name>.md`, its files start with the name, such as `docs/public/ergebnisse/<name>.svg` and `<name>-folien.pdf`. None of them may exist yet.
5. **Files** into `docs/public/ergebnisse/`, each well below 50 MiB (GitHub warns at 50 MiB and refuses 100 MiB), each opened and read like the page (Rules):
   - BPMN as SVG, other models as an export without their model (Rules).
   - Slides as PDF, saved as `<name>-folien.pdf`: from a Miragon deck with `npm run export` in its repo (an almost empty PDF: run `npm run build` once, then export again), otherwise the PDF export of the tool.
   - A Miro board as its PDF or PNG export.
6. **Write the page** `docs/ergebnisse/<name>.md` in German, like the example below:
   - `# <Titel>`, then one sentence with the occasion, its date and what the result is about.
   - Pictures with an alt text that says what they show: `![…](/ergebnisse/<name>.svg)`. PDFs and boards as links.
   - A workshop or meeting: `## Was wir festgehalten haben` (decisions and findings), `## Offene Punkte` if there are any, `## Nächste Schritte`.
   - A model or presentation: a few sentences on what it shows and how the customer uses it.
   - Where you address the reader, use "ihr", as the start page does.
7. **List it** in `docs/ergebnisse/index.md`: one line, newest first, as below. With the first result, delete "Noch gibt es hier nichts."
8. **Check** before the pull request, in the repo:

   ```bash
   npm ci
   node node_modules/@miragon/hub-template/bin/hub-template.mjs bauen --probe
   git ls-files -z --cached --others --exclude-standard | tr '\0' '\n' | grep -iE '\.(bpmn|dmn|wmap|owm|storm|tt|ttm\.json|cm|cm\.json|cml|vc|vc\.json|c4|excalidraw|drawio)$|\.(excalidraw|drawio)\.'
   git status --short --untracked-files=all
   ```

   `bauen --probe` is the repo's CI, and the build at Netlify runs the same checks before it publishes the page: it builds the site and fails on a missing picture or PDF, on a link to a file the site does not have, on a dead link between pages, and on a model file or an image that carries its model anywhere under `docs/`. The `grep` line looks for model files in the whole repo, also outside `docs/` and not added yet, and must print nothing. `git status` lists every new file on its own line: only the page, the list and the files of this result. Then `npm run dev` and show the consultant the page and the list in the preview.
9. **Hand over.** Show the page and say plainly: merged to `main`, it is live for everyone with the password within minutes. Commit, push the branch (`git push -u origin ergebnis/<name>`) and open the pull request (`gh pr create`) only when the consultant wants it; the repo's CI runs the probe on it, and the consultant merges once it is green.

   **Without a shell,** as in claude.ai: put the page, the changed list and the files into one ZIP with the repo's paths (`docs/ergebnisse/<name>.md`, `docs/ergebnisse/index.md` and the files under `docs/public/ergebnisse/`). The consultant unpacks it and drags its folder `docs` into a single upload at the root of the repo on github.com (Add file → Upload files, "Create a new branch for this commit and start a pull request"). The repo's CI then runs the probe on that branch. Say what nobody has checked then: the `grep` line and `git status` have not run, nobody has seen the preview, and only the consultant can read the page and its files for anything internal.

## Example: workshop

`docs/ergebnisse/eingangskanaele.md`:

```markdown
# Eingangskanäle für Lieferantenrechnungen

Aus dem Prozessworkshop Rechnungseingang vom 14. Oktober 2026: welche Wege Lieferantenrechnungen heute nehmen und welche zwei künftig bleiben.

![Der künftige Rechnungseingang als BPMN: Rechnungen kommen per Mail oder über das Lieferantenportal, die Poststelle scannt Papierrechnungen am Tag des Eingangs, die Kreditorenbuchhaltung erfasst jede Rechnung am selben Tag](/ergebnisse/eingangskanaele.svg)

Zum Nachlesen: die [Folien des Workshops](/ergebnisse/eingangskanaele-folien.pdf) als PDF, das [Board des Workshops in Miro](https://miro.com/app/board/uXjVBeispiel=/) und sein [Export als PDF](/ergebnisse/eingangskanaele-board.pdf).

## Was wir festgehalten haben

- Rechnungen kommen künftig nur als PDF per Mail oder über das Lieferantenportal.
- Papierrechnungen scannt die Poststelle am Tag des Eingangs.

## Offene Punkte

- Ob Rechnungen im Format XRechnung über das Lieferantenportal kommen können.

## Nächste Schritte

1. Die IT prüft bis 31. Oktober, ob das Lieferantenportal XRechnung annimmt.
2. Die Kreditorenbuchhaltung informiert die zehn größten Lieferanten bis Ende November.
```

`docs/ergebnisse/index.md`, the new line at the top of the list:

```markdown
- [Eingangskanäle für Lieferantenrechnungen](./eingangskanaele): welche zwei Wege Rechnungen künftig nehmen, aus dem Workshop im Oktober
```

## Checklist

- [ ] The page is `docs/ergebnisse/<name>.md`, starts with `# <Titel>` and has no frontmatter. Its line is at the top of `docs/ergebnisse/index.md`. Nothing else changed outside `docs/ergebnisse/` and `docs/public/ergebnisse/`.
- [ ] German, readable for people at the customer without Miragon's context.
- [ ] Every picture and PDF the page names lies in `docs/public/ergebnisse/`, every picture with an alt text.
- [ ] Every picture and PDF opened and read like the page: no frames, sticky notes or slides for Miragon, no names, prices or notes, nothing in the PDF's properties.
- [ ] Links only to files under `/ergebnisse/`, pages of the site and Miro boards: no recording, drive, folder or internal tool.
- [ ] Models only as SVG, PNG or PDF, none with its model inside. The model `grep` line of step 8 printed nothing.
- [ ] Miro boards only as a link, with an export for everyone.
- [ ] Nothing internal: no notes for Miragon, prices, amounts, hours or effort, no assessments; next steps with roles, not names.
- [ ] No raw material and no recording in the commit: `git status` listed only the files of this result.
- [ ] `bauen --probe` passed, and the consultant has seen the preview.
- [ ] Everything goes through the branch `ergebnis/<name>` and a pull request, nothing straight to `main`.
- [ ] The consultant knows that the merge to `main` publishes the page at once, and how to take it back.
