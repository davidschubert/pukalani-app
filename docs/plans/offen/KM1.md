# KM1 — Einzelheiten

> Einzelheiten zum offenen Punkt **KM1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**KM1 — Günstigeres Textmodell ansehen (Rest der Vorschläge nach dem KI-Alarm vom 2026-11-18).**
Der Alarm (Issue 401) war ein falscher: der Anbieter führt die
Europa-Endpunkte jetzt in einer zweiten Liste, die Aufrufe liefen die ganze
Zeit (COMPLETE „KA1"). Von den Vorschlägen danach ist (a) gebaut, (b)
abgelehnt und (e) gebaut (COMPLETE „KM1 a" und „KM1 e"). Offen:

- **(c) Günstigeres Textmodell — Code fertig, offen sind zwei Klicks.**
  branding.supply läuft seit 2026-11-25 mit `anthropic/claude-haiku-5.5`
  (COMPLETE „KM1 c2"). Am 2026-11-30 (Davids Ja: „ja km1 los und alles
  weitere auch") liefen die UGC- und Seiten-Probe grün, `reviewModel` und die
  Ticket-Auswahl stehen im Code auf Haiku 5.5 (Ergebnisse:
  [Plan](../../plans/KI-TEXTMODELL-WECHSEL.md), „Lauf vom 2026-11-30").
  Offen: die zwei Datenbank-Schalter unten. Production ändert keine Session
  von sich aus; den Klick macht der Leitstand oder David.

  **Umschalt-Liste** (Wert jeweils `anthropic/claude-haiku-5.5`; das
  Speichern prüft die EU-Endpunkte selbst, Antwort `aiModelCheck: 'ok'`).
  Was heute in der Datenbank steht, sagt das Repo nicht — vorher lesen
  (`GET /api/admin/config` bzw. die Ticket-Einstellungen); leer heißt
  Build-Vorgabe Haiku 4.5.

  | Deployment | Was die KI dort tut | Schalter | Wie umlegen | Rückweg |
  | --- | --- | --- | --- | --- |
  | Pool: `account.pukalani.app`, `demo.`, `comments.`, jeder `*.pukalani.app` und jede Kundendomain (`apps/platform`, Projekt `account`, EINE Zeile für alle) | UGC-Übersetzen (5 Inhaltsarten), Seiten- und Kategorie-Übersetzen, Moderations-Hilfe | `app_config.aiModel` | Config-Seite `/dashboard/admin/config` auf dem Kontroll-Host `account.pukalani.app` mit Betreiber-Konto, Feld „KI-Modell (Laufzeit-Override)" (`pukalani.ai.enabled` ist dort an), oder `PATCH /api/admin/config` mit `aiModel` | Feld leeren (`aiModel: ""`) |
  | `admin.pukalani.app` (`apps/control`, Projekt `admin`) | Ticket-Triage | `app_config.ticketsAiModel` (schlägt `aiModel`) | Ticket-Board → Einstellungen → Modell wählen (nach dem Ausliefern steht 5.5 oben in der Liste, vorher eintippen). Die Config-Seite zeigt `aiModel` dort NICHT (`pukalani.ai.enabled` aus, wie auf branding.supply) | „Zurücksetzen" im selben Dialog |
  | branding.supply (`apps/branding`, Projekt `branding`) | Markenberater, Marke, Insights, Marktbericht | `app_config.aiModel` | **erledigt 2026-11-25** | Feld leeren über `PATCH /api/admin/config` |
  | Marken-Review Stufe 1 und Marktvergleich-Extraktion (branding.supply) | Urteil über eine geschlossene Sitzung, Felder aus Websites | `pukalani.brand.ai.reviewModel` (Code, kein Schalter) | kommt mit dem Ausliefern dieses Stands | im Code auf `anthropic/claude-haiku-4.5`, ausliefern |

  Ohne Text-KI: Studio-Site (`apps/portfolio`), Landing, Hilfe, photos.
  Danach `pnpm ops:ai-models` (prüft die konfigurierten Slugs samt
  `ticketsAiModel`) und ein paar Tage die KI-Ausfälle beobachten.
- **(d) Zur Kenntnis.** Der Anbieter bietet „nur Europa" inzwischen auch als
  eigene Adresse an (in einem teureren Tarif). Nötig ist das nicht, solange
  die Bindung je Aufruf greift — und das ist am 2026-11-18 gemessen. Ob auf
  Production in der Datenbank eines Deployments ein anderes Modell steht,
  hat niemand nachgesehen; dafür bräuchte es Davids Ja.
