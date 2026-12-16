# Eigene Repos für neue Projekte — erstes Projekt: Gesundheit & Fitness

> **Plan-Status (2026-12-12):** nicht gebaut — Richtung entschieden (§ 2), Fragen vor dem Bau offen (§ 6) ([OPEN-ITEMS](../OPEN-ITEMS.md) „ER1“).

**Sorte:** Plan (noch nicht gebaut). **Stand: 2026-12-12 · Status: Strategie.**
Nichts hiervon ist umgesetzt: keine Code-Änderung, kein Repo, kein
Appwrite-Projekt, nichts an Production.

---

## 1. Ziel in einfachen Worten

David will neue Projekte bauen, die **nicht** in dieses Repo gehören, aber auf
dem Fundament von Pukalani stehen: Anmeldung, Registrierung, Konto,
Dashboard-Rahmen, Themes, i18n. Das erste Projekt ist ein Gesundheits- und
Fitness-Projekt: eigene Messwerte speichern, ein Dashboard über den Fortschritt,
Training, Ernährung und Supplemente an einer Stelle, dazu Biohacking
(Davids Worte, 2026-12-10, sinngemäß). Ein zweites Projekt dieser Art ist
schon geplant.

Drei Dinge sollen dabei gelten:

- **Eigenes Repo.** `pukalani-app` soll nicht mit jedem Projekt wachsen.
- **Eigenes Appwrite-Projekt.** Die Daten liegen getrennt von der Plattform.
- **Anmelden mit dem Pukalani-Konto.** Kein zweites Konto, kein zweites
  Passwort: die Anmeldung läuft über `account.pukalani.app`.

---

## 2. Entscheidungen (David, 2026-12-12)

Gestellt als Fragen mit Empfehlung. Die Empfehlung war zuerst „eigene Konten,
Pukalani-Anmeldung später"; Davids Antworten haben sie gedreht.

| # | Frage | Antwort |
| --- | --- | --- |
| 1 | Kommt in den nächsten 6 bis 12 Monaten ein zweites eigenes Projekt mit Login? | **Ja, schon konkret geplant.** |
| 2 | Wer soll das Gesundheitsprojekt nutzen? | **Auch andere / Kunden**, nicht nur David. |
| 3 | Woran zuerst arbeiten? | **Erst an der Plattform**, dann das Projekt darauf aufsetzen. |

**Daraus folgt:** Die Anmeldung läuft über das Pukalani-Konto, also kein
eigener Konten-Stamm je Projekt. Gebaut wird sie einmal, als Teil der
Plattform, und alle Projekte nutzen sie. Das Projekt in einem eigenen Repo
ist Davids Wunsch vom 2026-12-10. Neben der Trennung im Code und im
Deployment (Silo-Regel) ist das eine **dritte** Trennung: die im Repo.
Kurzeintrag: [DECISION-LOG](../DECISION-LOG.md), 2026-12-12.

---

## 3. Was es schon gibt, am Bestand belegt

- **Ein Konto je Appwrite-Projekt.** Ein Appwrite-Konto gilt nur in seinem
  Projekt, eine Sitzung ebenso (bewiesen im Spike S0,
  [MULTI-SITE-PLATFORM-STRATEGIE.md](../referenz/MULTI-SITE-PLATFORM-STRATEGIE.md)).
  Ein eigenes Projekt `health` kennt die Konten von `account` also nicht von
  selbst.
- **Der Weg dafür ist entschieden: das Pukalani-Konto (PK1).** Weg (a) aus
  [PUKALANI-KONTO.md](PUKALANI-KONTO.md): Angemeldet wird nur auf
  `account.pukalani.app`, jede Seite bekommt eine eigene Eintrittskarte.
  „Verbundene Dienste" behalten ihr eigenes Projekt und ihre eigenen Daten
  und hängen sich an dasselbe Konto (Etappe E4: erst branding.supply, dann
  pukalani.studio). Das Gesundheitsprojekt ist genau so ein verbundener
  Dienst, nur mit seinem Code **außerhalb** dieses Repos. E1 ist gebaut,
  E2 (zentrale Anmeldung) ist freigegeben und noch nicht gebaut
  ([PUKALANI-KONTO-E2.md](PUKALANI-KONTO-E2.md)).
