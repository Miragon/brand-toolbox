# Kundenseite Stadtwerke Musterstadt

Die Seite von Miragon für Stadtwerke Musterstadt: die Ergebnisse unserer Zusammenarbeit, die Ansprechpartner bei Miragon und die Termine. Sie liegt unter https://stadtwerke-musterstadt.on.miragon.io hinter einem Passwort, Netlify baut sie aus `main` dieses Repos. Angelegt mit `npx @miragon/hub-template new` (Profil kunde), gebaut mit [VitePress](https://vitepress.dev) und `@miragon/docs-starter`.

## Was wo liegt

| Pfad | Was | Wer ändert es |
|---|---|---|
| `docs/index.md` | Startseite | ihr |
| `docs/ergebnisse/` | je Ergebnis eine Seite, die Liste in `index.md` | ihr |
| `docs/public/` | Bilder und Exporte, BPMN als SVG, Fotos unter `team/` | ihr |
| `docs/.vitepress/kundenseite.ts` | Name des Kunden und die Ansprechpartner bei Miragon | ihr |
| `netlify.toml` | Build bei Netlify, mit dem Status `GESCHUETZT` | nur `GESCHUETZT`, siehe „Einrichten“ |
| `docs/termine.md`, `docs/.vitepress/config.mts`, `docs/.vitepress/theme/`, `.github/workflows/ci.yml`, sonst `netlify.toml` | verwaltet von `@miragon/hub-template` | nicht von Hand, siehe „Aktualisieren“ |

## Inhalte pflegen

- **Ergebnisse:** eine Markdown-Seite in `docs/ergebnisse/`, verlinkt in `docs/ergebnisse/index.md`. Bilder und Exporte liegen in `docs/public/ergebnisse/` und stehen auf der Seite mit `![Beschreibung](/ergebnisse/datei.svg)`. BPMN nur als SVG, etwa mit `npx -y @miragon/bpmn-cli render modell.bpmn -o modell.svg`, nie die `.bpmn`-Datei.
- **Modelle nur als Bild oder PDF ohne Modell:** Ein Bild, das sein Modell mitführt, gilt als Modelldatei: `.excalidraw.svg` und `.excalidraw.png` mit eingebetteter Szene, SVG und PNG aus draw.io mit „Include a copy of my diagram“. Solche Diagramme ohne Szene oder Kopie exportieren und als `<name>.svg` ablegen. Der Build bricht bei Modelldateien unter `docs/` ab, auch bei solchen Bildern, und bei Links auf eine eigene Datei, die es nicht gibt, etwa eine fehlende PDF.
- **Kein Rohmaterial:** keine Mitschnitte, Notizen, Rohdaten oder Modelle zum Bearbeiten. Was im Repo liegt, kann auf der Seite landen.
- **Exporte wie die Seite lesen:** jedes Bild und jede PDF vor dem Ablegen öffnen und auf Internes prüfen, auch Rahmen für die Moderation, Namen, ausgeblendete Folien und die Eigenschaften der PDF. Links nur auf Dateien unter `/ergebnisse/`, Seiten dieser Kundenseite und Boards in Miro, nie auf Mitschnitte, Ablagen oder interne Werkzeuge.
- **Mit Claude:** Der Skill `hub-ergebnis` schreibt aus Notizen, Folien oder einem Modell eine Ergebnisseite nach diesen Regeln, baut sie zur Probe und zeigt die Vorschau, bevor ein Pull Request entsteht. In Claude Code einmal `/plugin marketplace add Miragon/skills` und `/plugin install miragon-hub@miragon-agent-skills`, dann im Klon dieses Repos etwa: „Schreib aus diesen Notizen zum Workshop vom 14. Oktober eine Ergebnisseite.“ Was nach `main` kommt, ist sofort online.
- **Nichts aus dem CRM:** keine internen Angaben, keine Stunden einzelner Berater, keine Beträge.
- **Ansprechpartner** in `docs/.vitepress/kundenseite.ts`: `name`, `role`, `mail`, `calUser` (Benutzername auf cal.miragon.io), `events` (Terminarten: `slug` wie im Link von Cal, `label` für den Knopf) und optional `photo` (Pfad unter `docs/public`, etwa `/team/vorname-nachname.webp`). Die Startseite zeigt sie, „Termine“ bietet dieselben zum Buchen an. Nur Berater, die dem Kunden im Hub zugeordnet sind.

