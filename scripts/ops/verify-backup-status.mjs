#!/usr/bin/env node
/**
 * Wertet die EINE Zeile aus, die ein Tor-Skript für `backup-status` zurückgibt
 * (OPS-001 für die Appwrite-Instanz, DS1 a für den Docker-Server).
 *
 *   node scripts/ops/verify-backup-status.mjs --quelle appwrite|docker-apps --line "<zeile>" --max-age <stunden>
 *
 * Den ssh-Aufruf macht der Workflow (damit das Wort dort als Literal steht);
 * hier steht nur die Regel. Beide Backups schreiben dieselbe Stand-Datei
 * (ops/appwrite-backup.sh, ops/docker-apps-backup.sh), beide Tore geben
 * dieselbe Zeile aus (ops/appwrite-cert-gate.sh, ops/docker-apps-gate.sh) —
 * also gibt es auch nur EINE Auswertung.
 *
 * ROT, wenn
 *   - keine Zeile in der festen Form kam (Tor fehlt, Stand-Datei fehlt,
 *     Server nicht erreichbar — beim Backup ist „nicht lesbar" ein Befund:
 *     es gibt keinen zweiten Weg, an dem ein ausgebliebener Lauf auffiele),
 *   - der letzte Versuch gescheitert ist (`ergebnis=fehler`),
 *   - es noch nie einen guten Lauf gab (`alter_stunden=nie`),
 *   - der letzte gute Lauf älter als `--max-age` Stunden ist (ausgeblieben).
 *
 * Die Schwelle steht im Workflow und hängt am Auslöser (täglicher Lauf: der
 * Lauf DIESER Nacht, also 6 h; von Hand: 26 h). `--max-age -1` ist der
 * Probealarm: kein Backup kann jünger als 0 Stunden sein; jeder Satz trägt
 * dann „PROBEALARM — " vorn.
 *
 * Exit 0 = in Ordnung · 1 = Befund · 2 = Aufruf falsch
 */
import { appendFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export const BACKUP_LINE = /^backup ergebnis=(ok|fehler) schritt=([a-z-]{1,24}) alter_stunden=([0-9]{1,6}|nie) groesse_mb=([0-9]{1,9}) dateien=([0-9]{1,6})$/

/** Je Backup: Name im Satz, Server, Runbook-Stelle. Nur Namen aus dem Repo. */
export const SOURCES = {
  'appwrite': {
    name: 'Backup der Appwrite-Instanz',
    server: 'dem Appwrite-Server',
    runbook: 'docs/runbooks/APPWRITE-WIEDERHERSTELLUNG.md, § 6.3',
    status: '~/ops/appwrite-backup.sh --status',
  },
  'docker-apps': {
    name: 'Backup des Docker-Servers (Chatwoot, Umami, Shlink, Plausible)',
    server: 'dem Docker-Server',
    runbook: 'docs/runbooks/DOCKER-APPS-WIEDERHERSTELLUNG.md, § 6.2',
    status: '~/ops/docker-apps-backup.sh --status',
  },
}

/**
 * @param {string} line  die Zeile des Tors (darf leer sein)
 * @param {{ source: keyof typeof SOURCES, maxAgeHours: number }} options
 * @returns {{ red: string[], ok: string | null }}
 */
export function evaluateBackupLine(line, { source, maxAgeHours }) {
  const src = SOURCES[source]
  if (!src) throw new Error(`Unbekannte Quelle: ${source}`)
  const red = []
  const hit = String(line ?? '').trim().match(BACKUP_LINE)
  if (!hit) {
    red.push(`${src.name}: kein lesbarer Stand von ${src.server}. Tun: dort nachsehen, ob das Tor-Skript liegt, die Stand-Datei existiert und \`${src.status}\` antwortet. (${src.runbook})`)
    return { red, ok: null }
  }
  const [, result, step, ageRaw] = hit
  if (result !== 'ok') {
    red.push(`${src.name}: der letzte Lauf ist GESCHEITERT (Schritt: ${step}). Frühere Läufe liegen unberührt. Tun: auf ${src.server} \`${src.status}\` und das Log lesen. (${src.runbook})`)
  }
  if (ageRaw === 'nie') {
    red.push(`${src.name}: es gab noch NIE einen guten Lauf. (${src.runbook})`)
  }
  else if (Number(ageRaw) > maxAgeHours) {
    red.push(`${src.name}: der letzte gute Lauf ist ${ageRaw} h alt (erlaubt: ${maxAgeHours} h) — der Lauf ist ausgeblieben. Tun: auf ${src.server} \`crontab -l\` und \`${src.status}\` ansehen. (${src.runbook})`)
  }
  const drill = maxAgeHours < 0
  return {
    red: red.map(text => (drill ? `PROBEALARM — ${text}` : text)),
    ok: red.length ? null : `${src.name} in Ordnung: letzter guter Lauf vor ${ageRaw} h (erlaubt: ${maxAgeHours} h).`,
  }
}

function arg(args, name) {
  const at = args.indexOf(name)
  return at >= 0 ? args[at + 1] : undefined
}

function main() {
  const args = process.argv.slice(2)
  const source = arg(args, '--quelle')
  const line = arg(args, '--line') ?? ''
  const maxAgeHours = Number(arg(args, '--max-age'))
  if (!source || !(source in SOURCES) || !Number.isFinite(maxAgeHours)) {
    console.error(`Aufruf: verify-backup-status.mjs --quelle ${Object.keys(SOURCES).join('|')} --line "<zeile>" --max-age <stunden>`)
    process.exit(2)
  }
  // Die Zeile kommt nur ins (öffentliche) Protokoll, wenn sie die feste Form hat.
  if (BACKUP_LINE.test(line.trim())) console.log(line.trim())
  const { red, ok } = evaluateBackupLine(line, { source, maxAgeHours })
  if (ok) console.log(`✔ ${ok}`)
  for (const text of red) {
    console.log(process.env.GITHUB_ACTIONS ? `::error::${text}` : `✗ ${text}`)
    if (process.env.PUKALANI_FINDINGS_FILE) appendFileSync(process.env.PUKALANI_FINDINGS_FILE, `${text}\n`)
  }
  if (red.length) process.exit(1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
