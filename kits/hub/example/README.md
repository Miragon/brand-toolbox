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

Nicht aus diesem Repo: Seine CI baut nur, ohne Secrets. Ausgeliefert wird zentral, mit dem Workflow „Kundenseite ausliefern“ im zentralen Repo der Kundenseiten (Vorlage: `kits/hub/templates/auslieferung` in Miragon/brand-toolbox), Eingabe `repo` = `hub-stadtwerke-musterstadt`, gestartet von `main`. Er holt `main` dieses Repos, baut es in einem Job ohne Secrets und legt die Function `/api/termine` und die Header aus dem dort gepinnten `@miragon/hub-template` dazu. Ausgeliefert wird nur an die Site aus seiner Liste `kundenseiten.json`, und nur, wenn ihre Domain `stadtwerke-musterstadt.kunden.miragon.io` ist. Ein `_redirects` im gebauten Stand bricht ihn ab, ebenso ein Stand ohne `index.html` (ohne `docs/index.md`) und `rohmaterial/` oder `hub.yml` auf `main` (siehe „Ergebnis-Repo umbauen“). Vor und nach dem Ausliefern ruft er Seite und `/api/termine` unter dieser Domain ohne Passwort ab. Es gilt der erste Fall, der zutrifft:

- **Nachweislich offen:** Eins antwortet mit 2xx, oder `/api/termine` mit dem JSON der Function, gleich mit welchem Status und gleich, was das andere antwortet. Er ersetzt die Seite durch einen Platzhalter ohne Inhalt und scheitert.
- **Geschützt:** Beide antworten vollständig mit dem Status des Passworts. Er liefert aus.
- **Nicht eindeutig geschützt:** alles andere, auch wenn nur eins so antwortet: keine oder eine abgebrochene Antwort (DNS, Zertifikat, Zeitüberschreitung, auch nach dem Status des Passworts), 5xx, ein 3xx oder 4xx, der nicht der Status des Passworts ist, etwa 404 oder 429. Vor dem Ausliefern bricht er ab, und der bisherige Stand bleibt online. Nach dem Ausliefern scheitert er nur: Dann in einem privaten Fenster prüfen, ob Seite und `/api/termine` nach dem Passwort fragen.

## Einrichten

**Vor der ersten Kundenseite, einmal für alle:**

- Die Kundenseiten liegen im Team von Miragon bei Netlify (Pro, für das Passwort), neben den Schulungen. Das Org-Secret `NETLIFY_AUTH_TOKEN`, mit dem die Schulungen ausliefern, steht auf „Selected repositories“: nur die Repos der Schulungs-Hubs, nie ein Repo `hub-<slug>` und nie das zentrale Repo, das sein eigenes Token hat. Jede neue Schulung fügt ihr Repo dem Secret hinzu, ihre Anleitung (`NETLIFY.md`) nennt den Schritt. Restrisiko: Ein Token bei Netlify gilt für jede Site im Team. Wer in einem Schulungs-Repo schreiben darf oder eine Abhängigkeit seines Builds kontrolliert, kann mit dem Secret an jede Kundenseite ausliefern, mit einer eigenen Function `KUNDENSEITE_SCHLUESSEL` lesen und das Passwort abschalten. Ebenso kann jedes Mitglied des Teams je nach Rolle jede Kundenseite ändern, auch ihr Passwort abschalten: Das Team hat darum wenige Mitglieder, jedes mit der kleinsten Rolle, die es braucht. Dagegen stehen nur die Sichtbarkeit des Secrets, wer in diesen Repos schreiben darf, und wer im Team Mitglied ist.
- Das zentrale Repo ist eingerichtet (Kopf von `ausliefern.yml`). Es liefert mit dem Token eines eigenen Bot-Nutzers im Team von Miragon bei Netlify aus, der vermutlich einen Platz im Team kostet. Das Token hat ein Ablaufdatum und liegt im GitHub Environment `kundenseiten` des zentralen Repos. Vor dem Ablauf trägt ein Mensch ein neues ein, sonst scheitert jede Auslieferung, bevor sie etwas ändert.
- `https://*.kunden.miragon.io` steht in `istio.framing.allUsers` (Miragon/ops, `workloads/cal-diy/helmrelease.yaml`), sonst lädt Cal nicht im Rahmen.
- „Schutz prüfen“ unten ist an einer Wegwerf-Site bestanden.

