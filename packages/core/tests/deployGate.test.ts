import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

/**
 * Die Vorprüfung „Sind Test, Lint, Typecheck, E2E UND Bühne grün?" aus
 * `.github/workflows/deploy.yml`, AUSGEFÜHRT (BT1 c, 2026-11-30).
 *
 * Warum: seit Davids Entscheidung vom 2026-11-30 hält auch die Bühne das
 * Ausliefern auf. Zwei Eigenheiten tragen dabei Bedeutung und sieht kein
 * Typecheck: (1) der NACHT-Lauf der Bühne (`schedule`) zählt nicht — er fährt
 * die langen Beweise Stunden nach dem Push; (2) ein VERDRÄNGTER Lauf
 * („cancelled") ist ein sofortiges Nein, kein Warten.
 *
 * Wie `deployPick.test.ts`: der `run:`-Block wird aus der echten Datei
 * geschnitten; `gh` ist eine Attrappe, die die Läufe aus einer Datei durch den
 * ECHTEN `jq`-Ausdruck schickt, `sleep` kehrt sofort zurück.
 */
const REPO = join(__dirname, '..', '..', '..')
const STEP = '      - name: Sind Test, Lint, Typecheck, E2E UND Bühne grün?'
const INDENT = '          '
const SHA = 'c0ffee0000000000000000000000000000000000'
const BUEHNE = 'Bühne (Kundenpfad)'
const CHECKS = ['Test', 'Lint', 'Typecheck', 'E2E (Appwrite)', BUEHNE]

function stepScript(): string {
  const lines = readFileSync(join(REPO, '.github', 'workflows', 'deploy.yml'), 'utf8').split('\n')
  const start = lines.indexOf(STEP)
  if (start < 0) throw new Error('Vorprüfung nicht gefunden — der Test liest sie aus deploy.yml.')
  const run = lines.findIndex((line, index) => index > start && line === '        run: |')
  const body: string[] = []
  for (const line of lines.slice(run + 1)) {
    if (line.trim() !== '' && !line.startsWith(INDENT)) break
    body.push(line.slice(INDENT.length))
  }
  const script = body.join('\n')
  if (script.includes('${{')) throw new Error('Die Vorprüfung nutzt im run-Block einen Ausdruck — Werte gehören in env.')
  return script
}

interface Run { name: string, conclusion: string | null, created_at: string, event: string }

function runs(minute: number, override: Record<string, string | null> = {}, event = 'push'): Run[] {
  return CHECKS.map(name => ({
    name,
    conclusion: name in override ? override[name]! : 'success',
    created_at: `2026-11-30T10:${String(minute).padStart(2, '0')}:00Z`,
    event,
  }))
}

let dir: string

function gate(list: Run[], manual = false): { go?: string, text: string, versuche: number } {
  const runsFile = join(dir, 'runs.json')
  writeFileSync(runsFile, JSON.stringify({ workflow_runs: list }))
  const output = join(dir, 'output')
  writeFileSync(output, '')
  const result = spawnSync('bash', ['-c', stepScript()], {
    cwd: dir,
    encoding: 'utf8',
    env: {
      PATH: `${join(dir, 'bin')}:${process.env.PATH ?? ''}`,
      RUNS: runsFile,
      GH_TOKEN: 'x',
      REPO: 'owner/repo',
      SHA,
      MANUAL: manual ? 'true' : 'false',
      GITHUB_OUTPUT: output,
    },
  })
  const text = `${result.stdout}${result.stderr}`
  if (result.status !== 0) throw new Error(`Vorprüfung endete mit ${result.status}:\n${text}`)
  const versuche = new Set([...text.matchAll(/^ {2}\[(\d+)\]/gm)].map(m => m[1])).size
  return { go: /^go=(.*)$/m.exec(readFileSync(output, 'utf8'))?.[1], text, versuche }
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'deploy-gate-'))
  mkdirSync(join(dir, 'bin'))
  // Attrappe: `gh api <pfad> --jq <ausdruck>`; nur die Lauf-Liste dieses Commits.
  writeFileSync(join(dir, 'bin', 'gh'), [
    '#!/usr/bin/env bash',
    'path="$2"; expr="$4"',
    'case "$path" in',
    `  */actions/runs\\?head_sha=${SHA}*) jq -r "$expr" "$RUNS" ;;`,
    '  *) echo "unbekannter Pfad $path" >&2; exit 1 ;;',
    'esac',
    '',
  ].join('\n'))
  writeFileSync(join(dir, 'bin', 'sleep'), '#!/usr/bin/env bash\nexit 0\n')
  chmodSync(join(dir, 'bin', 'gh'), 0o755)
  chmodSync(join(dir, 'bin', 'sleep'), 0o755)
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

describe('deploy.yml — Vorprüfung mit der Bühne (BT1 c)', () => {
  it('alle fünf grün: es wird ausgeliefert', () => {
    const result = gate(runs(1))
    expect(result.go).toBe('true')
    expect(result.text).toContain(`${BUEHNE}: success`)
  })

  it('Bühne rot: kein Ausliefern, ohne zu warten', () => {
    const result = gate(runs(1, { [BUEHNE]: 'failure' }))
    expect(result.go).toBe('false')
    expect(result.versuche).toBe(1)
  })

  it('Bühne verdrängt („cancelled"): ein sofortiges Nein für diesen Commit', () => {
    const result = gate(runs(1, { [BUEHNE]: 'cancelled' }))
    expect(result.go).toBe('false')
    expect(result.versuche).toBe(1)
  })

  it('Bühne läuft noch: die Vorprüfung wartet und gibt nach der Frist auf', () => {
    const result = gate(runs(1).filter(run => run.name !== BUEHNE))
    expect(result.go).toBe('false')
    expect(result.versuche).toBe(60)
    expect(result.text).toContain(`${BUEHNE}: läuft-noch`)
  })

  it('ein roter Nacht-Lauf nach dem grünen Push-Lauf zählt nicht', () => {
    const nacht = runs(30, { [BUEHNE]: 'failure' }, 'schedule').filter(run => run.name === BUEHNE)
    expect(gate([...runs(1), ...nacht]).go).toBe('true')
  })

  it('ein grüner Nacht-Lauf ersetzt keinen roten Push-Lauf', () => {
    const nacht = runs(30, {}, 'schedule').filter(run => run.name === BUEHNE)
    expect(gate([...runs(1, { [BUEHNE]: 'failure' }), ...nacht]).go).toBe('false')
  })

  it('nach einem Abbruch des Runners: ein Bühnen-Lauf von Hand auf main zählt', () => {
    const vonHand = runs(20, {}, 'workflow_dispatch').filter(run => run.name === BUEHNE)
    expect(gate([...runs(1, { [BUEHNE]: 'failure' }), ...vonHand]).go).toBe('true')
  })

  it('manueller Start des Deploys: ohne Vorprüfung', () => {
    expect(gate([], true).go).toBe('true')
  })
})
