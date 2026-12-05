# RS1 — Einzelheiten

> Einzelheiten zum offenen Punkt **RS1** in [OPEN-ITEMS.md](../../OPEN-ITEMS.md).
> Die Liste dort bleibt die EINE Liste; hier steht nur die Tiefe dazu.
> Ist der Punkt erledigt, zieht der Eintrag nach
> [OPEN-ITEMS-COMPLETE.md](../../OPEN-ITEMS-COMPLETE.md) und diese Datei wird gelöscht.

**RS1 — Resend besser nutzen: was offen ist.** Erledigt und in COMPLETE:
(a) Tarif und Bremse, (b) Webhook, (c) + (d) Wächter und Idempotenz,
(e1) eigener Sende-Schlüssel für den Newsletter, (e2) DMARC für
`branding.supply`, (g) DMARC für `pukalani.app`, (h) engerer SMTP-Schlüssel,
und der Wechsel der Newsletter-Domain auf `newsletter.branding.supply`.
Offen:

- **(f) Rechtstexte.** Resend ist nach dem EU-US Data Privacy Framework
  zertifiziert, beide Domains senden aus eu-west-1. Der Satz dazu gehört in
  den Durchgang [DT1](DT1.md).
- **(g) Rest.** DMARC für `pukalani.app` nach ein paar Wochen sauberer
  Berichte auf `p=quarantine` stellen.
- **Zur Klärung: der Schlüssel „Branding Supply".** Vom 2026-11-21, „Full
  access", zuletzt am 2026-11-30 benutzt, Zweck nirgends belegt (SMTP-Mails
  zeigen den Schlüssel in Resends Logs nicht). Bleibt stehen. Sobald klar ist,
  wo er steckt: im Runbook [RESEND-WEBHOOK.md](../../runbooks/RESEND-WEBHOOK.md)
  eintragen und gegen einen engen Sende-Schlüssel tauschen.
  (`admin.pukalani` ist erledigt: gelöscht, COMPLETE „RS1 (Schlüssel)".)

Zur Kenntnis, kein Bau: Resend sperrt öffentlich gewordene Schlüssel selbst.
Unser Repo ist öffentlich: landet der SMTP-Schlüssel dort, fallen alle Mails
sofort aus. One-Click-Abmeldung (RFC 8058) bleibt ein eigenes Vorhaben,
Begründung im Kopf von `packages/core/server/utils/mailer.ts`.
