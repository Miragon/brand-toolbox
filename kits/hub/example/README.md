# Kundenseite Stadtwerke Musterstadt

Die Seite von Miragon für Stadtwerke Musterstadt: die Ergebnisse unserer Zusammenarbeit, die Ansprechpartner bei Miragon und die Termine. Sie liegt unter https://stadtwerke-musterstadt.kunden.miragon.io hinter einem Passwort. Angelegt mit `npx @miragon/hub-template new` (Profil kunde), gebaut mit [VitePress](https://vitepress.dev) und `@miragon/docs-starter`.

## Was wo liegt

| Pfad | Was | Wer ändert es |
|---|---|---|
| `docs/index.md` | Startseite | ihr |
| `docs/ergebnisse/` | je Ergebnis eine Seite, die Liste in `index.md` | ihr |
| `docs/public/` | Bilder und Exporte, BPMN als SVG, Fotos unter `team/` | ihr |
| `docs/.vitepress/kundenseite.ts` | Name des Kunden und die Ansprechpartner bei Miragon | ihr |
| `docs/termine.md`, `docs/.vitepress/config.mts`, `docs/.vitepress/theme/`, `.github/workflows/ci.yml` | verwaltet von `@miragon/hub-template` | nicht von Hand, siehe „Aktualisieren“ |

## Inhalte pflegen

- **Ergebnisse:** eine Markdown-Seite in `docs/ergebnisse/`, verlinkt in `docs/ergebnisse/index.md`. Bilder und Exporte liegen in `docs/public/ergebnisse/` und stehen auf der Seite mit `![Beschreibung](/ergebnisse/datei.svg)`. BPMN nur als SVG, etwa mit `npx -y @miragon/bpmn-cli render modell.bpmn -o modell.svg`, nie die `.bpmn`-Datei.
- **Kein Rohmaterial:** keine Mitschnitte, Notizen, Rohdaten oder Modelle zum Bearbeiten. Was im Repo liegt, kann auf der Seite landen.
- **Nichts aus dem CRM:** keine internen Angaben, keine Stunden einzelner Berater, keine Beträge.
- **Ansprechpartner** in `docs/.vitepress/kundenseite.ts`: `name`, `role`, `mail`, `calUser` (Benutzername auf cal.miragon.io), `events` (Terminarten: `slug` wie im Link von Cal, `label` für den Knopf) und optional `photo` (Pfad unter `docs/public`, etwa `/team/vorname-nachname.webp`). Die Startseite zeigt sie, „Termine“ bietet dieselben zum Buchen an. Nur Berater, die dem Kunden im Hub zugeordnet sind.

## Vorschau

```bash
npm install
npm run dev
```

Lokal gibt es `/api/termine` nicht: Die Liste meldet, dass sie nicht lädt, und gebucht wird ohne Referenz. Eine Testbuchung landet im echten Kalender des Beraters.

## Veröffentlichen

Nicht aus diesem Repo: Seine CI baut nur, ohne Secrets. Ausgeliefert wird zentral, mit dem Workflow „Kundenseite ausliefern“ im zentralen Repo der Kundenseiten (Vorlage: `kits/hub/templates/auslieferung` in Miragon/brand-toolbox), Eingabe `repo` = `hub-stadtwerke-musterstadt`, gestartet von `main`. Er holt `main` dieses Repos, baut es in einem Job ohne Secrets und legt die Function `/api/termine` und die Header aus dem dort gepinnten `@miragon/hub-template` dazu. Ausgeliefert wird nur an die Site aus seiner Liste `kundenseiten.json`, und nur, wenn ihre Domain `stadtwerke-musterstadt.kunden.miragon.io` ist. Vor und nach dem Ausliefern müssen Seite und `/api/termine` unter dieser Domain ohne Passwort gesperrt sein. Sind sie es nicht, ersetzt er die Seite durch einen Platzhalter ohne Inhalt und scheitert. Bei der ersten Auslieferung steht der Platzhalter zuerst da.

## Einrichten

**Vor der ersten Kundenseite, einmal für alle:**

- Die Kundenseiten liegen in einem eigenen Team bei Netlify (Pro, für das Passwort). Mitglied sind nur der Bot der zentralen Auslieferung und wenige Admins, nie die Person, deren Token die Schulungen als Secret `NETLIFY_AUTH_TOKEN` der Organisation Miragon nutzen. Ein Token bei Netlify gilt für jede Site in jedem Team seiner Person: Wer es hat, liefert an jede Kundenseite aus, liest mit einer eigenen Function `KUNDENSEITE_SCHLUESSEL` und schaltet das Passwort ab. Geht kein eigenes Team, bleibt dieses Risiko für jedes Repo, das das Secret sieht. Dann sieht es zumindest kein Repo `hub-*` (Sichtbarkeit „Selected repositories“), und jede neue Schulung muss ihr Repo dem Secret hinzufügen, was ihre Anleitung noch nicht sagt.
- Das zentrale Repo ist eingerichtet (Kopf von `ausliefern.yml`).
- `https://*.kunden.miragon.io` steht in `istio.framing.allUsers` (Miragon/ops, `workloads/cal-diy/helmrelease.yaml`), sonst lädt Cal nicht im Rahmen.
- „Schutz prüfen“ unten ist an einer Wegwerf-Site bestanden.

**Je Kunde:**

