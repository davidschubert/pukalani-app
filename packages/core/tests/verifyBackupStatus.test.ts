import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { BACKUP_LINE, SOURCES, evaluateBackupLine } from '../../../scripts/ops/verify-backup-status.mjs'

/**
 * DS1 a (2026-12-02): der Produktions-Wächter liest auch den Stand des
 * Docker-Server-Backups. Geprüft werden die Regel (pur), das neue Tor auf dem
 * Docker-Server (echtes bash gegen eine Stand-Datei), dass beide Tore für
 * dieselbe Stand-Datei dieselbe Zeile ausgeben, und dass der Workflow beide
 * Backups über dieselbe Auswertung liest. Den Titel „(Probealarm)" für
 * `backup_drill` hält `alarmIssue.test.ts` (jeder `*_drill`-Schalter).
 */
const REPO = join(__dirname, '..', '..', '..')
const SCRIPT = join(REPO, 'scripts', 'ops', 'verify-backup-status.mjs')
const DOCKER_GATE = join(REPO, 'ops', 'docker-apps-gate.sh')
const APPWRITE_GATE = join(REPO, 'ops', 'appwrite-cert-gate.sh')
const WORKFLOW = readFileSync(join(REPO, '.github', 'workflows', 'production-watch.yml'), 'utf8')

const dir = mkdtempSync(join(tmpdir(), 'backup-status-'))
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function line(result: 'ok' | 'fehler', age: number | 'nie', step = result === 'ok' ? 'fertig' : 'abgleich'): string {
  return `backup ergebnis=${result} schritt=${step} alter_stunden=${age} groesse_mb=6 dateien=13`
}

describe('Regel: Stand-Zeile eines Backups', () => {
  for (const source of ['appwrite', 'docker-apps'] as const) {
    describe(source, () => {
      it('grün: guter Lauf dieser Nacht', () => {
        const result = evaluateBackupLine(line('ok', 1), { source, maxAgeHours: 6 })
        expect(result.red).toEqual([])
        expect(result.ok).toContain('in Ordnung: letzter guter Lauf vor 1 h (erlaubt: 6 h)')
      })

      it('rot: der letzte Lauf ist gescheitert, mit Schritt und Runbook', () => {
        const { red, ok } = evaluateBackupLine(line('fehler', 1, 'pruefung-box'), { source, maxAgeHours: 6 })
        expect(ok).toBeNull()
        expect(red).toHaveLength(1)
        expect(red[0]).toContain('GESCHEITERT (Schritt: pruefung-box)')
        expect(red[0]).toContain(SOURCES[source].runbook)
      })

      it('ausgeblieben: der letzte gute Lauf ist zu alt; an der Grenze noch grün', () => {
        expect(evaluateBackupLine(line('ok', 6), { source, maxAgeHours: 6 }).red).toEqual([])
        const red = evaluateBackupLine(line('ok', 27), { source, maxAgeHours: 26 }).red
        expect(red).toHaveLength(1)
        expect(red[0]).toContain('27 h alt (erlaubt: 26 h) — der Lauf ist ausgeblieben')
      })

      it('gescheitert UND ausgeblieben ⇒ beide Sätze', () => {
        expect(evaluateBackupLine(line('fehler', 30), { source, maxAgeHours: 26 }).red).toHaveLength(2)
      })

      it('noch nie ein guter Lauf ⇒ rot', () => {
        expect(evaluateBackupLine(line('fehler', 'nie', 'vorpruefung'), { source, maxAgeHours: 26 }).red.at(-1)).toContain('noch NIE einen guten Lauf')
      })

      it('keine Zeile in der festen Form (Tor fehlt, Server stumm, fremder Text) ⇒ rot', () => {
        for (const bad of ['', 'backup ergebnis=unbekannt', `${line('ok', 1)} /home/ploi`, 'Permission denied (publickey).']) {
          const { red } = evaluateBackupLine(bad, { source, maxAgeHours: 26 })
          expect(red).toHaveLength(1)
          expect(red[0]).toContain('kein lesbarer Stand')
          expect(red[0]).not.toContain('/home/ploi')
        }
      })

      it('Probealarm (Schwelle −1): auch ein frischer Lauf ist rot, jeder Satz trägt PROBEALARM', () => {
        const { red } = evaluateBackupLine(line('ok', 0), { source, maxAgeHours: -1 })
        expect(red).toHaveLength(1)
        expect(red[0]).toMatch(/^PROBEALARM — /)
      })
    })
  }

  it('die Sätze nennen den richtigen Server', () => {
    expect(evaluateBackupLine('', { source: 'docker-apps', maxAgeHours: 6 }).red[0]).toContain('Docker-Server')
    expect(evaluateBackupLine('', { source: 'appwrite', maxAgeHours: 6 }).red[0]).toContain('Appwrite-Server')
  })
})

