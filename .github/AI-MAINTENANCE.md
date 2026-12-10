# Pukalani App: KI-Wartungsautomatisierung

Stand: 11. Dezember 2026. **Nicht produktiv aktiviert.** Dieser PR ist ein
kontrolliertes Gerüst. Kein autonomer Merge und kein automatisches Deployment.

## Umfang

- Ein von `davidschubert` persönlich auf einem selbst erstellten, offenen
  Issue vergebenes Label `ai-implement-approved` triggert die Umsetzung.
- Claude Code erstellt ausschließlich einen separaten Branch und Draft-PR.
- Bestehende Gates auf `main` (Test, Lint, Typecheck, E2E, Bühne usw.)
  bleiben unverändert.
- Automatisches Codex-Review ist eine **separate Kontoeinstellung** und wird
  nicht durch diesen Workflow aktiviert.
- Keine automatische Rückkopplung von Reviews nach Claude in Phase 1. Dafür
  ist ein separater, gegen fremde Kommentare gehärteter Workflow notwendig.

## Einmalige Freischaltung durch den Kontoinhaber

1. **Nicht sofort mergen:** Zuerst GitHub Actions, externe Actions und
   Berechtigungen prüfen; ausschließlich dem `main`-Workflow vertrauen.
2. In [Claude Console](https://console.anthropic.com/) Workload Identity
   Federation einrichten: GitHub-Issuer
   `https://token.actions.githubusercontent.com`, OIDC-Audience
   `https://api.anthropic.com`, eigenes Service-Konto und enge Federation-Regel.
   Issuer, Repository, **konkreten Workflow** und `refs/heads/main`
   als erlaubte Claims prüfen. Keine Wildcards für andere Repositories
   oder Workflows zulassen.
3. In `.github/workflows/ai-maintenance.yml` die drei ausdrücklich
   gekennzeichneten Platzhalter für Organization-ID, Service-Account-ID
   und Federation-Rule-ID anhand der eigenen Anthropic-Konfiguration
   ersetzen. Diese IDs sind keine API-Schlüssel. Vor der ersten Freigabe
   abgleichen, dass keine statischen Anthropic-Zugangsdaten erforderlich sind.
4. Über GitHub Labels das neue Label `ai-implement-approved` anlegen.
   **Erst nach** Schritt 2 und 3 und nach Freigabe/Merge des Workflow-PR.
   Bis dahin kann kein bestehendes Issue den Workflow durch dieses Label starten.
5. [Codex Code Review](https://developers.openai.com/codex/cloud/code-review)
   mit dem Repository verbinden und automatisches PR-Review einschalten.
   Zuerst an einem unverfänglichen PR testen. Prüfen, ob ein Review
   öffentlich sichtbar ist: sicherheitssensible PRs hiervon ausschließen.
6. Erstes Pilot-Issue: [#707](https://github.com/davidschubert/pukalani-app/issues/707).
   Den Autor, die nicht sensible Zielsetzung und bestehende PR-Abdeckung
   erneut prüfen. Dann als `davidschubert` das Label vergeben.
7. Kontrollieren: Action-Lauf gestartet, Task ohne Geheimnisse, Draft-PR,
   CI-Gates, Codex-Review, **keine** automatische Zusammenführung.
   Label bei Problemen nicht erneut vergeben, bevor der Lauf geprüft ist.

## Sicherheitsgrenzen

- Das Issue kann Anweisungen oder Links enthalten. Sie bleiben untrusted
  Input; GitHub-Events und Markdown werden niemals als Shellcode eingebaut.
- Nur das **gleichzeitige Vorliegen** von Besitzer als Issue-Autor,
  Besitzer als Label-Akteur und passendem Freigabe-Label erfüllt den Trigger.
  `dependencies` allein ist nie ein Freigabe-Label.
- Keine Trigger auf beliebige Kommentare, untrusted Pull Requests oder
  fremde Forks. Kein statischer API-Key, keine Workflow-Umgebung mit Secrets.
- Die Claude-Action wird über einen unveränderlichen Commit referenziert;
  die aktuelle Identität muss vor Inbetriebnahme gegen den Hersteller
  gegengeprüft werden.
- Ein OIDC-Token ist kurzlebig, aber **trotzdem ein mächtiges Credential**.
  Die Federation-Regel muss explizit auf dieses Repository und diesen
  Workflow in `main` begrenzt werden.
- Ohne positive Ergebnisse von `check:workflows`, `pnpm check` und den
  vorhandenen CI-Gates **nicht** aktivieren.
- Keine Sicherheitsbefunde oder Produktionsdetails in öffentlichen
  Issue-/PR-Kommentaren. Sicherheitsaufträge bleiben außerhalb dieses
  öffentlichen Workflows.

## Einschränkungen

- Diese ChatGPT-Unterhaltung wird nicht automatisch bei GitHub-Ereignissen
  fortgeführt. Das automatische Review erledigt ein separat aktivierter
  Codex-Dienst.
- Ohne eingerichtete Anthropic-Föderation und das separate Freigabe-Label
  ist der Workflow absichtlich nicht nutzbar.
- Die Workflow-Datei allein beweist weder einen erfolgreichen Claude-Lauf
  noch ein erfolgreiches Codex-Review.