1. **Paket und erster Commit:** `npm install --save-dev --save-exact @miragon/docs-starter`, `npm run build`, dann `git init` und committen.
2. **Repo:** immer neu und privat, `gh repo create Miragon/hub-stadtwerke-musterstadt --private --source . --push`. Nie ein Ergebnis-Repo (`hub-<kunde>` mit `rohmaterial/` und `hub.yml`) weiterverwenden, die Auslieferung bricht dort ab. Der App der zentralen Auslieferung Lesezugriff auf das Repo geben.
3. **Site bei Netlify ohne Git,** im Team der Kundenseiten: Add new project → Deploy manually, oder `netlify sites:create` im eigenen Terminal. Ohne Verbindung zu Git baut die Site nie selbst und hat keine Deploy Previews.
4. **Domain:** `stadtwerke-musterstadt.kunden.miragon.io` als Domain der Site (Primary domain), im DNS ein CNAME auf `<site>.netlify.app`, mit Zertifikat, bevor zum ersten Mal ausgeliefert wird: Die Auslieferung prüft den Schutz unter dieser Domain. Die Adresse unter netlify.app nie herausgeben. Wird die Site gelöscht, geht der Eintrag im DNS mit.
5. **Passwort:** setzt immer ein Mensch, nie ein Skript, nie die CI, nie Claude, und es steht nirgends im Repo. Je Site ein eigenes, nie ein Standard des Teams, sonst teilen sich Kunden eines.
   - Pro: Project configuration → General → Visitor access → Password Protection → Configure Password Protection → „Customize this site's protection settings“ → Basic password protection → **All deploys**.
   - Pro mit Credits: Project configuration → General → Visitor access → Project visibility → Edit visibility → „Customize this project's visibility“ → Password → **Production and previews**.
   - Oder im eigenen Terminal mit `netlify api updateSite`.
   - Nie „Previews only“ oder „Non-production deploys only“: Dann ist Production offen, und die Auslieferung bricht ab.
6. **Schlüssel:** im Hub in der Kundenakte ausstellen, bei Netlify unter Project configuration → Environment variables als `KUNDENSEITE_SCHLUESSEL` eintragen: „Contains secret values“, Scope nur **Functions**, ein Wert nur für **Production**. Er erscheint im Hub nur einmal und gehört in keinen Chat, kein Ticket und kein Transkript.
7. **Liste der Auslieferung:** `"hub-stadtwerke-musterstadt": "<Project ID>"` in `kundenseiten.json` des zentralen Repos (Project ID unter Project configuration → General), per Pull Request.
8. **Ausliefern** wie unter „Veröffentlichen“. Danach in einem privaten Fenster: https://stadtwerke-musterstadt.kunden.miragon.io fragt nach dem Passwort, `/termine` zeigt die Termine, und die Übersicht der Functions der Site nennt für `termine` die Region Frankfurt (`fra`, gesetzt im Code). Nennt sie eine andere, in den Einstellungen der Functions der Site Frankfurt wählen und neu ausliefern.

## Schutz prüfen

Pflicht vor der ersten Kundenseite: Ob das Passwort von Netlify auch Functions, ältere Deploys und Draft-Deploys schützt, steht nicht in der Doku von Netlify. An einer Wegwerf-Site, eingerichtet wie oben, in einem privaten Fenster und jeweils ohne Cookie:

- [ ] Die Seite und `/api/termine` fragen nach dem Passwort. Den Status ohne Passwort (`curl -s -o /dev/null -w '%{http_code}\n' https://<domain>/api/termine`) in `ausliefern.yml` als `GESCHUETZT` eintragen, falls er nicht 401 ist.
- [ ] Ein falsches Passwort wird abgelehnt.
- [ ] Der Permalink eines älteren Deploys (`<deploy-id>--<site>.netlify.app`) fragt nach dem Passwort.
- [ ] Ein Draft-Deploy aus dem eigenen Terminal fragt nach dem Passwort.
- [ ] `<site>.netlify.app` fragt nach dem Passwort oder leitet auf die Domain um.
- [ ] `/.netlify/functions/termine` antwortet 404.
- [ ] Eine Testbuchung unter „Termine“ steht nach höchstens zwei Minuten in der Liste, auch eine über „In einem eigenen Tab öffnen“. Cal lädt im Rahmen trotz `Referrer-Policy: same-origin`.
- [ ] Die Seite antwortet mit `X-Robots-Tag: noindex` und `Referrer-Policy: same-origin`.
- [ ] Das Log der Function nennt weder Schlüssel noch Referenz.

Trägt der Schutz nicht, geht keine Kundenseite live. Dann wird das Tor aus `@miragon/hub-template` umgebaut (ADR 0022 im Miragon Hub, Entscheidung 4).

## Schlüssel wechseln

Im Hub einen neuen ausstellen, bei Netlify den Wert von `KUNDENSEITE_SCHLUESSEL` ersetzen, neu ausliefern und erst dann den alten im Hub widerrufen. Die Function sieht einen neuen Wert erst nach einer Auslieferung. Nach dem Wechsel nicht auf einen älteren Deploy zurückrollen: Er bringt den alten Schlüssel mit, und `/api/termine` scheitert, bis wieder ausgeliefert ist.

## Aktualisieren

- **Theme und CalBooking:** `npm install --save-dev --save-exact @miragon/docs-starter@latest`.
- **Verwaltete Dateien:** `npx @miragon/hub-template@<Version> new stadtwerke-musterstadt --name "<Name>"` in einem leeren Ordner und die verwalteten Dateien aus der Tabelle oben herüberkopieren.
- **Function und Header** liegen nicht in diesem Repo. Sie kommen mit dem `@miragon/hub-template`, das das zentrale Repo pinnt.
