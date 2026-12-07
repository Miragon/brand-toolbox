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

Netlify baut `main` dieses Repos selbst und veröffentlicht sofort, verbunden über die GitHub App von Netlify. Andere Branches und Pull Requests baut Netlify nicht: Deploy Previews und Branch Deploys sind aus, und `netlify.toml` lässt sie scheitern, falls sie doch jemand einschaltet. Pull Requests prüft die CI dieses Repos mit einem Probebau (`hub-template bauen --probe`, Job `probe`), ohne Secrets und ohne Netlify, ebenso jeden Push auf `main` und jeden Lauf von Hand. Die Probe scheitert auch, wenn `name` in `package.json` nicht zum Repo passt (`hub-stadtwerke-musterstadt` zu `Miragon/hub-stadtwerke-musterstadt`), denn danach prüft der Build die Domain. `main` ist geschützt: Änderungen nur über einen Pull Request, dessen Probe grün ist, ohne Review, ohne direkten Push, Force-Push oder Löschen. Eine zweite Regel lehnt auf jedem Branch einen Push ab, wenn einer seiner Commits `rohmaterial/` oder `hub.yml` ändert (siehe „Ergebnis-Repo ablösen“). Beide Regeln kommen aus dem Paket („Einrichten“, Schritt 1). Nach dem Merge ist die Änderung sofort online. Dieses Repo braucht und sieht kein Token für Netlify.

Den Build bei Netlify macht `hub-template bauen` aus dem `@miragon/hub-template`, das dieses Repo pinnt (`netlify.toml`). Alles, was Netlify veröffentlicht, schreibt er selbst nach `.kundenseite/`. Er bricht ab, bevor er etwas abruft oder baut, wenn

- Netlify nicht für Production baut, also für eine Deploy Preview oder einen Branch Deploy,
- der Build `KUNDENSEITE_SCHLUESSEL` sieht: Dann gilt der Schlüssel als offengelegt (siehe „Einrichten“, Schritt 7),
- `netlify.toml` nicht die aus dem gepinnten `@miragon/hub-template` ist, bis auf den Wert von `GESCHUETZT`: Netlify liest daraus, was es baut und veröffentlicht, Weiterleitungen, Header und Plugins eingeschlossen, auch je Kontext,
- das Repo ein Verzeichnis `netlify/` hat oder etwas unter `.netlify/` versioniert: Netlify veröffentlichte Functions, Weiterleitungen und Einstellungen von dort mit jedem Deploy, auch mit dem Platzhalter,
- `GESCHUETZT` gesetzt, aber kein 3xx oder 4xx außer 404 ist.

Ist `GESCHUETZT` leer, veröffentlicht er nur den Platzhalter („Diese Seite ist gerade nicht verfügbar.“), ohne Inhalt und ohne Function. Dafür ruft er nichts ab und prüft weder Domain noch Repo, denn der Platzhalter enthält nichts aus dem Repo: So hat schon der erste Build einer neuen Site einen Deploy, noch bevor sie ihre Domain hat. Ist `GESCHUETZT` gesetzt, bricht er ab, wenn die Hauptdomain der Site nicht `stadtwerke-musterstadt.on.miragon.io` ist, und ruft sonst die Seite und `/api/termine` unter der Domain ohne Passwort ab, mit einer Frist von 20 Sekunden je Abruf. Es gilt der erste Fall, der zutrifft:

- **Nachweislich offen:** Eins antwortet mit 2xx, oder `/api/termine` mit dem JSON der Function, gleich mit welchem Status und gleich, was das andere antwortet. Netlify veröffentlicht den Platzhalter, ohne Function, auch wenn das Repo `rohmaterial/` oder `hub.yml` enthält. Der Build gilt bei Netlify als gelungen, sein Log nennt den Grund.
- **Geschützt:** Beide antworten vollständig mit `GESCHUETZT`. Er bricht ab, wenn das Repo `rohmaterial/` oder `hub.yml` enthält (siehe „Ergebnis-Repo ablösen“) oder unter `docs/` eine Modelldatei oder ein Bild mit seinem Modell liegt (siehe „Inhalte pflegen“). Sonst baut er die Seite (`npm run build`) und bricht ab, wenn der Stand keine `index.html` hat (ohne `docs/index.md`), ein `_redirects` enthält oder auf eine eigene Datei verlinkt, die er nicht hat. Sonst legt er die Function `/api/termine` und die Header (`noindex`, `Referrer-Policy: same-origin`) aus dem Paket dazu, und Netlify veröffentlicht die Seite.
- **Nicht eindeutig geschützt:** alles andere, auch wenn nur eins so antwortet: keine oder eine abgebrochene Antwort (DNS, Zertifikat, Zeitüberschreitung, auch nach dem Status), 5xx, ein 3xx oder 4xx, der nicht `GESCHUETZT` ist, etwa 404 oder 429. Der Build scheitert, und Netlify behält den bisherigen Deploy.