**Je Kunde:**

1. **Paket und erster Commit:** Gibt es schon ein Ergebnis-Repo `Miragon/hub-stadtwerke-musterstadt` aus dem Miragon Hub, wird es weiterverwendet: „Ergebnis-Repo umbauen“ unten, dann weiter mit Schritt 3. Sonst `npm install --save-dev --save-exact @miragon/docs-starter`, `npm run build`, dann `git init` und committen.
2. **Repo:** neu und privat, `gh repo create Miragon/hub-stadtwerke-musterstadt --private --source . --push`. Der App der zentralen Auslieferung Lesezugriff auf das Repo geben, dem Org-Secret `NETLIFY_AUTH_TOKEN` nie.
3. **Site bei Netlify ohne Git,** im Team von Miragon: Add new project → Deploy manually, mit einem Ordner, in dem nur eine leere `index.html` liegt, nie mit dem Inhalt der Seite. Oder im eigenen Terminal `netlify sites:create` und `netlify deploy --prod --dir <Ordner>` mit demselben Ordner. Ohne Verbindung zu Git baut die Site nie selbst und hat keine Deploy Previews. Den ersten Deploy braucht die Auslieferung: Eine Site ohne Deploy antwortet womöglich mit 404 statt mit dem Status des Passworts, dann bricht sie ab.
4. **Domain:** `stadtwerke-musterstadt.kunden.miragon.io` als Domain der Site (Primary domain), im DNS ein CNAME auf `<site>.netlify.app`, mit Zertifikat, bevor zum ersten Mal ausgeliefert wird: Die Auslieferung prüft den Schutz unter dieser Domain und bricht ab, solange sie nicht antwortet. Die Adresse unter netlify.app nie herausgeben. Wird die Site gelöscht, geht der Eintrag im DNS mit.
5. **Passwort:** setzt immer ein Mensch, nie ein Skript, nie die CI, nie Claude. Je Site ein eigenes, nie ein Standard des Teams: Sonst teilen sich Kunden eines, und die Schulungen im selben Team stünden auch dahinter. Es liegt im Tresor „Kundenseiten“ im Passwortmanager von Miragon, nie im Repo, nie im Hub, nie bei Claude. Aufbewahren, weitergeben und wechseln: siehe „Passwort“.
   - Pro: Project configuration → General → Visitor access → Password Protection → Configure Password Protection → „Customize this site's protection settings“ → Basic password protection → **All deploys**.
   - Pro mit Credits: Project configuration → General → Visitor access → Project visibility → Edit visibility → „Customize this project's visibility“ → Password → **Production and previews**.
   - Oder im eigenen Terminal mit `netlify api updateSite`.
   - Nie „Previews only“ oder „Non-production deploys only“: Dann ist Production offen, und die Auslieferung ersetzt sie durch den Platzhalter.
6. **Schlüssel:** im Hub in der Kundenakte ausstellen, bei Netlify unter Project configuration → Environment variables als `KUNDENSEITE_SCHLUESSEL` eintragen: „Contains secret values“, Scope nur **Functions**, ein Wert nur für **Production**. Er erscheint im Hub nur einmal und gehört in keinen Chat, kein Ticket und kein Transkript.
7. **Liste der Auslieferung:** `"hub-stadtwerke-musterstadt": "<Project ID>"` in `kundenseiten.json` des zentralen Repos (Project ID unter Project configuration → General), per Pull Request.
8. **Ausliefern** wie unter „Veröffentlichen“. Danach in einem privaten Fenster: https://stadtwerke-musterstadt.kunden.miragon.io fragt nach dem Passwort, `/termine` zeigt die Termine, und die Übersicht der Functions der Site nennt für `termine` die Region Frankfurt (`fra`, gesetzt im Code). Nennt sie eine andere, in den Einstellungen der Functions der Site Frankfurt wählen und neu ausliefern.

