# AR1 — Einzelheiten

> Einzelheiten zum offenen Punkt **AR1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**AR1 — Aufräumen: Reste (aus dem Gesamtaudit, Paket P26).**
Erledigt am 2026-11-17 (COMPLETE „N06"): die zwei Lücken am Ticket-Kauf, die
drei übrigen Umzugs-Anleitungen liegen im Archiv, die READMEs von
`apps/photos` und `apps/control` beschreiben ihre App, `CLAUDE.md` nennt die
SDK-Versionen aus dem Katalog.
Erledigt am 2026-11-21 (COMPLETE „N22"): der DNS-Eintrag
`changelog.pukalani.app` ist bei Cloudflare gelöscht.

Erledigt am 2026-11-28 (COMPLETE „AR1 (d) — Kleinigkeiten"): die Grenze der
Prüfung „schon bezahlt" steht am Code, der lokale Playwright-Browser ist
in `.claude/rules/tests.md` beschrieben.

- **(d) Kleinigkeiten — was bleibt, und warum nicht in einer Session.**
  - Auf dem Datenbank-Server liegen fünf Upgrade-Protokolle im Heimatordner
    (bewusst behalten) und vier Sicherheitskopien aus dem Backup-Paket
    (`*.vorher-p11*`, gehören zu BU1 d). **Stand 2026-12-12:** auf dem
    Appwrite-Server liegt keine `*.vorher*`-Datei mehr (nachgesehen). Auf dem
    App-Server hat David das Löschen erlaubt: sieben Kopien
    (`authorized_keys.vorher-*`, `app-release.sh.vorher-*`,
    `app-watch-gate.sh.vorher-*`, `admin.pukalani.app.env.vorher-vt1b`) sind
    weg, danach nachgemessen. Der Docker-Server ist sauber. Auf dem
    Maui-Server liegen vier Reste (`dump.pm2.vorher-20261120`,
    `staging.davidschubert.com.env.vorher-pa1f`, `.git/config.vorher-…`,
    `.rechte-vorher-20261120.txt`); sie gehören nicht zu AR1 und bleiben.
  - Ein UptimeRobot-Monitor heißt vielleicht noch „studio…" (nur der Name,
    nicht nachgesehen). **Grund:** UptimeRobot hat nur Davids Anmeldung
    (`docs/runbooks/PRODUKTIONS-ALARM.md`, Klickliste); ein Blick dort
    genügt, Umbenennen ändert nichts am Alarm.
    **Erledigt am 2026-12-12:** nachgesehen (13 Monitore); keiner heißt mehr
    „studio…" als Altname, `pukalani.studio` ist die echte Studio-Domain.
    Teil (d) ist damit ganz erledigt.
- **(e) Abhängigkeiten: was nach den Update-Runden offen bleibt** (zuletzt
  gemessen am 2026-12-02; davor 2026-11-30 gegen 15:30 UTC mit `pnpm audit`, dem Lockfile,
  `npm view` und Docker Hub; die Runden stehen in der
  [Erledigt-Liste](../../OPEN-ITEMS-COMPLETE.md), „N19" und „N23"). Keine
  der vier Stellen mit Hinweis ist eine direkte Abhängigkeit, und keine lässt
  sich ohne erzwungenen Sprung auf eine fremde Hauptversion schließen:
  - `minimatch` (mittel; Issue 374 geschlossen, der Punkt lebt hier): 10.2.6
    hängt an EINEM Weg — `nitropack` → `archiver` 8.0.0 → `readdir-glob`
    3.0.0. `readdir-glob` 4.0.0 (mit `minimatch` 11) ist eine neue
    Hauptversion, `archiver` 8.0.0 (2026-05-08, weiter die neueste) erlaubt
    nur `readdir-glob` 3, und `nitropack` 2.14.0 (2026-11-23, die neueste)
    verlangt weiter `archiver` ^8. **Wartet auf:** eine neue Ausgabe von
    `archiver` oder `nitropack`; dann genügt ein Neuauflösen des Lockfiles.
  - `zod` 3 (hoch): kommt nur über `@nuxt/content`; unser eigenes `zod` ist
    aktuell. Behoben ist es erst ab zod 4.6.6, und `@nuxt/content` 3.17.0
    (2026-11-17, die neueste) verlangt zod ^3.25.76. **Wartet auf:** eine
    Ausgabe von `@nuxt/content` mit zod 4; ein Override auf eine andere
    Hauptversion wäre ein Umbau, kein Update.
  - `glob` 13 (mittel, neu seit dem 2026-11-28 im Audit,
    GHSA-3g3m-2fjr-6pw4, behoben erst ab 14.0.2): 13.0.7 hängt nur an
    `js-beautify` 2.0.3 (verlangt `glob` ^13.0.6), und das kommt nur über
    `@vue/test-utils` 2.6.0 in den Tests von `packages/brand` — also nur
    Testwerkzeug, nichts davon im Build. `js-beautify` 2.0.3 (2026-06-30) ist
    die neueste Ausgabe. **Wartet auf:** eine Ausgabe von `js-beautify` mit
    `glob` 14.
  - **Schriften-Reiter der DevTools ist aus** (seit PR 724, 2026-12-11;
    der `esbuild`-Hinweis ist damit erledigt, COMPLETE „N25"). `@nuxt/fonts`
    1.x lädt bei eingeschalteten Nuxt-DevTools `devframe`, das h3 ^2
    verlangt; unser `overrides.h3` (^1.15.11) bleibt. Deshalb steht in
    `packages/core/nuxt.config.ts` `fonts: { devtools: false }` — nur der
    Reiter des Moduls fehlt, Schriften und übrige DevTools laufen.
    **Wartet auf:** ein `@nuxt/fonts`/`devframe`, das mit h3 1 auskommt,
    oder den Wechsel auf die h3-2-Linie mit Nuxt selbst (nuxt/fonts#994).
    Dann den Schalter entfernen. Gegenprobe: `pnpm --filter comments dev`
    und `marketing` starten, `/` lädt ohne `export named 'H3'` im Log.
  - **Neu geprüft am 2026-12-12** (`npm view`, `pnpm audit`, nur lesend):
    nichts hat sich gelöst. `archiver` 8.0.0, `nitropack` 2.14.0,
    `@nuxt/content` 3.17.0 (zod ^3.25.76), `js-beautify` 2.0.3 (glob ^13.0.6),
    `@nuxt/ui` 4.13.1 und `@nuxt/fonts` 1.2.2 sind weiter die neuesten.
  - **Neu geprüft am 2026-12-02** (`npm view`, `pnpm why`, `pnpm audit`,
    alles nur lesend): KEIN Hinweis hat sich gelöst, nichts davon ist ohne
    fremde Hauptversion lösbar. `archiver` 8.0.0, `nitropack` 2.14.0,
    `@nuxt/content` 3.17.0 (zod ^3.25.76), `js-beautify` 2.0.3 (glob ^13.0.6),
    `@nuxt/ui` 4.13.1, `@nuxt/fonts` 1.2.2 (`devframe` ^1.4.0 → h3 ^2.0.8),
    `fontless` 1.4.0 und Nuxt 4.7.1 sind unverändert die neuesten Ausgaben;
    Nuxt 4.7.1 hängt weiter an h3 ^1.15.11 und `nitropack` ^2.14.0. Die
    Nitro-3-Linie (h3 2) liegt als eigenes Paket `@nuxt/nitro-v3-server` bei
    — ein Wechsel darauf wäre ein Umbau mit Davids Ja, kein Bump. Issue 568
    bleibt offen (Meldung beim Hersteller: nuxt/fonts#994). Der Befund hat
    sich nur in den Behoben-Ständen verschoben: `glob` ab 14.0.6 (vorher
    14.0.2), `minimatch` ab 11.0.8, `esbuild` ab 0.28.1 — alle weiter nur
    über die genannten Wege.
  - **Gehoben am 2026-12-02 (nur Lockfile, keine neue Abhängigkeit):** der
    Audit zeigte darüber hinaus neue Treffer, die per Bereich lösbar waren:
    `cross-spawn` 7.0.6 → 7.1.2 (kritisch, nur Windows-Batch-Dateien, kommt
    über `eslint`), `node-forge` 1.4.3 → 1.4.4, `ws` 8.22.2 → 8.23.1. Weg:
    kurzer Override, `pnpm install`, Override zurück — im Lockfile bleibt die
    neue Version, die Datei `pnpm-workspace.yaml` ist unverändert.
    **Bewusst nicht gehoben:** `ws` 8.21.3 (`engine.io-client` ~8.21, nur der
    Dev-Verbund von `@nuxt/content`), `terser` 5.51.4 und `pnpm update` mit
    Namen (zieht ProseMirror/Tiptap mit — Editor-Risiko, 1 800 Zeilen
    Lockfile), und `tar` (nur ab 8, `@mapbox/node-pre-gyp` verlangt ^7).
  - MariaDB 10.11.20 im CI-Verbund (Issue 373 geschlossen, der Punkt lebt
    hier): das Image gibt es seit dem 2026-11-28 08:36 UTC, der bewegliche
    Tag `mariadb:10.11` zeigt darauf (gleiche Prüfsumme), und der E2E-Lauf auf
    `main` vom 2026-11-30 14:57 UTC schreibt `10.11.20-MariaDB` ins Protokoll
    und ist grün. Damit ist der Patchstand erreicht, ohne eine Datei zu
    ändern. Das Zurückspielen eines Test-Backups ist mit dem neuen Image
    bestanden (`ops/appwrite-backup-attrappe.sh` am 2026-11-30, zieht
    `mariadb:10.11` frisch: 102 von 102). **Offen bleibt nur:** eine
    Schreib- und Leseprüfung mit Kommentar-Votes gegen eine Instanz mit
    10.11.20 — der E2E-Lauf schreibt und liest Kommentare, aber keine Votes.
  - **Redis und MariaDB außerhalb der CI (braucht Davids Ja).** Der
    CI-Verbund fährt seit dem 2026-11-20 Redis 7.4.12; die
    Entwicklungs-Instanz und Production stehen laut Compose-Vorlage bei
    7.4.7-alpine und `mariadb:10.11` (auf Production nicht nachgesehen). Ob
    und wann sie nachziehen, ist eine eigene Entscheidung mit Wartungsfenster
    — am einfachsten zusammen mit dem nächsten Appwrite-Upgrade.
