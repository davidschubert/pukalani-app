# WA1 — Einzelheiten

> Einzelheiten zum offenen Punkt **WA1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**WA1 — Alarm in die App hinein: Nacharbeiten (aus dem Gesamtaudit, Paket P22).**

- **(a), (c), (d) erledigt am 2026-11-28** (COMPLETE „WA1 (a), (c), (d)"):
  Server-Fehler auf allen Apps scharf (platform 25, die übrigen 10),
  `max_memory_restart` in jeder Ecosystem-Datei, Kundendomains auf `alarm`.
  Der Probealarm `-f kunden_drill=true` lief am selben Tag durch (Issue mit
  `alarm:kundendomains`, Namens-Mail, Aufräumen schloss es).
- **(b) erledigt am 2026-11-17** (`NUXT_REDIS_URL` auf branding.supply, COMPLETE
  „N02").
- **(e) Kleinigkeiten.** Erledigt am 2026-11-17 (COMPLETE „N09"): die Zeilen
  „[Icon] failed to load" (Ursache behoben), Fehler außerhalb einer Anfrage
  (zählbare Zeile `server.error` mit `source: process`), der Lauf
  `past-due-notice` meldet „schon im Gange" als übersprungen. Offen: Das
  Guthaben bei OpenRouter lässt sich nicht im Voraus prüfen (nur mit einem
  Verwaltungs-Schlüssel) — gemeldet wird der erste abgelehnte Aufruf. Das
  alte Tor-Wort `mail-breaker` ist im Repo weg (2026-11-30, COMPLETE „WA1 e"):
  aus `ops/app-watch-gate.sh`, der Attrappe, dem Probelauf
  `--pattern` in `scripts/ops/verify-mail-breaker.mjs` und den Tests; den roten
  Pfad beweist `--from-dir`. **Am Server offen: das Tor neu einspielen**
  (Rezept unten). Auf dem Appwrite-Server liegen die
  Sicherungen `*.vorher-p22` (nach zwei Wochen löschen). Im Log-Ordner der
  Platform-App liegt noch die Datei einer früheren Prozess-Nummer mit rund
  263.000 Icon-Zeilen (nur Platz; mit dem Aufräumen am 2026-11-30 löschen).
  Fehler außerhalb einer Anfrage zählen als Server-Fehler mit (in der
  Messwoche zu (a): keine einzige Zeile). Nach `pm2 update` (beim Heben von Node) beginnt die
  Zählung neu: die Prozesse schreiben in neue Log-Dateien, und was davor
  war, steht 25 Stunden lang in keiner Zahl. Der Blick sagt das seit dem
  2026-11-20 selbst (COMPLETE „N18"). Die Dateien der früheren Nummer
  mitzulesen ist bewusst nicht gebaut (das Zähl-Skript liest nie nach
  Muster) — wer eine Schwelle aus (a) neu misst, bedenkt: ein Tag nach
  einem Node-Heben zählt weniger.

**Einspiel-Rezept für das Wächter-Tor (Leitstand, nur mit Davids Ja).** Der
Weg ist der aus `docs/runbooks/CI-SCHLUESSEL-TAUSCHEN.md`, Abschnitt „Das
Wächter-Tor" (eigener Zugang `ploi@` auf app-prod, Ploi-Server-Id 118713;
das Tor hat kein Ploi-Werkzeug). Die Attrappe `ops/app-watch-gate-attrappe.sh`
lief am 2026-11-30 mit dieser Fassung grün.
1. Sicherung `~/ops/app-watch-gate.sh.vorher-<datum>`, dann `scp` der neuen
   Fassung, `chmod 755`, Probe `~/ops/app-watch-gate.sh sums` und
   `… stale-keys` (Befehle im Runbook).
2. `~/ops/app-watch-gate.sh mail-breaker 2026-11-18T00:00:00.000Z` endet jetzt
   mit „Abgelehnt: erlaubt sind …" und Exit 64.
3. **Zeitpunkt: direkt NACH dem Merge.** Der tägliche Blick „Liegen auf den
   Servern die Dateien aus dem Repo?" vergleicht das Tor mit `main`; dazwischen
   meldet er die Abweichung (Lauf 04:17 UTC). Danach
   `gh workflow run production-watch.yml --ref main`, Job `server` grün.
4. Rückweg: die Kopie `…vorher-<datum>` zurücklegen. Kein Prüf-Skript im
   Repo schickt das Wort noch; der Blick meldet dann nur die Abweichung.