## Vorschau

```bash
npm install
npm run dev
```

Lokal gibt es `/api/termine` nicht: Die Liste meldet, dass sie nicht lädt, und gebucht wird ohne Referenz. Eine Testbuchung landet im echten Kalender des Beraters.

## Veröffentlichen

Netlify baut `main` dieses Repos selbst und veröffentlicht sofort, verbunden über die GitHub App von Netlify. Andere Branches und Pull Requests baut Netlify nicht: Deploy Previews und Branch Deploys sind aus, und `netlify.toml` lässt sie scheitern, falls sie doch jemand einschaltet. Pull Requests prüft die CI dieses Repos mit einem Probebau (`hub-template bauen --probe`), ohne Secrets und ohne Netlify. Dieses Repo braucht und sieht kein Token für Netlify.

Den Build bei Netlify macht `hub-template bauen` aus dem `@miragon/hub-template`, das dieses Repo pinnt (`netlify.toml`). Alles, was Netlify veröffentlicht, schreibt er selbst nach `.kundenseite/`. Er bricht ab, bevor er etwas abruft oder baut, wenn

- Netlify nicht für Production baut, also für eine Deploy Preview oder einen Branch Deploy,
- der Build `KUNDENSEITE_SCHLUESSEL` sieht: Dann gilt der Schlüssel als offengelegt (siehe „Einrichten“, Schritt 7),
- `netlify.toml` nicht die aus dem gepinnten `@miragon/hub-template` ist, bis auf den Wert von `GESCHUETZT`: Netlify liest daraus, was es baut und veröffentlicht, Weiterleitungen, Header und Plugins eingeschlossen, auch je Kontext,
- das Repo ein Verzeichnis `netlify/` hat oder etwas unter `.netlify/` versioniert: Netlify veröffentlichte Functions, Weiterleitungen und Einstellungen von dort mit jedem Deploy, auch mit dem Platzhalter,
- `GESCHUETZT` gesetzt, aber kein 3xx oder 4xx außer 404 ist.

Ist `GESCHUETZT` leer, veröffentlicht er nur den Platzhalter („Diese Seite ist gerade nicht verfügbar.“), ohne Inhalt und ohne Function. Dafür ruft er nichts ab und prüft weder Domain noch Repo, denn der Platzhalter enthält nichts aus dem Repo: So hat schon der erste Build einer neuen Site einen Deploy, noch bevor sie ihre Domain hat. Ist `GESCHUETZT` gesetzt, bricht er ab, wenn die Hauptdomain der Site nicht `stadtwerke-musterstadt.on.miragon.io` ist, und ruft sonst die Seite und `/api/termine` unter der Domain ohne Passwort ab, mit einer Frist von 20 Sekunden je Abruf. Es gilt der erste Fall, der zutrifft:

- **Nachweislich offen:** Eins antwortet mit 2xx, oder `/api/termine` mit dem JSON der Function, gleich mit welchem Status und gleich, was das andere antwortet. Netlify veröffentlicht den Platzhalter, ohne Function, auch wenn das Repo noch ein Ergebnis-Repo ist. Der Build gilt bei Netlify als gelungen, sein Log nennt den Grund.
- **Geschützt:** Beide antworten vollständig mit `GESCHUETZT`. Er bricht ab, wenn das Repo noch `rohmaterial/` oder `hub.yml` enthält (siehe „Ergebnis-Repo umbauen“) oder unter `docs/` eine Modelldatei oder ein Bild mit seinem Modell liegt (siehe „Inhalte pflegen“). Sonst baut er die Seite (`npm run build`) und bricht ab, wenn der Stand keine `index.html` hat (ohne `docs/index.md`), ein `_redirects` enthält oder auf eine eigene Datei verlinkt, die er nicht hat. Sonst legt er die Function `/api/termine` und die Header (`noindex`, `Referrer-Policy: same-origin`) aus dem Paket dazu, und Netlify veröffentlicht die Seite.
- **Nicht eindeutig geschützt:** alles andere, auch wenn nur eins so antwortet: keine oder eine abgebrochene Antwort (DNS, Zertifikat, Zeitüberschreitung, auch nach dem Status), 5xx, ein 3xx oder 4xx, der nicht `GESCHUETZT` ist, etwa 404 oder 429. Der Build scheitert, und Netlify behält den bisherigen Deploy.