## Ergebnis-Repo umbauen

Hat Stadtwerke Musterstadt schon ein Ergebnis-Repo `Miragon/hub-stadtwerke-musterstadt` aus dem Miragon Hub, mit `ergebnisse/`, `rohmaterial/` und `hub.yml`, wird es diese Kundenseite. Name und Historie bleiben. Einmal, in einem Pull Request:

1. Das Repo klonen und den Inhalt dieses Ordners, wie `hub-template new` ihn geschrieben hat, hineinkopieren, etwa `cp -R hub-stadtwerke-musterstadt/. <Klon>/`. Dieses README ersetzt das alte. Im Klon `npm install --save-dev --save-exact @miragon/docs-starter`.
2. Jedes freigegebene Ergebnis (`publish: true` in seiner `ergebnis.md`) wird eine Seite in `docs/ergebnisse/`, wie unter „Inhalte pflegen“: die Notiz als Text, von den Dateien nur die aus `dateien`, Modelle nur als Bild oder PDF (BPMN als SVG), nie die Modelldatei selbst. Ergebnisse mit `publish: false` hat der Kunde nie gesehen, sie kommen nicht auf die Seite.
3. `git rm -r --ignore-unmatch ergebnisse rohmaterial hub.yml`, auch wenn einer davon fehlt, etwa `ergebnisse/` in einem Repo ohne Ergebnisse. In der Historie bleiben sie, gebaut wird nur `docs/`.
4. `npm run build`, Pull Request auf `main`. Nach dem Merge der App der zentralen Auslieferung Lesezugriff auf das Repo geben, dem Org-Secret `NETLIFY_AUTH_TOKEN` nie, dann weiter unter „Einrichten“ mit Schritt 3.

Solange `rohmaterial/` oder `hub.yml` auf `main` liegen, bricht die zentrale Auslieferung ab, bevor sie baut: So geht kein Ergebnis-Repo vor dem Umbau online. Die Prüfung kennt nur diese beiden Namen im Wurzelverzeichnis und ersetzt nicht den Blick darauf, was in `docs/` liegt.

## Schutz prüfen

Pflicht vor der ersten Kundenseite: Ob das Passwort von Netlify auch Functions, ältere Deploys und Draft-Deploys schützt, steht nicht in der Doku von Netlify. An einer Wegwerf-Site, eingerichtet wie oben, in einem privaten Fenster und jeweils ohne Cookie:

- [ ] Die Seite und `/api/termine` fragen nach dem Passwort. Den Status ohne Passwort auf beiden messen (`curl -s -o /dev/null -w '%{http_code}\n' https://<domain>/`, ebenso mit `/api/termine`) und in `ausliefern.yml` als `GESCHUETZT` eintragen, falls er nicht 401 ist. Er muss auf beiden derselbe sein, ein 3xx oder 4xx, aber nicht 404. Ist er ein 2xx oder je Pfad ein anderer, kann die Auslieferung eine geschützte Seite nicht von einer offenen unterscheiden, und der Schutz trägt für sie nicht. Ein 404 heißt meist, dass die Site noch keinen Deploy hat: erst Einrichten, Schritt 3, dann neu messen. Als `GESCHUETZT` nimmt die Auslieferung 404 nicht an, denn so antwortet womöglich auch eine Site ohne Deploy und ohne Passwort.
- [ ] Der 31. Abruf von `/api/termine` in einer Minute ohne Passwort bekommt `GESCHUETZT` oder 429. Mit 429 zählt Netlify das Rate Limit der Function vor dem Passwort: Die Auslieferung wertet das als nicht eindeutig geschützt und bricht in dieser Minute ab. Das Ergebnis neben `GESCHUETZT` in `ausliefern.yml` festhalten.
- [ ] Mit abgeschaltetem Passwort ausgeliefert: Der Lauf meldet die Seite als offen, Production zeigt den Platzhalter, und der Lauf scheitert. Danach das Passwort wieder setzen und neu ausliefern.
- [ ] Mit einer Domain ohne Eintrag im DNS ausgeliefert, einmal vor Schritt 4 und einmal nach einer Auslieferung mit entferntem Eintrag, sobald seine TTL abgelaufen ist: Der Lauf bricht jeweils vor dem Deploy ab, und die Deploys der Site bei Netlify bleiben, wie sie waren.
- [ ] Ein falsches Passwort wird abgelehnt.
- [ ] Der Permalink eines älteren Deploys (`<deploy-id>--<site>.netlify.app`) fragt nach dem Passwort.
- [ ] Ein Draft-Deploy aus dem eigenen Terminal fragt nach dem Passwort.
- [ ] `<site>.netlify.app` fragt nach dem Passwort oder leitet auf die Domain um.
- [ ] `/.netlify/functions/termine` antwortet 404.
- [ ] Eine Testbuchung unter „Termine“ steht nach höchstens zwei Minuten in der Liste, auch eine über „In einem eigenen Tab öffnen“. Cal lädt im Rahmen trotz `Referrer-Policy: same-origin`.
- [ ] Die Seite antwortet mit `X-Robots-Tag: noindex` und `Referrer-Policy: same-origin`.
- [ ] Das Log der Function nennt weder Schlüssel noch Referenz.
- [ ] Nach einem Wechsel des Passworts wird das alte abgelehnt, und ein Browser, der mit dem alten angemeldet war, fragt wieder nach dem Passwort.

