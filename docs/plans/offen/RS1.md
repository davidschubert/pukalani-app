# RS1 — Einzelheiten

> Einzelheiten zum offenen Punkt **RS1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**RS1 — Resend besser nutzen: was offen ist.** Erledigt und in COMPLETE:
(a) Tarif und Bremse, (b) Webhook, (c) + (d) Wächter und Idempotenz,
(e1) eigener Sende-Schlüssel für den Newsletter, (e2) DMARC für
`branding.supply`, (g) DMARC für `pukalani.app` (auch der Rest, `p=quarantine`), (h) engerer SMTP-Schlüssel,
und der Wechsel der Newsletter-Domain auf `newsletter.branding.supply`.
Offen:

- **(f) Rechtstexte.** Resend ist nach dem EU-US Data Privacy Framework
  zertifiziert, beide Domains senden aus eu-west-1. Der Satz dazu gehört in
  den Durchgang [DT1](DT1.md).
- **Zur Klärung: der Schlüssel „Branding Supply".** Vom 2026-11-21 11:25,
  „Full access", zuletzt am 2026-11-30 benutzt. Stand 2026-12-07 (Repo und
  Resend-Protokoll gelesen, keine Werte): im Repo steht er NIRGENDS (die
  Schlüssel der Apps heißen `pukalani-smtp-send`, `pukalani-budget-read`,
  `branding-newsletter-send`, `appwrite-projekte`, `produktions-waechter-…`;
  Runbook [RESEND-WEBHOOK.md](../../runbooks/RESEND-WEBHOOK.md) § 5/6).
  Im Protokoll der letzten Tage kommt er bei keiner API-Anfrage vor (nur der
  Budget-Schlüssel mit `GET /usage` und der Resend-Zugang dieser Sitzungen);
  SMTP-Mails zeigen den Schlüssel dort nicht. Er entstand 13 Minuten nach
  `appwrite-projekte` — vermutlich ein erster Versuch dafür. **Weg:** David
  schaut in Resend → API Keys → „Last used". Steht dort weiter der 30.11.
  (oder älter), ist er seit über einer Woche stumm: löschen, KEIN Ersatz
  nötig. Hat er sich bewegt, wird er noch gebraucht: dann Ersatz
  `sending_access` an die Domain, in die Stelle eintragen, erst danach den
  alten löschen. Nach dem Löschen: am nächsten Tag Resend-Protokoll und den
  Wächter ansehen (keine 401). Resend kann Rechte eines Schlüssels nicht
  nachträglich ändern.
  (`admin.pukalani` ist erledigt: gelöscht, COMPLETE „RS1 (Schlüssel)".)

Zur Kenntnis, kein Bau: Resend sperrt öffentlich gewordene Schlüssel selbst.
Unser Repo ist öffentlich: landet der SMTP-Schlüssel dort, fallen alle Mails
sofort aus. One-Click-Abmeldung (RFC 8058) bleibt ein eigenes Vorhaben,
Begründung im Kopf von `packages/core/server/utils/mailer.ts`.