Geprüft wird vor dem Veröffentlichen, danach nicht mehr: Was sich nach einem Build ändert, sieht erst der nächste. Zurückrollen auf einen älteren Deploy (Deploys → der Deploy → Publish deploy) baut nicht und prüft darum nichts. Eine `netlify.toml`, die `hub-template bauen` gar nicht mehr aufruft, prüft nur noch die CI: Netlify führte aus, was darin steht.

Restrisiko: Netlify baut mit dem Code dieses Repos und seiner Abhängigkeiten. Wer hier schreiben darf oder eine Abhängigkeit des Builds kontrolliert, kann die Prüfung umgehen und eine eigene Function veröffentlichen, die `KUNDENSEITE_SCHLUESSEL` liest. Dagegen stehen nur, wer hier schreiben darf (nur Miragon), und die exakt gepinnten Abhängigkeiten. Änderungen per Pull Request mit grüner CI sind eine Absprache, solange `main` nicht geschützt ist (ADR 0022 im Miragon Hub, später zu entscheiden): Ein Push auf `main` geht sofort live, auch an der CI vorbei. Den Build selbst erreicht der Schlüssel nicht, sein Scope ist nur Functions.

## Einrichten

**Vor der ersten Kundenseite, einmal für alle:**

- **Zone `on.miragon.io` bei Netlify:** Im Team von Miragon bei Netlify Domains → Add or register domain → `on.miragon.io` → Netlify DNS. Dann in Cloudflare, Zone `miragon.io`, je Nameserver, den Netlify nennt, einen Eintrag `on` vom Typ NS (nur DNS). Prüfen: `dig +short NS on.miragon.io` nennt die Nameserver von Netlify. Von da an legt Netlify die Einträge der Sites unter `on.miragon.io` selbst an und stellt die Zertifikate aus, und der Eintrag `*.miragon.io` (auf das Gateway des Clusters) gilt für diese Namen nicht mehr.
- **Team bei Netlify:** Die Kundenseiten liegen im Team von Miragon (Pro, für das Passwort), neben den Schulungen. Jedes Mitglied kann je nach Rolle jede Kundenseite ändern, auch ihr Passwort abschalten: Das Team hat darum wenige Mitglieder, jedes mit der kleinsten Rolle, die es braucht.
- **GitHub App von Netlify:** in der Organisation Miragon nur für ausgewählte Repos (Organization settings → GitHub Apps → Netlify → Configure → Repository access → Only select repositories): die Repos `hub-<slug>` der Kundenseiten und die übrigen, die Netlify für Miragon baut, etwa die Schulungs-Hubs. Nie „All repositories“.
- **Org-Secret `NETLIFY_AUTH_TOKEN`:** steht auf „Selected repositories“, nur für die Repos der Schulungs-Hubs. Nie ein Repo `hub-<slug>`: Kundenseiten brauchen kein Token. Jede neue Schulung fügt ihr Repo dem Secret hinzu, ihre Anleitung (`NETLIFY.md`) nennt den Schritt. Restrisiko: Ein Token bei Netlify gilt für jede Site im Team. Wer in einem Schulungs-Repo schreiben darf oder eine Abhängigkeit seines Builds kontrolliert, kann mit dem Secret an jede Kundenseite ausliefern, an ihrem Build und seiner Prüfung vorbei, mit einer eigenen Function `KUNDENSEITE_SCHLUESSEL` lesen und das Passwort abschalten. Vor der ersten Kundenseite klären, wessen Token es ist und wofür es außer dem Team noch gilt (ADR 0022 im Miragon Hub, Offen).
- **Cal im Rahmen:** `https://*.on.miragon.io` steht in `istio.framing.allUsers` (Miragon/ops, `workloads/cal-diy/helmrelease.yaml`), sonst lädt Cal nicht im Rahmen.
- **Tresor:** „Kundenseiten“ im Passwortmanager von Miragon, für die Account Owner und die Admins (siehe „Passwort“).
- **„Schutz prüfen“** unten ist an einer Wegwerf-Site bestanden.

