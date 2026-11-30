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

- **(a) Skript-Regel (CSP): drei Apps scharf, drei beobachten weiter.**
  Seit dem 2026-11-30 SCHARF mit Nonce auf `portfolio`, `control` und
  `branding` (COMPLETE „SE1 a"). Beobachtend (`'unsafe-inline'`, nur Meldung)
  bleiben drei Apps, jede mit Grund in ihrer `app.config.ts`:
  | App (Host) | Zahl „Skript-Regel" je Tag, 18.11.–29.11. | Warum nicht scharf |
  | --- | --- | --- |
  | marketing (pukalani.app) | 0, 4, 0, 5, 4, 9, 1, 1, 1, 1, 0, 1 | fast jeden Tag Berichte, Quelle ungeklärt; die Site liegt hinter Cloudflare, das selbst Skripte einfügen kann |
  | help (help.pukalani.app) | 0, 6, 0–6, 11, 5, dann 7 Tage 0 | Spitze am 19.–22.11., Quelle ungeklärt — eine selten benutzte Funktion, die die scharfe Regel bräche, sähe genau so aus |
  | platform (platform.pukalani.app) | 1 am 22.11., sonst 0 | Quelle ungeklärt; die App bedient jede Community im Pool, eine falsche Sperre träfe Kundschaft |
  Gelesen aus den täglichen Läufen des Wächters (Schritt „In die App
  hinein", Zeitfenster 25 h); Berichte aus Browser-Erweiterungen zählen dort
  schon nicht mit. WAS FEHLT: die Quelle je Bericht steht nur im Fehler-Log
  der App (`grep '"event":"csp.report"'` auf dem App-Server) — das braucht
  Davids Zugang. **Nächster Schritt:** David liest die Zeilen der drei Apps;
  eine bekannte fremde Quelle gehört in `knownScriptOrigins()`, eine
  Erweiterung oder Cloudflare-Einfügung ist Rauschen. Danach je App die Zeile
  `csp: { scripts: 'report-only' }` löschen, Beweis wie in COMPLETE „SE1 a"
  (Build, Startseite, Login, ein Dashboard bzw. Hilfe-Suche). Nicht geprüft:
  Firefox und Safari.
- **(b) HSTS auch für Unter-Adressen.** Gesendet wird ein Jahr, je Host, ohne
  `includeSubDomains`. Für `pukalani.app` ginge der Zusatz erst, wenn JEDE
  Unter-Adresse der Zone sicher per HTTPS antwortet (auch die, die nicht diese
  App bedient). Kundendomains bleiben ohne. Lässt sich nicht zurücknehmen
  (Browser merken es sich ein Jahr) — nur mit Davids Entscheidung.
- **(c) Umlauf der pm2-Logs: erledigt, ein Rest am Server-Termin.**
  Nachgesehen am 2026-11-19 (COMPLETE „N17"): der Umlauf lief in der Nacht um
  03:12, der tägliche Wächter blieb grün. Rest für den Server-Termin ab
  2026-11-30 (zusammen mit d und e): die umgelaufenen Kopien der Dateien
  FRÜHERER Prozess-Nummern liegen weiter im Ordner `~/.pm2/logs/` (die größte
  rund 57 MB, `platformpukalaniapp-error-3.log.1`) — niemand schreibt mehr in
  sie, sie können von Hand weg. In der Nacht auf den 2026-11-20 muss zum
  ersten Mal je Log eine Datei `.2.gz` dazukommen; das zeigt derselbe Blick
  am Server-Termin.
- **(d) Erinnerungs-Lauf.** Die Route ist aus dem Code. Auf dem Server liegen
  noch die Einstellung `NUXT_EVENTS_SWEEP_KEY` und die Datei
  `~/events-sweep.log` — sie gehen am Server-Termin ab 2026-11-30 mit weg
  (Davids Entscheidung vom 2026-11-17, zusammen mit den Sicherungen aus e). Auswahl, Text und
  Schlüssel-Sorte `events-sweep` sind seit 2026-11-17 aus dem Code (COMPLETE
  „N08"); in der Tabelle `instance_secrets` des Projekts kann noch eine Zeile
  dieser Sorte liegen — niemand liest sie mehr, sie kann am selben Termin mit
  weg.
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
- **(e) Kleinigkeiten.** Sicherungen nach zwei Wochen löschen (ab 2026-11-30):
  auf dem App-Server `/home/ploi/logs/nginx/*.vorher-p23*` und
  `/home/ploi/portfolio.pukalani.app/.env.vorher-p23*`, auf dem Appwrite-Server
  `~/bin/pukalani-cert-gate.sh.vorher-p23` und `~/ops/crontab.vorher-p23`; im
  Ploi-Panel das Skript „P23: nginx-Zugriffs-Log 14 Tage". Auf `pukalani.app`
  liefert Cloudflare unveränderte Dateien noch mit den Kopfzeilen des alten
  Webservers aus (löst sich mit dem nächsten Build der Landing). Der
  Vergleich der Webserver-Einstellung läuft nur auf dem App-Server (der
  Appwrite-Server hat seinen Webserver im Container).
  **Im Repo erledigt am 2026-11-30 (COMPLETE „SE1 e"):** `ops/nginx-check.mjs`
  kennt zwei neue Regeln, `eigene-favicon` (leerer Block für `/favicon.ico`)
  und `feste-verbindung` (`proxy_set_header Connection` mit festem Wert); die
  Vorlagen sagen, dass beides aus Plois Schablone zu löschen ist. Betroffen
  sind heute `admin.pukalani.app` (beides) und `pukalani.app` (feste
  Verbindung). **Am Server offen: das Einspiel-Rezept unten.**
  **Umleitungs-Blöcke und das allgemeine Zugriffs-Log: Davids Entscheidung.**
  Die Pflicht `access_log off` gilt im Repo nur für Blöcke, die an die App
  weiterreichen (`.claude/rules/ops-server.md`, Regel `zugriffs-log`). Die
  reinen Umleitungs-Blöcke (Port 80 von `help`, `portfolio`/`pukalani.studio`
  und `branding.supply`, `www.branding.supply` auf den Apex, die
  `www.pukalani.app`-Umleitung in `before/` und der Port-80-Block der
  Kundendomain-Vorlage) schreiben deshalb weiter ins allgemeine Log (14
  Tage, Adresse und ganze Anfragezeile). Bewusst nicht geändert. **Frage an
  David:** sollen auch sie `access_log off;` tragen? Bei Ja: Vorlage
  `pool-kundendomain.conf.template`, Regel in `ops/nginx-check.mjs` und dieselben
  Ploi-Handgriffe wie unten.
  **Nebenbefund:** auch nach dem Rezept antwortet `admin.pukalani.app` auf
  `/favicon.ico` mit 404, dann aber aus der App: die App `control` liefert
  kein Symbol aus (nur `marketing`/`help` haben eine `favicon.ico`). Ob die
  Betreiber-Seite eines bekommt, ist eine Frage an die App, nicht an den
  Webserver.

  **Einspiel-Rezept (Leitstand, nur mit Davids Ja; über Ploi, kein SSH).**
  Server `app-prod`, Ploi-Server-Id **118713**. Zwei Sites, je ein Speichern
  der nginx-Datei im Ploi-Panel (Site → „Manage" → „NGINX configuration")
  oder über das Ploi-Werkzeug `update-nginx-config`. Ploi prüft beim
  Speichern mit `nginx -t` und lädt nginx neu (reload, nie restart; von Hand:
  Ploi-Server → Services → nginx → Reload bzw. `reload-server-service`).
  1. **Sicherung:** je Site zuerst die heutige Datei lesen
     (`get-nginx-config`) und ungekürzt ablegen, außerhalb des Repos (die
     Dateien nennen Pfade auf dem Server). Das ist der Rückweg.
  2. **`admin.pukalani.app`, Ploi-Site-Id 392163.** Drei Änderungen,
     sonst nichts:
     ```nginx
     # vorher
         location = /favicon.ico { access_log off; log_not_found off; }
     # nachher: die Zeile ist weg
     ```
     und in `location /`:
     ```nginx
     # vorher
             proxy_set_header Connection 'upgrade';
             …
             proxy_cache_bypass $http_upgrade;
     # nachher
             proxy_set_header Connection $http_connection;
             …
             (die Zeile proxy_cache_bypass ist weg — ohne `proxy_cache` tut sie nichts)
     ```
  3. **`pukalani.app`, Ploi-Site-Id 392338.** In `location /` (alles in
     EINER Zeile) nur:
     ```nginx
     # vorher
     … proxy_set_header Connection 'upgrade'; … proxy_cache_bypass $http_upgrade; proxy_read_timeout 60s;
     # nachher
     … proxy_set_header Connection $http_connection; … proxy_read_timeout 60s;
     ```
     Der Block `location = /favicon.ico` dort reicht an die App weiter und
     BLEIBT.
  4. **Nachsehen:** `curl -sI https://admin.pukalani.app/favicon.ico` → 404
     jetzt mit `content-type: application/json` (aus der App, vorher die
     HTML-Seite von nginx); `curl -s https://admin.pukalani.app/api/health`
     und `https://pukalani.app/api/health` → `ok: true`; die Datei noch einmal
     lesen. Nach dem Merge und dem Ausliefern dieses Repo-Stands:
     `gh workflow run production-watch.yml --ref main`, Schritt
     „Server-Einstellungen" ohne Befund.
  5. **Reihenfolge:** VOR dem Merge einspielen geht ohne Alarm (der heute
     ausgelieferte Prüfer kennt die beiden Regeln noch nicht). Nach dem Merge
     meldet der tägliche Lauf (04:17 UTC) beide Sites als `zuviel`, solange
     die Dateien alt sind.
  6. **Rückweg:** die gesicherte Datei aus Schritt 1 unverändert über
     `update-nginx-config` bzw. das Panel zurückschreiben; Ploi lädt neu.
     Danach meldet der Prüfer wieder `zuviel` — das ist der alte Stand, kein
     Schaden.
  Geprüft am 2026-11-30, nur lokal: der Prüfer aus diesem Stand meldet für
  die heutigen Blöcke `admin.pukalani.app` `eigene-favicon` +
  `feste-verbindung` und `pukalani.app` `feste-verbindung`, für die Fassung
  „nachher" beide `passt`.
- **(f) Eigene Domain einer Einzel-Site.** Offen, wer mag: auf pukalani.studio
  einmal „Passwort vergessen" mit der eigenen Adresse auslösen — der Link muss
  mit `https://pukalani.studio` beginnen. Die Stripe-Rückwege sind nur mit
  gestellten Stripe-Antworten geprüft.
