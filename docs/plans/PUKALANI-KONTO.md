# Pukalani-Konto — ein Konto für alle Seiten

> **Plan-Status (2026-11-21):** nicht gebaut ([OPEN-ITEMS](../OPEN-ITEMS.md) „PK1“).

**Sorte:** Plan (noch nicht gebaut). **Stand: 2026-11-12 · Status: Konzept
geschrieben, Davids Entscheidungen gefallen (§ 10) — der Bau beginnt erst nach
dem Gesamtaudit.** Nichts hiervon ist umgesetzt — keine Code-Änderung, keine
Migration, nichts an Production.

Dieses Dokument setzt den [Account-Horizont](ACCOUNT-HORIZONT.md) fort. Der hat
den Pool zu EINEM Konten-Stamm gemacht (Projekt `account`, Host
`account.pukalani.app`, ein @handle je Konto). Hier geht es um die zwei Dinge,
die danach noch fehlen: die **Sitzung je Seite** und die **Seiten außerhalb des
Pools**.

---

## 1. Kurzfassung

- **Das Ziel** (Davids Worte, 2026-11-12): ein Pukalani-Konto mit den
  Anmeldedaten, vergleichbar mit einer Apple-ID. Dieselbe Anmeldung auf allen
  Seiten. Wer sich auf einer Seite registriert, ist dieser einen Seite
  beigetreten und hat nur dort Zugriff. Auf einer zweiten Seite tritt man mit
  demselben Konto bei. Das Konto zeigt, womit es verbunden ist. Jede Seite
  speichert ihre eigenen Daten zum Nutzer.
- **Der Stand:** Im Pool ist der fachliche Teil gebaut — ein Konto, Beitritt
  als Ereignis, Daten je Community getrennt. Zwei Dinge passen noch nicht zum
  Ziel: (1) Eine Anmeldung gilt technisch immer für das **ganze Konto**, egal
  auf welcher Seite sie liegt. (2) branding.supply, pukalani.studio und die
  Betreiber-Konsole haben je einen **eigenen Konten-Stamm**.
- **Die Empfehlung:** Weg (a) — eine zentrale Anmeldestelle
  `account.pukalani.app`, jede Seite bekommt eine eigene Sitzung, die nur dort
  gilt. Kontoweite Dinge (Passwort, Zahlung, Export, Löschung) gibt es nur an
  der zentralen Stelle. branding.supply behält sein eigenes Projekt und seine
  eigenen Daten, hängt sich aber an dasselbe Konto. Gebaut in fünf Etappen,
  davor steht ein kleiner Beweis (E0).
- **Entschieden (David, 2026-11-12):** Weg (a). Davids Bild dafür: Man meldet
  sich an einer zentralen Stelle an, und jede Seite bekommt nur eine
  **Eintrittskarte**, die bei ihr allein gilt. Anmeldung immer zentral, Beitritt
  mit sichtbarem Ja, Heikles nur zentral, Vorlieben je Seite, unter Kundendomains
  mitmachen ja und verwalten nein, branding-Konten übernehmen, pukalani.studio
  hängt sich ebenfalls an, die Betreiber-Konsole behält eigene Konten. Start
  nach dem Gesamtaudit. Alle Antworten: § 10.

---

## 2. Der Ist-Stand, am Code belegt

### 2.1 Vier Projekte, vier Konten-Stämme

