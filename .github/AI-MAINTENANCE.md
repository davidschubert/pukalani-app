# Pukalani App: KI-Wartungsautomatisierung

Stand: 25. Dezember 2026. Workflow auf `main`, Label angelegt, Föderation
eingetragen. **Noch kein Lauf mit Modell-Aufruf:** es fehlt das
Guthaben (Schritt 3). Kein autonomer Merge und kein automatisches
Deployment.
Auftrag: Issue #719.

## Umfang

- Auslöser: das Label `ai-implement-approved`, von `davidschubert` auf einem
  selbst erstellten, offenen Issue mit dem Label `dependencies` vergeben.
  Ältere, schon freigegebene Issues startet der Eigentümer von Hand
  (`workflow_dispatch` mit der Issue-Nummer, nur auf `main`).
- Claude ändert ausschließlich Versionsangaben vorhandener Abhängigkeiten.
  Zweig und Draft-PR legt danach der Workflow selbst an, nicht Claude.
- Bestehende Gates auf `main` (Test, Lint, Typecheck, E2E, Bühne usw.)
  bleiben unverändert.
- Automatisches Codex-Review ist eine **separate Kontoeinstellung** und wird
  nicht durch diesen Workflow aktiviert.
- Keine automatische Rückkopplung von Reviews nach Claude in Phase 1. Dafür
  ist ein separater, gegen fremde Kommentare gehärteter Workflow notwendig.

## Ablauf: fünf Jobs

| Job | Rechte | Modell-Zugang | Aufgabe |
|---|---|---|---|
| `gate` | issues: read, pull-requests: read | nein | Föderation eingetragen? Auslöser ist der Eigentümer (Admin, Mensch)? Issue vom Eigentümer, offen, Labels `dependencies` + `ai-implement-approved`, keine Alarm-Labels? Kein offener und kein gemergter PR nennt `#<nr>`? Schreibt den Auftrag (Issue-Text + Übersicht, **ohne Kommentare**). |
| `agent` | contents: read, issues: read, id-token: write | ja (OIDC) | Claude Code ohne Shell und ohne Netz; darf nur lesen und `pnpm-workspace.yaml` bzw. `package.json` bearbeiten. Anweisungen: `.github/claude/deps-auftrag.md`. Nur die Manifeste reisen als Patch weiter. |
| `lock` | contents: read | nein | Zaun `scripts/deps-agent-scope.mjs` **vor** jedem `pnpm`, dann Lockfile mit `--ignore-scripts` und Drei-Tage-Frist (`minimumReleaseAge=4320`). |
| `test` | contents: read | nein | Installiert und testet die betroffenen Pakete (`test`, `typecheck`, `check:single-copy`). Ohne Cache; nur das Job-Ergebnis zählt. |
| `pull-request` | contents/pull-requests/issues: write | nein | Prüft den Zaun erneut, sucht nach schlüsselförmigem Text, legt Zweig `claude/issue-<nr>-<lauf>` und Draft-PR an, kommentiert das Issue. Installiert nichts. |

Der **Zaun** erlaubt nur: geänderte `pnpm-workspace.yaml` (gleiche
Zeilenzahl, nur Kommentare oder Versionen unter `catalog`/`catalogs`/
`overrides`) und `package.json`-Dateien (nur Werte vorhandener
Abhängigkeiten, semver → semver). Kein neues Paket, keine Skripte, keine
Quelle wie `git+`/`file:`/`link:`, keine neue Datei. Test:
`packages/core/tests/depsAgentScope.test.ts`.

## Einmalige Freischaltung durch den Kontoinhaber

1. **Nicht sofort mergen:** Zuerst Actions, Berechtigungen und diese Datei
   prüfen; ausschließlich dem `main`-Workflow vertrauen.
