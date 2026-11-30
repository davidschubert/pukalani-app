# SE1 — Einzelheiten

> Einzelheiten zum offenen Punkt **SE1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**SE1 — Server-Einstellungen und Schutz-Kopfzeilen: Reste (aus dem Gesamtaudit, Paket P23).**
Erledigt am 2026-11-17 (COMPLETE „N07"): die Annahme-Route für die Berichte
der Skript-Regel samt Zahl im täglichen Blick, die tote Erinnerungs-Route,
das Zähl-Skript für umgelaufene Logs, die eigene Domain für Stripe-Rückwege
und den Link im Kommentar-Bereich.

- **(a) Skript-Regel (CSP): Cloudflare-Beacon auf pukalani.app abschalten.**
  Seit dem 2026-11-30 ist die Skript-Regel auf ALLEN sechs Apps scharf
  (COMPLETE „SE1 a" und „SE1 a, Rest"). Alle 26 Berichte von `marketing`
  kamen vom Web-Analytics-Beacon, den Cloudflare selbst in die Seiten von
  pukalani.app einfügt (`https://static.cloudflareinsights.com`). Er gehört
  bewusst NICHT in `knownScriptOrigins()`: Pukalani misst mit eigenem
  Analytics, ein fremder Zähler ohne Einwilligung ist unerwünscht. Die scharfe
  Regel sperrt ihn jetzt, jeder Seitenaufruf mit Beacon zählt weiter als
  „Skript-Regel" im täglichen Blick. **Nächster Schritt (Davids Klick):** im
  Cloudflare-Dashboard für pukalani.app „Web Analytics" bzw. die
  automatische Einfügung (RUM) ausschalten; danach fällt die Zahl auf 0.
  Nicht geprüft: Firefox und Safari.
- **(b) HSTS auch für Unter-Adressen.** Gesendet wird ein Jahr, je Host, ohne
  `includeSubDomains`. Für `pukalani.app` ginge der Zusatz erst, wenn JEDE
  Unter-Adresse der Zone sicher per HTTPS antwortet (auch die, die nicht diese
  App bedient). Kundendomains bleiben ohne. Lässt sich nicht zurücknehmen
  (Browser merken es sich ein Jahr) — nur mit Davids Entscheidung.
- **(c) Umlauf der pm2-Logs: erledigt.** Die Dateien früherer
  Prozess-Nummern sind am Server-Termin 2026-11-30 gelöscht (COMPLETE „WA1
  und SE1").
- **(d) Erinnerungs-Lauf.** Die Route ist aus dem Code, `~/events-sweep.log`
  ist am 2026-11-30 gelöscht. **Reste am Server (nur mit Davids Ja):** die
  Einstellung `NUXT_EVENTS_SWEEP_KEY` in der `.env` der Platform-App; in der
  Tabelle `instance_secrets` des Projekts möglicherweise eine Zeile der Sorte
  `events-sweep` (seit 2026-11-17 aus dem Code, COMPLETE „N08" — niemand
  liest sie mehr); im Ploi-Panel das Skript „P23: nginx-Zugriffs-Log 14
  Tage".
  **Erinnerungen in nicht erreichbaren Communities: gebaut, zählt erst nur.**
  Seit dem 2026-11-19 erkennt der Zeit-Lauf `event-reminders` Termine
  stillgelegter und wegen Missbrauchs gesperrter Communities (COMPLETE
  „N17"). Er erinnert dort noch WEITER und zählt nur, was er ausließe. Der
  erste Takt auf Production zählte lauter Nullen — es war kein Termin
  fällig, und ohne fälligen Termin fragt der Lauf das Control Plane gar
  nicht. Das zeigt die Erkennung nicht; ein fälschlich ausgelassener Termin
  ließe sich nicht nachholen, länger zählen kostet nichts.
  **Scharf stellen, wenn** der tägliche Blick in die App (Hinweis-Zeile zum
  Erinnerungs-Lauf bei `platform.pukalani.app`) einen Tag zeigt, an dem
  mindestens ein Takt „mit Frage ans Control Plane" gezählt ist und nicht
  alle davon „ohne Antwort" — UND die Zahl „Termine stillgelegter oder
  gesperrter Communities" zu dem passt, was im Control Plane wirklich
  stillgelegt oder gesperrt ist (das sieht nur, wer die Betreiber-Tabelle
  liest: ist dort nichts stillgelegt und nichts gesperrt, muss die Zahl 0
  sein). **Was dann zu ändern ist:** eine Zeile,
  `EVENT_REMINDER_UNREACHABLE_MODE` in
  `packages/events/shared/eventReminderJob.ts` von `'count'` auf `'skip'`
  (Vorlage: der Zweig des geschlossenen Pull Requests 424). Über mehrere Tage
  „ohne Antwort" größer als 0 hieße: die Platform-App erreicht das Control
  Plane für diese Frage nicht — dann erst das klären.
- **(e) Kleinigkeiten: erledigt bis auf eine Frage.** Am 2026-11-30 sind die
  Sicherungen auf beiden Servern gelöscht und die nginx-Dateien von
  `admin.pukalani.app` und `pukalani.app` nach Rezept eingespielt; der
  Prüfer `ops/nginx-check.mjs` meldet auf dem Server für alle Sites „passt"
  (COMPLETE „WA1 und SE1"). `admin.pukalani.app/favicon.ico` antwortet jetzt
  mit 200 aus der App.
  **Offen: Umleitungs-Blöcke und das allgemeine Zugriffs-Log (Davids
  Entscheidung).** Die Pflicht `access_log off` gilt im Repo nur für Blöcke,
  die an die App weiterreichen (`.claude/rules/ops-server.md`, Regel
  `zugriffs-log`). Die reinen Umleitungs-Blöcke (Port 80 von `help`,
  `portfolio`/`pukalani.studio` und `branding.supply`, `www.branding.supply`
  auf den Apex, die `www.pukalani.app`-Umleitung in `before/` und der
  Port-80-Block der Kundendomain-Vorlage) schreiben deshalb weiter ins
  allgemeine Log (14 Tage, Adresse und ganze Anfragezeile). **Frage an
  David:** sollen auch sie `access_log off;` tragen? Bei Ja: Vorlage
  `pool-kundendomain.conf.template`, Regel in `ops/nginx-check.mjs`, dann je
  Site über Ploi (Server `app-prod`, Ploi-Server-Id 118713): die heutige
  Datei mit `get-nginx-config` lesen und außerhalb des Repos sichern,
  ändern, mit `update-nginx-config` speichern (Ploi prüft mit `nginx -t` und
  lädt neu), danach den Prüfer laufen lassen. Rückweg: die Sicherung
  unverändert zurückschreiben.
- **(f) Eigene Domain einer Einzel-Site.** Offen, wer mag: auf pukalani.studio
  einmal „Passwort vergessen" mit der eigenen Adresse auslösen — der Link muss
  mit `https://pukalani.studio` beginnen. Die Stripe-Rückwege sind nur mit
  gestellten Stripe-Antworten geprüft.
