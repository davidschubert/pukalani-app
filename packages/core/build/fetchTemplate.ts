import { FETCH_ERROR_HOOK } from '../shared/fetchErrorBridge'

/**
 * DER EINE INTERCEPTOR IN NUXTS `$fetch`-VORLAGE (M13-Wechselwirkung, Befund 1).
 *
 * Warum das nicht in einem Plugin gehen kann, steht in
 * `shared/fetchErrorBridge.ts` — kurz: der Export ist eine Momentaufnahme, ein
 * Plugin kommt zu spät. Aufrufer: Hook `app:templates` in
 * `packages/core/nuxt.config.ts`.
 *
 * WELCHE VORLAGE: seit Nuxt 4.7 hat der Browser eine EIGENE Vorlage
 * `fetch.client.mjs` (der Server `fetch.server.mjs`, `fetch.mjs` reicht nur
 * noch an `#build/fetch` durch). Bis 4.6 stand alles in `fetch.mjs` mit
 * `export const $fetch = globalThis.$fetch`; dort hing der Haken bis
 * 2026-12-01, und nach dem Bump hing er nicht mehr (Issue 651). Wir brauchen
 * nur den Browser, also nur diese eine Vorlage.
 *
 * DIE ANKERZEILE IST DIE SOLLBRUCHSTELLE: findet sie sich nicht wörtlich, bleibt
 * die Vorlage unverändert und der Hook warnt laut. Zusätzlich vergleicht
 * `packages/core/tests/fetchTemplate.test.ts` sie mit Nuxts installierter
 * Vorlage — ein Nuxt-Bump, der die Zeile ändert, ist dann ein roter Test und
 * nicht nur eine Zeile im Dev-Log.
 */
export const FETCH_TEMPLATE_FILE = 'fetch.client.mjs'

export const FETCH_TEMPLATE_EXPORT
  = 'export const $fetch = /*#__PURE__*/ (() => globalThis.$fetch ||= _$fetch.create({ baseURL: baseURL() }))()'

/**
 * Nuxts Ausdruck bleibt WÖRTLICH stehen, nur als benannte Konstante statt als
 * Export — so bleibt das Anlegen von `globalThis.$fetch` Nuxts Sache. Die
 * Konstante wird unten GELESEN: unbenutzt würde der Bundler den
 * `/*#__PURE__*\/`-Aufruf entfernen, und `globalThis.$fetch` gäbe es nie.
 *
 * NUR IM BROWSER: auf dem Server ist `globalThis` prozessweit und über alle
 * Requests geteilt; ein Haken dort gehörte niemandem. `typeof window` statt
 * `import.meta.client`, weil es unabhängig vom Vite-Define stimmt.
 *
 * FAIL-SOFT IN BEIDE RICHTUNGEN: ohne gesetzten Haken passiert nichts, und ein
 * werfender Haken darf niemals den `$fetch`-Aufruf kaputt machen, den er nur
 * kommentiert.
 */
const NUXT_FETCH_CONST = FETCH_TEMPLATE_EXPORT.replace('export const $fetch =', 'const __pukalaniNuxtFetch =')

export const FETCH_TEMPLATE_WRAP = `${NUXT_FETCH_CONST}
if (typeof window !== 'undefined' && !globalThis.${FETCH_ERROR_HOOK}Wrapped) {
  globalThis.${FETCH_ERROR_HOOK}Wrapped = true
  globalThis.$fetch = __pukalaniNuxtFetch.create({
    onResponseError(context) {
      try {
        globalThis.${FETCH_ERROR_HOOK}?.({
          status: context.response?.status ?? 0,
          reason: context.response?._data?.reason ?? '',
          method: String(context.options?.method ?? 'GET').toUpperCase(),
          url: typeof context.request === 'string' ? context.request : (context.request?.url ?? ''),
        })
      }
      catch {
        // Ein Hinweis darf nie zum Fehler werden
      }
    },
  })
}
export const $fetch = globalThis.$fetch`

/** Nuxts Vorlage mit Interceptor, oder `null`, wenn die Ankerzeile fehlt. */
export function wrapFetchTemplate(source: string): string | null {
  if (!source.includes(FETCH_TEMPLATE_EXPORT)) return null
  return source.replace(FETCH_TEMPLATE_EXPORT, FETCH_TEMPLATE_WRAP)
}