- **core ist heute kein Paket.** `packages/core/package.json` steht auf
  `private: true`, und alle Abhängigkeiten zeigen auf `catalog:`. Das gilt
  nur innerhalb dieses pnpm-Workspace. Ein fremdes Repo kann core so nicht
  installieren, auch nicht über `extends: ['github:…']`, weil sich
  `catalog:` dort nicht auflöst.
- **Die Werkzeuge liegen neben core, nicht darin.** Der Migrations-Runner
  (`pnpm migrate`), die ESLint-Regeln (`pukalani/no-silent-catch` usw.) und
  die Wächter (`check:manifests`, `check:i18n-keys`, …) leben in `scripts/`
  und in der Lint-Konfiguration des Monorepos. Ein fremdes Repo hätte die
  Regeln sonst nur auf dem Papier.
- **Eine Vorlage für eine dünne App gibt es:** `apps/_template`.

---

## 4. Was neu zu bauen ist: drei Bausteine

### R1 — core als Paket

`@pukalani/core` und `@pukalani/system` (die beiden `base`-Layer) werden
versioniert veröffentlicht, damit ein fremdes Repo sie installieren kann.

- Veröffentlichen mit `pnpm publish`: das ersetzt `catalog:` und
  `workspace:` beim Packen durch echte Versionen.
- Die Versionsnummer folgt der bestehenden Commit-Regel:
  `BREAKING CHANGE(core):` heißt neue Hauptversion.
- Die Werkzeuge kommen als eigene Pakete mit: der Migrations-Runner als
  kleines Kommandozeilen-Werkzeug, die ESLint-Regeln und die wichtigsten
  Wächter als Konfigurations-Paket.
- Aus `apps/_template` wird eine Vorlage für ein neues Repo.
- **Beweis:** ein Probe-Repo außerhalb des Monorepos installiert core als
  Paket, startet, meldet an (lokal), und `lint`/`typecheck` laufen mit
  denselben Regeln wie hier. core ist bisher nur aus dem Workspace heraus
  getestet; erst dieser Beweis zeigt, was beim Paketieren fehlt.

R1 hängt nicht an PK1 und kann zuerst kommen.

### R2 — verbundener Dienst außerhalb dieses Repos

PK1 E4 baut die Verbindung für branding.supply, dessen Code hier im Repo
liegt. Ein Dienst in einem fremden Repo braucht zusätzlich:

- Die Dienst-Seite der Anmeldung (Einmal-Code annehmen, eigene Sitzung
  anlegen, Konto verknüpfen) kommt **aus dem core-Paket**, nicht aus
  Code, den jedes Repo nachbaut.
- Der Vertrag zwischen `account.pukalani.app` und einem Dienst ist
  **versioniert und dokumentiert**, weil er sich nicht mehr in einem einzigen
  Pull Request mit beiden Seiten ändern lässt.
- Export und Löschung erreichen den Dienst über eine Dienst-Naht (wie in PK1
  E4 für branding.supply), damit „Konto löschen" auf `account.pukalani.app`
  auch die Daten im fremden Projekt erfasst.
- Ein Dienst wird registriert (welche Adresse darf zurückkehren, welches
  Geheimnis gilt). Unter „Verbunden mit" erscheint er wie branding.supply.

R2 setzt PK1 E2 (zentrale Anmeldung) voraus und verallgemeinert E4.

### R3 — das Gesundheitsprojekt selbst

Ein eigenes Repo mit eigenem Produkt-Layer und einer dünnen App. Es läuft
nach dem Arbeitsablauf je Vorhaben ([WORKFLOW.md](../referenz/WORKFLOW.md))
und bekommt seinen eigenen Plan, wenn die Strategie dran ist. Was heute schon
feststeht:

- **Bereiche (erste Skizze):** Körper und Messwerte (Gewicht, Körperfett,
  Blutdruck, Ruhepuls, HRV), Schlaf und Erholung, Training, Ernährung,
  Supplemente (Stack mit Dosis und Zeitpunkt), Laborwerte, und
  „Experimente" für Biohacking (eine Maßnahme, ein Zeitraum, die gemessene
  Wirkung).
- **Importe:** Welche Quellen eine offene Schnittstelle haben, klärt die
  Strategie (Apple Health z. B. nur über eine Export-Datei oder eine App auf
  dem iPhone). Ein Import, der an fremden Servern hängt, läuft über die
  Lauf-Sperre (`.claude/rules/lange-laeufe.md`).