Appwrite kennt Nutzer nur **je Projekt** — dieselbe E-Mail in zwei Projekten
sind zwei Konten, die nichts voneinander wissen
([ACCOUNT-HORIZONT.md](ACCOUNT-HORIZONT.md), „Appwrite-Faktenlage").

| Projekt | Wer meldet sich dort an | App | Beleg |
| --- | --- | --- | --- |
| `account` | alle Mitglieder aller Pool-Communities (`*.pukalani.app`, Kundendomains) und der Kundenbereich `account.pukalani.app` | `apps/platform` | `.claude/rules/appwrite.md` („Das geteilte Projekt … heißt seit AH-1 `account`") |
| `branding` | Nutzer von branding.supply | `apps/branding` | `apps/branding/.env.example:12`, `docs/archiv/BRANDING-SUPPLY-INFRA.md` (eigener Konten-Stamm, Davids Entscheidung 2026-08-31) |
| `portfolio` | pukalani.studio (Davids eigene Site) | `apps/portfolio` | `apps/portfolio/nuxt.config.ts:13`, ACCOUNT-HORIZONT („bleibt als Davids eigenes Silo unberührt") |
| `admin` | Betreiber | `apps/control` | `.claude/rules/hosts-ops.md` (AH-4c, Cookie `a_session_admin`) |

Alle vier Apps erben dieselben Anmelde-Formulare und dieselben Routen aus dem
Core-Layer (`packages/core/server/api/auth/**`). Sie **sehen** also gleich aus —
sprechen aber mit vier verschiedenen Nutzer-Datenbanken.

### 2.2 Wie Konto, Sitzung und Cookie entstehen

- **Konto + Sitzung in einem Schritt:** `signup.post.ts:97-98` legt das Konto an
  und erzeugt sofort eine Appwrite-Sitzung; `login.post.ts:12` erzeugt sie bei
  der Anmeldung. Dazu kommen Code-Login (`otp/verify.post.ts`) und Google
  (`oauth/callback.get.ts:68`).
- **Das Cookie trägt das Sitzungs-Geheimnis selbst:** `setSessionCookie`
  (`packages/core/server/lib/appwrite.ts:38-62`) schreibt `session.secret` in
  das Cookie `a_session_<Projekt>` — httpOnly, `sameSite: lax`, ohne
  `Domain`-Angabe, also **nur für diesen einen Host**.
- **Jede Anfrage:** `02.auth.ts:9-13` liest das Cookie, fragt Appwrite
  (`account.get()`) und setzt `event.context.user`.
- **Eine Appwrite-Sitzung gilt für das ganze Konto.** Appwrite kennt keine
  Sitzung, die auf einen Host oder eine Community begrenzt ist. Dasselbe gilt
  für das Kurzzeit-Token der Live-Verbindung (`realtime-token.get.ts:7-10`
  nennt das ausdrücklich: „nicht auf Realtime scopebar").

### 2.3 Wie eine Sitzung den Host wechselt

Weil das Cookie nur für einen Host gilt, gibt es den **Handoff**:

1. Der abgebende Host versiegelt das Sitzungs-Geheimnis in ein Token, das
   60 Sekunden gilt und an den Ziel-Host gebunden ist (`sealCommunityHandoff`
   und `sealControlHostHandoff` in
   `packages/onboarding/server/utils/communityHandoff.ts:84-166`;
   `HANDOFF_TTL_MS` in `packages/core/server/utils/embedHandoff.ts:43`).
2. Der Ziel-Host kommt aus der Mitgliedschafts-Liste, nie vom Aufrufer
   (`communityHandoff.ts:100-108`).
3. Der Ziel-Host öffnet das Siegel, prüft es gegen Appwrite und setzt sein
   eigenes Cookie (`site-session.get.ts:61-76`).

Drei Aufrufer: Kundenbereich (`onboarding/handoff.post.ts:36`),
Community-Wechsler im Dashboard (`community/switch.post.ts:40`, nur Team-Rollen)
und die Ausgänge zum Kontroll-Host (`community/control-handoff.post.ts:76`).

**Was dabei wandert, ist dieselbe Sitzung.** Nach dem Sprung liegt auf beiden
Hosts ein Cookie mit demselben Geheimnis. Folge: Abmelden auf einer Seite
(`logout.post.ts:10`, `deleteSession('current')`) beendet diese eine
Appwrite-Sitzung überall, wohin sie kopiert wurde.

### 2.4 Wie ein Beitritt entsteht

Regel A5 (`.claude/rules/tenant-isolation.md`, Vertrag
`packages/core/shared/communityJoin.ts`):

- **Mitglied ist, wer eine `community_members`-Zeile mit Zugang hat.** Die Zeile
  liegt im Control Plane. Das Lese-Label am Konto folgt ihr
  (`06.community-label.ts:76-79`).
- **Zwei Auslöser:** `registration` — Kontoanlage auf dem Host der Community
  (`signup.post.ts:134`) — und `contribution` — der erste eigene Schreibvorgang,
  abgefangen in der Datentür (`communityJoin.ts:28-36`).
- **Die Regel:** `decideJoin` (`packages/control/shared/communityTeam.ts:518-529`).
  Offene Community ⇒ Beitritt als `viewer`. Geschlossene ⇒ nur per Einladung.
  Entzogen ⇒ kommt nicht von selbst zurück.
- **Ein Seitenaufruf löst nichts aus** (`communityJoin.ts:38-42`).

Was es nicht gibt: einen Schritt, in dem der Mensch dem Beitritt zu einer
**zweiten** Community ausdrücklich zustimmt und sieht, was diese Community von
ihm erfährt. Der Beitritt geschieht dort still beim ersten Schreiben. Und einen
Knopf „diese Community verlassen" für das Mitglied selbst gibt es in den Routen
nicht — nur der Owner kann den Zugang entziehen
(`packages/control/server/api/control/community/members/remove.post.ts`).

### 2.5 Kundendomains

[EIGENE-DOMAIN.md](../referenz/EIGENE-DOMAIN.md): eine Community bekommt einen
kanonischen Host; alle anderen Hosts derselben Community leiten dorthin um
(`00.tenant.ts:113-116`). Die Zustandskette treibt allein der „Prüfen"-Klick
(`advanceCustomDomain` in `packages/control/server/utils/customDomainService.ts`).

Für dieses Konzept wichtig: Die Kundendomain ist ein Host wie jeder andere —
gleiche App, gleiches Projekt `account`, gleiche Anmelde-Routen. § 6 der
Referenz hält fest: „Die Sitzung hängt am Host", nach der Umstellung meldet man
sich neu an. Der Unterschied zu `*.pukalani.app`: Die Domain **gehört dem
Kunden**, nicht uns.

### 2.6 Kontoweite Funktionen

Passwort (`password.put.ts`), Zwei-Faktor (`mfa/*`), Sitzungs-Liste
(`sessions/*`), Datenexport (`export.get.ts`) und Kontolöschung
(`account.delete.ts`) sind Core-Routen und antworten **auf jedem Host**. Die
Konto-Hülle ist bewusst in jedes Community-Dashboard eingebunden (Davids
Entscheidung 2026-08-11, ACCOUNT-HORIZONT „Die Vision"). Unumkehrbares verlangt
eine frische Anmeldung (`requireRecentAuth`,
`packages/core/server/utils/recentAuth.ts:20`).

**Vorlieben** hängen heute am Konto oder am Gerät, nicht an der Seite: Die
Benachrichtigungs-Einstellung liegt in den Konto-Einstellungen
(`notification-prefs.put.ts`, `account.updatePrefs`) und gilt damit für alle
Communities zugleich; die Sprache merkt sich ein Cookie je Host
(`i18n_redirected`, `packages/core/nuxt.config.ts:125`).

Export und Löschung orchestriert der Core über Beiträger je Layer
(`UserDataContributor`, `packages/core/server/utils/userData.ts:22-37`;
vierzehn Layer haben einen angemeldet). Das reicht **so weit wie das Projekt**:
Wer sein Pool-Konto löscht, löscht nichts auf branding.supply — und umgekehrt.

### 2.7 „Verbunden mit" heute

`account.pukalani.app/communities` zeigt die eigenen Communities. Die Quelle ist
das Control Plane (`listMyCommunities`, `communityHandoff.ts:68-72`; Form
`MyCommunityView` in `packages/control/shared/myCommunities.ts:30`). Die Silos
kommen darin nicht vor.

### 2.8 Was Appwrite hergibt (Doku geprüft, 2026-11-12)

- **Nutzer strikt je Projekt.** Kein Teilen zwischen Projekten.
- **Eigene Anmeldewege sind vorgesehen:** Der Server stellt für eine Nutzer-Id
  ein kurzlebiges Token aus (`users.createToken`), das gegen eine **neue**
  Sitzung getauscht wird (`account.createSession`). Damit kann jede Seite ihre
  eigene Sitzung bekommen, statt eine zu kopieren.
- **Nutzer-Ids sind beim Anlegen frei wählbar** — ein verbundener Dienst kann
  sein lokales Konto unter derselben Id führen wie das Pukalani-Konto.
- **Übernahme mit Passwort-Hash** ist möglich und bei AH-1 schon einmal
  gefahren (`docs/archiv/ACCOUNT-CUTOVER.md`).
- **Kein eingebautes „Konto über mehrere Projekte".** Was hier „ein Konto für
  alle Seiten" heißt, bauen wir selbst — Appwrite liefert die Bausteine.

---

## 3. Abgleich mit dem Zielbild

| Zielbild | Pool heute | Silos heute |
| --- | --- | --- |
| Ein globales Konto mit den Anmeldedaten | **gebaut** (Projekt `account`, AH-1) | **fehlt** — je Silo eigener Stamm |
| Dieselbe Registrierung und Anmeldung überall | gleiche Formulare, aber je Host eigene Eingabe | sieht gleich aus, ist ein anderes Konto |
| Registrierung auf einer Seite = Beitritt nur dort | **gebaut** (A5, Auslöser `registration`) | entfällt — ein Silo hat keine Mitgliedschaft, das Konto ist die Zugehörigkeit |
| Zugriff nur dort | fachlich **gebaut** (Lese-Label je Community, Datentür) — **technisch widerspricht** die Sitzung: sie gilt fürs ganze Konto | Projekt ist die Grenze |
| Zweite Seite: Beitritt mit demselben Konto | geht, aber **still** (erster Schreibvorgang) und nach erneuter Passwort-Eingabe auf dem zweiten Host | **fehlt** |
| Das Konto hält fest, womit es verbunden ist | **gebaut** für Communities (`/communities`); selbst verlassen **fehlt** | **fehlt** |
| Jede Seite speichert eigene Daten, verknüpft mit dem Konto | **gebaut** (Stempel `communityId` + Nutzer-Id) | eigene Daten ja, Verknüpfung **fehlt** |
| Kontoweite Dinge an einer Stelle | **widerspricht** — Passwort, Export, Löschung antworten auf jedem Host | je Silo getrennt |

**Zwei echte Widersprüche:**

1. **Die Sitzung.** Das Ziel sagt „nur dort Zugriff". Heute ist jede Anmeldung
   eine Anmeldung des ganzen Kontos — auch auf einer Domain, die dem Kunden
   gehört.
2. **Die Konto-Hülle in jedem Dashboard.** Sie war 2026-08-11 Absicht. Mit
   „kontoweite Dinge nur zentral" wird ein Teil davon zurückgenommen — das
   brauchte Davids Entscheidung und hat sie bekommen (§ 10, Nr. 4).

---

## 4. Was der neue Bau leisten soll

Unabhängig vom Weg — daran wird jeder Vorschlag gemessen:

1. **Eine Seite, eine Sitzung.** Was im Browser einer Seite liegt, gilt nur auf
   dieser Seite und nur für diese Community oder diesen Dienst. Auf einem
   anderen Host ist es wertlos.
2. **Anmeldedaten werden nur an einer Stelle eingegeben** — auf einem Host, der
   uns gehört.
3. **Kontoweite Handlungen nur zentral:** Passwort, E-Mail, Zwei-Faktor,
   Geräte-Liste, Zahlung, Export, Löschung.
4. **Beitritt ist sichtbar und gewollt.** Beim ersten Beitritt zu einer Seite
   sieht der Mensch, was die Seite von ihm erfährt, und stimmt zu. Die
   Zustimmung wird mit Datum und Fassung festgehalten.
5. **Das Konto kennt alle Verbindungen** — Communities und Dienste — und der
   Mensch kann jede einzeln trennen.
6. **Export und Löschung erreichen alle verbundenen Seiten.** Vor dem Löschen
   steht klar da, was gelöscht wird und was bleibt (Davids Entscheidung).
7. **Abmelden wirkt wie erwartet:** auf einer Seite nur dort; „überall
   abmelden" an der zentralen Stelle.
8. **Die bestehenden Grenzen bleiben:** Datentür, A5, Lese-Labels, die
   Betreiber-Konsole als getrennte Welt.

Aus Davids Antworten vom 2026-11-12 kommen drei Anforderungen dazu:

9. **Das Konto zeigt je Verbindung, was dort gespeichert ist.** Nicht nur
   „verbunden mit X", sondern auch: welche Daten liegen in diesem Raum über
   mich oder von mir. Dienste wie branding.supply speichern ihre Daten bei
   sich und verknüpfen sie mit dem zentralen Konto.
10. **Vorlieben gehören zur Seite, nicht zum Konto.** Sprache und
    Benachrichtigungen stellt man je Community oder Dienst ein: hier alles auf
    Englisch und jede Benachrichtigung an, dort Deutsch und nur eine einzige.
11. **Unter einer Kundendomain: mitmachen ja, verwalten nein.** Die
    Eintrittskarte dort reicht zum Lesen, Schreiben und Moderieren. Verwaltet
    wird unter einer Adresse, die uns gehört.

### 4.1 Das Beispiel Anna

Anna ist Mitglied im Yoga-Studio von Frau Berg. Das Studio läuft unter
`yoga-berg.de` — die Adresse gehört Frau Berg, nicht uns. Anna betreibt
außerdem selbst eine bezahlte Community, „Annas Kochschule".

**Was Anna unter `yoga-berg.de` bekommt:** eine Eintrittskarte für das
Yoga-Studio. Sie gilt nur unter dieser Adresse und nur für diese eine
Community.

| Mit der Karte von `yoga-berg.de` | |
| --- | --- |
| Im Yoga-Studio lesen, schreiben, Nachrichten dort sehen | **ja** |
| Im Yoga-Studio moderieren (wenn Anna dort die Rolle hat) | **ja** |
| Das Yoga-Studio verwalten (Team, Einstellungen, Zahlung) | **nein** — nur unter der Pukalani-Adresse des Studios |
| Annas Kochschule sehen oder verwalten | **nein** — andere Community, andere Karte |
| Nachrichten und Inhalte aus anderen Communities | **nein** |
| Passwort, E-Mail, Zahlung, Export, Konto löschen | **nein** — nur auf `account.pukalani.app` |

**Was das für die Adresse selbst heißt:** Eine Karte ist an Adresse **und**
Community gebunden. Gehört die Adresse nicht mehr zur Community — abgeschaltet
nach Plan-Ende, vom Owner entfernt, oder sie zeigt nicht mehr zu uns —, sind
alle Karten dieser Adresse ungültig. Wer die Adresse später übernimmt, findet
nichts vor, was über eine einzelne Mitgliedschaft im Yoga-Studio hinausginge,
und auch das nur, solange die Karte läuft.

**Frau Berg selbst** verwaltet ihr Studio unter der Pukalani-Adresse
(`<name>.pukalani.app`), so wie ein Shop-Betreiber seinen Shop nicht unter der
Shop-Domain verwaltet, sondern beim Anbieter. Die Pukalani-Adresse bleibt
ohnehin dauerhaft bestehen ([EIGENE-DOMAIN.md](../referenz/EIGENE-DOMAIN.md) § 1).
Heute leitet sie vollständig auf die Kundendomain um (`00.tenant.ts:113-116`);
für das Dashboard wird daraus eine Ausnahme.

---

## 5. Drei Wege

### Weg (a) — Zentrale Anmeldestelle, je Seite eine eigene Sitzung

So lösen es Apple, Microsoft und Google: Die Anmeldung findet immer auf einem
Host des Anbieters statt, jede Anwendung bekommt danach ihre eigene Sitzung.

**Was der Nutzer erlebt**

- Auf Community X klickt er „Anmelden" und landet auf `account.pukalani.app` —
  mit Namen und Farbe von X („Anmelden bei X"). Er gibt E-Mail und Passwort ein
  (oder Code, oder Google). Neu? Dann entsteht das Konto, und er ist X
  beigetreten. Zurück auf X ist er angemeldet — **nur auf X**.
- Später auf Community Y: „Anmelden" → die zentrale Stelle erkennt ihn wieder,
  ohne neues Passwort, und fragt: „Mit deinem Pukalani-Konto Y beitreten? Y
  sieht: Name, Bild, @handle; die Betreiber von Y sehen deine E-Mail." Ein
  Klick, zurück auf Y.
- Auf branding.supply dasselbe: „Anmelden" → zentrale Stelle → zurück.
- Unter `account.pukalani.app` steht „Verbunden mit": X, Y, branding.supply —
  je mit „Öffnen" und „Trennen". Passwort, Zwei-Faktor, Geräte, Export und
  „Konto löschen" gibt es nur hier.
- „Abmelden" auf X beendet nur X.

**Was umzubauen ist**

- *Sitzung je Seite.* Das Cookie einer Seite trägt nicht mehr das
  Sitzungs-Geheimnis, sondern einen versiegelten Umschlag, den nur unser Server
  öffnen kann und der an Host und Community gebunden ist. Die Verschlüsselung
  dafür gibt es schon (Handoff-Siegel, `embedHandoff.ts`). Jede Seite bekommt
  eine **eigene** Appwrite-Sitzung (per `users.createToken`) statt einer Kopie.
  Der Umbau sitzt an wenigen Stellen: `sessionCookieName` wird in ganzen fünf
  Dateien gelesen (`lib/appwrite.ts`, `02.auth.ts`, `communityHandoff.ts`,
  `embed-handoff.post.ts`, `apps/control/server/middleware/docs-guard.ts`).
- *Zentrale Anmeldung.* Anmelden, Registrieren, Code, Google, Zwei-Faktor und
  „Passwort vergessen" laufen nur noch auf `account.pukalani.app`. Die Seiten
  leiten dorthin und bekommen einen Einmal-Code zurück (derselbe Mechanismus
  wie der heutige Handoff, in die andere Richtung). Nebenwirkung: Google
  braucht nur noch **eine** registrierte Rückkehr-Adresse — das löst den Punkt
  „OAuth auf Custom Domains" aus
  [MULTI-SITE-PLATFORM-STRATEGIE.md](../referenz/MULTI-SITE-PLATFORM-STRATEGIE.md)
  (L8, „zentraler Auth-Broker").
- *Kontoweite Routen nur zentral.* Auf Community-Hosts antworten Passwort,
  E-Mail, Zwei-Faktor, Sitzungs-Liste, Export und Löschung nicht mehr; die
  Oberfläche verlinkt zur zentralen Stelle.
- *Beitritt mit Zustimmung.* Ein dritter Auslöser neben `registration` und
  `contribution` — entschieden als Ersatz für `contribution` (§ 10, Nr. 3): der
  ausdrückliche Beitritt an der zentralen Stelle. `decideJoin` bleibt die Regel.
- *Verbundene Dienste.* branding.supply behält Projekt und Daten. Sein lokales
  Konto wird an die Pukalani-Konto-Id gebunden; das lokale Passwort entfällt.
  Für Export und Löschung bekommt der Dienst eine Dienst-Naht, wie sie zwischen
  `onboarding` und `control` schon besteht (Service-Secret + geprüfte Identität).
- *Einbettung.* Der Popup-Weg für eingebettete Kommentare
  (`embed-handoff.post.ts`, `embed-session.post.ts`) wird auf dieselbe zentrale
  Stelle umgehängt.

**Aufwand grob:** XL insgesamt, verteilt auf fünf Etappen (§ 8). Die ersten
beiden Etappen (Sitzung je Seite, zentrale Anmeldung) sind je L und bringen den
größten Teil des Nutzens allein für den Pool.

**Risiken**

- Die Anmeldung ist das Tor für alles. Ein Fehler dort sperrt alle aus — also
  kleine Etappen, je mit Beweis-Skript und Gegenprobe, und ein Rückweg je
  Etappe.
- Einmalige Abmeldung aller Nutzer beim Wechsel des Cookie-Formats.
- Die Live-Verbindung (Realtime) braucht im Browser ein Appwrite-Token, und
  das kann Appwrite nicht auf eine Seite begrenzen. Wie die Anforderung 1 dort
  erfüllt wird, klärt Etappe 0 (§ 9).
- Auf Kundendomains verlässt der Besucher für die Anmeldung kurz die Domain des
  Kunden. Das ist bei jedem großen Anbieter so, nimmt dem Kunden aber ein Stück
  „alles unter meiner Adresse".

**Bestehende Konten**

- *Pool:* nichts zu tun — sie liegen schon im Projekt `account`.
- *branding.supply:* Wer dort ein Konto hat, bekommt ein Pukalani-Konto mit
  demselben Passwort (Übernahme mit Hash, wie bei AH-1). Gibt es die E-Mail
  schon im Projekt `account`, werden beide **nur bei bestätigter E-Mail auf
  beiden Seiten** verbunden; dann gilt das Passwort des Pukalani-Kontos, und
  der Mensch erfährt das vorher per Mail. Ohne bestätigte E-Mail wird nie
  automatisch verbunden — der Mensch bestätigt erst.
- Wie viele Adressen doppelt vorkommen, ist nicht gezählt. Die Zählung gehört
  an den Anfang der Etappe für branding.supply.

**Datenschutz**

- Zustimmung beim ersten Beitritt je Seite, mit Datum und Fassung. Für die AGB
  gibt es das Muster schon (`recordTermsAcceptance`,
  `packages/core/server/utils/termsAcceptance.ts`).
- Export und Löschung an einer Stelle über alle Verbindungen. Der Vertrag
  `UserDataContributor` wird um eine dritte Auskunft ergänzt: „was lösche ich,
  was bleibt" — daraus entsteht der Hinweis vor dem Löschen.
- „Trennen" einer einzelnen Verbindung löscht die Daten dort, das Konto bleibt.
- Betreiber-Sitz USA, Märkte weltweit: dieselbe zentrale Seite bedient die
  Rechte aus der DSGVO und aus vergleichbaren Gesetzen (Auskunft, Löschung).

**Kontoübersicht „verbunden mit":** vollständig — Communities und Dienste in
einer Liste, gespeist aus dem Control Plane, das die Mitgliedschaften heute
schon führt.

---

### Weg (b) — Die Silos in das gemeinsame Konto-Projekt holen

branding.supply behält Domain und Deployment, spricht aber mit dem Projekt
`account`. (ACCOUNT-HORIZONT: „Deployment-Isolation ≠ Projekt-Isolation".)

**Was der Nutzer erlebt:** Ein Konto, überall dasselbe Passwort — weil es
wirklich nur noch eine Nutzer-Datenbank gibt. An der Sitzung ändert sich nichts:
Sie gilt weiter fürs ganze Konto.

**Was umzubauen ist**

- Die Layer `brand`, `market` und `insights` werden mandantenfähig (Datentür,
  Stempel, Lese-Rechte, Pool-Regeln für eindeutige Schlüssel) — oder
  branding.supply wird eine besondere Community im Pool. Heute sind sie für ein
  eigenes Projekt geschrieben.
- Umzug aller Daten (Zeilen, Dateien, Zahlungs-Bezüge) und aller Konten.
- `app_config` ist **eine Zeile je Projekt**. Schalter wie Registrierung,
  Aufnahme-Modus und Wartung gälten plötzlich für Pool und branding.supply
  zugleich und müssten getrennt werden.
- Die Tabellen `comments` und `pages` gibt es in beiden Projekten.

**Aufwand grob:** XL, und zwar am Stück — der Umzug lässt sich schlecht in
kleine, einzeln rückholbare Etappen teilen.

**Risiken**

- Der Server-Schlüssel von branding.supply wäre der des Konto-Projekts.
  Appwrite-Schlüssel gelten je Projekt, nicht je Tabelle — ein Fehler dort
  beträfe alle Communities.
- Kehrtwende zu Davids Entscheidung vom 2026-08-31 (eigener Konten-Stamm für
  branding.supply).
- Löst den Sitzungs-Widerspruch aus § 3 **nicht**. Der bräuchte zusätzlich
  die ersten zwei Etappen von Weg (a).
- Für künftige Kunden-Silos (Enterprise) keine Antwort — die sollen ja gerade
  ein eigenes Projekt haben.

**Bestehende Konten:** müssen zusammengeführt werden, bevor irgendetwas
umzieht; bei doppelter E-Mail gewinnt ein Passwort. Alle Daten bekommen neue
Besitzer-Ids.

**Datenschutz:** Export und Löschung sind danach einfach — ein Projekt, die
Beiträger gibt es schon. Der Zustimmungs-Schritt fehlt weiter.

**Kontoübersicht:** leicht, weil alles in einem Projekt liegt.

---

### Weg (c) — Silos getrennt lassen, nur eine Brücke

branding.supply behält seine eigenen Konten und bekommt zusätzlich den Knopf
„Mit Pukalani-Konto anmelden".

**Was der Nutzer erlebt:** Zwei Wege zur Anmeldung auf derselben Seite. Wer
schon ein branding-Konto hat, behält dessen Passwort; wer neu kommt, kann sein
Pukalani-Konto nehmen. Im Pool ändert sich nichts.

**Was umzubauen ist:** Die zentrale Stelle lernt, eine Identität an einen Dienst
zu bestätigen; der Dienst lernt, ein lokales Konto an eine Pukalani-Konto-Id zu
binden. Das ist ein Teil der Dienst-Etappe von Weg (a) — ohne Übernahme der
Bestandskonten und ohne den Sitzungs-Umbau.

**Aufwand grob:** M bis L.

**Risiken**

- Zwei Passwörter für dieselbe E-Mail bleiben möglich — die häufigste Quelle
  für „ich komme nicht mehr rein".
- Der Sitzungs-Widerspruch aus § 3 bleibt vollständig bestehen.
- Kontoweite Dinge bleiben verteilt: Wer sein Pukalani-Konto löscht, hat sein
  branding-Konto mit eigenem Passwort noch.

**Bestehende Konten:** bleiben, wie sie sind. Verbunden wird nur, wer den Knopf
benutzt.

**Datenschutz:** Export und Löschung bleiben je Dienst getrennt. Zustimmung
beim Verbinden wäre möglich.

**Kontoübersicht:** unvollständig — sie zeigt nur, was über die Brücke
verbunden wurde.

---

## 6. Vergleich

| | (a) Zentrale Anmeldung, Sitzung je Seite | (b) Silos ins Konto-Projekt | (c) Brücke |
| --- | --- | --- | --- |
| Eine Seite, eine Sitzung | **ja** | nein | nein |
| Anmeldedaten nur an einer Stelle | **ja** | nein | nein |
| Kontoweite Dinge nur zentral | **ja** | teils | nein |
| Ein Konto auch für branding.supply | **ja** | **ja** | wahlweise |
| Beitritt mit Zustimmung | **ja** | nein | nur beim Verbinden |
| Export/Löschung über alles | **ja** (über Dienst-Naht) | **ja** (ein Projekt) | nein |
| „Verbunden mit" vollständig | **ja** | **ja** | nein |
| Silo-Regel und eigener Konten-Stamm bleiben | Projekt bleibt, Stamm wird geteilt | nein | **ja** |
| Trägt auch Kunden-Silos | **ja** | nein | **ja** |
| In kleinen Etappen baubar | **ja** | kaum | **ja** |
| Aufwand | XL in 5 Etappen | XL am Stück | M–L |

---

## 7. Empfehlung

**Weg (a).** Er ist der einzige, der das ganze Zielbild trifft, und der einzige,
der beide Widersprüche aus § 3 auflöst. Er passt zur Silo-Regel: Der Code bleibt
je Produkt ein eigener Layer, das Deployment bleibt, wo es ist — geteilt wird
nur die Identität.

Weg (c) ist kein Gegenentwurf, sondern ein **Teilstück** von (a): Die Brücke
entsteht in Etappe 4 ohnehin. Wer (c) zuerst baut, hat danach zwei
Anmelde-Wege, die er wieder zusammenführen muss.

Weg (b) kostet ähnlich viel, löst das Sitzungs-Thema nicht und nimmt die
Trennung zurück, die für branding.supply bewusst gewählt wurde.

**Was bewusst getrennt bleibt:**

- **Die Betreiber-Konsole** (`admin`) behält ihre eigenen Konten (Davids
  Entscheidung 2026-11-12, § 10 Nr. 10). Zwei Gründe: Ein Fehler an der
  zentralen Anmeldung öffnet so nie die Konsole, und der Betreiber kommt auch
  dann hinein, wenn die zentrale Anmeldung gestört ist — die Konsole ist der
  Ort, von dem aus man sie repariert. ACCOUNT-HORIZONT nennt genau diese zwei
  Welten als Ziel: `account` (alle Menschen) und `admin` (Betreiber).

**Was dazukommt:** **pukalani.studio** (`portfolio`) wird ein verbundener
Dienst wie branding.supply (Davids Entscheidung 2026-11-12, § 10 Nr. 9) —
Anmeldung zentral, eigene Eintrittskarte, die Daten bleiben im eigenen
Projekt. Das nimmt den Satz aus ACCOUNT-HORIZONT zurück, das Studio bleibe
unberührt. Es kommt als letzter Dienst, weil dort kaum Konten liegen.

---

## 8. Etappen

Jede Etappe ist für sich nützlich und einzeln rückholbar. Vor jeder steht nach
[WORKFLOW.md](../referenz/WORKFLOW.md) ein Prototyp und Davids Freigabe.

| # | Etappe | Ergebnis | Aufwand |
| --- | --- | --- | --- |
| **E0** | **Beweis im Kleinen** | Lokal gezeigt: versiegeltes Seiten-Cookie + eigene Sitzung je Host; die Live-Verbindung auf einem fremden Host; Zählung doppelter E-Mails zwischen `account` und `branding` (nur lesend, mit Davids Ja). Klärt die Fragen aus § 9. | S–M |
| **E1** | **Eintrittskarte je Seite (Pool)** | Jede Community-Seite und jede Kundendomain hat eine eigene Sitzung, gebunden an Adresse und Community. Abmelden wirkt je Seite. Der heutige Handoff stellt neue Karten aus statt Kopien. Unter Kundendomains reicht die Karte zum Mitmachen; das Dashboard öffnet sich unter der Pukalani-Adresse (§ 4.1). Karten einer Adresse verfallen, wenn die Adresse nicht mehr zur Community gehört. Einmalige Abmeldung aller. | L |
| **E2** | **Zentrale Anmeldung** | Anmelden, Registrieren, Code, Google, Zwei-Faktor und Wiederherstellung nur auf `account.pukalani.app`, im Kleid der jeweiligen Community. Passwort, E-Mail, Geräte, Zahlung, Export und Löschung nur dort. Einbettung umgehängt. | L |
| **E3** | **Beitritt mit Zustimmung + „Verbunden mit" + Vorlieben je Seite** | Beitritts-Schritt an der zentralen Stelle, Zustimmung festgehalten; der stille Beitritt beim ersten Schreiben entfällt. Liste aller Verbindungen mit „Trennen" und mit der Auskunft, was dort gespeichert ist. Sprache und Benachrichtigungen je Community oder Dienst. Klarer Hinweis vor Trennen und Löschen: was wird gelöscht, was bleibt. | L |
| **E4** | **Verbundene Dienste: erst branding.supply, dann pukalani.studio** | Anmeldung über das Pukalani-Konto; Bestandskonten übernommen und verbunden; Export und Löschung erreichen den Dienst. Eigenes Projekt und eigene Daten bleiben. Das Studio folgt als zweiter Dienst auf demselben Weg (S–M, sobald branding.supply steht). | L–XL |
| **E5** | **Aufräumen** | Alte Wege entfernt, Referenz-Doku und Regeln nachgezogen, Hilfe-Texte für Kunden. | S–M |

Das Konzept der ersten Etappe (E1 samt E0) steht in
[PUKALANI-KONTO-E1.md](PUKALANI-KONTO-E1.md).
Das Konzept der zweiten (E2, zentrale Anmeldung) steht in
[PUKALANI-KONTO-E2.md](PUKALANI-KONTO-E2.md).
Dienste, deren Code außerhalb dieses Repos liegt (zuerst Gesundheit &
Fitness), hängen sich auf demselben Weg wie in E4 an:
[EIGENE-REPOS.md](EIGENE-REPOS.md) (ER1, Davids Entscheidung 2026-12-12).

E1 und E2 gehören fachlich zusammen, werden aber getrennt ausgerollt: E1 ändert
nur, **was im Cookie liegt** — die Formulare bleiben, wo sie sind. Erst E2
verlegt sie.

**Start (Davids Entscheidung 2026-11-12):** erst das Gesamtaudit abschließen.
Danach wird dieses Vorhaben zusammen mit den Paketen aus dem Audit eingeplant;
E0 ist dann der erste Schritt.

**Was die Antworten an den Etappen ändern:**

- *Zahlung nur zentral.* Das betrifft auch das Abo einer Community: Plan und
  Rechnungen wandern vom Community-Dashboard an die zentrale Stelle. Der
  Plan-Reiter ist heute das Rückkehr-Ziel von Stripe
  (`.claude/rules/themes.md`, „Umbenennen nur mit Weiterleitung") — der Umzug
  braucht also eine Weiterleitung. ACCOUNT-HORIZONT hatte Community-Abos
  bewusst im Dashboard gelassen; das wird hier zurückgenommen.
- *Vorlieben je Seite.* Die Benachrichtigungs-Einstellung zieht von den
  Konto-Einstellungen an die Mitgliedschaft um; die Sprache wird je Seite am
  Konto gemerkt statt nur im Cookie. Mails einer Community kommen dann in der
  Sprache, die man für diese Community gewählt hat.
- *Was dort gespeichert ist.* Jeder Layer, der Nutzerdaten hält, liefert neben
  Export und Löschung eine kurze Auskunft („12 Kommentare, 3 Beiträge,
  1 Marke"). Daraus entstehen sowohl die Anzeige je Verbindung als auch der
  Hinweis vor dem Löschen.

**Wie Davids weitere Entscheidungen hineinpassen:**

- *Eigene Domain nach Plan-Ende mit Schonfrist abschalten:* Mit E1 stirbt die
  Sitzung einer Domain mit der Domain; auf der Pukalani-Adresse ist man über
  die zentrale Stelle mit einem Klick wieder drin.
- *Testphase einmal pro Person:* „Person" ist ab hier das Pukalani-Konto. Die
  Marke „Testphase verbraucht" gehört ans Konto, nicht an die Community.
- *Hinweis beim Löschen von Konto oder Marke:* E3 liefert die Auskunft je
  Layer und die Seite dafür. Der Hinweis selbst steht seit dem 2026-11-15
  (GA1 P14) über dem Lösch-Knopf.
- *Gelöschtes Konto zurückholen:* Davids Entscheidung vom 2026-11-15 — wird
  HIER entschieden und gebaut, nicht vorher. Vorschlag 30 Tage Bedenkzeit;
  was dafür nötig ist, steht in
  [WIEDERHERSTELLUNG.md](WIEDERHERSTELLUNG.md), Abschnitt „Für später".

---

## 9. Was Etappe 0 klären muss

Technische Fragen, die sich nur am laufenden System beantworten lassen:

1. **Live-Verbindung.** Die Seite braucht im Browser ein Appwrite-Token für
   Realtime, und Appwrite kann es nicht auf eine Seite begrenzen
   (`realtime-token.get.ts`). Zu prüfen: kürzere Laufzeit auf fremden Domains,
   ein eigener Weg über unseren Server, oder dort bewusst ohne
   Live-Verbindung und mit Abfrage im Takt (wie der 20-Sekunden-Takt, den die
   Anwesenheit schon hat).
   Stand 2026-11-16 (GA1 P13): mit dem Token lässt sich bei der Datenbank
   nichts mehr SCHREIBEN (keine Tabelle und keine Zeile trägt ein Schreibrecht
   für Konten, der Server schreibt). Offen ist das LESEN: das Token liest
   weiter jede Zeile, für die das Konto ein Leserecht trägt.
2. **Bindung prüfen ohne Zusatz-Aufruf.** `02.auth.ts` fragt heute je Anfrage
   einmal Appwrite. Die Host-Bindung soll aus dem Umschlag selbst kommen, ohne
   zweite Abfrage.
3. **Zwei-Faktor und frische Anmeldung** (`requireRecentAuth`) mit einer
   Sitzung, die an der zentralen Stelle entstand und auf der Seite eine eigene
   ist.
4. **Sitzungs-Obergrenze.** Appwrite begrenzt die Zahl der Sitzungen je Nutzer
   (Standard 10, höchstens 100). Mit einer Sitzung je Seite zählt das anders als
   heute.
5. **Wiedererkennen an der zentralen Stelle.** Wie lange bleibt man dort
   angemeldet, und was heißt das auf einem geteilten Rechner?
6. **Zahlen.** Wie viele Konten hat `branding`, wie viele E-Mails gibt es in
   beiden Projekten, wie viele davon sind bestätigt?

---

## 10. Entscheidungen (David, 2026-11-12)

Gestellt als Fragen mit Empfehlung; hier steht, was David geantwortet hat. Der
Kurzeintrag steht im [DECISION-LOG](../DECISION-LOG.md).

| # | Frage | Entscheidung |
| --- | --- | --- |
| 1 | Welcher Weg? | **(a) Zentrale Anmeldung, je Seite eine Eintrittskarte.** Dazu zwei Aufträge: das Beispiel Anna lösen (§ 4.1), und das Konto zeigt je Community und Dienst, was dort gespeichert ist (Anforderung 9). Dienste wie branding.supply speichern ihre Daten bei sich und verknüpfen sie mit dem zentralen Konto. |
| 2 | Wo gibt man sein Passwort ein? | **Immer auf `account.pukalani.app`.** |
| 3 | Wann ist man einer zweiten Community beigetreten? | **Beim Anmelden dort, mit sichtbarem Ja.** „Angemeldet" heißt „Mitglied"; der stille Beitritt beim ersten Schreiben entfällt. |
| 4 | Konto-Einstellungen im Community-Dashboard? | **Heikles nur zentral** (Passwort, E-Mail, Zwei-Faktor, Geräte, Zahlung, Export, Löschung). Sprache und Benachrichtigungen bleiben bei der Seite — und zwar **je Seite eigene Werte** (Anforderung 10). Nimmt die Entscheidung vom 2026-08-11 zum Teil zurück. |
| 5 | Was darf man unter einer Kundendomain? | **Mitmachen ja, verwalten nein.** Lesen, Schreiben, Moderieren dort; das Dashboard unter der Pukalani-Adresse (Anforderung 11, § 4.1). |
| 6 | branding.supply: bestehende Konten? | **Übernehmen und verbinden** — ein Konto, ein Passwort, vorher eine Mail; verbunden wird nur bei bestätigter E-Mail. |
| 7 | Kunden mit eigener Installation (Enterprise)? | **Stellt sich nicht:** Enterprise wird in der aktuellen Phase gar nicht angeboten. Weg (a) hält die Tür offen, gebaut wird dafür nichts. |
| 8 | Womit anfangen, und wann? | **Erst das Gesamtaudit abschließen.** Danach E0 → E1 → E2 → E3 → E4 → E5. |
| 9 | pukalani.studio: auch über das zentrale Konto? | **Ja, anhängen** — verbundener Dienst wie branding.supply, als letzter Dienst in E4. Nimmt „bleibt unberührt" aus ACCOUNT-HORIZONT (2026-08-11) zurück. |
| 10 | Betreiber-Konsole: auch über das zentrale Konto? | **Nein, eigener Schlüssel bleibt.** Die Konsole behält eigene Konten: ein Fehler an der zentralen Anmeldung öffnet sie nie, und sie bleibt erreichbar, wenn die zentrale Anmeldung gestört ist. |

Davids Grundsatz dazu (2026-11-12): alle Seiten möglichst so lösen wie Apple,
Microsoft und Google — zentrale Anmeldung, je Seite eine Eintrittskarte. Die
Betreiber-Konsole ist die eine begründete Ausnahme.

**Beim Bau je Etappe zu fragen** (noch nicht entschieden, weil erst der Beweis
aus E0 die Grundlage liefert):

- Wie lange bleibt man an der zentralen Stelle wiedererkannt?
- Live-Verbindung unter Kundendomains: welcher der drei Wege aus § 9, Punkt 1?
- Wortlaut des Beitritts-Schritts und der Mail an die branding-Konten.