**Nachprüfung, einmal am Tag:** Der Build prüft nur vor dem Veröffentlichen. Danach ruft die CI dieses Repos jeden Tag um 05:17 UTC (Job `nachpruefen`, `hub-template nachpruefen`) die Seite und `/api/termine` ohne Passwort ab, wie der Build, mit `GESCHUETZT` aus `netlify.toml` und ohne Secret. Die Domain nimmt sie wie der Build aus `name` in `package.json`, und passt der nicht zum Repo, scheitert sie, ohne etwas abzurufen. Ist `GESCHUETZT` gesetzt, misst sie wie der Build: Antworten beide vollständig mit `GESCHUETZT`, ist der Lauf grün, ist die Seite nachweislich offen oder nicht eindeutig geschützt, scheitert er. Ist `GESCHUETZT` leer, zeigt die Seite ohne Passwort gewollt den Platzhalter, und der Lauf scheitert nur, wenn mehr zu sehen ist: Die Seite antwortet mit 2xx, aber nicht mit dem Platzhalter, oder `/api/termine` mit dem JSON der Function, gleich mit welchem Status. Das geschieht, wenn nach dem Leeren von `GESCHUETZT` ein Build scheitert und Netlify den Deploy mit Inhalt behält, oder wenn jemand einen älteren Deploy veröffentlicht. Als nicht eindeutig scheitert er, wenn eine Antwort abbricht, hinter der Inhalt stehen könnte: ein 2xx der Seite vor seinem Ende (Frist, Netz) oder jede Antwort von `/api/termine`, auch an der Grenze von 1 MiB, obwohl das JSON der Function weit darunter bleibt (auf der sicheren Seite). Ein 2xx der Seite über 1 MiB ist nie der Platzhalter und gilt als offen. Ebenso nicht eindeutig ist ein 3xx auf eine andere Adresse, etwa auf eine neue Hauptdomain, wenn `stadtwerke-musterstadt.on.miragon.io` nur noch Alias ist: Was dort steht, ruft er nicht ab. Alles andere ist grün, auch keine Antwort, etwa solange die Domain noch nicht gesetzt ist, und sein Log nennt in einer Zeile, was er gesehen hat. Er sieht nur `stadtwerke-musterstadt.on.miragon.io`: Wird die Domain später entfernt, bleibt er bei leerem `GESCHUETZT` grün, auch wenn dann unter `<site>.netlify.app` Inhalt offen ist. Scheitert ein Lauf, sagt seine Meldung, warum und was zu tun ist, und GitHub schickt eine Mail (an wen, steht unter „Einrichten“, Schritt 1). Er baut nichts neu und nimmt nichts vom Netz: Verliert die Seite ihr Passwort zwischen zwei Builds, ist der Inhalt des letzten geschützten Builds offen, bis jemand das Passwort setzt und neu baut. Das fällt mit dem nächsten Lauf auf, nach höchstens etwa einem Tag. Unter Last verschiebt GitHub geplante Läufe oder lässt einzelne aus, dann dauert es länger. Laut der Doku von GitHub schaltet es geplante Läufe nach 60 Tagen ohne Aktivität ab, aber nur in öffentlichen Repos. Zu privaten wie diesem sagt sie nichts (Stand Dezember 2026). Ob die Nachprüfung läuft, zeigt Actions → CI mit dem Filter Event `schedule`: ein Lauf je Tag.

Zurückrollen auf einen älteren Deploy (Deploys → der Deploy → Publish deploy) baut nicht und prüft darum nichts. Ist danach ohne Passwort Inhalt zu sehen, fällt das erst mit der nächsten Nachprüfung auf, auch bei leerem `GESCHUETZT`. Danach veröffentlicht Netlify neue Builds womöglich nicht mehr: Vor dem nächsten Build unter Deploys prüfen, dass das Auto publishing an ist, sonst bleibt der ältere Deploy online, auch wenn der Build den Platzhalter bringen soll. Eine `netlify.toml`, die `hub-template bauen` gar nicht mehr aufruft, prüft nur noch die CI: Netlify führte aus, was darin steht.

