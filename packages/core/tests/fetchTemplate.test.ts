import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FETCH_ERROR_HOOK, type FetchErrorNotice } from '../shared/fetchErrorBridge'
import { FETCH_TEMPLATE_EXPORT, FETCH_TEMPLATE_FILE, wrapFetchTemplate } from '../build/fetchTemplate'

/**
 * DER INTERCEPTOR HÄNGT WIRKLICH (Issue 651, 2026-12-01).
 *
 * Mit Nuxt 4.7 zog die Browser-Vorlage von `fetch.mjs` nach `fetch.client.mjs`
 * um und bekam eine andere Export-Zeile. Der Hook in `packages/core/nuxt.config.ts`
 * fand seinen Anker nicht mehr und warnte nur im Dev-Log; kein Test, kein
 * Typecheck sah es. Dieser Test liest deshalb Nuxts INSTALLIERTE Vorlage und
 * führt die umhüllte Fassung aus.
 */

const require = createRequire(import.meta.url)
const nuxtDir = dirname(require.resolve('nuxt/package.json'))
const nuxtDist = readFileSync(join(nuxtDir, 'dist/index.mjs'), 'utf8')

/** Der Text der Vorlage `filename` aus Nuxts Quelle, wie Nuxt ihn zusammensetzt. */
function nuxtTemplateSource(filename: string): string {
  const start = nuxtDist.indexOf(`filename: ${JSON.stringify(filename)}`)
  if (start < 0) return ''
  const end = nuxtDist.indexOf('\n};', start)
  return nuxtDist.slice(start, end)
}

describe('Nuxts Browser-Vorlage für $fetch', () => {
  it('heißt so, wie der Hook sie sucht', () => {
    expect(nuxtTemplateSource(FETCH_TEMPLATE_FILE)).not.toBe('')
  })

  it('enthält die Ankerzeile wörtlich', () => {
    // Rot heißt: ein Nuxt-Bump hat die Zeile geändert. Neue Zeile aus der
    // Vorlage übernehmen und den Umbau in build/fetchTemplate.ts prüfen.
    expect(nuxtTemplateSource(FETCH_TEMPLATE_FILE)).toContain(JSON.stringify(FETCH_TEMPLATE_EXPORT).slice(1, -1))
  })
})

describe('wrapFetchTemplate', () => {
  it('lässt eine fremde Vorlage unverändert und sagt es (null)', () => {
    expect(wrapFetchTemplate('export const $fetch = globalThis.$fetch')).toBeNull()
  })

  it('der umhüllte Export meldet abgewiesene Antworten an den Haken und reicht den Fehler weiter', async () => {
    const source = [
      'import { $fetch as _$fetch } from \'ofetch\'',
      'import { baseURL } from \'#internal/nuxt/paths\'',
      FETCH_TEMPLATE_EXPORT,
    ].join('\n')
    const wrapped = wrapFetchTemplate(source)
    expect(wrapped).not.toBeNull()

    // Die Vorlage als Funktion ausführen: Importe durch Parameter ersetzt,
    // `export const` durch eine Rückgabe. `window` gesetzt, wie im Browser.
    const body = wrapped!
      .split('\n')
      .filter(line => !line.startsWith('import '))
      .join('\n')
      .replace('export const $fetch = globalThis.$fetch', 'return globalThis.$fetch')

    const g = globalThis as Record<string, unknown>
    const saved = { fetch: g.$fetch, wrapped: g[`${FETCH_ERROR_HOOK}Wrapped`], hook: g[FETCH_ERROR_HOOK], window: g.window }
    const notices: FetchErrorNotice[] = []
    try {
      Reflect.deleteProperty(g, '$fetch')
      Reflect.deleteProperty(g, `${FETCH_ERROR_HOOK}Wrapped`)
      g.window = g
      g[FETCH_ERROR_HOOK] = (notice: FetchErrorNotice) => notices.push(notice)

      // `_$fetch` nachgestellt mit genau dem Vertrag, den der Wrapper nutzt
      // (ofetch: `create(options)` liefert einen Aufruf, der bei einer
      // abgewiesenen Antwort `onResponseError(context)` ruft und dann wirft).
      type Hooks = { onResponseError?: (context: object) => void }
      const created: Hooks[] = []
      const fakeOfetch = {
        create: (options: Hooks) => {
          created.push(options)
          const call = async (request: string, init: { method?: string } = {}) => {
            const context = { request, options: init, response: { status: 423, _data: { ok: false, reason: 'community_suspended' } } }
            for (const hooks of created) hooks.onResponseError?.(context)
            throw new Error('423')
          }
          return Object.assign(call, { create: (more: Hooks) => fakeOfetch.create(more) })
        },
      }
      type Exported = (request: string, init?: { method?: string }) => Promise<unknown>
      const run = new Function('_$fetch', 'baseURL', body) as (f: typeof fakeOfetch, b: () => string) => Exported
      const exported = run(fakeOfetch, () => '/')

      expect(exported).toBe(g.$fetch)
      await expect(exported('/api/posts', { method: 'post' })).rejects.toThrow()
      expect(notices).toEqual([{ status: 423, reason: 'community_suspended', method: 'POST', url: '/api/posts' }])
    }
    finally {
      for (const [key, value] of [['$fetch', saved.fetch], [`${FETCH_ERROR_HOOK}Wrapped`, saved.wrapped], [FETCH_ERROR_HOOK, saved.hook], ['window', saved.window]] as const) {
        if (value === undefined) Reflect.deleteProperty(g, key)
        else g[key] = value
      }
    }
  })
})
