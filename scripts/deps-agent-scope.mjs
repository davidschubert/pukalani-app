/**
 * Zaun für den Abhängigkeits-Agenten (`.github/workflows/ai-maintenance.yml`).
 *
 * Warum es das gibt: der Agent (Claude) arbeitet an einem Auftrag aus einem
 * Issue — Text, den ein Modell liest, ist eine Angriffsfläche. Was er ändert,
 * prüft deshalb NICHT das Modell selbst, sondern dieses Skript, und zwar
 * BEVOR irgendein Paket installiert oder ein Test gestartet wird:
 *
 *   1. NUR MANIFESTE. Geändert sein dürfen `pnpm-workspace.yaml` und
 *      `package.json`-Dateien (Wurzel, `apps/*`, `packages/*`, `tools/*`,
 *      `docs`). Keine neue, gelöschte oder umbenannte Datei, kein Modus.
 *      `pnpm-lock.yaml` nur mit `--allow-lockfile` (den schreibt der Job
 *      `lock`, nie das Modell).
 *   2. NUR VERSIONEN. In `pnpm-workspace.yaml` bleibt die Zeilenzahl gleich;
 *      jede geänderte Zeile ist entweder ein reiner Kommentar oder derselbe
 *      Eintrag (gleicher Name, gleiche Einrückung) unter `catalog:`,
 *      `catalogs:` oder `overrides:` mit einer neuen semver-Version. In einer
 *      `package.json` ändert sich nur der Wert eines VORHANDENEN Eintrags in
 *      den Abhängigkeits-Feldern, von semver zu semver — kein neues Paket,
 *      kein `catalog:`/`workspace:`-Wechsel, kein Skript, kein `git+`,
 *      `file:`, `link:`, `http:` oder Alias.
 *
 * So kann ein untergeschobener Auftrag höchstens eine VORHANDENE Abhängigkeit
 * auf eine andere veröffentlichte Version heben — und die Frist (keine
 * Version jünger als drei Tage) setzt danach `pnpm` im Job `lock` durch.
 *
 * Aufruf (im Arbeitsbaum NACH `git apply`, vor jedem `pnpm`):
 *   node scripts/deps-agent-scope.mjs [--allow-lockfile] [--affected <datei>]
 * `--affected` schreibt die Workspace-Pakete, die eine geänderte Abhängigkeit
 * nutzen, zeilenweise in die Datei (`*` = alle: ein `overrides:`-Eintrag
 * wirkt quer durch den Baum).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Exakte oder mit ^/~ eingeleitete semver-Version — sonst nichts. */
export const VERSION_SPEC = /^[\^~]?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/

const MANIFEST_PATH = /^(?:package\.json|(?:apps|packages|tools)\/[\w.-]+\/package\.json|docs\/package\.json)$/
const DEP_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']
const VERSION_SECTIONS = new Set(['catalog', 'catalogs', 'overrides'])

/** `  name: ^1.2.3` bzw. `  '@scope/name': '1.2.3'` — Name, Version, Rest. */
const YAML_ENTRY = /^(\s+)('[^']+'|"[^"]+"|[\w@./-]+):\s+(['"]?)([^'"\s#]+)\3(\s+#.*)?$/

/**
 * Prüft die Änderung an `pnpm-workspace.yaml`.
 * @param {string} oldText
 * @param {string} newText
 * @returns {{ findings: string[], names: string[], overrides: boolean }}
 */
