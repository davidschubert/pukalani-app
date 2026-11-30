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
- **(c) Bühnen-Lauf als Pflicht: im Dezember neu entscheiden.** Entschieden
  am 2026-11-17 (DECISION-LOG): Der Lauf „Bühne (Kundenpfad)" bleibt vorerst
  ein Hinweis — er hält weder das Zusammenführen noch das Ausliefern auf und
  öffnet auf `main` und nachts ein Issue, wenn er rot ist. Ab dem 2026-12-01
  nachsehen: Wie oft war er rot, und wie oft lag es am Skript statt am
  Programm? Danach David erneut fragen. Ebenfalls entschieden: GitHub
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
  Ausführung derselben Ref, niemand hat abgebrochen. Ursache offen — für die
  Entscheidung in (c) zählen solche Nächte weder für noch gegen das Programm.
  Im dritten Lauf auf dem Zweig (46343334127: alle 76 Beweise grün) war
  `apps/comments/e2e/community-removed.spec.ts:74` rot: `page.goto` auf
  `/discussions` endete mit `net::ERR_ABORTED`, weil die Umleitung auf
  `/removed` den Aufruf unterbricht — ein Wettlauf im Test, nicht im
  Produkt (Pool, von BT1 a nicht berührt; auf `main` in derselben Nacht grün).
  Behoben mit BT1 (a) Silo-Domains: der Test lädt dort nur bis `commit` und
  wartet am Element und an der Ziel-Adresse.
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