2. **Erledigt 2026-12-12** (Workspace „KI-Wartung", Dienstkonto und Regel
   `pukalani-ki-wartung`, Ereignisse per CEL auf `issues` und
   `workflow_dispatch` begrenzt, zusätzlich `repository_id` und
   `repository_owner_id`). In der [Claude Console](https://console.anthropic.com/) Workload Identity
   Federation einrichten: Issuer `https://token.actions.githubusercontent.com`,
   Audience `https://api.anthropic.com` (Vorgabe der Action), eigenes
   Service-Konto mit eigenem Workspace und Ausgabenlimit. Die Regel nur für
   diese Claims zulassen, ohne Platzhalter:
   - `repository` = `davidschubert/pukalani-app`
   - `ref` = `refs/heads/main`
   - `workflow_ref` = `davidschubert/pukalani-app/.github/workflows/ai-maintenance.yml@refs/heads/main`
   - `sub` = `repo:davidschubert/pukalani-app:ref:refs/heads/main` (der Job
     hat bewusst keine Umgebung; mit Umgebung hieße der Claim anders)
3. **Erledigt 2026-12-12:** die Kennungen stehen im Block `env:` oben in
   `.github/workflows/ai-maintenance.yml` (Organisation, Service-Konto,
   Föderations-Regel, Workspace). Im Workspace „KI-Wartung" gilt seit
   2026-12-25 ein Limit von 20 $ im Monat. Offen: Guthaben aufladen. Die Kennungen sind keine Zugangsdaten; der Workflow braucht
   kein gespeichertes Secret.
4. Bei GitHub (Settings → Actions → General) „Allow GitHub Actions to create
   and approve pull requests" einschalten — sonst scheitert der Draft-PR.
   **Erledigt.** Dort steht auch die Liste der erlaubten Actions. Sie nennt
   seit 2026-12-25 genau zwei fremde Commits: `anthropics/claude-code-action`
   und `oven-sh/setup-bun` (nutzt die Claude-Action intern). **Wer die
   Claude-Action hebt, zieht beide Einträge nach**, den zweiten aus deren
   `action.yml` — sonst endet der Lauf mit `startup_failure`, ohne Job und
   ohne Protokoll.
5. **Erledigt 2026-12-16.** Das Label `ai-implement-approved` anlegen. **Erst nach** Schritt 2 und 3
   und nach dem Merge dieses Workflows.
6. [Codex Code Review](https://developers.openai.com/codex/cloud/code-review)
   mit dem Repository verbinden und automatisches PR-Review einschalten.
   Prüfen, ob Codex auch Draft-PRs prüft; sonst den PR zur Prüfung auf
   „Ready for review" stellen. Zuerst an einem unverfänglichen PR testen.
7. **Erledigt 2026-12-25: Funktionstest der Sperren mit #707**, von Hand
   gestartet. Das Issue ist geschlossen und durch #718 umgesetzt: `gate` grün,
   alle weiteren Jobs übersprungen, kein Modell-Aufruf, kein PR. Für einen
   Durchlauf bis zum Draft-PR ein neues, kleines Abhängigkeits-Issue nehmen.
8. Bei einem echten Lauf kontrollieren: Lauf ohne Geheimnisse im Protokoll,
   Draft-PR, CI-Gates (der PR muss dafür einmal geschlossen und wieder
   geöffnet werden — PRs aus dem Workflow-Token starten keine Workflows),
   Codex-Review, **keine** automatische Zusammenführung.

## Sicherheitsgrenzen

- Issue-Text bleibt untrusted Input, auch vom Eigentümer. GitHub-Events und
  Markdown werden nie als Shellcode eingebaut (nur über `env:`, gequotet).
  Kommentare gehen nicht in den Auftrag.
- Selbst ein gelungener Prompt-Angriff kann nur Versionen **vorhandener**
  Abhängigkeiten ändern: das prüft der Zaun, nicht das Modell.
- Der Job mit Modell-Zugang installiert, baut und startet nichts aus dem
  Projekt (SEC-042). Paket-Code läuft nur in `test`, ohne Modell-Zugang.
- Ohne `github_token` tauschte die Action das OIDC-Token gegen ein
  App-Token mit Schreibrecht. Deshalb bekommt sie das Workflow-Token mit
  Leserecht; geschrieben wird nur im Job `pull-request`.
- Ein OIDC-Token ist kurzlebig, aber **trotzdem ein mächtiges Credential**.
  Die Föderations-Regel ist die eigentliche Grenze (Schritt 2).
- Keine Sicherheitsbefunde oder Produktionsdetails in öffentlichen
  Issue-/PR-Kommentaren. Alarm-Issues (`geheimnis-alarm`,
  `produktions-alarm`) bleiben außerhalb dieses Workflows.

## Restrisiken

- Die Action installiert ihre eigenen Module und Claude Code neben dem
  OIDC-Recht — kein Projekt-Code, über den Commit festgenagelt.
- Im Job `test` läuft neuer Paket-Code im Cache-Bereich von `main`; der Job
  nutzt keinen Cache, das Laufzeit-Token des Runners könnte aber grundsätzlich
  einen schreiben.
- Die Lese-Sperren für Claude sind Pfad-Regeln, kein Sandkasten; die Suche
  nach schlüsselförmigem Text vor dem PR ist das zweite Netz.

## Einschränkungen

- Das automatische Review erledigt ein separat aktivierter Codex-Dienst.
- Die Workflow-Datei allein beweist weder einen erfolgreichen Claude-Lauf
  noch ein erfolgreiches Codex-Review.