Restrisiko: Netlify baut mit dem Code dieses Repos und seiner Abhängigkeiten. Wer hier schreiben darf oder eine Abhängigkeit des Builds kontrolliert, kann die Prüfung umgehen und eine eigene Function veröffentlichen, die `KUNDENSEITE_SCHLUESSEL` liest. Dagegen stehen nur, wer hier schreiben darf (nur Miragon), und die exakt gepinnten Abhängigkeiten. Die Regeln für `main` und für Pushes halten Versehen auf, nicht jemanden, der hier schreiben darf: Die Probe läuft mit der CI aus dem Pull Request selbst, ein Pull Request kann sie also ändern, und wer das Repo verwaltet, kann die Regeln ändern oder löschen. Den Build selbst erreicht der Schlüssel nicht, sein Scope ist nur Functions.

## Einrichten

**Vor der ersten Kundenseite, einmal für alle:**

- **Zone `on.miragon.io` bei Netlify:** Im Team von Miragon bei Netlify Domains → Add or register domain → `on.miragon.io` → Netlify DNS. Dann in Cloudflare, Zone `miragon.io`, je Nameserver, den Netlify nennt, einen Eintrag `on` vom Typ NS (nur DNS). Prüfen: `dig +short NS on.miragon.io` nennt die Nameserver von Netlify. Von da an legt Netlify die Einträge der Sites unter `on.miragon.io` selbst an und stellt die Zertifikate aus, und der Eintrag `*.miragon.io` (auf das Gateway des Clusters) gilt für diese Namen nicht mehr.
- **Team bei Netlify:** Die Kundenseiten liegen im Team von Miragon (Pro, für das Passwort), neben den Schulungen. Jedes Mitglied kann je nach Rolle jede Kundenseite ändern, auch ihr Passwort abschalten: Das Team hat darum wenige Mitglieder, jedes mit der kleinsten Rolle, die es braucht.
- **GitHub App von Netlify:** in der Organisation Miragon nur für ausgewählte Repos (Organization settings → GitHub Apps → Netlify → Configure → Repository access → Only select repositories): die Repos `hub-<slug>` der Kundenseiten und die übrigen, die Netlify für Miragon baut, etwa die Schulungs-Hubs. Nie „All repositories“, nie ein Archiv `hub-<slug>-archiv` (siehe „Ergebnis-Repo ablösen“).
- **Org-Secret `NETLIFY_AUTH_TOKEN`:** steht auf „Selected repositories“, nur für die Repos der Schulungs-Hubs. Nie ein Repo `hub-<slug>`: Kundenseiten brauchen kein Token. Jede neue Schulung fügt ihr Repo dem Secret hinzu, ihre Anleitung (`NETLIFY.md`) nennt den Schritt. Restrisiko: Ein Token bei Netlify gilt für jede Site im Team. Wer in einem Schulungs-Repo schreiben darf oder eine Abhängigkeit seines Builds kontrolliert, kann mit dem Secret an jede Kundenseite ausliefern, an ihrem Build und seiner Prüfung vorbei, mit einer eigenen Function `KUNDENSEITE_SCHLUESSEL` lesen und das Passwort abschalten. Vor der ersten Kundenseite klären, wessen Token es ist und wofür es außer dem Team noch gilt (ADR 0022 im Miragon Hub, Offen).
- **Cal im Rahmen:** `https://*.on.miragon.io` steht in `istio.framing.allUsers` (Miragon/ops, `workloads/cal-diy/helmrelease.yaml`), sonst lädt Cal nicht im Rahmen.
- **Tresor:** „Kundenseiten“ im Passwortmanager von Miragon, für die Account Owner und die Admins (siehe „Passwort“).
- **„Schutz prüfen“** unten ist an einer Wegwerf-Site bestanden.

**Je Kunde:**

