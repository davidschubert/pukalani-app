# Offene Punkte

**Stand: 47 offen · 2 geparkt/wartend · 15 bewusst zurückgestellt** (Zahlen bei JEDEM Umzug nach COMPLETE mitführen)

Stand: **2026-12-07**. Hier steht **nur, was noch offen ist** — nach Produkt
geordnet. Alles Erledigte (mit Begründung,
Beweis und den gelernten Lektionen) steht final in
**[OPEN-ITEMS-COMPLETE.md](OPEN-ITEMS-COMPLETE.md)**.
**Pflege-Regel (David, 2026-07-30):** diese Datei kurz halten — pro Eintrag
höchstens drei Zeilen, Einzelheiten leben im verlinkten Plan oder je Kürzel
unter [plans/offen/](plans/offen/README.md) (seit 2026-11-21, nicht mehr im Anhang),
und Erledigtes zieht **sofort** nach COMPLETE um.

Legende — **Prio:** Hoch / Mittel / Niedrig ·
**Aufwand:** S (Stunden) · M (ein Tag) · L (mehrere Tage) · XL (Woche+) ·
**Braucht David?** Nein = ich mache es allein ·
**Wer** und **Bereich**: siehe unten.
Jeder Eintrag hat ein **Kürzel**; Verweise nennen das Kürzel, keine Nummer.

## ✅ Offen — nach Produkt

Sechs Abschnitte (Davids Ordnung vom 2026-11-25). Ein Punkt steht genau einmal, beim Hauptprodukt oder unter Projekt & Kern; andere Abschnitte nennen ihn nur im Verweis darunter.
**Wer:** David · Session (baut Claude allein) · Termin (wartet auf einen Termin, Anwalt oder Datum). **Bereich:** Betrieb · Recht · Geld · Feature · Test · Aufräumen.

### 1. Pukalani Community-App

pukalani.app, platform, demo, die Communities, Hilfe-Seite.

