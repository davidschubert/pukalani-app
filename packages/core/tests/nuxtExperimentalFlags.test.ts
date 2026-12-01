import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * DIE ZWEI NUXT-4.7-SCHALTER UND IHRE BEDINGUNGEN (`packages/core/nuxt.config.ts`).
 *
 * Beide gelten für ALLE Apps. Was sie voraussetzen, sieht weder Typecheck noch
 * Lint vollständig — darum hier:
 *  - `staticRoutes`: keine Seite entsteht zur Laufzeit (kein `addRoute`, keine
 *    `router.options`-Datei, die Routen ändern könnte).
 *  - `ssrErrorBoundary`: eine Grenze nur über `CoreErrorBoundary` (sonst
 *    fängt sie still, ohne `server.error`-Zeile) und nie in einer SEITE (dort
 *    fräße sie ein absichtliches 404 und antwortete 200).
 */

const REPO = resolve(import.meta.dirname, '../../..')

function trackedFiles(...patterns: string[]): string[] {
  return execFileSync('git', ['ls-files', '--', ...patterns], { cwd: REPO, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)
}

const SOURCES = trackedFiles('apps/*/app/**/*.vue', 'apps/*/app/**/*.ts', 'packages/*/app/**/*.vue', 'packages/*/app/**/*.ts')

describe('Nuxt 4.7: Schalter im Core', () => {
  const config = readFileSync(resolve(REPO, 'packages/core/nuxt.config.ts'), 'utf8')

  it('staticRoutes und ssrErrorBoundary sind an', () => {
    expect(config).toMatch(/experimental:\s*\{[^}]*staticRoutes:\s*true/)
    expect(config).toMatch(/experimental:\s*\{[^}]*ssrErrorBoundary:\s*true/)
  })
})

describe('staticRoutes: keine Seite entsteht zur Laufzeit', () => {
  it('keine router.options-Datei in Apps und Layern', () => {
    expect(trackedFiles('apps/*/app/router.options.ts', 'packages/*/app/router.options.ts')).toEqual([])
  })

  it('kein addRoute/removeRoute/clearRoutes im App-Code', () => {
    const hits = SOURCES.filter(file => /\.(addRoute|removeRoute|clearRoutes)\(/.test(readFileSync(resolve(REPO, file), 'utf8')))
    expect(hits).toEqual([])
  })
})

describe('ssrErrorBoundary: Grenzen nur über CoreErrorBoundary, nie um eine Seite', () => {
  const WRAPPER = 'packages/core/app/components/core/ErrorBoundary.vue'

  it('NuxtErrorBoundary steht nur im Wrapper', () => {
    const hits = SOURCES.filter(file => file !== WRAPPER && /<NuxtErrorBoundary\b/.test(readFileSync(resolve(REPO, file), 'utf8')))
    expect(hits).toEqual([])
  })

  it('keine Grenze in einer Seite', () => {
    const pages = SOURCES.filter(file => /\/app\/pages\//.test(file))
    const hits = pages.filter(file => /<(CoreErrorBoundary|NuxtErrorBoundary)\b/.test(readFileSync(resolve(REPO, file), 'utf8')))
    expect(hits).toEqual([])
  })

  it('der Wrapper schreibt auf dem Server eine server.error-Zeile mit dem Namen der Stelle', () => {
    const source = readFileSync(resolve(REPO, WRAPPER), 'utf8')
    expect(source).toContain('\'server.error\'')
    expect(source).toContain('boundary: props.name')
    expect(source).toContain('import.meta.server')
  })

  it('Mitglieder-Texte (MarkdownContent) stehen hinter einer Grenze mit escaptem Rohtext als Ersatz', () => {
    const source = readFileSync(resolve(REPO, 'packages/core/app/components/MarkdownContent.vue'), 'utf8')
    expect(source).toContain('<CoreErrorBoundary name="core:markdown-content">')
    expect(source).toContain('{{ source }}')
    expect(source).not.toMatch(/\bv-html=/)
  })
})
