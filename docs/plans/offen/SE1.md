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

- **(b) HSTS auch für Unter-Adressen.** Gesendet wird ein Jahr, je Host, ohne
  `includeSubDomains`. Für `pukalani.app` ginge der Zusatz erst, wenn JEDE
  Unter-Adresse der Zone sicher per HTTPS antwortet (auch die, die nicht diese
  App bedient). Kundendomains bleiben ohne. Lässt sich nicht zurücknehmen
  (Browser merken es sich ein Jahr) — nur mit Davids Entscheidung.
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
- **(e) Umleitungs-Blöcke ohne Zugriffs-Log: Repo erledigt, Server folgt.**
  Davids Entscheidung 2026-11-30: „Ja, abschalten". Der Prüfer
  `ops/nginx-check.mjs` verlangt jetzt `access_log off` auf Ebene JEDES
  `server`-Blocks (Regel `zugriffs-log`), auch für reine Umleitungen und für
  Umleitungs-Dateien unter `/etc/nginx/ploi/<site>/before|after/`. Einzige
  Ausnahme bleibt das Betreiber-Log am Block der App von `admin.pukalani.app`
  (`access_log /home/ploi/logs/nginx/admin.pukalani.app-access.log
  pukalani_kurz;`, OPS-003). Die Vorlage `pool-kundendomain.conf.template`
  trägt die Zeile im Port-80-Block.

  **Einspielen auf dem Server (Leitstand, Server `app-prod`, Ploi-Server-Id
  118713).**

  *Reihenfolge.* Der alte Prüfer übersieht Umleitungs-Blöcke, eine
  zusätzliche `access_log off;` ist für ihn unsichtbar. Der neue Prüfer
  kommt mit dem nächsten Ausliefern auf den Server und meldet jede noch nicht
  geänderte Datei als `fehlt regel=zugriffs-log`; der tägliche Blick
  (`production-watch.yml`, 04:17 UTC, `verify-server-config.mjs --strict`)
  wird davon rot. Deshalb die Dateien am selben Tag vor 04:17 UTC ändern, am
  besten direkt nach dem Ausliefern, oder schon vor dem Merge.

  *Betroffene Dateien und Blöcke* (Stand im Repo; welche Blöcke es auf dem
  Server wirklich gibt, zeigt der Prüfer, siehe unten):

  | Site (Ploi) | Datei auf dem Server | Block |
  | --- | --- | --- |
  | `help.pukalani.app` | Hauptdatei `/etc/nginx/sites-enabled/help.pukalani.app` | Port-80-Block (Umleitung auf https) |
  | `portfolio.pukalani.app` | Hauptdatei `/etc/nginx/sites-enabled/portfolio.pukalani.app` | Port-80-Block |
  | `portfolio.pukalani.app` (Kundendomain `pukalani.studio`) | `before/`-Include `/etc/nginx/ploi/portfolio.pukalani.app/before/pukalani.studio` (und, falls vorhanden, die Datei für `www.pukalani.studio`) | Port-80-Block |
  | `branding.supply` | Hauptdatei `/etc/nginx/sites-enabled/branding.supply` | Port-80-Block |
  | `branding.supply` | Hauptdatei oder `before/`-Include unter `/etc/nginx/ploi/branding.supply/before/` (wo Ploi die Weiterleitung abgelegt hat) | Block `www.branding.supply` → `branding.supply` |
  | `pukalani.app` | `before/`-Include unter `/etc/nginx/ploi/pukalani.app/before/` | Block `www.pukalani.app` → `pukalani.app` |
  | `platform.pukalani.app` | je Kundendomain ein `before/`-Include `/etc/nginx/ploi/platform.pukalani.app/before/<domain>` | Port-80-Block |
  | `admin.pukalani.app`, `pukalani.app`, `platform.pukalani.app` | Hauptdatei | Port-80-Block, falls Ploi einen angelegt hat (nach dem Rezept vom 2026-11-30 meldete der Prüfer dort „passt", die Blöcke prüfte er damals aber nicht) |

  Die Zeile steht im `server { … }`-Block selbst, nicht in einem
  `location`-Block: `access_log off;`. Im App-Block von
  `admin.pukalani.app` bleibt das Betreiber-Log unverändert.

  *Schritte.*
  1. Nach dem Ausliefern auf `app-prod` als `ploi` den neuen Prüfer mit
     Namen laufen lassen:
     `node /home/ploi/platform.pukalani.app/ops/nginx-check.mjs --namen`
     — jede Zeile `ergebnis=fehlt regel=zugriffs-log` nennt eine Site; bei
     einer Kundendomain steht `name=` dabei. Das ist die Arbeitsliste.
  2. Je Site über Ploi: `get-nginx-config` lesen und außerhalb des Repos
     sichern (nur Hauptdateien; `before/`-Includes einer Kundendomain über
     `get-tenant-nginx-config` bzw. von Hand per ssh lesen und sichern).
  3. In jedem gemeldeten Block `access_log off;` ergänzen, mit
     `update-nginx-config` / `update-tenant-nginx-config` speichern (Ploi
     prüft mit `nginx -t` und lädt neu). Eine Datei, die Ploi nicht über die
     Schnittstelle anbietet: per ssh ändern, dann `sudo nginx -t` und
     `sudo systemctl reload nginx`.
  4. Prüfen wie der tägliche Blick: `~/ops/app-watch-gate.sh nginx-check` —
     jede Site `ergebnis=passt`, `nginx kundendomains anzahl=N passt=N`.
  5. Probe von außen: `curl -sI http://help.pukalani.app/` antwortet weiter
     mit 301; danach steht im globalen Log (`/var/log/nginx/access.log`)
     keine neue Zeile für diesen Aufruf.

  *Rückweg:* die Sicherung unverändert zurückschreiben. Schreibt Ploi einen
  Port-80-Block später neu (Zertifikat, Alias), meldet der Prüfer das am
  nächsten Morgen.
- **(f) Eigene Domain einer Einzel-Site.** Offen, wer mag: auf pukalani.studio
  einmal „Passwort vergessen" mit der eigenen Adresse auslösen — der Link muss
  mit `https://pukalani.studio` beginnen. Die Stripe-Rückwege sind nur mit
  gestellten Stripe-Antworten geprüft.
