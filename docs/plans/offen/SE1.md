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

- **(b) HSTS auch für Unter-Adressen: Stufe 3 gebaut (2026-12-02), Live-Beweis offen.**
  Davids Entscheidung vom 2026-12-02: ja, in Stufen, jede Stufe ein eigener
  Pull Request, die nächste nur mit Davids Ja. Nur der Apex `pukalani.app`
  (genau dieser Name; Port und Großschreibung egal) sendet
  `max-age=<Stufe>; includeSubDomains`, nie `preload`. Jeder andere Host —
  `www.`, `admin.`, `account.`, Community-Hosts, Kundendomains, die anderen
  Zonen — sendet weiter `max-age=31536000` ohne Zusatz, lokale Hosts gar
  nichts. Eine Stufe ist EINE Zeile: `HSTS_ZONE_MAX_AGE_SECONDS` in
  `packages/core/shared/securityHeaders.ts`; `null` nimmt den Zusatz zurück.
  Der tägliche Blick (`scripts/ops/verify-security-headers.mjs`) verlangt am
  Apex den Zusatz und mindestens 86400 s, an jedem anderen Host keinen Zusatz.
  Die Untergrenze steht bei der vorigen Stufe (ein Tag), nicht beim Jahr:
  nach dem Merge sendet Production noch einige Minuten die alte Stufe, eine
  höhere Grenze wäre in dieser Lücke rot.

  | Stufe | Dauer | Stand |
  |---|---|---|
  | 1 | 300 (5 Minuten) | live seit Build e74aaad1 (2026-12-02), von außen geprüft |
  | 2 | 86400 (ein Tag) | live seit Build 041e718e (2026-12-02), von außen geprüft |
  | 3 | 31536000 (ein Jahr) | Davids Ja 2026-12-02; gebaut mit dem PR „SE1 b Stufe 3“ — Endstand, kein `preload`. (b) ist abgeschlossen erst nach dem Live-Beweis durch den Leitstand |

  **Bestandsaufnahme vor Stufe 1** (Leitstand, 2026-12-02, nur lesend von
  außen): `*.pukalani.app` ist ein Wildcard-DNS-Eintrag auf den App-Server
  mit gültigem Wildcard-Zertifikat, jede Unter-Adresse antwortet per HTTPS.
  `status.pukalani.app` (Cloudflare → UptimeRobot) antwortet per HTTPS. Die
  Hauptadresse läuft über Cloudflare zur App (Port 3005); nginx setzt keine
  Schutz-Kopfzeilen, das macht die App (SEC-006). `*.functions.pukalani.app`
  (Appwrite, ohne Zertifikat) wird nicht genutzt, Adressen mit zwei Ebenen
  sind schon heute ohne gültiges Zertifikat — kein Hindernis.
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