- **Gesundheitsdaten sind besonders geschützt** (DSGVO Art. 9). Weil andere
  Menschen das Projekt nutzen sollen, gehört von Anfang an dazu: eine
  ausdrückliche Einwilligung beim Registrieren, eine eigene
  Datenschutzerklärung, voraussichtlich eine Datenschutz-Folgenabschätzung,
  und eine KI-Auswertung nur über einen Anbieter, der solche Daten
  verarbeiten darf (Anbieter-Bindung: `.claude/rules/ki.md`). Der Betreiber
  sitzt in den USA, die Märkte sind weltweit: auch dort gibt es eigene
  Gesundheitsdaten-Gesetze. Diese Fragen gehören in den einen Anwaltstermin
  (OPEN-ITEMS, Abschnitt 1).
- **Silo-Regel:** Eine eigene Site braucht einen kundenförmigen Grund.
  Hier sind es zwei: das eigene Repo und die besonders geschützten Daten.

---

## 5. Reihenfolge

| Schritt | Was | Hängt an |
| --- | --- | --- |
| 1 | R1: core und system als Pakete, Werkzeug-Pakete, Probe-Repo als Beweis | nichts |
| 2 | PK1 E2: zentrale Anmeldung (eigener Plan) | PK1 E1 auf `write` (erledigt) |
| 3 | R2: verbundener Dienst außerhalb des Repos | E2, und die Arbeit aus E4 für branding.supply |
| 4 | R3: Strategie und Konzeption des Gesundheitsprojekts | kann neben 1 bis 3 laufen |
| 5 | R3: Bau im eigenen Repo | 1; die Anmeldung über das Pukalani-Konto erst nach 3 |
| 6 | Das zweite Projekt auf demselben Weg | 1 und 3 |

Schritt 1 und Schritt 4 können parallel beginnen.

---

## 6. Fragen vor dem Bau

Diese Fragen werden gestellt, wenn der jeweilige Schritt dran ist, je mit
Antwortmöglichkeiten und Empfehlung. Hier stehen sie nur, damit sie nicht
verloren gehen.

- **Wo liegen die Pakete?** GitHub Packages oder npm, öffentlich oder
  privat. (Das Repo selbst ist öffentlich.)
- **Wie meldet sich ein fremder Dienst an?** Derselbe Einmal-Code-Weg wie
  in PK1, oder ein Standard wie OpenID Connect, den Appwrite als Anbieter
  schon kennt. Ein Standard wäre für fremde Repos leichter anzubinden, ist
  aber eine zweite Art der Anmeldung neben PK1.
- **Was gilt, bis R2 steht?** Das Gesundheitsprojekt nur lokal und ohne
  echte Nutzer, oder vorläufig mit eigenen Konten, die später verknüpft
  werden.
- **Dieselbe Appwrite-Instanz oder eine eigene?** Ein eigenes Projekt
  trennt Konten und Daten. Datenbank-Server und Backups wären aber dieselben
  wie für die Plattform.
- **Name und Adresse** des Gesundheitsprojekts, und **welches** das zweite
  Projekt ist.
- **Aufbau des neuen Repos:** eine einzelne App, oder ein kleines Monorepo
  mit Layer und App wie hier.

---

## 7. Was dagegen spricht, und wie wir damit umgehen

- **core-Änderungen brauchen jetzt Versionen.** Eine brechende Änderung
  trifft fremde Repos erst, wenn sie die neue Version heben. Das ist gewollt,
  kostet aber Pflege: Release-Notizen für core und ein Repo, das hinterher
  hängt. Gegenmittel: das Probe-Repo aus R1 läuft in der CI dieses Repos
  gegen den aktuellen Stand.
- **Regeln können auseinanderlaufen.** Was hier in `CLAUDE.md` und
  `.claude/rules/` steht, gilt im fremden Repo nicht von selbst. Gegenmittel:
  die Wächter als Pakete (R1), und das neue Repo verweist in seiner
  `CLAUDE.md` auf die Regeln, die für core gelten.
- **`account.pukalani.app` wird zum gemeinsamen Ausfallpunkt.** Ist die
  zentrale Anmeldung gestört, kommt niemand in die verbundenen Dienste. Das
  gilt mit PK1 für alle Seiten und ist dort entschieden. Die
  Betreiber-Konsole behält deshalb eigene Konten (PK1 § 10, Nr. 10).