**Je Kunde:**

1. **Repo:** Gibt es schon ein Ergebnis-Repo `Miragon/hub-stadtwerke-musterstadt` aus dem Miragon Hub, wird es weiterverwendet: „Ergebnis-Repo umbauen“ unten, dann weiter mit Schritt 2. Sonst in diesem Ordner `npm install --save-dev --save-exact @miragon/docs-starter @miragon/hub-template`, `npm run build`, `git init`, committen und `gh repo create Miragon/hub-stadtwerke-musterstadt --private --source . --push`.
2. **GitHub App von Netlify:** das Repo unter Repository access der App hinzufügen (Organization settings → GitHub Apps → Netlify → Configure). Dem Org-Secret `NETLIFY_AUTH_TOKEN` nie.
3. **Site bei Netlify,** im Team von Miragon: Add new project → Import an existing project → GitHub → `Miragon/hub-stadtwerke-musterstadt`, Branch `main`, Base directory leer, alles Übrige kommt aus `netlify.toml`. Netlify baut sofort und veröffentlicht den Platzhalter, denn `GESCHUETZT` ist noch leer.
4. **Nur main:** Project configuration → Build & deploy → Continuous deployment → Branches and deploy contexts → Configure: Production branch `main`, Branch deploys „None“, Deploy Previews „None“.
5. **Domain:** Domain management → Add a domain → `stadtwerke-musterstadt.on.miragon.io`. Netlify erkennt die Zone im Team, legt den Eintrag selbst an und stellt das Zertifikat aus. Die Domain als Primary domain setzen. Die Adresse unter `netlify.app` nie herausgeben.
6. **Passwort:** setzt immer ein Mensch, nie ein Skript, nie die CI, nie Claude. Je Site ein eigenes, nie ein Standard des Teams: Sonst teilen sich Kunden eines, und die Schulungen im selben Team stünden auch dahinter. Es liegt im Tresor „Kundenseiten“, nie im Repo, nie im Hub, nie bei Claude (siehe „Passwort“).
   - Pro: Project configuration → General → Visitor access → Password Protection → Configure Password Protection → „Customize this site's protection settings“ → Basic password protection → **All deploys**.
   - Pro mit Credits: Project configuration → General → Visitor access → Project visibility → Edit visibility → „Customize this project's visibility“ → Password → **Production and previews**.
   - Nie „Previews only“ oder „Non-production deploys only“: Dann ist Production offen, und der nächste Build veröffentlicht nur den Platzhalter.
7. **Schlüssel:** im Hub in der Kundenakte ausstellen, bei Netlify unter Project configuration → Environment variables als `KUNDENSEITE_SCHLUESSEL` eintragen: „Contains secret values“, Scope nur **Functions**, nie Builds, ein Wert nur für **Production**. Er erscheint im Hub nur einmal und gehört in keinen Chat, kein Ticket und kein Transkript. Mit Scope Builds sähe ihn schon `npm ci`, das Netlify vor dem Build ausführt, mit dem Code aller Abhängigkeiten. Der Build bricht dann ab, aber der Schlüssel gilt als offengelegt: im Hub widerrufen, einen neuen ausstellen, nur mit Scope Functions und nur für Production eintragen, dann neu bauen.
8. **Status messen und eintragen,** ohne Passwort, im eigenen Terminal:

   ```bash
   curl -s -o /dev/null -w '%{http_code}\n' https://stadtwerke-musterstadt.on.miragon.io/
   curl -s -o /dev/null -w '%{http_code}\n' https://stadtwerke-musterstadt.on.miragon.io/api/termine
   ```

   Beide nennen denselben Status, ein 3xx oder 4xx, nicht 404, den „Schutz prüfen“ an der Wegwerf-Site gemessen hat. Ein 200 heißt: kein Passwort, zurück zu Schritt 6. Ein 404 heißt meist: Die Site hat noch keinen Deploy. Unter Deploys nachsehen, woran der Build scheiterte, beheben, dann Trigger deploy → Deploy site und neu messen. Den Status in `netlify.toml` als `GESCHUETZT = "<Status>"` eintragen, per Pull Request auf `main`. Nach dem Merge prüft der Build erneut und baut den Inhalt.