| # | Was (einfach erklärt) | Prio | Aufwand | Wer | Bereich | Braucht David? | Details / Wartet auf |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MM1 | **Mitmachen nur für Mitglieder: Rest.** (a) Klick-Probe auf den echten Seiten: KR1. Alles andere ist erledigt oder bewusst so entschieden (COMPLETE „N03" und „N08"). **Wartet auf:** Davids Zeit. | Niedrig | S | David | Test | **Ja: selbst klicken** | [Einzelheiten](plans/offen/MM1.md) |
| SI1 | **Sicherungen: Reste.** Die Klick-Probe auf Live (a) steht in KR1. Der Rest von (b) ist erledigt (COMPLETE „SI1 (b) — scharf“ und „SI1 (b) — Lesestellen“). **Wartet auf:** KR1. | Niedrig | S | David | Test | Ja: selbst klicken (KR1) | [Einzelheiten](plans/offen/SI1.md) |
| SV1 | **Schreiben nur über den Server: Reste.** Offen: (a) eine Klick-Probe auf den echten Seiten (das Kästchen der Betreiber-Bedingungen ist seit 2026-12-07 gesehen; offen die Code-Anmeldung mit Test-Konto, KR1), (c) das direkte Lesen, (d) Kleinigkeiten. Der Schalter „JWT" ist seit dem 2026-11-18 in allen vier Projekten aus (COMPLETE „N11"). **Wartet auf:** (a) auf Davids Zeit (KR1), (c) auf das Pukalani-Konto. | Mittel | S je Teil | David | Test | (a) Ja: selbst klicken | [Einzelheiten](plans/offen/SV1.md) |
| BP1 | **Betreiber-Dashboard und gemeldete Nachrichten: Reste.** Offen ist nur (d), Kleinigkeiten. Der Klick (a) ist seit dem 2026-12-07 auf Production gemacht (COMPLETE „KR1 — Sitzung 2“). Der Protokoll-Zähler ist seit dem 2026-12-01 nachgemessen (COMPLETE „KK1 (c), BP1 (b), IN1 (d), SV1 (d)"). Die eigene Spalte für den Zeitpunkt der Erledigung wartet nach Davids Entscheidung vom 2026-11-18, bis eine Route erledigte Meldungen beschreibt. Löschen im Speicher, die Schalter und die Konfig-Seite sind seit 2026-11-17 erledigt (COMPLETE „N06" und „N08"). **Wartet auf:** eine Route, die erledigte Meldungen beschreibt. | Niedrig | S je Teil | David | Test | Nein | [Einzelheiten](plans/offen/BP1.md) |
| KK1 | **Kleine Korrekturen in Events, Seiten, Statistik: Reste.** (b) Die Statistik an einer echten Community mit eigener Zähl-Seite klicken; schon gespeicherte Kennungen sind nie geprüft worden. Alles andere ist erledigt (COMPLETE „N03", „N08", „KK1 (c) — Kontingent-Zahlen" und seit 2026-12-01 „KK1 (c), BP1 (b), IN1 (d), SV1 (d)"). **Wartet auf:** (b) Davids Zeit. | Niedrig | S je Teil | David | Test | Nein | [Einzelheiten](plans/offen/KK1.md) |
| PD1 | **Plan, Testphase und eigene Domain: Reste.** (a) Den Stripe-Endpunkt beim Wechsel auf echtes Geld neu anlegen, (b) Klicks auf den echten Seiten (Freigabe-Schalter und Domain-Seite passen seit 2026-12-07; offen die Fälle „Testphase schon gehabt“ und „Adresse nicht bestätigt“, beide mit Test-Konto, KR1), (c) die Glocken-Art des Domain-Hinweises (Empfehlung: so lassen) und Kleinigkeiten. **Wartet auf:** (a) auf A2, (b) auf Davids Zeit. | Niedrig | S je Teil | David | Geld | **Ja: (b) selbst klicken** | [Einzelheiten](plans/offen/PD1.md) |
| A2 | **Stripe auf echtes Geld umstellen — über die F55-Seite.** Bei David: Bank-Aktivierung, Steuer-Registrierung, Live-Key eintragen, Portal-Konfiguration; alles andere klickt die Seite. **Wartet auf:** A1. Vorbedingung für BS1 Z1. | Hoch | S | David | Geld | **Ja: Bank, Konto, Portal** | [STRIPE-GO-LIVE-RUNBOOK.md](runbooks/STRIPE-GO-LIVE-RUNBOOK.md) · [Notiz](plans/offen/A2.md) |
| F7 | **Bezahlte Communities** — der Owner nimmt Geld von seinen Mitgliedern. Konzept steht, alle vier Entscheidungen sind gefallen (2026-08-15). Offen: die Anwaltsliste (§ 9) und der Bau. **Wartet auf:** Anwalt, dann A2. | Mittel | XL | Termin | Geld | **Ja: Anwalt (§ 9)** | [F7-PAID-COMMUNITIES-KONZEPT.md](plans/F7-PAID-COMMUNITIES-KONZEPT.md) |

Verweise: Klick-Proben sammelt KR1, Rechtstexte A1 und DT1 (beide unter Projekt & Kern).

### 2. branding.supply

| # | Was (einfach erklärt) | Prio | Aufwand | Wer | Bereich | Braucht David? | Details / Wartet auf |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BS1 | **branding.supply: Rechtstexte + Bezahlweg.** Offen: R2 (Davids Generator-Texte, dazu der Abschnitt „Reichweitenmessung"), R2c (Plausible einschalten; David legt die Site an, Text vor Schalter), R3 (Anwalt), Z1 (Stripe-Checkout). Impressum, Datenschutz, AGB und Widerruf liegen seit 2026-12-01 als Davids Entwürfe in `apps/branding/legal/`; auf Production erst nach dem Einspielen (`seed:legal --replace-scaffold=imprint,privacy,terms`, Davids Ja). **Wartet auf:** R3 Anwalt, Z1 nach A2. Vorbedingung fürs Öffnen der Beta. | **Hoch** | M | Termin | Recht | **Ja: Texte, Anwalt, Preis** | [BRANDING-SUPPLY-RECHT-UND-BEZAHLUNG.md](plans/BRANDING-SUPPLY-RECHT-UND-BEZAHLUNG.md) · [Notiz](plans/offen/BS1.md) |
| BK1 | **Brand Book & Kit (Produkt 03).** K0 bis K7 sind gebaut (K7 2026-11-22; Davids Wort zur Copy in KR1 Block F). Offen: K8 (Abnahme, Persona-Audit), Davids Blicke auf `brand.md`, Leseansicht und Lieferseite, die Verify-Zusagen 31 bis 33 gegen Production. Der Preis (149 € netto) wird erst mit BS1 Z1 sichtbar. **Wartet auf:** Davids Gates; Preis nach BS1 Z1. | Mittel | L | David | Feature | **Ja: Gates, Abnahme** | [BRAND-BOOK-KIT.md](plans/BRAND-BOOK-KIT.md) |
| BI2 | **Brand Insights: Kuration.** Alles gebaut und live (K2 bis K7). Seit 2026-12-06 ist der erste Artikel öffentlich (IKEA, COMPLETE „BI5“). Kommentar und Antwort mit einem angemeldeten Konto sind auf Live geklickt, ebenso das Löschen. Offen sind drei Klicks: (1) ein Gast-Kommentar mit Bot-Prüfung, deren Häkchen nur ein Mensch setzt; (2) eine Meldung, denn eigene Kommentare lassen sich nicht melden; (3) die Glocke bei einem Konto ohne Label. Für (2) und (3) braucht es ein zweites Konto, und das gibt es noch nicht. **Wartet auf:** David (Häkchen, Test-Konto). | **Brand Insights: Kuration.** Alles gebaut und live (K2 bis K7). Seit 2026-12-06 steht der erste Artikel öffentlich (IKEA, COMPLETE „BI5"), der Faden darunter ist da („Kommentare (0)"). Offen ist der Klick-Beweis: Gast mit Bot-Prüfung, Antwort, Meldung, Glocke bei einem Konto ohne Label — die Bot-Prüfung und das Test-Konto klickt David. **Wartet auf:** Davids Klicks. | **Brand Insights: Kuration.** Alles gebaut und live (K2 bis K7). Offen ist nur der Klick-Beweis der Kommentare unter einem öffentlichen Artikel (Gast mit Bot-Prüfung, Antwort, Meldung, Glocke bei einem Konto ohne Label). **Wartet auf:** BI5. | Mittel | S | Session | Test | Ja: Test-Konto auf Production | [BRAND-INSIGHTS-KURATION.md](archiv/BRAND-INSIGHTS-KURATION.md) |
| BI1 | **Brand Insights — redaktioneller Bereich.** I0 bis I5 und I6 Stufe 1 sind gebaut, der IKEA-Artikel ist seit 2026-12-06 öffentlich (COMPLETE „BI5"). Offen: der Video-Entwurf (freigeben oder liegen lassen) und das Fundstück aus dem Beweis vom 2026-11-09 (behalten oder löschen), I6 Stufe 2 (fünfzehn weitere Stücke im Wochentakt), Anwaltsantworten BI1-3/BI1-4 (danach Profil, Duell und Ranking freischalten — Nike braucht dann neue Quellen, s. COMPLETE „BI5"), Newsletter-Schalter nach dem Datenschutztext. **Wartet auf:** David, Anwalt, BS1 R2c. | **Brand Insights — redaktioneller Bereich.** I0 bis I5 und I6 Stufe 1 sind gebaut. Offen: Davids Blick auf die Redaktion und die vier Entwürfe, I6 Stufe 2 (fünfzehn weitere Stücke im Wochentakt), Anwaltsantworten BI1-3/BI1-4 (danach Profil, Duell und Ranking freischalten), Newsletter-Schalter nach dem Datenschutztext. **Wartet auf:** BI5, Anwalt, BS1 R2c. | Mittel | L | David | Feature | **Ja: Anwalt, Blick, Plausible-Site** | [BRAND-INSIGHTS.md](plans/BRAND-INSIGHTS.md) · [Notiz](plans/offen/BI1.md) |
| IN1 | **Insights-Redaktion: Nacharbeiten.** (a) ist erledigt: der erste Lauf der „KI-Prüfung“ mit echtem Modell lief am 2026-12-06 auf Live (COMPLETE „KR1 — Sitzung 2“). (c) vorhandene Marken-Seiten einmal öffnen und speichern (Handgriff im Dashboard, vor dem Freischalten von Profil, Duell und Ranking). Die Kleinigkeiten (d) sind seit dem 2026-12-01 erledigt. Klick-Probe (b) nach BI5. **Wartet auf:** (b) und (c) Davids Klicks. | Niedrig | S bis M je Teil | David | Feature | **Ja: (b), (c)** | [Einzelheiten](plans/offen/IN1.md) |
| BW1 | **Brand-Wizard Phase 1 „Fundament".** Gebaut und live auf branding.supply. Offen: Davids eigener Durchgang (ein Solo-Branding in der Werkstatt), sein Gegenlesen der Solo-Fassungen, und eine Liste kleinerer Reste. **Wartet auf:** David. | Mittel | M (Reste) | David | Feature | **Ja: Durchgang, Gegenlesen** | [BRAND-WIZARD-PHASE-1.md](archiv/BRAND-WIZARD-PHASE-1.md) · [Reste](plans/offen/BW1.md) |
| MV1 | **Marktvergleich — gebaut und live; offen sind Davids Punkte.** (1) Rechts-Check der Namensnennung (sechs Fragen, Archiv Anhang G), Die Handprüfung (David, 2026-11-24, KR1 Block G) ist entschieden: `nike` und `anthropic` bleiben mit `keptStale` stehen (Vermerk 2026-12-03, 90 Tage), apple und the-barn ebenso (Vermerk bis 2027-02-21, COMPLETE „MV1-S"), meta bleibt draußen ([KR1 Block G](plans/offen/KR1.md)). **Wartet auf:** Anwalt. | Mittel | S–M | Termin | Recht | **Ja: Rechts-Check** | [archiv/BRAND-MARKTVERGLEICH.md](archiv/BRAND-MARKTVERGLEICH.md) · [Bibliothek](runbooks/MARKTVERGLEICH-BIBLIOTHEK.md) |
| WH1 | **Papierkorb für Marken: ausliefern und scharf schalten.** Gebaut 2026-11-25 (Löschen, 90 Tage „Gelöschte Marken“, Zurückholen, Lauf auf „zählen“). Migration `brand-028` auf Production seit 2026-11-26. Offen: neuer Datenschutztext einspielen, Lauf nach Davids Ja zur Zahl auf `apply`. Konten kommen mit PK1. | Mittel | S | David | Feature | **Ja: Text einspielen, `apply`** | [Plan](plans/WIEDERHERSTELLUNG.md) |

Verweise: ZN1-Reste stehen in keiner Zeile (keine offene Zeile mit diesem Kürzel). Rechtstexte: A1, A27, DT1 (Projekt & Kern).

### 3. Pukalani Studio

pukalani.studio.

| # | Was (einfach erklärt) | Prio | Aufwand | Wer | Bereich | Braucht David? | Details / Wartet auf |
| --- | --- | --- | --- | --- | --- | --- | --- |

Verweise: Rechtstexte Studio: A1 (Projekt & Kern). Erstgespräch-Probe: KR1.

### 4. Pukalani-Konto

account, übergreifende Anmeldung, Konto, Export und Löschung.

| # | Was (einfach erklärt) | Prio | Aufwand | Wer | Bereich | Braucht David? | Details / Wartet auf |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PK1 | **Pukalani-Konto: ein Konto für alle Seiten.** E1 gebaut, Production `write` seit 2026-11-24 (alle vier Apps), Abmelde-Lauf 2026-12-04; offen: Rest von PK1-EIN. E2 (zentrale Anmeldung): entschieden 2026-11-23 (Variante A, Konto löschen mit 30 Tagen Bedenkzeit = E2d, WH1), Prototyp von David freigegeben 2026-12-06 („Ja, alles frei“); offen: Bau E2a–E2d. | Hoch | XL (5 Etappen) | Session | Feature | Ja: Freigabe je Etappe | **das Ende des Gesamtaudits (GA1)** — [PUKALANI-KONTO.md](plans/PUKALANI-KONTO.md), E1: [PUKALANI-KONTO-E1.md](plans/PUKALANI-KONTO-E1.md), E2: [PUKALANI-KONTO-E2.md](plans/PUKALANI-KONTO-E2.md) |
| PK1-EIN | **Eintrittskarte einschalten (Production): Reste.** Schritte A, B, C (Abmelde-Lauf 2026-12-04), die Live-Probe unter eigener Domain und K6 erledigt. Offen aus dem Review vor Schritt B: Nachrichten und „Meine Beiträge" unter eigener Domain nur über die Pukalani-Adresse (Mitglieder-Bereich außerhalb `/dashboard` fehlt). Sitzungsliste: Seiten-Sitzungen heißen „Community-Seite", aber nicht WELCHE (großes Paket: Gerät und Seite beim Anlegen merken, eigene Tabelle). | Mittel | M | Session | Feature | Ja: Freigabe je Paket | [Runbook](runbooks/PK1-EINSCHALTEN.md) |
| AB1 | **Anmelde-Bremse: Rest.** (a) Klick-Probe auf den echten Seiten: KR1. Alles andere ist erledigt (COMPLETE „N02", „N08", „N11"). **Wartet auf:** Davids Zeit. | Niedrig | S | David | Test | (a) Ja: selbst klicken | [Einzelheiten](plans/offen/AB1.md) |
| SR1 | **Kleine Sicherheitsriegel: Reste.** (a) Klick-Probe: KR1. (b) Datenschutztext: DT1. Alles andere ist seit 2026-11-17 erledigt (COMPLETE „N02" und „N08"). **Wartet auf:** Davids Zeit (KR1) und seine Freigabe (DT1). | Niedrig | S | David | Test | **Ja** | [Einzelheiten](plans/offen/SR1.md) |
| EL1 | **Export und Löschung: Rest.** (b) Datenschutztexte: DT1. Die alten Textauszüge sind seit dem 2026-11-18 geleert (COMPLETE „N11"). **Wartet auf:** Davids Freigabe der Texte. | Niedrig | S | Termin | Recht | **Ja** | [Einzelheiten](plans/offen/EL1.md) |

Verweise: Datenschutz-Sätze: DT1 (Projekt & Kern).

### 5. Projekt & Kern

Betrieb und Ops, Core-Technik, Tests, Recht übergreifend.

**Ein Anwaltstermin für alles:** In EINEN Termin gehören: A1 (Studio und Plattform), BS1 R3, die Namensnennung aus MV1, die Anwaltsliste aus F7, die Fragen BI1-3/BI1-4 aus BI1, A27 und die Datenschutz-Sätze, die DT1 sammelt.

**Geld-Kette in fester Reihenfolge:** A1 → A2 → BS1 Bezahlweg → Preis für Brand Book & Kit → F7. VT1 gehört vor den ersten zahlenden Kunden, also vor A2.

| # | Was (einfach erklärt) | Prio | Aufwand | Wer | Bereich | Braucht David? | Details / Wartet auf |
| --- | --- | --- | --- | --- | --- | --- | --- |
| KR1 | **Klick-Proben auf den echten Seiten: Rest.** Sitzung 1 lief am 2026-11-24, Sitzung 2 am 2026-12-05 bis 2026-12-07 (COMPLETE „KR1 — Sitzung 2“). Offen ist alles, was ein Test-Konto braucht: A2 (gestohlenes Passwort), A5 (Code-Anmeldung), B7, B8, Block C (Einladen, Annehmen, Entziehen, alte Antwort), H3 (Moderator-Label) und PD1 (b) a+b. Das Test-Konto ließ sich nicht anlegen (Fehler TS3). Dazu H2 „nur bei öffentlicher Sichtbarkeit“ und KK1 (b) (keine Community mit eigener Zähl-Seite). **Wartet auf:** TS3, dann Davids Zeit. | Mittel | S (eine Sitzung) | David | Test | **Ja: selbst klicken** | [Liste](plans/offen/KR1.md) |
| VT1 | **Vertretung benennen.** Heute landet jeder Alarm nur bei David. Das Notfallblatt (deutsch und englisch) und die Handgriffe für eine zweite Alarm-Adresse sind vorbereitet (COMPLETE „GA1 P24"); seit 2026-11-24 ist eine Person benannt, das Blatt ausgefüllt (privat), Alarm-Mail und healthchecks.io gehen auch an sie. Offen: die Probe mit ihr ((b) Mail für Meldungen von außen: erledigt, COMPLETE „VT1 (b)"). **Wartet auf:** David (Termin für die Probe). | Hoch | S | Termin | Betrieb | **Ja: Person, Ja je Einstellung** | [PRODUKTIONS-ALARM.md § 5](runbooks/PRODUKTIONS-ALARM.md) · [Einzelheiten](plans/offen/VT1.md) |
| A1 | **Echte Rechtstexte** für Impressum, Datenschutz und AGB. pukalani.studio: seit 2026-12-01 Davids Entwürfe für Impressum, Datenschutz, AGB und Widerruf in `apps/portfolio/legal/`, auf Production erst nach dem Einspielen (`pnpm --filter portfolio seed:legal --replace=… --backup=…`, Davids Ja); offen sind die Fragen an den Anwalt. Für pukalani.app stehen seit 2026-12-01 Davids Entwürfe zur anwaltlichen Prüfung als Dateien im Repo (`apps/marketing/legal/`, dazu `/withdrawal`); branding.supply: BS1. Direkt danach `pukalani.auth.termsUrl` in `apps/platform` setzen. **Wartet auf:** Anwalt. Schaltet A2 frei. | Hoch | S — Anwalt lesen lassen | Termin | Recht | **Ja: nur David (Anwalt)** | [Agenda: Studio](plans/offen/A1.md#a1-anwalt) · [Agenda: Plattform](plans/offen/A1.md#a1-plattform) |
| A27 | **EU-Vertreter nach Art. 27 DSGVO** für branding.supply und pukalani.studio: ob nötig, entscheidet die Anwaltsantwort; die Anbieterliste mit Vergleich liegt vor. **Wartet auf:** Anwalt (BS1 R3). | Mittel | S | Termin | Recht | **Ja: Wahl + Beauftragung** | [ART-27-VERTRETER-ANBIETER.md](referenz/ART-27-VERTRETER-ANBIETER.md) |
| DT1 | **Datenschutztexte nachziehen — ein Durchgang nach dem Termin.** Sammelt die Sätze aus KI1 (b), EL1 (b), SR1 (b), RS1 (Resend, EU-Region), den Cookie-Satz aus P29 und drei alte Text-Stellen, die dem Code widersprechen. **Wartet auf:** Anwalt. | Mittel | S–M | Termin | Recht | **Ja: Texte freigeben** | [Liste](plans/offen/DT1.md) |
| KC2 | **Anbieter in den maschinenlesbaren Angaben** von pukalani.app und branding.supply (Name, Rechtsform, Sitz, Anschrift, Kontakt) und eine Steuer-Angabe an den Preisen — seit Q11 stehen dort nur die Preise (COMPLETE „Q11“). **Wartet auf:** Anwalt (A1, BRD-011). | Niedrig | S | Termin | Recht | **Ja: Angaben freigeben** | `packages/marketing/shared/pricing.ts` |
| BU1 | **Backup der Datenbank: Nacharbeiten** (hieß bis 2026-11-16 ebenfalls BK1). (c) Übung jährlich wiederholen — dabei zum ersten Mal auch das Bündel der App-Einstellungen mit dem privaten Schlüssel öffnen. Die Einstellungs-Dateien der Apps liegen seit dem 2026-11-18 im nächtlichen Backup (COMPLETE „N11"). **Wartet auf:** (c) Davids privaten Schlüssel. (d) ist seit dem 2026-12-03 erledigt (COMPLETE „BU1 (d) / DS1 (c)“). | Mittel | S | David | Betrieb | (c) Ja | [Einzelheiten](plans/offen/BU1.md) |
| DS1 | **Backup des Docker-Servers: Nacharbeiten.** Das tägliche Backup läuft seit dem 2026-11-20, mit Ablage außer Haus (Runbook `DOCKER-APPS-WIEDERHERSTELLUNG.md`). Offen: (b) ein Lauf mit dem echten privaten Schlüssel öffnen und Chatwoot, Umami, Shlink einmal zurückspielen (zusammen mit der Übung aus BU1 c); (d) die Rechte der Compose-Dateien dort durchsehen. **Wartet auf:** (b) Davids privaten Schlüssel. (c) ist seit dem 2026-12-03 erledigt (COMPLETE „BU1 (d) / DS1 (c)“). | Mittel | je Teil S | David | Betrieb | (b) Ja | [Runbook](runbooks/DOCKER-APPS-WIEDERHERSTELLUNG.md) |
| PA1 | **Server-Audit 2026-11-20: Reste.** Die Einzelheiten stehen im privaten Audit-Ordner (das Repo ist öffentlich). Offen ist nur (a): die Lizenz für ein Bezahl-Plugin klären, erst danach lassen sich die Erweiterungen der drei alten WordPress-Seiten heben. (b)–(f) sind erledigt (COMPLETE „PA1 (b), (f)“ und „PA1 (c)–(e)“). **Wartet auf:** Davids Lizenz. | Niedrig | S | David | Betrieb | (a) Ja | privater Audit-Ordner, wie [GA1](runbooks/GESAMTAUDIT.md) |
| SE1 | **Server-Einstellungen und Schutz-Kopfzeilen: Reste.** (b) ist seit 2026-12-02 live abgeschlossen (COMPLETE „SE1 b“). Offen: (d) den Erinnerungs-Lauf für nicht erreichbare Communities scharf stellen (zählt seit 2026-11-19 nur, COMPLETE „N17“). **Wartet auf:** (d) einen gezählten fälligen Termin auf Production. | Niedrig | S | David | Betrieb | Nein | [Einzelheiten](plans/offen/SE1.md) |
| AW30 | **Reste nach den Appwrite-Upgrades (2.7.3, 2.7.4).** Production läuft seit dem 2026-11-20 auf 2.7.4 (COMPLETE „AW31"). Die Meldung bei gebremsten Code-Versuchen ist seit dem 2026-11-28 ehrlich (COMPLETE „AW30 (b)"). Offen: (c) ein Kommentar und eine Stimme mit einem Konto auf Production; (e) die Neustart-Regel der Container beim nächsten Paket-Update von Docker beobachten. Alle alten Dateien auf dem Server sind seit dem 2026-11-21 weg (COMPLETE „AW30 (d)"). **Wartet auf:** (e) ein solches Update. | Niedrig | S | Session | Betrieb | (c): **Ja** (öffentlicher Beitrag) | [Einzelheiten](plans/offen/AW30.md) · [Runbook](runbooks/APPWRITE-2-7-UPGRADE.md) |
| RS1 | **Resend besser nutzen — Rest.** Den Resend-Schlüssel „Branding Supply" (21.11., Full access, zuletzt 30.11.) zuordnen und eng tauschen (`admin.pukalani` ist gelöscht, COMPLETE „RS1 (Schlüssel)"). Rechtstext-Satz: DT1. **Wartet auf:** David (Blick in Resend). | Niedrig | S | David | Betrieb | **Ja: Resend ansehen** | [Notiz RS1](plans/offen/RS1.md) |
| LL1 | **Lange Läufe: einmal einen echten Lauf über 60 Sekunden auf Production sehen.** Lokal ist das für alle Wege gezeigt; die bekannten Grenzen stehen seit dem 2026-11-25 in `docs/referenz/LANGE-LAEUFE-GRENZEN.md` (COMPLETE „LL1 (c)"). **Wartet auf:** David (ein bezahlter Lauf auf Production oder ein Blick in die Lauf-Zeilen dort). | Niedrig | S | David | Test | **Ja: Lauf oder Blick freigeben** | [Einzelheiten](plans/offen/LL1.md) |
| AR1 | **Aufräumen: Reste.** (d) zwei Kleinigkeiten nur mit Davids Zugang (Datenbank-Server, UptimeRobot), (e) Abhängigkeiten: drei Hinweise (minimatch, zod 3, glob 13), der abgeschaltete Schriften-Reiter der DevTools und die Vote-Probe auf MariaDB 10.11.20 bleiben offen (Stand 2026-12-02, neu geprüft: nichts hat sich gelöst; cross-spawn, node-forge und ws im Lockfile gehoben; COMPLETE „N19", „N23", „N24" und „N25"). **Wartet auf:** (e) neue Ausgaben fremder Pakete (`archiver`/`nitropack`, `@nuxt/content`, `js-beautify`, `@nuxt/fonts` ohne h3 2 ⇒ `fonts.devtools` im Core wieder an); die Issues 373 und 374 sind geschlossen, der Punkt lebt hier. | Niedrig | S | Session | Aufräumen | Nein | [Einzelheiten](plans/offen/AR1.md) |
| ER1 | **Eigene Repos für neue Projekte, erstes: Gesundheit & Fitness.** Entschieden 2026-12-12: eigenes Repo und Appwrite-Projekt, Anmeldung über das Pukalani-Konto. Drei Bausteine: core als Paket (R1), verbundener Dienst außerhalb des Repos (R2, nach PK1 E2), das Projekt selbst (R3). Nichts gebaut. | Mittel | XL | Session | Feature | **Ja: Fragen vor dem Bau (Plan § 6)** | [Plan](plans/EIGENE-REPOS.md) |
| VDB1 | **Semantische Suche — neu geprüft 2026-11-22: jetzt nicht bauen.** Appwrite 2.7.4 kann weiter nur Englisch und bräuchte ein zweites Postgres; besser später ein Vektor als Spalte mit EU-Embeddings, das hält die Mandanten-Grenze von selbst. [Plan](plans/SEMANTISCHE-SUCHE.md) · [Notiz](plans/offen/VDB1.md) | Niedrig | M | David | Feature | Ja: Strategie-Freigabe (erster Schritt: eine Mess-Session) | Insights-Basis mit einigen hundert Einträgen oder Nachfrage der Kundschaft |

### 6. Bugs

Fehler, die heute auftreten, auch wenn sie zu einem Produkt gehören.

| # | Was (einfach erklärt) | Prio | Aufwand | Wer | Bereich | Braucht David? | Details / Wartet auf |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TS3 | **Registrieren im privaten Chrome-Fenster: die Bot-Prüfung scheitert.** `account.pukalani.app/de/register` zeigt „Überprüfung fehlgeschlagen“, „Konto erstellen“ bleibt zu (David, 2026-12-05). Im normalen Chrome geht derselbe Schlüssel ohne Klick. Ohne Test-Konto bleibt der Rest von KR1 liegen. Erst die Fehlernummer unter „Problembehebung“ lesen, dann Cloudflare-Einstellung des Widgets prüfen (Notiz TS2). | Hoch | S | Session | Bug | Ja: einmal im privaten Fenster nachklicken | KR1 |
| TP1 | **Assistent verspricht eine Testphase, die er dann ablehnt.** Davids Konto (Owner von Comments, noch in der Testphase) sieht beim Anlegen einer zweiten Community „14 Tage Pro“, `GET /api/onboarding/trial` sagt `trialAvailable: true`; „Community erstellen“ endet mit 403 (`trial_single_site`) und dem Satz „entweder gilt der Code nicht mehr, oder du hast bereits eine Community in der Testphase“ (2026-12-07). Zu klären: läuft der Abgleich `backfill-trial-claims` auf Production nicht, oder prüft die Abfrage falsch; der Satz soll den echten Grund nennen. Nebenfrage: Comments steht auf „noch 3534 Tage“ Testphase — gewollt? | Mittel | S | Session | Bug | Ja: Testphase von Comments | PD1, `packages/control/server/utils/onboardingProvision.ts` |
| LF1 | **Listen zeigen kurz „leer“, bevor die Daten kommen.** Beim Klick in der Seitenleiste von admin.: Communities 35–123 ms „Noch keine Communities“, Missbrauchsmeldungen bis 193 ms „Keine Meldungen“, Early-Access-Anfragen bis 139 ms „Niemand wartet“; demo `/dashboard/pages` „No pages yet“ (2026-12-05, 10-ms-Abtastung). Personen und Einladungen sind sauber. Widerspricht LZ1 (erst „lädt“, dann Daten). | Niedrig | S | Session | Bug | Nein | LZ1, `CoreListState` |
| NT1 | **Not-Zugang: Schalter klickbar, Fehler sagt „gleich nochmal“.** Als Betreiber ohne Mitgliedschaft auf demo ist „Allow AI training“ klickbar; `PATCH /api/community/profile` antwortet 403 (`team.manage`), der Toast sagt „Could not be saved … Try again in a moment“ (2026-12-05). Entweder den Schalter für Nicht-Berechtigte sperren oder den Grund nennen. | Niedrig | S | Session | Bug | Nein | KC1 |

Die bewusst zurückgestellten Punkte stehen am Ende des Anhangs.

---

<a id="notizen"></a>

## 📎 Anhang: Notizen

### Entscheidungen vom 2026-11-16 (Kurzfassung)

Alle 16 stehen im [DECISION-LOG](DECISION-LOG.md) (2026-11-16) und in den
Einträgen unten; diese sagen jetzt, was zu bauen ist. Kurzfassung:
**AL1** Aktivitätsliste mit Konto-Ereignissen füllen (gebaut, COMPLETE „N06") · **KE3** Aufräum-Lauf
für Profilbilder ohne Profil (gebaut, COMPLETE „N04") · **KU1** „kostenlos" und „Mitglieder" werden
eine Zugangsart (gebaut, COMPLETE „N03"); Kurs-Vorschauen bleiben auffindbar
(geschlossen) · **MM1** Likes unter geschlossenen Themen sperren; Übersetzen
nur für Mitglieder (beides gebaut, COMPLETE „N03") ·
**RW1** kein Notweg ohne GitHub, vier Stände reichen (beide geschlossen) ·
**BU1** Backup-Schlüssel bleibt in Davids zwei Passwort-Managern, keine zweite
Person (geschlossen); Einstellungs-Dateien ins Backup (eingerichtet,
COMPLETE „N11") · **AR1** erledigte
Umzugs-Anleitungen ins Archiv · **IN1** Marken-Seiten durch dieselbe Prüfung
wie Artikel (gebaut, COMPLETE „N05") · **MG1** Datenbank-Rückstand melden, nicht aufhalten
(geschlossen) · **PB1** Migrations-Schlüssel dürfen Dateilisten lesen
(umgesetzt, COMPLETE „N11") ·
**CI1** Dependabot 155 bis 157 übernehmen (erledigt) · **AB1** (erledigt am
2026-11-17) und **P29** beide Server-Einstellungen einschalten (eingeschaltet
am 2026-11-18, COMPLETE „N11").

Hier steht, wie wir arbeiten und was bewusst zurückgestellt ist. Nichts davon
ist eine zusätzliche Aufgabenliste — die eine Liste steht oben.

### So arbeiten wir

Ein Durchgang, immer gleich — das ist die Arbeitsweise, die sich in den
Audit-Wochen bewährt hat:

1. **Griff wählen** — aus der Reihenfolge oben, nicht nach Lust. Ein Paket,
   nicht drei.
2. **Bauen** — bei mehreren unabhängigen Paketen je ein Agent in eigenem
   Worktree; sie committen dort, aber mergen NICHT.
3. **Prüfen, nicht glauben** — jeden Agenten-Befund am Code nachlesen, bevor
   er gemerged wird. Erfahrung: einzelne Meldungen halten der Prüfung nicht
   stand, und ein Agent hat schon Dinge „gefixt", die keine Fehler waren.
4. **Grün herstellen** — `pnpm lint`, `pnpm -r test`, `pnpm typecheck` der
   betroffenen Apps, `pnpm check:manifests`. **Und CI ansehen**
   (`gh run list --branch main --limit 8`), nicht nur die lokale Konsole: der
   E2E-Job war über einen Tag rot, ohne dass es jemand merkte.
5. **Deployen + live nachmessen** — Build-SHA je Host, der konkrete Beweis für
   das Gefixte, `node scripts/ops/verify-tls.mjs`.
6. **Nachtragen** — erledigte Punkte nach
   [OPEN-ITEMS-COMPLETE.md](OPEN-ITEMS-COMPLETE.md) (mit der Zeile
   **Gelernt:**, wenn etwas nicht auf Anhieb ging), bei
   Architektur-Entscheidungen eine Zeile in
   [DECISION-LOG.md](DECISION-LOG.md) und ggf. CLAUDE.md. Dann melden und auf
   David warten (paketweise, kein Dauerlauf).
7. **Entscheidungen als strukturierte Fragen** (Davids Regel, 2026-08-04):
   Braucht ein Punkt eine Entscheidung von David, wird sie NIE als
   Fließtext-Frage versteckt und NIE still defaultet — sondern als
   Auswahl-Frage gestellt: konkrete Optionen, je mit ehrlichem Trade-off,
   die Empfehlung als erste Option und als solche markiert. Mehrere offene
   Entscheidungen werden gesammelt und in einem Rutsch gefragt; die
   Antworten wandern SOFORT ins betroffene Plan-Dokument, ins
   [DECISION-LOG.md](DECISION-LOG.md) und in die Zeile hier. Bewährt bei den
   sieben Discussions-Entscheidungen (§ 3.8): Minuten statt Pendeln.

### Was gerade live ist

Steht nicht mehr hier (der Absatz veraltete mit jeder Umbenennung). Hosts, Ports
und Projekte: [Hosts & Ports](content/2.architektur/6.hosts-und-ports.md) der
internen Doku. Was zuletzt fertig wurde: [OPEN-ITEMS-COMPLETE.md](OPEN-ITEMS-COMPLETE.md).

### Einzelheiten zu den offenen Punkten

Liegen seit dem 2026-11-21 nicht mehr in dieser Datei, sondern je Kürzel unter
[plans/offen/](plans/offen/README.md) — oder im Plan-Dokument, das die Zeile
oben verlinkt. Jede Zeile nennt in der Spalte „Details“, wo ihre Einzelheiten
stehen.

### Bewusst zurückgestellt (kein Aufgabenpunkt)

- **Reste nach gescheiterter Anlage oder Austragung** (Bahn 2, 2026-11-21):
  Entitlements ohne Register-Eintrag und halbe Marken-Anlagen werden seit
  Bahn 2 gemeldet statt verschwiegen, aber nicht automatisch gelöscht. Was ein
  Aufräumen bräuchte, steht in COMPLETE „Bahn 2 / Paket 1"; erst angehen, wenn
  die Protokoll-Zeilen dort je auftauchen.
- **Brand Design, zwei Nebenbefunde aus dem Audit (2026-09-09):** `aiComplete`
  loggt bei Anbieter-Fehlern weiter 300 Zeichen Rumpf (Text-Weg, nicht Teil des
  Audits; `aiVision`/`aiImage` schweigen); die 413-Antwort `reading_too_large` hat
  keinen eigenen UI-Satz (unter den Produkt-Deckeln 16 Bilder × 5 MB unerreichbar).
  Beim nächsten Griff an `aiComplete` mitnehmen.
- **„Taxes"-Seite** (U15-Runde 2026-08-13): Stripe `automatic_tax` rechnet die
  Steuer im Checkout — eine eigene Seite wäre eine Attrappe. Der Rest ist
  Runbook A2 § 2.4 (Konto-Default „inclusive" prüfen).
- **„Bulk-Logs"-Seite** (U15-Runde 2026-08-13): Aktivitäts- und
  Audit-Protokolle existieren; eine dritte Log-Ansicht ohne neuen Inhalt
  wäre Doppelpflege.
- **Geparkt mit Bedingung** (U15-Runde 2026-08-13): Bio/öffentliches Profil
  (erst wenn öffentliche Profile gewollt sind — heute bewusst nicht) ·
  API-Tokens (erst mit einer öffentlichen API-Story) · SSO (Enterprise-/
  Studio-Angebot) · E-Mail-Einstellungen je Community (erst mit eigenem
  Absender/SMTP je Kunde).

- **Flag-Registry statt `commentsEnabled`** — mittlerer Refactor der
  AppConfig-Typen, lohnt erst mit dem nächsten neuen Flag.
- **`useFormatCurrency`** bleibt als Baukasten-Vorhaltung (billing nutzt sie).
- **targetType-LOW-Residual** — kommt mit dem `comment_reports`-Modell.
- **Entwurfs-DATEIEN im Medien-Bucket** tragen nur den globalen Operator-Read:
  im Pool könnte die Redaktion einer Kunden-Site ihre eigenen Entwürfe nicht
  vorschauen. Kein Leck; Richtung (server-seitige Vorschau-Route) steht in
  `media/server/utils/mediaPermissions.ts`.
- **Eigenes og:image hochladen** — bewusst nicht gebaut, die Karte wird
  generiert.
- **Glocke auf `my.pukalani.app`** — dort gibt es heute nichts zu zeigen;
  kommt Pool-Billing (D1), braucht das Onboarding-Layout eine.
- **Gast-Kommentar in einer geschlossenen Community** bekommt `read(label:…)`
  und ist damit für seinen eigenen Verfasser unsichtbar — die ehrliche Folge
  daraus, dass Gast-Kommentare und „nur für Mitglieder" einander
  widersprechen. Wer es sauber will, schaltet `pukalani.comments.embed.guests`
  ab. (Aus dem C18-Abschluss übernommen.)
- **Inline-Embed ohne iframe** (eigener Sanitizer + CORS-Allowlist) und eine
  dedizierte `apps/embed-comments` — bewusst später, supervised.
- **Gebühr auf die Einnahmen der Kunden, Preis pro Mitglied, ein dritter
  „Köder"-Plan** — der Wettbewerbsvergleich rät von allen dreien ab: die
  Gebühr ist der meistkritisierte Mechanismus im ganzen Feld (8–14 % des
  Umsatzes gehen anderswo an die Plattform), und 0 % ist der eine Satz, der
  Pukalani unterscheidet.
- **Produkttour mit Sprechblasen und Kreditkarte in der Testphase** — für die
  Tour ist belegt, dass sie nichts verbessert (die Startliste aus U4 ist die
  Alternative, nicht ihre Vorstufe); auf die Karte verzichtet das ganze Feld
  außer einem Anbieter, und der wird dafür kritisiert.
- **Strang „Brand System" nach dem Brand-Check (Davids Entscheidung
  2026-09-05, DECISION-LOG):** sobald BC1 P6 (Ergebnisseite v2) steht, kommt
  NICHT das nächste Analyse-Feature, sondern in dieser Reihenfolge **BF1
  Foundation-Leseansicht (✅ 2026-09-07, COMPLETE) → Produkt 02 Brand Design
  (✅ 2026-09-09, COMPLETE) → Produkt 03 Book & Kit inkl.
  „Brand Context" (brand.md/brand.json/Tokens) — Strategie freigegeben
  2026-09-09, Eintrag `BK1`** → danach „Brand Extract" (URL-/Asset-Extraktion
  als Relaunch-Einstieg, Davids Entscheidung 2026-09-09: eigener Baustein NACH
  Book & Kit). Bewusst KEINE eigenen P-Nummern für den
  Strang — jedes Glied hat seinen Plan (BF1: archiv/BRAND-FOUNDATION-
  LESEANSICHT.md; 02: archiv/BRAND-DESIGN.md; 03: plans/BRAND-BOOK-KIT.md). Fünf Ebenen
  Discover → Audit → Compare → Build → Supply sind die Karte darüber.
