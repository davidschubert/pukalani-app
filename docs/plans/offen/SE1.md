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

- **(b) HSTS auch für Unter-Adressen: erledigt, live seit Build 72dd1cd8
  (2026-12-02).** Der Apex `pukalani.app` sendet
  `max-age=31536000; includeSubDomains`, kein `preload`; jeder andere Host
  sendet `max-age=31536000` ohne Zusatz. Live-Beweis (Leitstand, von außen,
  2026-12-02): Apex wie oben; admin, account, help, demo, branding.supply und
  pukalani.studio ohne Zusatz; Apex, admin und demo antworten mit 200. Die
  drei Stufen (300 → 86400 → 31536000, je ein eigener Pull Request mit Davids
  Ja), die Wächter-Untergrenze und die Bestandsaufnahme stehen im Eintrag
  COMPLETE „SE1 b". `preload` wäre eine eigene, spätere Entscheidung.
- **(c) Umlauf der pm2-Logs: erledigt.** Die Dateien früherer
  Prozess-Nummern sind am Server-Termin 2026-11-30 gelöscht (COMPLETE „WA1
  und SE1").
- **(d) Erinnerungs-Lauf.** Die Reste der alten Route am Server sind am
  2026-11-30 entfernt (COMPLETE „SE1 d"). Offen nur noch:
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
- **(e) Umleitungs-Blöcke ohne Zugriffs-Log: erledigt.** Prüfer im Repo und
  die nginx-Dateien auf `app-prod` am 2026-11-30 (COMPLETE „SE1 (e)").
- **(f) Eigene Domain einer Einzel-Site.** Offen, wer mag: auf pukalani.studio
  einmal „Passwort vergessen" mit der eigenen Adresse auslösen — der Link muss
  mit `https://pukalani.studio` beginnen. Die Stripe-Rückwege sind nur mit
  gestellten Stripe-Antworten geprüft.