9. **Prüfen:** die Punkte mit „je Kunde“ aus „Schutz prüfen“. Dazu in einem privaten Fenster: https://stadtwerke-musterstadt.on.miragon.io fragt nach dem Passwort, `/termine` zeigt die Termine, und die Übersicht der Functions der Site nennt für `termine` die Region Frankfurt (`fra`, gesetzt im Code). Nennt sie eine andere, in den Einstellungen der Functions der Site Frankfurt wählen und neu bauen.

## Ergebnis-Repo umbauen

Hat Stadtwerke Musterstadt schon ein Ergebnis-Repo `Miragon/hub-stadtwerke-musterstadt` aus dem Miragon Hub, mit `ergebnisse/`, `rohmaterial/` und `hub.yml`, wird es diese Kundenseite. Name und Historie bleiben. Die Site bei Netlify entsteht erst nach dem Umbau: Ohne `netlify.toml` veröffentlicht Netlify das Repo, wie es ist, das Rohmaterial eingeschlossen. Einmal, in einem Pull Request:

1. Das Repo klonen und den Inhalt dieses Ordners, wie `hub-template new` ihn geschrieben hat, hineinkopieren, etwa `cp -R hub-stadtwerke-musterstadt/. <Klon>/`. Dieses README ersetzt das alte. Im Klon `npm install --save-dev --save-exact @miragon/docs-starter @miragon/hub-template`.
2. Jedes freigegebene Ergebnis (`publish: true` in seiner `ergebnis.md`) wird eine Seite in `docs/ergebnisse/`, wie unter „Inhalte pflegen“: die Notiz als Text, von den Dateien nur die aus `dateien`, Modelle nur als Bild oder PDF (BPMN als SVG), nie die Modelldatei selbst. Ergebnisse mit `publish: false` hat der Kunde nie gesehen, sie kommen nicht auf die Seite.
3. `git rm -r --ignore-unmatch ergebnisse rohmaterial hub.yml`, auch wenn einer davon fehlt, etwa `ergebnisse/` in einem Repo ohne Ergebnisse. In der Historie bleiben sie, gebaut wird nur `docs/`.
4. `npm run build`, Pull Request auf `main`, die CI baut zur Probe. Nach dem Merge weiter unter „Einrichten“ mit Schritt 2, aber erst, wenn geklärt ist, ob Netlify die Historie mit dem Rohmaterial lesen darf: Über seine GitHub App kann es das ganze Repo lesen (ADR 0022 im Miragon Hub, Offen, „Geschichte der Ergebnis-Repos“). Sonst die Historie vorher bereinigen.

Solange `rohmaterial/` oder `hub.yml` im Repo liegen, baut der Build keinen Inhalt: Die CI scheitert, bei Netlify bleibt es beim Platzhalter, solange `GESCHUETZT` leer oder die Seite offen ist, sonst scheitert der Build. So geht ein Ergebnis-Repo, das schon `netlify.toml` hat, nicht vor dem Umbau online. Die Prüfung kennt nur diese beiden Namen im Wurzelverzeichnis und ersetzt nicht den Blick darauf, was in `docs/` liegt.

## Schutz prüfen

Pflicht vor der ersten Kundenseite, einmal an einer Wegwerf-Site und kurz an einer zweiten: Ob das Passwort von Netlify auch die Function, ältere Deploys, `<site>.netlify.app` und Draft-Deploys schützt und was mit Namen in der Zone geschieht, steht nicht in der Doku von Netlify. Die Wegwerf-Site ist eine Kundenseite wie jede andere, eingerichtet nach „Einrichten“ bis Schritt 8, ohne Schlüssel (Schritt 7), etwa `hub-schutztest` unter `schutztest.on.miragon.io`. Ohne Schlüssel antwortet ihre Function mit 503 und ihrem JSON, und genau das darf ohne Passwort nie ankommen. Je Punkt: Befehl, was erwartet ist, und was ihr seht, kommt ins Issue. Die Punkte mit „je Kunde“ gelten nach dem Einrichten jeder Kundenseite. Mit Passwort nur im Browser prüfen, nie mit curl: Das Passwort gehört in kein Terminal.