export function checkWorkspaceYaml(oldText, newText) {
  const findings = []
  const names = []
  let overrides = false
  const before = oldText.split('\n')
  const after = newText.split('\n')
  if (before.length !== after.length) {
    return { findings: [`pnpm-workspace.yaml — Zeilenzahl geändert (${before.length} → ${after.length}): nur Versionen und Kommentare dürfen sich ändern`], names, overrides }
  }
  for (let i = 0; i < before.length; i++) {
    if (before[i] === after[i]) continue
    const where = `pnpm-workspace.yaml:${i + 1}`
    if (/^\s*#/.test(before[i]) && /^\s*#/.test(after[i])) continue
    const was = YAML_ENTRY.exec(before[i])
    const now = YAML_ENTRY.exec(after[i])
    if (!was || !now) {
      findings.push(`${where} — keine Versions-Zeile: „${after[i].trim()}"`)
      continue
    }
    if (was[1] !== now[1] || was[2] !== now[2] || (was[5] ?? '') !== (now[5] ?? '')) {
      findings.push(`${where} — Name, Einrückung oder Kommentar der Zeile geändert`)
      continue
    }
    if (!VERSION_SPEC.test(was[4]) || !VERSION_SPEC.test(now[4])) {
      findings.push(`${where} — Version „${was[4]}" → „${now[4]}" ist keine semver-Angabe`)
      continue
    }
    const section = sectionOf(before, i)
    if (!VERSION_SECTIONS.has(section)) {
      findings.push(`${where} — Zeile liegt unter „${section || '?'}:", erlaubt sind catalog, catalogs, overrides`)
      continue
    }
    if (section === 'overrides') overrides = true
    names.push(now[2].replace(/^['"]|['"]$/g, ''))
  }
  return { findings, names, overrides }
}

/** Oberster YAML-Schlüssel, unter dem Zeile `index` steht. */
function sectionOf(lines, index) {
  for (let i = index; i >= 0; i--) {
    const top = /^([A-Za-z][\w-]*):/.exec(lines[i])
    if (top) return top[1]
  }
  return ''
}

/**
 * Prüft die Änderung an einer `package.json`.
 * @param {string} path nur für die Meldung
 * @param {string} oldText
 * @param {string} newText
 * @returns {{ findings: string[], names: string[] }}
 */
export function checkPackageJson(path, oldText, newText) {
  const findings = []
  const names = []
  let before
  let after
  try {
    before = JSON.parse(oldText)
    after = JSON.parse(newText)
  }
  catch {
    return { findings: [`${path} — kein gültiges JSON`], names }
  }
  const strip = (/** @type {Record<string, unknown>} */ pkg) => {
    const rest = { ...pkg }
    for (const field of DEP_FIELDS) delete rest[field]
    return JSON.stringify(rest)
  }
  if (strip(before) !== strip(after)) {
    findings.push(`${path} — außerhalb der Abhängigkeits-Felder geändert`)
  }
  for (const field of DEP_FIELDS) {
    const was = before[field] ?? {}
    const now = after[field] ?? {}
    const keysWas = Object.keys(was).sort().join('\n')
    const keysNow = Object.keys(now).sort().join('\n')
    if (keysWas !== keysNow) {
      findings.push(`${path} — „${field}": Pakete hinzugefügt oder entfernt (nur Versionen dürfen sich ändern)`)
      continue
    }
    for (const name of Object.keys(now)) {
      if (was[name] === now[name]) continue
      if (!VERSION_SPEC.test(String(was[name])) || !VERSION_SPEC.test(String(now[name]))) {
        findings.push(`${path} — „${field}.${name}": „${was[name]}" → „${now[name]}" ist kein Wechsel zwischen semver-Versionen`)
        continue
      }
      names.push(name)
    }
  }
  return { findings, names }
}

/**
 * Prüft eine Liste von Änderungen.
 * @param {{ status: string, path: string, oldText?: string, newText?: string }[]} changes
 * @param {{ allowLockfile?: boolean }} [options]
 * @returns {{ findings: string[], names: string[], overrides: boolean }}
 */
export function checkChanges(changes, options = {}) {
  const findings = []
  const names = new Set()
  let overrides = false
  let manifests = 0
  for (const change of changes) {
    if (change.status !== 'M') {
      findings.push(`${change.path} — nur geänderte Dateien erlaubt (Status „${change.status}")`)
      continue
    }
    if (change.path === 'pnpm-lock.yaml' && options.allowLockfile) continue
    if (change.path === 'pnpm-workspace.yaml') {
      const result = checkWorkspaceYaml(change.oldText ?? '', change.newText ?? '')
      findings.push(...result.findings)
      result.names.forEach(name => names.add(name))
      overrides ||= result.overrides
      manifests++
      continue
    }
    if (MANIFEST_PATH.test(change.path)) {
      const result = checkPackageJson(change.path, change.oldText ?? '', change.newText ?? '')
      findings.push(...result.findings)
      result.names.forEach(name => names.add(name))
      manifests++
      continue
    }
    findings.push(`${change.path} — Datei liegt außerhalb des Zauns (nur pnpm-workspace.yaml und package.json)`)
  }
  if (!manifests) findings.push('keine Änderung an pnpm-workspace.yaml oder einer package.json')
  else if (!findings.length && !names.size) findings.push('keine Version geändert')
  return { findings, names: [...names].sort(), overrides }
}

/** Alle Workspace-Pakete (nach den Mustern in pnpm-workspace.yaml) mit Namen und Abhängigkeiten. */
function workspacePackages(root) {
  const dirs = ['docs']
  for (const parent of ['apps', 'packages', 'tools']) {
    if (!existsSync(join(root, parent))) continue
    for (const entry of readdirSync(join(root, parent), { withFileTypes: true })) {
      if (entry.isDirectory()) dirs.push(`${parent}/${entry.name}`)
    }
  }
  return dirs
    .filter(dir => existsSync(join(root, dir, 'package.json')))
    .map((dir) => {
      const pkg = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8'))
      const deps = new Set(DEP_FIELDS.flatMap(field => Object.keys(pkg[field] ?? {})))
      return { name: String(pkg.name), deps }
    })
}

function git(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

function main() {
  const root = join(fileURLToPath(import.meta.url), '..', '..')
  const args = process.argv.slice(2)
  const allowLockfile = args.includes('--allow-lockfile')
  const affectedIndex = args.indexOf('--affected')
  const affectedFile = affectedIndex === -1 ? '' : args[affectedIndex + 1]

  const changes = []
  // Unversionierte Dateien zählen mit (Status „A") — eine neue Datei ist nie erlaubt.
  const status = git(root, ['status', '--porcelain=v1', '--untracked-files=all', '-z'])
  for (const record of status.split('\u0000').filter(Boolean)) {
    const code = record.slice(0, 2)
    const path = record.slice(3)
    if (code === '??') {
      changes.push({ status: 'A', path })
      continue
    }
    const kind = code.trim()
    if (kind !== 'M' || path === 'pnpm-lock.yaml') {
      changes.push({ status: kind || '?', path })
      continue
    }
    changes.push({
      status: 'M',
      path,
      oldText: git(root, ['show', `HEAD:${path}`]),
      newText: readFileSync(join(root, path), 'utf8'),
    })
  }

  const result = checkChanges(changes, { allowLockfile })
  if (result.findings.length) {
    console.error(`✖ deps-agent-scope — ${result.findings.length} Befund(e):\n`)
    for (const finding of result.findings) console.error(`  ${finding}`)
    process.exit(1)
  }
  console.log(`✔ deps-agent-scope — geändert: ${result.names.join(', ')}`)

  if (affectedFile) {
    const affected = result.overrides
      ? ['*']
      : workspacePackages(root).filter(pkg => result.names.some(name => pkg.deps.has(name))).map(pkg => pkg.name)
    writeFileSync(affectedFile, affected.length ? `${affected.join('\n')}\n` : '*\n')
    console.log(`  betroffene Pakete: ${affected.join(', ') || '* (keines gefunden — alle)'}`)
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