describe('Aufruf als Skript', () => {
  const run = (args: string[]) => {
    const findings = join(dir, `befunde-${Math.random().toString(36).slice(2)}.txt`)
    const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', PUKALANI_FINDINGS_FILE: findings } })
    const written = existsSync(findings) ? readFileSync(findings, 'utf8') : ''
    return { code: result.status, out: result.stdout, err: result.stderr, written }
  }

  it('grün ⇒ Exit 0, die Zeile steht im Protokoll, kein Befund', () => {
    const result = run(['--quelle', 'docker-apps', '--line', line('ok', 1), '--max-age', '6'])
    expect(result.code).toBe(0)
    expect(result.out).toContain(line('ok', 1))
    expect(result.written).toBe('')
  })

  it('rot ⇒ Exit 1 und der Satz landet in der Befund-Datei fürs Issue', () => {
    const result = run(['--quelle', 'docker-apps', '--line', line('fehler', 30), '--max-age', '26'])
    expect(result.code).toBe(1)
    expect(result.written.trim().split('\n')).toHaveLength(2)
  })

  it('eine Zeile in fremder Form kommt NICHT ins Protokoll', () => {
    const result = run(['--quelle', 'appwrite', '--line', 'geheim /home/ploi/backup', '--max-age', '6'])
    expect(result.code).toBe(1)
    expect(result.out).not.toContain('/home/ploi')
  })

  it('falscher Aufruf ⇒ Exit 2', () => {
    expect(run(['--quelle', 'nirgends', '--line', '', '--max-age', '6']).code).toBe(2)
    expect(run(['--quelle', 'appwrite', '--line', '']).code).toBe(2)
  })
})