```bash
D=https://schutztest.on.miragon.io   # die Domain der Site
N=<site>                              # der Name der Site bei Netlify, wie in <site>.netlify.app
s() { curl -s -o /dev/null --max-time 20 -w '%{http_code} %{redirect_url}\n' "$1"; }
```

- [ ] **Erster Build, beim Einrichten nach Schritt 3 festhalten:** Der Build gelingt ohne Domain, sein Log nennt „GESCHUETZT ist leer“. `s "https://$N.netlify.app/"; s "https://$N.netlify.app/api/termine"; curl -s --max-time 20 "https://$N.netlify.app/" | grep -c 'Nicht verfügbar'`. Erwartet: 200, 404 und `1`: nur der Platzhalter, ohne Function.
- [ ] **Zweite Site, eigener Name:** eine zweite Wegwerf-Site wie die erste anlegen, etwa `hub-schutztest2` unter `schutztest2.on.miragon.io`, nur bis Schritt 5, ohne Passwort. `D2=https://schutztest2.on.miragon.io; s "$D2/"; curl -s --max-time 20 "$D2/" | grep -c 'Nicht verfügbar'; s "$D/"; dig +short schutztest.on.miragon.io; dig +short schutztest2.on.miragon.io`. Erwartet: für `$D2` 200 und `1`, ihr eigener Platzhalter mit gültigem Zertifikat (bei einem Fehler des Zertifikats nennt curl 000), für `$D` weiter `GESCHUETZT`, und beide Namen lösen auf. Unter Domains → `on.miragon.io` → DNS records je Site ein Eintrag. Die zweite Site danach nach „Kundenseite löschen“ entfernen.
- [ ] **Ohne Passwort, je Kunde:** `s "$D/"; s "$D/api/termine"; s "$D/termine"; s "$D/gibt-es-nicht"; s "$D/.netlify/functions/termine"`. Erwartet: fünfmal derselbe Status, ein 3xx oder 4xx, nicht 404, nie 2xx. Das ist `GESCHUETZT`. Bei einem 3xx nennt die zweite Spalte das Ziel: nur die Passwortseite von Netlify, nie die Seite selbst.
- [ ] **Die Function antwortet nicht ohne Passwort, je Kunde:** `curl -s --max-time 20 "$D/api/termine" | grep -c -e '"termine"' -e '"fehler"'`. Erwartet: `0`.
- [ ] **Mit Passwort, im Browser:** In einem privaten Fenster fragt die Seite nach dem Passwort, ein falsches wird abgelehnt, mit dem richtigen öffnet sie sich. `/api/termine` zeigt dann JSON (`{"fehler":"nicht-eingerichtet"}` ohne Schlüssel), `/.netlify/functions/termine` eine 404: Die Function hat ihren eigenen Pfad.
- [ ] **Rate Limit:** `for i in $(seq 31); do s "$D/api/termine"; done | sort | uniq -c`. Erwartet: 31-mal `GESCHUETZT`. Kommt 429, zählt Netlify das Rate Limit der Function vor dem Passwort, und ein Build in derselben Minute scheitert als nicht eindeutig geschützt. Das Ergebnis festhalten.
- [ ] **Ältere Deploys:** unter Deploys einen älteren Deploy öffnen, seine Adresse ist `https://<deploy-id>--<site>.netlify.app`. `s "https://<deploy-id>--$N.netlify.app/"; s "https://<deploy-id>--$N.netlify.app/api/termine"`. Erwartet: `GESCHUETZT` oder ein 301 auf `$D`, nie 2xx.
- [ ] **Adresse unter netlify.app:** `s "https://$N.netlify.app/"; s "https://$N.netlify.app/api/termine"`. Erwartet: ein 301 auf `$D` oder `GESCHUETZT`, nie 2xx.
- [ ] **Keine Branch Deploys und Deploy Previews:** einen Branch pushen und dafür einen Pull Request öffnen. Erwartet: Netlify baut keinen von beiden, im Pull Request steht kein Check von Netlify. `s "https://deploy-preview-<Nummer>--$N.netlify.app/"; s "https://<branch>--$N.netlify.app/"`. Erwartet: 404 oder `GESCHUETZT`, nie 2xx. Dann Deploy Previews testweise einschalten und den Pull Request neu bauen lassen. Erwartet: Der Build scheitert mit „Kundenseiten haben keine Deploy Previews“. Wieder ausschalten.
- [ ] **Draft-Deploy:** im eigenen Terminal mit einem Ordner, in dem nur eine `index.html` liegt, `netlify deploy --site <Project ID> --dir <Ordner>`, ohne `--prod`. Die Ausgabe nennt eine Draft URL. `s "<Draft URL>/"`. Erwartet: `GESCHUETZT` oder ein 301, nie 2xx.
- [ ] **Offen:** das Passwort der Wegwerf-Site abschalten, Deploys → Trigger deploy. Erwartet: Der Build gelingt, sein Log nennt die Seite offen. `s "$D/"` nennt 200, `curl -s "$D/" | grep -c 'Nicht verfügbar'` nennt 1, `s "$D/api/termine"` nennt 404. Das Passwort wieder setzen und neu bauen: Der Inhalt kommt wieder.
- [ ] **Unklar:** `GESCHUETZT` auf `main` testweise auf einen anderen Status setzen, etwa 403. Erwartet: Der Build scheitert, die Site zeigt weiter den bisherigen Deploy. Zurücksetzen.
- [ ] **Domain:** eine andere Domain als Primary domain setzen oder die Domain entfernen, neu bauen. Erwartet: Der Build scheitert an der Domain, ohne etwas abzurufen. Zurücksetzen.
- [ ] **Ergebnis-Repo:** auf `main` testweise eine Datei `hub.yml` anlegen. Erwartet: Die CI scheitert, der Build bei Netlify ebenso, die Site zeigt weiter den bisherigen Deploy. Wieder entfernen.
- [ ] **Schlüssel nicht im Build:** unter Environment variables testweise `KUNDENSEITE_SCHLUESSEL` mit dem Wert `nur-ein-test-4711` anlegen, Scopes Builds und Functions, dann Trigger deploy. Erwartet: Der Build scheitert mit „KUNDENSEITE_SCHLUESSEL ist im Build sichtbar“ und rät, den Schlüssel im Hub zu widerrufen (bei diesem Testwert nicht nötig), und sein Log nennt `nur-ein-test-4711` nirgends. Dann Scope nur Functions und neu bauen: Der Build gelingt. Die Variable wieder löschen und neu bauen.
- [ ] **Header, je Kunde:** im Browser nach der Anmeldung, Entwicklerwerkzeuge → Netzwerk → das Dokument: `X-Robots-Tag: noindex` und `Referrer-Policy: same-origin`. Dazu ohne Passwort `curl -sI "$D/" | grep -i -e x-robots-tag -e referrer-policy` und festhalten, ob die Passwortseite sie auch trägt.
- [ ] **Log der Function:** Logs → Functions → `termine` nennt weder Schlüssel noch Referenz.
- [ ] **Passwort wechseln:** ein neues setzen. Erwartet: Das alte wird abgelehnt, und ein Browser, der mit dem alten angemeldet war, fragt wieder nach dem Passwort.
- [ ] **Namen in der Zone:** Kann ein fremdes Team einen Namen unter `on.miragon.io` übernehmen, auch den einer gelöschten Site? Gibt es ein zweites Team bei Netlify, dort an einer Site die Domain `uebernahme.on.miragon.io` hinzufügen. Erwartet: Netlify lehnt ab oder verlangt einen Nachweis. Sonst Netlify fragen: „Our team manages the zone on.miragon.io with Netlify DNS. Can a site in another team add a custom domain under it, for example the name of a deleted site? Do NETLIFY records stay in the zone after a site is deleted?“ Die Antwort festhalten.
- [ ] **Löschen:** die Wegwerf-Site nach „Kundenseite löschen“ entfernen, ebenso die zweite, falls sie noch steht. Erwartet: In der Zone steht kein Eintrag mehr für sie, und `dig +short schutztest.on.miragon.io` bleibt nach der TTL leer.
- [ ] **Cal, je Kunde, mit Schlüssel:** Eine Testbuchung unter „Termine“ steht nach höchstens zwei Minuten in der Liste, auch eine über „In einem eigenen Tab öffnen“. Cal lädt im Rahmen trotz `Referrer-Policy: same-origin`.