1. **Repo und Regeln:** Gibt es schon ein Ergebnis-Repo `Miragon/hub-stadtwerke-musterstadt` aus dem Miragon Hub, zuerst „Ergebnis-Repo ablösen“ unten, Schritte 1 bis 3, dann hier weiter. In diesem Ordner, den `hub-template new` geschrieben hat, im eigenen Terminal, als ein Befehl:

   ```bash
   test -f netlify.toml && test ! -e .git \
     && npm install --save-dev --save-exact @miragon/docs-starter @miragon/hub-template \
     && npm run build \
     && git init -b main && git add -A && git commit -m "Kundenseite angelegt" \
     && test "$(git rev-list --all --count)" = 1 \
     && gh repo create Miragon/hub-stadtwerke-musterstadt --private --source . --push \
     && gh api repos/Miragon/hub-stadtwerke-musterstadt/rulesets --method POST --silent --input node_modules/@miragon/hub-template/auslieferung/main-regel.json \
     && gh api repos/Miragon/hub-stadtwerke-musterstadt/rulesets --method POST --silent --input node_modules/@miragon/hub-template/auslieferung/push-regel.json
   ```

   Er bricht ab, wenn der Ordner keine `netlify.toml` hat oder schon ein Git-Repo ist, und vor `gh repo create`, wenn das Repo mehr als den einen neuen Commit hat. Dann ist es der falsche Ordner, etwa ein Klon des alten Ergebnis-Repos: `git init` legt dort kein neues Repo an, sondern behält dessen Historie, und die darf nie ins neue Repo. Nichts pushen, in den Ordner wechseln, den `hub-template new` geschrieben hat. Scheitert erst ein Aufruf von `gh`, von ihm an einzeln weitermachen. Dann prüfen:

   ```bash
   gh api "repos/Miragon/hub-stadtwerke-musterstadt/rulesets?targets=branch,push" --jq '.[] | "\(.name) \(.target) \(.enforcement)"'
   gh api repos/Miragon/hub-stadtwerke-musterstadt/rules/branches/main --jq '[.[].type] | sort | join(" ")'
   ```

   Die erste Zeile nennt `main branch active` und `rohmaterial push active`, die zweite `deletion non_fast_forward pull_request required_status_checks`, oder `deletion file_path_restriction non_fast_forward pull_request required_status_checks`, wenn GitHub hier auch die Regel für Pushes nennt (das hält „Schutz prüfen“ an der Wegwerf-Site fest). Fehlt etwas, gilt der Schutz nicht: die Regeln unter Settings → Rules → Rulesets ansehen, sonst den fehlenden Aufruf wiederholen. Von da an nimmt `main` Änderungen nur über einen Pull Request an, dessen Probe grün ist (Check `probe`, nur von GitHub Actions), ohne Review und ohne Ausnahme, auch für Admins. Und GitHub lehnt auf jedem Branch einen Push ab, wenn einer seiner Commits `rohmaterial/` oder `hub.yml` ändert.

   **Mail der Nachprüfung:** Scheitert die tägliche Nachprüfung (siehe „Veröffentlichen“), schickt GitHub die Mail an genau eine Person: wer den Workflow angelegt hat, hier also, wer eben gepusht hat. Das gilt für die geplanten Läufe, einen Lauf von Hand meldet GitHub dem, der ihn gestartet hat. Später bekommt sie, wer die Zeile `cron` in `ci.yml` zuletzt ändert, etwa mit einer neuen `ci.yml` aus „Aktualisieren“, oder wer den Workflow zuletzt wieder einschaltet. Bekommen soll sie der Account Owner des Kunden. Hat jemand anderes gepusht, schaltet der Account Owner den Workflow einmal aus und gleich wieder ein, ebenso nach einer neuen `ci.yml`, und nach einem Wechsel der neue Account Owner:

   ```bash
   gh workflow disable ci.yml -R Miragon/hub-stadtwerke-musterstadt
   gh workflow enable ci.yml -R Miragon/hub-stadtwerke-musterstadt
   ```

   Solange er aus ist, läuft auch die Probe nicht, und Pull Requests warten. Eine Mail kommt nur, wenn bei GitHub unter Settings → Notifications → System → Actions „Email“ gewählt ist, am besten mit „Only notify for failed workflows“. Sonst steht der gescheiterte Lauf nur unter Actions, und niemand erfährt davon.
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

## Ergebnis-Repo ablösen

Hat Stadtwerke Musterstadt schon ein Ergebnis-Repo `Miragon/hub-stadtwerke-musterstadt` aus dem Miragon Hub, mit `ergebnisse/`, `rohmaterial/` und `hub.yml`, wird es nicht umgebaut und nie mit Netlify verbunden: Über ihre GitHub App kann Netlify ein verbundenes Repo ganz lesen, auch alte Commits mit Rohmaterial. Das alte Repo wird umbenannt und archiviert, und die Kundenseite bekommt ein neues Repo mit dem alten Namen, ohne Historie, nur mit dem Stand aus `hub-template new` und den freigegebenen Ergebnissen als Seiten (ADR 0022 im Miragon Hub). Was danach mit dem Archiv geschieht, ist noch nicht entschieden.

1. **Umbenennen und archivieren,** im eigenen Terminal:

   ```bash
   gh repo rename hub-stadtwerke-musterstadt-archiv -R Miragon/hub-stadtwerke-musterstadt --yes
   gh repo archive Miragon/hub-stadtwerke-musterstadt-archiv --yes
   ```

   Das Archiv kommt nie zur GitHub App von Netlify. Steht das alte Repo dort schon unter Repository access, dort entfernen: Die Auswahl hängt am Repo, nicht an seinem Namen.