describe('ops/docker-apps-gate.sh', () => {
  const now = () => Math.floor(Date.now() / 1000)
  const gate = (script: string, content: string | null, word = 'backup-status', viaSsh = false) => {
    const file = join(dir, `last-run-${Math.random().toString(36).slice(2)}`)
    if (content !== null) writeFileSync(file, content)
    const env = { ...process.env, BACKUP_STATE_FILE: file, SSH_ORIGINAL_COMMAND: viaSsh ? word : '' }
    const result = spawnSync('bash', viaSsh ? [script] : [script, word], { encoding: 'utf8', env })
    return { code: result.status, out: `${result.stdout}${result.stderr}` }
  }

  it('guter Lauf ⇒ genau eine Zeile in der festen Form', () => {
    const { code, out } = gate(DOCKER_GATE, `last_result=ok\nlast_step=fertig\nlast_ok_epoch=${now() - 3600 - 60}\nlast_ok_stamp=2026-12-02-031500\nlast_ok_bytes=6291456\nlast_ok_files=13\n`)
    expect(code).toBe(0)
    expect(out).toBe('backup ergebnis=ok schritt=fertig alter_stunden=1 groesse_mb=6 dateien=13\n')
    expect(out.trim()).toMatch(BACKUP_LINE)
  })

  it('gescheiterter Lauf ⇒ Schritt und Alter des letzten guten', () => {
    const { out } = gate(DOCKER_GATE, `last_result=fehler\nlast_step=chatwoot-postgres\nlast_ok_epoch=${now() - 30 * 3600}\nlast_ok_bytes=1048576\nlast_ok_files=13\n`)
    expect(out).toBe('backup ergebnis=fehler schritt=chatwoot-postgres alter_stunden=30 groesse_mb=1 dateien=13\n')
  })

  it('noch nie ein guter Lauf ⇒ „nie"', () => {
    expect(gate(DOCKER_GATE, 'last_result=fehler\nlast_step=vorpruefung\n').out).toBe('backup ergebnis=fehler schritt=vorpruefung alter_stunden=nie groesse_mb=0 dateien=0\n')
  })

  it('reicht nichts durch, was nicht wie ein Wort oder eine Zahl aussieht; ohne Datei Exit 6', () => {
    for (const content of ['last_result=ok; rm -rf /\nlast_step=$(id)\n', 'last_result=ok\nlast_step=/home/ploi/geheim\n', null]) {
      const { code, out } = gate(DOCKER_GATE, content)
      expect(code).toBe(6)
      expect(out).toBe('backup ergebnis=unbekannt\n')
    }
  })

  it('mit festem Befehl: das Wort kommt aus SSH_ORIGINAL_COMMAND, jedes andere ⇒ Exit 64', () => {
    expect(gate(DOCKER_GATE, 'last_result=fehler\nlast_step=abgleich\n', 'backup-status', true).out).toContain('ergebnis=fehler')
    for (const word of ['cat /etc/passwd', 'probe', 'renew', 'sums', 'backup-status; id', '']) {
      const { code, out } = gate(DOCKER_GATE, null, word, true)
      expect(code).toBe(64)
      expect(out).toBe('Abgelehnt: erlaubt ist backup-status.\n')
    }
  })

  it('gibt für dieselbe Stand-Datei dieselbe Zeile aus wie das Tor auf appwrite-prod', () => {
    const states = [
      `last_result=ok\nlast_step=fertig\nlast_ok_epoch=${now() - 5 * 3600}\nlast_ok_bytes=31457280\nlast_ok_files=11\n`,
      `last_result=fehler\nlast_step=abgleich\nlast_ok_epoch=${now() - 40 * 3600}\nlast_ok_bytes=0\nlast_ok_files=0\n`,
      'last_result=fehler\nlast_step=vorpruefung\n',
      'kaputt\n',
    ]
    for (const state of states) expect(gate(DOCKER_GATE, state)).toEqual(gate(APPWRITE_GATE, state))
  })
})

describe('Workflow: beide Backups, eine Auswertung', () => {
  it('fragt das Wort als Literal und reicht die Zeile an dieselbe Auswertung', () => {
    expect(WORKFLOW).toContain('line="$(ssh appwrite-prod backup-status 2>/dev/null)" || true')
    expect(WORKFLOW).toContain('node scripts/ops/verify-backup-status.mjs --quelle appwrite --line "$line" --max-age "$MAX_AGE_HOURS"')
    expect(WORKFLOW).toContain('line="$(ssh docker-apps backup-status 2>/dev/null)" || true')
    expect(WORKFLOW).toContain('node scripts/ops/verify-backup-status.mjs --quelle docker-apps --line "$line" --max-age "$MAX_AGE_HOURS"')
  })

  it('beide Schritte haben dieselbe Schwelle und denselben Probealarm', () => {
    const thresholds = [...WORKFLOW.matchAll(/^ {10}MAX_AGE_HOURS: (.+)$/gm)].map(match => match[1])
    expect(thresholds).toEqual([
      "${{ inputs.backup_drill && '-1' || (github.event_name == 'schedule' && '6' || '26') }}",
      "${{ inputs.backup_drill && '-1' || (github.event_name == 'schedule' && '6' || '26') }}",
    ])
  })

  it('die Adresse des Docker-Servers steht nur als Secret im Workflow', () => {
    expect(WORKFLOW).toContain('DOCKER_APPS_SERVER: ${{ secrets.DOCKER_APPS_SERVER }}')
    expect(WORKFLOW).toContain('DOCKER_APPS_HOSTKEY: ${{ secrets.DOCKER_APPS_HOSTKEY }}')
  })
})