Trägt der Schutz nicht, geht keine Kundenseite live. Dann wird das Tor aus `@miragon/hub-template` umgebaut (ADR 0022 im Miragon Hub, Entscheidung 4).

## Kundenseite löschen

In dieser Reihenfolge, damit kein Name in der Zone übrig bleibt:

1. **Domain von der Site:** Domain management → `stadtwerke-musterstadt.on.miragon.io` → Options → Remove domain.
2. **Site löschen:** Project configuration → General → Danger zone → Delete project.
3. **Zone prüfen:** Domains → `on.miragon.io` → DNS records: kein Eintrag mehr für `stadtwerke-musterstadt`, sonst von Hand löschen. Netlify lässt Einträge gelöschter Sites womöglich stehen. `dig +short stadtwerke-musterstadt.on.miragon.io` bleibt nach der TTL leer.
4. **Der Rest:** den Schlüssel im Hub widerrufen, das Passwort aus dem Tresor löschen, das Repo aus der GitHub App von Netlify nehmen und archivieren.

## Passwort

Wer es kennt, sieht alles auf der Seite, auch alle anstehenden Termine des Kunden mit Datum, Uhrzeit, Dauer und Berater.

- **Aufbewahren:** im gemeinsamen Tresor „Kundenseiten“ im Passwortmanager von Miragon, auf den die Account Owner und die Admins Zugriff haben. Nie im Repo, nie im Hub, nie bei Claude. Wer den Tresor öffnet, sieht auch die Passwörter der anderen Kundenseiten.
- **Setzen:** immer ein Mensch bei Netlify, wie unter „Einrichten“, Schritt 6, und gleich im Tresor ablegen. Nie ein Skript, nie die CI, nie Claude.
- **Weitergeben:** Der Account Owner nimmt es aus dem Tresor und schickt den Personen beim Kunden die Adresse https://stadtwerke-musterstadt.on.miragon.io per Mail und das Passwort auf einem zweiten Weg, am Telefon oder im Chat. Nie beide in derselben Nachricht.
- **Wechseln:** sobald eine Person den Kunden verlässt, sonst einmal im Jahr. Ein Mensch setzt bei Netlify ein neues wie in Schritt 6, ersetzt es im Tresor und prüft in einem privaten Fenster, dass das alte abgelehnt wird und das neue die Seite öffnet. Dann gibt der Account Owner es den übrigen Personen beim Kunden wie oben weiter.

