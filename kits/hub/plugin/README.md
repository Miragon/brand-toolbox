# miragon-hub (Claude Code plugin)

Skills for Miragon consultants who keep a customer page: the repo `Miragon/hub-<slug>` that [`hub-template new`](../packages/hub-template/README.md#customer-pages-profile-kunde) writes and Netlify publishes at `<slug>.on.miragon.io` behind a password.

## What's inside

| Skill | Invoke as | Purpose |
|---|---|---|
| `hub-ergebnis` | `/miragon-hub:hub-ergebnis` | Turns workshop notes, slides, a model or another work result into a German result page in `docs/ergebnisse/`, with its line in the list, pictures and PDFs in `docs/public/ergebnisse/`, models only as an image or PDF without the model inside (BPMN as SVG), Miro boards only as a link, every export read like the page, and nothing internal. It builds the page like the repo's CI, looks for model files in the whole repo and shows the preview before the pull request, which it opens from a branch of its own, never on `main`, and it says what the merge does: whatever reaches `main` is live at once. |

The skill is also **model-invoked**: in a customer page repo, "Schreib aus diesen Notizen zum Workshop vom 14. Oktober eine Ergebnisseite." is enough. What the page says stays the consultant's decision, and so does the merge.

## Only invented content until the contract allows it

Whether a customer's content may go to Claude is settled by the contract and the data processing agreement with the customer and with Anthropic. Until they allow it, use the skill with invented content only, for example to learn it or to fill a test repo.

## Install

The plugin reaches consultants through the central `Miragon/skills` marketplace (private, for Miragon staff):

```text
/plugin marketplace add Miragon/skills
/plugin install miragon-hub@miragon-agent-skills
```

Its entry there points at this folder. To try a change from a checkout of this repo, without the marketplace: `claude --plugin-dir kits/hub/plugin`.

**claude.ai:** upload the skill as a ZIP under *Customize → Skills* ("Code execution and file creation" must be on). The folder in the ZIP is named like the skill:

```bash
cd kits/hub/plugin/skills && zip -r hub-ergebnis.zip hub-ergebnis -x '*/.*'
```

There, Claude hands over the page, the list and the files as one ZIP with the repo's paths, and the consultant uploads its `docs` folder to a new branch on github.com, where the repo's CI runs the probe. The model check over the whole repo, `git status` and the preview do not run on that path. An uploaded skill does not update itself: upload the new ZIP after a change.

## Versioning

The version lives in [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json) and is bumped by release-please from `feat(miragon-hub): …` and `fix(miragon-hub): …` commits (tags `miragon-hub-plugin-vX.Y.Z`). It is not published to npm: the marketplace serves it from this repo, and Claude Code updates an installed plugin when the version changes.

## Tests

The skill follows the customer page template, so the template's tests check it (`npm test -w kits/hub/packages/hub-template`, [`test/skill.test.mjs`](../packages/hub-template/test/skill.test.mjs)):

- the paths, the example page and its line in the list match what `new` writes, its README and the example in [`kits/hub/example`](../example);
- each rule keeps its point, not only its heading (`REGELN` in [`test/skill.mjs`](../packages/hub-template/test/skill.mjs)): no prices or hours, roles instead of names, exports read like the page, links only to the site and Miro, no model file and no image with its model, no recordings, only invented content until the contract allows it, and what taking a page back really takes;
- the commands are those of the repo's CI and README, the model check names every ending `hub-template bauen` refuses (`MODELL_ENDUNGEN`) and also sees files not added yet, and `git status` lists every new file;
- it always works on the branch `ergebnis/<name>` and ends in a pull request, on claude.ai through github.com's upload to a new branch, never straight to `main`, which takes changes only through a pull request with a green probe; the consultant merges;
- nothing of the Miragon Hub's former results repos;
- each check against broken copies, so a check that cannot fail is noticed.

`npm run test:beispiel -w kits/hub/packages/hub-template` (after `npm run build -w kits/docs/packages/docs-starter`) builds the skill's example page in a new customer page and runs step 8 there: the probe stops on a missing picture or PDF, a dead link, a model file and an image with its Excalidraw scene, the model check finds model files outside `docs/` and with umlauts, and `git status` lists each new file. Change the template first, then the skill, in the same pull request.