2. **Alte Klone umstellen:** GitHub leitet den alten Namen auf das Archiv weiter, aber nur, bis das neue Repo ihn trägt („Einrichten“, Schritt 1). Danach zeigt ein Klon des alten Repos auf das neue, und ein Push daraus, auch nur eines Branches, brächte die Historie mit dem Rohmaterial dorthin, wo Netlify sie lesen kann. Die Regel `rohmaterial` aus „Einrichten“, Schritt 1, lehnt einen solchen Push ab, denn `hub.yml` und `rohmaterial/` stehen schon im ersten Commit eines Ergebnis-Repos. Ob GitHub dafür jeden Commit eines Push prüft, sagt seine Doku nicht („Schutz prüfen“ hält es fest). Darum allen mit einem Klon Bescheid geben: umstellen oder löschen.

   ```bash
   git remote set-url origin https://github.com/Miragon/hub-stadtwerke-musterstadt-archiv.git
   ```

   Mit SSH: `git@github.com:Miragon/hub-stadtwerke-musterstadt-archiv.git`.
3. **Freigegebene Ergebnisse als Seiten,** in diesem Ordner, den `hub-template new` geschrieben hat, nie in einem Klon des alten Repos: Jedes Ergebnis mit `publish: true` in seiner `ergebnis.md` wird eine Seite in `docs/ergebnisse/`, wie unter „Inhalte pflegen“: die Notiz als Text, von den Dateien nur die aus `dateien`, Modelle nur als Bild oder PDF (BPMN als SVG), nie die Modelldatei selbst. Ergebnisse mit `publish: false` hat der Kunde nie gesehen, sie kommen nicht auf die Seite. Aus dem Archiv kommen nur einzelne Dateien herüber, nie `.git`, `rohmaterial/`, `hub.yml` oder `ergebnisse/`, und nie seine Commits: das Archiv nicht als Remote hinzufügen, kein `git pull`, `git merge` oder `git cherry-pick` daraus.
4. **Neues Repo:** weiter unter „Einrichten“, „Je Kunde“, Schritt 1: `gh repo create Miragon/hub-stadtwerke-musterstadt` und die Regeln.

Als Abwehr, falls doch etwas aus dem Archiv herüberkommt: Einen Push, von dem ein Commit `rohmaterial/` oder `hub.yml` ändert, lehnt GitHub ab (Regel `rohmaterial`), auf jedem Branch. Ob auch dann, wenn ein späterer Commit im selben Push sie wieder entfernt, hält „Schutz prüfen“ fest. Und solange `rohmaterial/` oder `hub.yml` im Repo liegen, baut der Build keinen Inhalt: Die Probe scheitert, und der Pull Request lässt sich nicht mergen; bei Netlify bleibt es beim Platzhalter, solange `GESCHUETZT` leer oder die Seite offen ist, sonst scheitert der Build. Beide kennen nur diese beiden Namen im Wurzelverzeichnis und ersetzen nicht den Blick darauf, was in `docs/` liegt.

## Schutz prüfen

Pflicht vor der ersten Kundenseite, einmal an einer Wegwerf-Site und kurz an einer zweiten: Ob das Passwort von Netlify auch die Function, ältere Deploys, `<site>.netlify.app` und Draft-Deploys schützt und was mit Namen in der Zone geschieht, steht nicht in der Doku von Netlify. Die Wegwerf-Site ist eine Kundenseite wie jede andere, eingerichtet nach „Einrichten“ bis Schritt 8, ohne Schlüssel (Schritt 7), etwa `hub-schutztest` unter `schutztest.on.miragon.io`. Ohne Schlüssel antwortet ihre Function mit 503 und ihrem JSON, und genau das darf ohne Passwort nie ankommen. Je Punkt: Befehl, was erwartet ist, und was ihr seht, kommt ins Issue. Die Punkte mit „je Kunde“ gelten nach dem Einrichten jeder Kundenseite. Mit Passwort nur im Browser prüfen, nie mit curl: Das Passwort gehört in kein Terminal.

```bash
D=https://schutztest.on.miragon.io   # die Domain der Site
N=<site>                              # der Name der Site bei Netlify, wie in <site>.netlify.app
R=Miragon/hub-schutztest              # das Repo der Site
s() { curl -s -o /dev/null --max-time 20 -w '%{http_code} %{redirect_url}\n' "$1"; }
```

