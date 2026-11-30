# BT1 — Einzelheiten

> Einzelheiten zum offenen Punkt **BT1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**BT1 — Tests über den echten Kundenpfad: Nacharbeiten (aus dem Gesamtaudit, Paket P27).**
Erledigt am 2026-11-17 (COMPLETE „N09"): der dritte Server im nächtlichen
Lauf (zwölf Skripte der Einzel-Instanz), Rollen-Tests für `onboarding`,
`control`, `core`, `admin`, `tickets`, `runner`, `domains` und `billing`, die
zwei Skripte mit dem Programm-Fehler, die Probe-Hosts der Isolations-Tests
und die Tabellen in `docs/referenz/LIVE-BEWEISE.md`.
Erledigt am 2026-11-18 (COMPLETE „N14"): Rollen-Tests für `pages`,
`apps/control` und die drei Einzelrouten, drei der vier Stellen aus (e), das
Tages-Fenster für `verify-trust-perks` und die Spur im Rückweg-Test.
Erledigt am 2026-11-27 (COMPLETE „BT1 (a) drei Skripte"): `verify-geo-cities`,
`verify-notification-mail-links` und `verify-composer-editor` laufen mit; ein
Nacht-Alarm schließt nur noch ein grüner Nacht-Lauf.
Erledigt am 2026-11-28 (COMPLETE „BT1 (a) Studio-Site, (d)"): die Studio-Site
als fünfter Server im Nacht-Lauf (sechs E2E-Dateien, `verify-business-confirmation`),
die Erwähnungs-Beweise warten am Element statt auf `networkidle`.
Erledigt am 2026-11-29 (COMPLETE „BT1 (g)"): Seitenlauf gegen Abweichungen
für die Dashboards der Betreiber-App und von branding.supply.
Erledigt am 2026-11-29 (COMPLETE „BT1 (f) Browser-Tests am Pull Request"):
die Browser-Tests der Bühne laufen am Pull Request mit, wenn er sie berührt.
Erledigt am 2026-11-30 (COMPLETE „BT1 (f) Kleinreste"): Soll-Stand,
Vorgabe der Spalte `plan` (auf Production gefahren am 2026-11-30),
Symbol-Warnungen, Zeitbudget der Betreiber-App.
Erledigt am 2026-11-30 (COMPLETE „BT1 (a) Silo-Domains"):
`verify-silo-domain` und `verify-domain-settle` laufen nachts mit.

- **(a) Skripte, die noch von Hand laufen (5 von 87).** Seit dem 2026-11-30
  laufen 82 von 87 von selbst (`docs/referenz/LIVE-BEWEISE.md`). Offen:
  - `verify-custom-domain` braucht eine Betreiber-App im Trockenlauf mit
    eigenem Namens-Server — das gibt es nachts seit dem 2026-11-30 — und misst
    in Abschnitt 5 gegen echte öffentliche DNS-Einträge (Weiterleitung an
    1.1.1.1, ein Fremddienst); die Freigabe durch den Betreiber (BE-014) kennt
    das Skript noch nicht. Der nächste Schritt wäre, Abschnitt 5 auf der Bühne
    mit `○ übersprungen` zu führen und die Freigabe nachzuziehen.
    Bewusst von Hand bleiben vier mit Fremddiensten oder fremden Dateien
    (`verify-brand-context`, `verify-ugc-translation`: bezahlte KI;
    `verify-brand-tokens`: Werkzeug aus dem Netz; `verify-session-ip`:
    Standort-Datenbank im Binärformat, die sich ohne neues Paket nicht als
    Auszug schreiben lässt).
  - `verify-brand-sessions` hat einen Zweig für einen Server OHNE gestellte
    Antworten (vier Prüfungen „ohne Modell ⇒ 503"). Er ist nach dem Umbau
    nicht gelaufen; die Bühne überspringt ihn mit Grund.
- **(b) Rollen-Tests: erledigt, der Bestand ist leer**
  (`support/routeRoleBacklog.ts`, vorher 85 Routen). Abgebaut am 2026-11-18:
  insights, brand und market (COMPLETE „N13"), `pages`, `apps/control` und die
  drei Einzelrouten in `apps/comments`, `apps/photos`, `apps/portfolio`
  (COMPLETE „N14"; die drei Apps haben seitdem eine eigene Test-Einrichtung).
  Jeder Layer steht in `ZERO_BACKLOG_LAYERS`; eine neue Route ohne Test ist
  rot.
- **(c) Bühnen-Lauf als Pflicht: entschieden am 2026-11-30 — Pflicht.**
  Davids Antwort auf „Soll der Bühnen-Lauf ein Pflicht-Check werden, der
  Mergen und Ausliefern aufhält?": „Jetzt Pflicht" (DECISION-LOG). Gebaut
  am 2026-11-30 (COMPLETE „BT1 (c) Bühne ist Pflicht"): `deploy.yml` liefert
  erst aus, wenn auch die Bühne für den Commit grün ist; der Job `buehne`
  meldet an jedem Pull Request ein Ergebnis. Offen nur noch: den Check
  `buehne` im Ruleset „main: Pruefungen gruen vor dem Zusammenfuehren"
  eintragen (Leitstand, GitHub-Einstellung).
  **Bricht der Runner ab** („The runner has received a shutdown signal", vor
  allem auf AWS; der Lauf endet rot oder „cancelled", ohne dass ein Beweis
  rot war): am Pull Request den Lauf neu starten (macht der Leitstand). Auf
  `main` NIE einen Lauf neu starten — ist der Commit noch die Spitze von
  `main`, `gh workflow run buehne.yml --ref main` (ein NEUER Lauf, der Deploy
  zählt ihn und liefert bei Grün von selbst aus); ist `main` schon weiter,
  bringt der neuere Commit seine Bühne und sein Ausliefern mit. Runbook:
  `docs/runbooks/PRODUKTIONS-ALARM.md` § 1b.
  Vorher entschieden am 2026-11-17 (DECISION-LOG): der Lauf blieb zwei
  Wochen ein Hinweis, um zu zählen, wie oft er am Skript statt am Programm
  rot war (Zählung unten). Ebenfalls entschieden: GitHub
  erzwingt nicht, dass ein Zweig vor dem Zusammenführen aktuell ist; die
  Sitzungen testen selbst gegen den neuesten Stand (CLAUDE.md, Abschnitt Git).
  Der nächtliche Lauf dauert rund 32 Minuten (gemessen am 2026-11-19 mit 67
  Skripten: 31 min 35 s; davor mit 64 Skripten 29 min 37 s und 31 min 28 s;
  mit drei Servern rund 23, mit zweien 16). Mit fünf Servern und allen
  Browser-Tests am 2026-11-28 auf dem Zweig von BT1 (a): 39 bis 42 min.
  **Zwischenstand für die Entscheidung (gezählt am 2026-11-25):** Nacht-Läufe
  18.–20.11. grün, 21.–24.11. viermal rot — alle vier lagen am SKRIPT, keiner
  am Programm: 21.11. neue Browser-Test-Datei ungeprüft auf `main` (f),
  22.11. zwei Zeitüberschreitungen beim Laden einer Seite
  (`verify-trial-notice`, `verify-handles-mentions`), 23./24.11. zwei
  Isolations-Skripte (courses, events) nach PK1 E1c nicht auf die Anmeldung
  je Host umgestellt (behoben am 2026-11-25).
  **Nachgezählt am 2026-11-27:** auch 25.11. und 26.11. rot, wieder nicht am
  Programm-Kern: 25.11. `verify-handles-mentions` an
  `waitForLoadState('networkidle')` (dieselbe Wackel-Stelle wie in (d));
  26.11. `verify-brand-sessions` Abschnitt 26–27: die Werkstatt-Seite zeigt
  den markierten Vorschlag zwei- bzw. viermal statt einmal — fällt zeitlich
  mit dem Umbau der Werkstatt-Seite zusammen (WS1); ob Seite oder Skript
  falsch ist, entscheidet, wer WS1 baut. Damit seit dem 18.11.: 3 Nächte
  grün, 6 rot; von den 6 lagen 5 sicher am Skript bzw. am Lauf, eine (26.11.)
  ist offen. Dabei gefunden: ein grüner KURZER Lauf auf `main` schloss am
  26.11. das Alarm-Issue #614, obwohl das rote Nacht-Skript darin gar nicht
  lief — behoben (Label `buehne-alarm-nacht`, COMPLETE „BT1 (a) drei
  Skripte"). Am Pull Request und auf `main`
  (Modus ohne Browser-Tests): seit dem 20.11. 229 + 142 grün, 3 rot (alle am
  21.11.), der Rest abgebrochen. Rohzählung: `gh run list --workflow
  buehne.yml --limit 400`.
  **Beobachtet am 2026-11-30 (BT1 a Silo-Domains):** in drei Nacht-Läufen
  starben die Browser-Tests mitten im Lauf von außen (SIGTERM, Exit 143 bzw.
  „cancelled"), danach wurden selbst die `always()`-Schritte (Abbauen,
  Protokolle) übersprungen; zweimal hing der Runner bis zur 60-min-Grenze in
  „Complete job" und GitHub verwarf das Protokoll. Betroffen: `main`
  2026-11-28 (46094635620, Beweise grün) und zwei Läufe auf dem Zweig von
  BT1 a (46332596982, 46339151159). Kein Abbruch im Workflow, keine zweite
  Ausführung derselben Ref, niemand hat abgebrochen. Für die Entscheidung in
  (c) zählen solche Nächte weder für noch gegen das Programm. Ursache: der
  Absatz „Abbrüche untersucht" unten.
  Im dritten Lauf auf dem Zweig (46343334127: alle 76 Beweise grün) war
  `apps/comments/e2e/community-removed.spec.ts:74` rot: `page.goto` auf
  `/discussions` endete mit `net::ERR_ABORTED`, weil die Umleitung auf
  `/removed` den Aufruf unterbricht — ein Wettlauf im Test, nicht im
  Produkt (Pool, von BT1 a nicht berührt; auf `main` in derselben Nacht grün).
  Behoben mit BT1 (a) Silo-Domains: der Test lädt dort nur bis `commit` und
  wartet am Element und an der Ziel-Adresse.
  **Abbrüche untersucht am 2026-11-30 (BT1 c):** vier Läufe, alle im Modus
  `nacht` mit fünf Servern, alle im Schritt „Browser-Tests". Der Schritt
  starb nach 22 s (46332596982, 46339151159), 1 min 43 s (46094635620) und
  2 min (46276734497, Zweig BT1 g, 2026-11-29). Das einzige Protokoll mit
  der Meldung (46276734497) sagt um 15:45:27 „The runner has received a
  shutdown signal" — die virtuelle Maschine des Runners wurde von außen
  beendet. Deshalb laufen auch keine `always()`-Schritte mehr, und die
  60-min-Meldung („exceeded the maximum execution time") ist nur die Folge:
  der tote Runner meldet „Complete job" nie zurück. Ausgeschlossen mit
  Zeitstempeln: `timeout-minutes` des Jobs (Tod nach 35–38 min, nicht 60),
  die eigene Grenze je Datei (`GUARD_S` 900 s, Tod nach 22 s), Playwrights
  Test-Grenze (der Test lief, kein Fehler davor), die concurrency (auf
  `main` kein `cancel-in-progress`; die zwei Push-Läufe der Nacht des 28.11.
  — 46095329332, 46095500148 — warteten und bekamen nie einen Job). Der
  Zusammenhang: das Kopf-Protokoll nennt die Cloud des Runners. Von zehn
  Läufen im Modus `nacht` seit dem 28.11. liefen sechs auf Azure (keiner
  starb), zwei auf AWS (beide starben), bei zweien verwarf GitHub das
  Protokoll (beide starben). Kurze Läufe auf AWS (zwei Server, ohne
  Browser-Tests) liefen durch, zwölf von zwölf. Zweimal starb der Runner
  genau beim Start von Chromium mit zwei Workern. Der Speicher wurde nie
  gemessen, also ist OOM nicht belegt (Exit 143 ist SIGTERM, kein 137).
  **Geändert:** `scripts/ci/speicher-messung.sh` schreibt ab dem Checkout
  alle 15 s Speicher, Swap und Last; der Browser-Test-Schritt gibt die
  Zeilen live aus (sie bleiben auch bei einem Abbruch stehen), dazu die
  größten Prozesse und OOM-Zeilen aus `dmesg`. Und die Einzel-Instanz, die
  keine Browser-Test-Datei braucht, wird vor den Browser-Tests beendet.
  Liegt der nächste Abbruch wieder auf AWS, zeigen die Zeilen, ob der
  Speicher knapp war; dann die Browser-Tests nachts mit einem Worker fahren.
  **Zwischenstand für die Entscheidung (gezählt am 2026-11-30, BT1 c),
  seit dem 2026-11-17:**
  - Nacht-Läufe (13, 18.–30.11.): 4 grün (18., 19., 20., 30.11.), 8 rot,
    1 Abbruch. Alle 8 roten lagen am Skript bzw. Test, keiner am Programm:
    21.11. 44851888617 (neue Browser-Test-Datei ungeprüft, N21), 22.11.
    44972847675 (Zeitüberschreitung beim Laden), 23.11. 45096322578 und
    24.11. 45307316343 (Isolations-Skripte nach PK1 E1c), 25.11. 45528014134
    (`networkidle`), 26.11. 45737824052 und 27.11. 45924317934
    (`verify-brand-sessions` zählte den Payload mit, COMPLETE „BN1"),
    29.11. 46212587668 (Zeitbudget der Betreiber-App-Tests, COMPLETE „BT1
    (f) Kleinreste"). Abbruch: 28.11. 46094635620 (Runner beendet, Beweise
    grün).
  - Auf `main` per Push (340): 306 grün, 1 rot, 33 abgebrochen. Die 33
    bekamen nie einen Job (ein neuerer wartender Lauf derselben Gruppe
    ersetzte sie). Der rote, 44264578038 am 18.11., brach am
    Entwicklungs-Server: „IPC connection closed" auf jeder Seite des
    Platform-Servers — Lauf-Umgebung, nicht Programm. Dazu von Hand auf
    `main`: 2 grün.
  - Summe: in 14 Tagen kein einziger roter Lauf am Programm; 9 rot am
    Skript, Test oder Entwicklungs-Server, 1 Abbruch des Runners.
    Rohzählung: `gh api "repos/davidschubert/pukalani-app/actions/workflows/buehne.yml/runs?created=>=2026-11-17"`.
- **(d) erledigt am 2026-11-28** (COMPLETE „BT1 (a) Studio-Site, (d)"):
  `networkidle` in den Erwähnungs-Beweisen ersetzt; `verify-custom-domain`
  steht unter (a); der einmalige Exit 141 von `rollbackScript.test.ts` ist
  keine Aufgabe mehr (kehrt er wieder, nennt der Test die Zeile).
- **(e) erledigt am 2026-11-22** (COMPLETE „BT1 (e)"): Übersicht und
  Statistik einer Pool-Community sieht über den Not-Zugang nur der Betreiber.
- **(f) Reste aus dem roten Nacht-Lauf vom 2026-11-21** (COMPLETE „N21").
  Erledigt am 2026-11-29 (COMPLETE „BT1 (f) Browser-Tests am Pull Request")
  und am 2026-11-30 (COMPLETE „BT1 (f) Kleinreste"): Soll-Stand mit Testphase
  und Zahlungsstand, Vorgabe `basic` der Spalte `plan` (Migration
  `control-043`), Symbol-Pakete der Betreiber-App für die interne Doku,
  90-s-Budget der Browser-Tests der Betreiber-App (roter Nacht-Lauf vom
  2026-11-29). `control-043` lief am 2026-11-30 auf Production (Davids Ja;
  Vorgabe `free` → `basic`, `/api/health` Schema ok 7/7). Nichts mehr offen.
- **(g) erledigt am 2026-11-29** (COMPLETE „BT1 (g)"): der Seitenlauf gegen
  Abweichungen läuft nachts auch über die Betreiber-Dashboards der
  Betreiber-App und von branding.supply; er fand dabei vier weitere Seiten mit
  dem Fehler.