## Schlüssel wechseln

Im Hub einen neuen ausstellen, bei Netlify den Wert von `KUNDENSEITE_SCHLUESSEL` ersetzen, neu bauen (Deploys → Trigger deploy → Deploy site) und erst dann den alten im Hub widerrufen. Die Function sieht einen neuen Wert erst nach einem neuen Deploy. Nach dem Wechsel nicht auf einen älteren Deploy zurückrollen: Er bringt den alten Schlüssel mit, und `/api/termine` scheitert, bis wieder gebaut ist.

## Aktualisieren

- **Theme und CalBooking:** `npm install --save-dev --save-exact @miragon/docs-starter@latest`.
- **Prüfung, Function und Header:** `npm install --save-dev --save-exact @miragon/hub-template@latest`, im selben Pull Request die verwalteten Dateien dieser Version wie unten. Netlify nimmt sie mit dem nächsten Build. Der Build vergleicht `netlify.toml` mit der aus dem Paket und bricht ab, solange sie mehr als den Wert von `GESCHUETZT` unterscheidet.
- **Verwaltete Dateien:** `npx @miragon/hub-template@<Version> new stadtwerke-musterstadt --name "<Name>"` in einem leeren Ordner und die verwalteten Dateien aus der Tabelle oben herüberkopieren. In `netlify.toml` den eigenen Wert von `GESCHUETZT` behalten.