Trägt der Schutz nicht, geht keine Kundenseite live. Dann wird das Tor aus `@miragon/hub-template` umgebaut (ADR 0022 im Miragon Hub, Entscheidung 4).

## Passwort

Wer es kennt, sieht alles auf der Seite, auch alle anstehenden Termine des Kunden mit Datum, Uhrzeit, Dauer und Berater.

- **Aufbewahren:** im gemeinsamen Tresor „Kundenseiten“ im Passwortmanager von Miragon, auf den die Account Owner und die Admins Zugriff haben. Nie im Repo, nie im Hub, nie bei Claude. Wer den Tresor öffnet, sieht auch die Passwörter der anderen Kundenseiten.
- **Setzen:** immer ein Mensch bei Netlify, wie unter Einrichten, Schritt 5, und gleich im Tresor ablegen. Nie ein Skript, nie die CI, nie Claude.
- **Weitergeben:** Der Account Owner nimmt es aus dem Tresor und schickt den Personen beim Kunden die Adresse https://stadtwerke-musterstadt.kunden.miragon.io per Mail und das Passwort auf einem zweiten Weg, am Telefon oder im Chat. Nie beide in derselben Nachricht.
- **Wechseln:** sobald eine Person den Kunden verlässt, sonst einmal im Jahr. Ein Mensch setzt bei Netlify ein neues wie in Schritt 5, ersetzt es im Tresor und prüft in einem privaten Fenster, dass das alte abgelehnt wird und das neue die Seite öffnet. Dann gibt der Account Owner es den übrigen Personen beim Kunden wie oben weiter.

## Schlüssel wechseln

Im Hub einen neuen ausstellen, bei Netlify den Wert von `KUNDENSEITE_SCHLUESSEL` ersetzen, neu ausliefern und erst dann den alten im Hub widerrufen. Die Function sieht einen neuen Wert erst nach einer Auslieferung. Nach dem Wechsel nicht auf einen älteren Deploy zurückrollen: Er bringt den alten Schlüssel mit, und `/api/termine` scheitert, bis wieder ausgeliefert ist.

## Aktualisieren

- **Theme und CalBooking:** `npm install --save-dev --save-exact @miragon/docs-starter@latest`.
- **Verwaltete Dateien:** `npx @miragon/hub-template@<Version> new stadtwerke-musterstadt --name "<Name>"` in einem leeren Ordner und die verwalteten Dateien aus der Tabelle oben herüberkopieren.
- **Function und Header** liegen nicht in diesem Repo. Sie kommen mit dem `@miragon/hub-template`, das das zentrale Repo pinnt.
