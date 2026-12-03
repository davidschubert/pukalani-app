# KM1 — Einzelheiten (erledigt 2026-12-03)

> Archiv: der Punkt **KM1** ist erledigt und steht in [OPEN-ITEMS-COMPLETE.md](../OPEN-ITEMS-COMPLETE.md) („KM1 abgeschlossen“). Die Tiefe (Zählungen, Umschalt-Liste) bleibt hier nachlesbar.


> Einzelheiten zum offenen Punkt **KM1** in [OPEN-ITEMS.md](../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**KM1 — Günstigeres Textmodell ansehen (Rest der Vorschläge nach dem KI-Alarm vom 2026-11-18).**
Der Alarm (Issue 401) war ein falscher: der Anbieter führt die
Europa-Endpunkte jetzt in einer zweiten Liste, die Aufrufe liefen die ganze
Zeit (COMPLETE „KA1"). Von den Vorschlägen danach ist (a) gebaut, (b)
abgelehnt und (e) gebaut (COMPLETE „KM1 a" und „KM1 e"). Offen:

- **(c) Günstigeres Textmodell — umgestellt, offen ist nur das Beobachten.**
  branding.supply läuft seit 2026-11-25 mit `anthropic/claude-haiku-5.5`
  (COMPLETE „KM1 c2"), der Pool seit 2026-11-30 (COMPLETE „KM1 c3"):
  der Leitstand hat `app_config.aiModel` per `PATCH /api/admin/config` auf
  `demo.pukalani.app` gesetzt, Antwort `aiModelCheck: 'ok'`. Am selben Tag
  hat er auch `ticketsAiModel` auf admin.pukalani.app umgestellt. `reviewModel`
  und die Ticket-Auswahl stehen im Code auf Haiku 5.5 (Ergebnisse:
  [Plan](../plans/KI-TEXTMODELL-WECHSEL.md), „Lauf vom 2026-11-30").
  Offen: `pnpm ops:ai-models` und ein paar Tage die KI-Ausfälle beobachten.

  **Umschalt-Liste** (Wert jeweils `anthropic/claude-haiku-5.5`; das
  Speichern prüft die EU-Endpunkte selbst, Antwort `aiModelCheck: 'ok'`).
  Leer heißt Build-Vorgabe Haiku 4.5.

  | Deployment | Was die KI dort tut | Schalter | Wie umlegen | Rückweg |
  | --- | --- | --- | --- | --- |
  | Pool: `account.pukalani.app`, `demo.`, `comments.`, jeder `*.pukalani.app` und jede Kundendomain (`apps/platform`, Projekt `account`, EINE Zeile für alle) | UGC-Übersetzen (5 Inhaltsarten), Seiten- und Kategorie-Übersetzen, Moderations-Hilfe | `app_config.aiModel` | **erledigt 2026-11-30** (Leitstand, `PATCH /api/admin/config` auf `demo.pukalani.app`). Bis KH1 ging das NUR so: auf dem Kontroll-Host gab die Route 404, auf einem Mieter-Host gab es die Seite nicht. Nach dem Ausliefern von KH1: Config-Seite `/dashboard/admin/config` auf `account.pukalani.app` mit Betreiber-Konto | Feld leeren (`aiModel: ""`), Seite oder `PATCH` |
  | `admin.pukalani.app` (`apps/control`, Projekt `admin`) | Ticket-Triage | `app_config.ticketsAiModel` (schlägt `aiModel`) | **erledigt 2026-11-30** (Leitstand, gegen 11:00 UTC: Ticket-Board → Board-Einstellungen, von `anthropic/claude-haiku-4.5` auf `anthropic/claude-haiku-5.5`; `GET /api/tickets/settings` danach `model: anthropic/claude-haiku-5.5`). Die Config-Seite zeigt `aiModel` dort NICHT (`pukalani.ai.enabled` aus, wie auf branding.supply) | „Auf Standard zurücksetzen" im selben Dialog |
  | branding.supply (`apps/branding`, Projekt `branding`) | Markenberater, Marke, Insights, Marktbericht | `app_config.aiModel` | **erledigt 2026-11-25** | Feld leeren über `PATCH /api/admin/config` |
  | Marken-Review Stufe 1 und Marktvergleich-Extraktion (branding.supply) | Urteil über eine geschlossene Sitzung, Felder aus Websites | `pukalani.brand.ai.reviewModel` (Code, kein Schalter) | kommt mit dem Ausliefern dieses Stands | im Code auf `anthropic/claude-haiku-4.5`, ausliefern |

  Ohne Text-KI: Studio-Site (`apps/portfolio`), Landing, Hilfe, photos.
- **(d) Zur Kenntnis.** Der Anbieter bietet „nur Europa" inzwischen auch als
  eigene Adresse an (in einem teureren Tarif). Nötig ist das nicht, solange
  die Bindung je Aufruf greift — und das ist am 2026-11-18 gemessen. Ob auf
  Production in der Datenbank eines Deployments ein anderes Modell steht,
  hat niemand nachgesehen; dafür bräuchte es Davids Ja.
