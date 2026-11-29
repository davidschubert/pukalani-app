/**
 * Browser-Tests der Bühne AM PULL REQUEST (BT1 f, 2026-11-29).
 *
 * Die Browser-Tests der Bühne (`E2E_AUF_DER_BUEHNE` in `e2e.mjs`) liefen nur
 * nachts. So kam am 2026-11-21 `narrow-screens-pool.spec.ts` ungeprüft nach
 * `main` und war in ihrer ersten Nacht rot (COMPLETE „N21"). Seitdem fährt
 * der Lauf am Pull Request sie mit, WENN der Zweig etwas berührt, wovon sie
 * abhängen — sonst nicht (Chromium und rund zwei Minuten).
 *
 *   node scripts/buehne/pr-e2e.mjs <datei-mit-geänderten-pfaden>
 *
 * `buehne.yml` schreibt die Liste (`git diff --name-only` gegen den Ziel-Zweig)
 * und ruft dieses Skript nur bei `pull_request`. Ergebnis:
 *  - mindestens ein Auslöser ⇒ `E2E_AM_PR=1` in `$GITHUB_ENV`; die Schritte
 *    „Playwright" und „Browser-Tests auf der Bühne" laufen dann mit;
 *  - eine geänderte Datei, deren Server am Pull Request NICHT steht (Studio-
 *    Site, branding.supply — beide nur nachts), wird als Warnung am Lauf
 *    sichtbar, mit dem Befehl für den Nacht-Lauf auf dem Zweig.
 * Rot wird hier nichts; der Schritt endet immer mit 0.
 */
import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { E2E_AUF_DER_BUEHNE } from './e2e.mjs'

/** Server, die auch am Pull Request stehen. Die übrigen startet `buehne.yml` nur nachts. */
const AM_PR = new Set(['platform', 'control'])

/**
 * Pfade, von denen die Browser-Tests abhängen, ohne selbst eine E2E-Datei zu
 * sein (Präfix = Ordner, sonst genau die Datei).
 */
export const E2E_AUSLOESER = [
  // Hilfen der Pool-Dateien und des Seitenlaufs (Q01, Q14, Q15).
  'apps/comments/e2e/support/',
  // Der Befehl, der Soll-Stand und der Aufbau der Bühne.
  'scripts/buehne/e2e.mjs',
  'scripts/buehne/baseline.mjs',
  'scripts/buehne/buehne.mjs',
  'scripts/buehne/pr-e2e.mjs',
  '.github/workflows/buehne.yml',
  // Das Community-Layout (Kopfzeile, Menü: narrow-screens-pool) und das
  // Dashboard-Layout (Seitenlauf, Listen-Zustände).
  'packages/blueprint/app/layouts/',
  'packages/admin/app/layouts/',
]

/**
 * Rein, für den Selbsttest.
 *
 * @param {string[]} changed geänderte Pfade, relativ zur Wurzel
 * @returns {{ laufen: boolean, gruende: string[], nurNachts: string[] }}
 */
export function e2eAmPr(changed) {
  const files = new Set(changed.map(path => path.trim()).filter(Boolean))
  /** @type {string[]} */
  const gruende = []
  /** @type {string[]} */
  const nurNachts = []
  const appsAmPr = new Set(E2E_AUF_DER_BUEHNE.filter(entry => AM_PR.has(entry.server)).map(entry => entry.app))

  for (const entry of E2E_AUF_DER_BUEHNE) {
    const path = `apps/${entry.app}/${entry.datei}`
    if (!files.has(path)) continue
    if (AM_PR.has(entry.server)) gruende.push(path)
    else nurNachts.push(path)
  }
  for (const app of new Set(E2E_AUF_DER_BUEHNE.map(entry => entry.app))) {
    const config = `apps/${app}/playwright.config.ts`
    if (!files.has(config)) continue
    if (appsAmPr.has(app)) gruende.push(config)
    else nurNachts.push(config)
  }
  for (const path of files) {
    if (E2E_AUSLOESER.some(trigger => trigger.endsWith('/') ? path.startsWith(trigger) : path === trigger)) gruende.push(path)
  }
  return { laufen: gruende.length > 0, gruende, nurNachts }
}

function main() {
  const listFile = process.argv[2]
  if (!listFile) {
    console.error('✗ Aufruf: node scripts/buehne/pr-e2e.mjs <datei-mit-geänderten-pfaden>')
    process.exit(1)
  }
  const { laufen, gruende, nurNachts } = e2eAmPr(readFileSync(listFile, 'utf8').split('\n'))
  const ref = process.env.GITHUB_HEAD_REF || '<zweig>'
  for (const path of nurNachts) {
    console.log(`::warning file=${path}::Browser-Test der Bühne, dessen Server nur nachts steht — am Pull Request läuft er nicht. Einmal von Hand: gh workflow run buehne.yml --ref ${ref} -f lauf=nacht`)
  }
  if (!laufen) {
    console.log('Keine Datei berührt, von der die Browser-Tests der Bühne abhängen — sie laufen am Pull Request nicht.')
    return
  }
  console.log('Browser-Tests der Bühne laufen mit, weil der Zweig berührt:')
  for (const path of gruende) console.log(`  · ${path}`)
  if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, 'E2E_AM_PR=1\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