- [ ] **Erster Build, beim Einrichten nach Schritt 3 festhalten:** Der Build gelingt ohne Domain, sein Log nennt „GESCHUETZT ist leer“. `s "https://$N.netlify.app/"; s "https://$N.netlify.app/api/termine"; curl -s --max-time 20 "https://$N.netlify.app/" | grep -c 'Nicht verfügbar'`. Erwartet: 200, 404 und `1`: nur der Platzhalter, ohne Function.
- [ ] **Zweite Site, eigener Name:** eine zweite Wegwerf-Site wie die erste anlegen, etwa `hub-schutztest2` unter `schutztest2.on.miragon.io`, nur bis Schritt 5, ohne Passwort. `D2=https://schutztest2.on.miragon.io; s "$D2/"; curl -s --max-time 20 "$D2/" | grep -c 'Nicht verfügbar'; s "$D/"; dig +short schutztest.on.miragon.io; dig +short schutztest2.on.miragon.io`. Erwartet: für `$D2` 200 und `1`, ihr eigener Platzhalter mit gültigem Zertifikat (bei einem Fehler des Zertifikats nennt curl 000), für `$D` weiter `GESCHUETZT`, und beide Namen lösen auf. Unter Domains → `on.miragon.io` → DNS records je Site ein Eintrag. Die zweite Site danach nach „Kundenseite löschen“ entfernen.
- [ ] **Ohne Passwort, je Kunde:** `s "$D/"; s "$D/api/termine"; s "$D/termine"; s "$D/gibt-es-nicht"; s "$D/.netlify/functions/termine"`. Erwartet: fünfmal derselbe Status, ein 3xx oder 4xx, nicht 404, nie 2xx. Das ist `GESCHUETZT`. Bei einem 3xx nennt die zweite Spalte das Ziel: nur die Passwortseite von Netlify, nie die Seite selbst. Liegt sie unter einer anderen Adresse als `$D`, scheitert die Nachprüfung als nicht eindeutig, solange `GESCHUETZT` leer ist: festhalten.
- [ ] **Die Function antwortet nicht ohne Passwort, je Kunde:** `curl -s --max-time 20 "$D/api/termine" | grep -c -e '"termine"' -e '"fehler"'`. Erwartet: `0`.
- [ ] **Mit Passwort, im Browser:** In einem privaten Fenster fragt die Seite nach dem Passwort, ein falsches wird abgelehnt, mit dem richtigen öffnet sie sich. `/api/termine` zeigt dann JSON (`{"fehler":"nicht-eingerichtet"}` ohne Schlüssel), `/.netlify/functions/termine` eine 404: Die Function hat ihren eigenen Pfad.
- [ ] **Rate Limit:** `for i in $(seq 31); do s "$D/api/termine"; done | sort | uniq -c`. Erwartet: 31-mal `GESCHUETZT`. Kommt 429, zählt Netlify das Rate Limit der Function vor dem Passwort, und ein Build in derselben Minute scheitert als nicht eindeutig geschützt. Das Ergebnis festhalten.
- [ ] **Ältere Deploys:** unter Deploys einen älteren Deploy öffnen, seine Adresse ist `https://<deploy-id>--<site>.netlify.app`. `s "https://<deploy-id>--$N.netlify.app/"; s "https://<deploy-id>--$N.netlify.app/api/termine"`. Erwartet: `GESCHUETZT` oder ein 301 auf `$D`, nie 2xx.
- [ ] **Adresse unter netlify.app:** `s "https://$N.netlify.app/"; s "https://$N.netlify.app/api/termine"`. Erwartet: ein 301 auf `$D` oder `GESCHUETZT`, nie 2xx.
- [ ] **Keine Branch Deploys und Deploy Previews:** einen Branch pushen und dafür einen Pull Request öffnen. Erwartet: Netlify baut keinen von beiden, im Pull Request steht kein Check von Netlify. `s "https://deploy-preview-<Nummer>--$N.netlify.app/"; s "https://<branch>--$N.netlify.app/"`. Erwartet: 404 oder `GESCHUETZT`, nie 2xx. Dann Deploy Previews testweise einschalten und den Pull Request neu bauen lassen. Erwartet: Der Build scheitert mit „Kundenseiten haben keine Deploy Previews“. Wieder ausschalten.
- [ ] **Draft-Deploy:** im eigenen Terminal mit einem Ordner, in dem nur eine `index.html` liegt, `netlify deploy --site <Project ID> --dir <Ordner>`, ohne `--prod`. Die Ausgabe nennt eine Draft URL. `s "<Draft URL>/"`. Erwartet: `GESCHUETZT` oder ein 301, nie 2xx.
- [ ] **Offen:** das Passwort der Wegwerf-Site abschalten, Deploys → Trigger deploy. Erwartet: Der Build gelingt, sein Log nennt die Seite offen. `s "$D/"` nennt 200, `curl -s "$D/" | grep -c 'Nicht verfügbar'` nennt 1, `s "$D/api/termine"` nennt 404. Dann `gh workflow run ci.yml -R "$R"`: Der Job `nachpruefen` scheitert mit „OFFEN“. Die Mail dazu geht an den, der den Lauf gestartet hat, nicht an den Empfänger der geplanten Läufe (dafür „Mail der Nachprüfung“). Das Passwort wieder setzen und neu bauen: Der Inhalt kommt wieder, und die Nachprüfung ist wieder grün.
- [ ] **Leer, Inhalt online:** `GESCHUETZT` per Pull Request leeren und mergen. Erwartet: Der Build veröffentlicht den Platzhalter, und `gh workflow run ci.yml -R "$R"` lässt die Nachprüfung grün, ihr Log nennt „GESCHUETZT ist leer“ und auf beiden Pfaden `GESCHUETZT`. Dann das Passwort abschalten und wieder `gh workflow run ci.yml -R "$R"`. Erwartet: grün, das Log nennt den Platzhalter auf der Seite, auch mit dem, was Netlify von sich aus in die Seite einfügt. Dann unter Site configuration → Build & deploy → Post processing → Snippet injection zwei Snippets anlegen, `<!-- test-kopf -->` vor `</head>` und `<!-- test-ende -->` vor `</body>`, neu bauen (Deploys → Trigger deploy → Deploy site) und wieder `gh workflow run ci.yml -R "$R"`. `curl -s --max-time 20 "$D/"` zeigt, wo Netlify sie in den Platzhalter einfügt, der weder `</head>` noch `</body>` hat. Erwartet: grün. Festhalten, wo die Snippets stehen und was die Nachprüfung sagt, dann beide löschen und neu bauen. Steht eins mitten im Platzhalter und scheitert die Nachprüfung darum mit „OFFEN“, ist das ein Fehler im Kit: melden, bevor eine Kundenseite live geht. Dann unter Deploys den letzten Deploy mit Inhalt öffnen → Publish deploy. `s "$D/"` nennt 200, `curl -s "$D/" | grep -c 'Nicht verfügbar'` nennt 0. Dann `gh workflow run ci.yml -R "$R"`. Erwartet: Die Nachprüfung scheitert mit „OFFEN“ und „obwohl GESCHUETZT leer ist“. Danach das Passwort wieder setzen, unter Deploys prüfen, dass Netlify neue Builds wieder veröffentlicht (Auto publishing), sonst einschalten, und festhalten, ob Publish deploy es abgeschaltet hatte. Dann `GESCHUETZT` per Pull Request wieder eintragen. Nach dem Merge zeigt die Site wieder den Inhalt, und die Nachprüfung ist grün.
- [ ] **Unklar:** `GESCHUETZT` per Pull Request testweise auf einen anderen Status setzen, etwa 403. Erwartet: Der Build scheitert, die Site zeigt weiter den bisherigen Deploy, und `gh workflow run ci.yml -R "$R"` lässt die Nachprüfung mit „NICHT EINDEUTIG GESCHÜTZT“ scheitern, die Mail dazu bekommt, wer den Lauf gestartet hat. So stehen lassen für den nächsten Punkt.
- [ ] **Mail der Nachprüfung:** Vor dem Abend übernimmt jemand anderes als die Person, die testet, die Mail wie der Account Owner nach „Einrichten“, Schritt 1: `gh workflow disable ci.yml -R "$R"` und gleich `gh workflow enable ci.yml -R "$R"`, mit „Email“ unter Settings → Notifications → System → Actions. Die Site bleibt im Zustand aus „Unklar“ bis nach dem geplanten Lauf um 05:17 UTC. Am Morgen: `gh run list -R "$R" --workflow ci.yml --event schedule --limit 1` nennt einen gescheiterten Lauf, und `gh api "repos/$R/actions/runs?event=schedule&per_page=1" --jq '.workflow_runs[0] | "\(.conclusion) \(.actor.login) \(.triggering_actor.login)"'` nennt `failure` und, wen GitHub als Akteur führt. Erwartet: Die Mail ist bei der Person angekommen, die den Workflow eingeschaltet hat, nicht bei der, die testet. Festhalten, ob der Akteur diese Person ist: Dann zeigt er je Kunde, wer die Mail bekommt. Danach `GESCHUETZT` per Pull Request zurücksetzen.
- [ ] **Domain:** eine andere Domain als Primary domain setzen oder die Domain entfernen, neu bauen. Erwartet: Der Build scheitert an der Domain, ohne etwas abzurufen. Zurücksetzen.
- [ ] **Regeln, je Kunde:** `gh api "repos/$R/rulesets?targets=branch,push" --jq '.[] | "\(.name) \(.target) \(.enforcement)"'` nennt `main branch active` und `rohmaterial push active`. `gh api "repos/$R/rules/branches/main" --jq '[.[].type] | sort | join(" ")'` nennt `deletion non_fast_forward pull_request required_status_checks`, an der Wegwerf-Site festhalten, ob auch `file_path_restriction` dabei ist (dann `deletion file_path_restriction non_fast_forward pull_request required_status_checks`), und `gh api "repos/$R/rules/branches/main" --jq '.[] | select(.type == "required_status_checks") | .parameters.required_status_checks[] | "\(.context) \(.integration_id)"'` nennt `probe 15368`: Den Check setzt nur GitHub Actions.
- [ ] **`main` geschützt:** In einem Klon: `git switch main && git pull && git commit --allow-empty -m "test: Schutz von main" && git push origin HEAD:main`. Erwartet: GitHub lehnt den Push ab (`GH013: Repository rule violations`). Ein leerer Commit ändert an der Seite nichts, falls er doch durchkommt. Dann der Force-Push: `git reset --hard origin/main && git commit --amend --allow-empty -m "test: Force-Push" && git push --force origin HEAD:main`. Erwartet: wieder `GH013`, und die Meldung nennt auch den Force-Push, den Wortlaut festhalten. Käme er durch, trüge nur der letzte Commit von `main` eine andere Nachricht, der Inhalt bliebe. Dann `git fetch && git reset --hard origin/main`.
- [ ] **Rote Probe:** `git switch -c test/rote-probe && touch docs/schutztest.bpmn && git add docs/schutztest.bpmn && git commit -m "test: rote Probe" && git push -u origin test/rote-probe && gh pr create -R "$R" --head test/rote-probe --fill`. Erwartet: Die Probe scheitert an der Modelldatei, und `gh pr merge test/rote-probe -R "$R" --squash` lehnt ab. Dann `gh workflow run ci.yml -R "$R" --ref test/rote-probe`. Erwartet: Auch in diesem Lauf scheitert `probe`, übersprungen ist er nicht, und der Pull Request bleibt gesperrt. Dann den Status von Hand setzen: `gh api "repos/$R/statuses/$(git rev-parse HEAD)" -f state=success -f context=probe`. Erwartet: weiter gesperrt, denn den Check zählt die Regel nur von GitHub Actions. Zuletzt `gh pr merge test/rote-probe -R "$R" --squash --admin`. Erwartet: abgelehnt, auch für Admins. Dann `gh pr close test/rote-probe -R "$R" --delete-branch` und `git switch main`, steht der Branch lokal noch da, `git branch -D test/rote-probe`.
- [ ] **Alte Historie, kein Push:** In einem Klon: `git fetch && git switch -c test/alte-historie origin/main && echo test > hub.yml && git add hub.yml && git commit -m "test: hub.yml" && git push origin HEAD`. Erwartet: GitHub lehnt den Push ab (`GH013`, Regel `rohmaterial`). Dann `git rm -q hub.yml && git commit -m "test: hub.yml weg" && git push origin HEAD`. Erwartet: wieder abgelehnt, obwohl der letzte Commit keine `hub.yml` mehr hat, denn der Push brächte den Commit davor mit. Dasselbe auf einem zweiten Branch mit `rohmaterial/notiz.md` statt `hub.yml` (vorher `mkdir rohmaterial`). Dann `git switch main` und beide Branches mit `git branch -D` löschen. Kommt einer der Pushes durch, den Branch auf GitHub löschen (`git push origin --delete <branch>`) und festhalten: Dann hält einen alten Klon nur „Ergebnis-Repo ablösen“, Schritt 2, ab.
- [ ] **Nachprüfung, je Kunde:** `gh workflow run ci.yml -R "$R"`, dann unter Actions → CI den Lauf öffnen. Erwartet: Der Job `nachpruefen` ist grün, sein Log nennt die Seite geschützt (oder „GESCHUETZT ist leer, und … zeigt ohne Passwort keinen Inhalt“, solange der Status nicht eingetragen ist), und `probe` ist auch grün. Am Tag danach steht unter Actions → CI ein Lauf mit dem Event `schedule`, darin ist `probe` übersprungen. Hat „Mail der Nachprüfung“ gezeigt, dass der Akteur des geplanten Laufs die Mail bekommt: `gh api "repos/$R/actions/runs?event=schedule&per_page=1" --jq '.workflow_runs[0].actor.login'` nennt den Account Owner.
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
