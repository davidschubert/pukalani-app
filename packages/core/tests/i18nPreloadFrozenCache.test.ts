import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'

/**
 * I18N1: mit `experimental.preload` (TK1) schrieb ein Prod-Build JEDER App bei
 * JEDER Server-Anfrage `Failed to load messages for locale "en" TypeError:
 * Cannot assign to read only property '…'` ins Log.
 *
 * Ablauf in @nuxtjs/i18n 10.6.0: der Nachrichten-Cache des Servers friert
 * seine Werte ein (`deepFreeze` in `server/utils/cache.js`). Das
 * Preload-Plugin legt den Katalog, den vue-i18n per Referenz hält, also
 * dieses eingefrorene Objekt, nach `event.context.nuxtI18n.messages[locale]`.
 * Das nächste `loadMessages(locale)` derselben Anfrage (Sprach-Erkennung der
 * Route) kopierte den Cache per `deepCopy` dorthin, also in sich selbst, und
 * scheiterte am ersten Blatt-Schlüssel. `imprint` war nur zufällig der letzte
 * Schlüssel der platform-Texte (`legal.imprint`). Die Texte der Seite waren
 * trotzdem da; der Fehler war Lärm im Log, der echte Fehler überdeckt.
 *
 * Behoben durch den Upstream-Fix 384227b5 (nuxt-modules/i18n#4153, ab
 * 10.7.0, seit 2026-12-01 mit Nuxt 4.7 im Baum, Issue 651); vorher lag er als
 * pnpm-Patch auf 10.6.0. Der Wächter bleibt: er fällt, wenn eine künftige
 * Ausgabe die Kopie zurückbringt.
 * Die Server-Datei lässt sich ohne Nuxt-Build nicht laden (`#app`,
 * `#build/…`), darum liest der Wächter sie wie die TK1-Wächter in
 * `i18nCatalogLater.test.ts`.
 */

const require = createRequire(import.meta.url)
const i18nDir = dirname(require.resolve('@nuxtjs/i18n/package.json'))
const read = (path: string) => readFileSync(join(i18nDir, 'dist/runtime', path), 'utf8')

/** Der Rumpf einer Methode `name(…) { … }` bis zur passenden Klammer. */
function methodBody(source: string, signature: string): string {
  const start = source.indexOf(signature)
  if (start < 0) return ''
  const open = source.indexOf('{', start)
  let depth = 0
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++
    if (source[i] === '}' && --depth === 0) return source.slice(open, i + 1)
  }
  return ''
}

/** Wie der Server-Cache des Moduls: rekursiv eingefroren. */
function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child)
    Object.freeze(value)
  }
  return value
}

describe('I18N1: der Server-Kontext schreibt nicht in den eingefrorenen Preload-Katalog', () => {
  let deepCopy: (src: unknown, des: unknown) => void

  beforeAll(async () => {
    // Dieselbe Kopie von @intlify/shared, die das Modul benutzt.
    const shared = createRequire(join(i18nDir, 'package.json')).resolve('@intlify/shared')
    deepCopy = (await import(/* @vite-ignore */ pathToFileURL(shared).href) as { deepCopy: typeof deepCopy }).deepCopy
  })

  it('Voraussetzung: das Preload-Plugin legt den Katalog per Referenz in den Server-Kontext', () => {
    const preload = read('plugins/preload.js')
    expect(preload).toMatch(/serverI18n\.messages\[k\]\s*=[^;]*msg\[k\]/)
  })

  it('loadMessages im Server-Kontext kopiert nichts nach `this.messages`', () => {
    const body = methodBody(read('server/context.js'), 'async loadMessages(locale)')
    expect(body, 'loadMessages nicht gefunden: Server-Kontext von @nuxtjs/i18n prüfen').not.toBe('')
    expect(body).not.toMatch(/this\.messages/)
  })

  it('Gegenprobe: genau diese Kopie wirft auf dem Zustand nach dem Preload', () => {
    const cached = deepFreeze({ en: { app: { tagline: 'Your community' }, legal: { imprint: 'Imprint' } } })
    // So steht es nach dem Preload-Plugin im Server-Kontext: dieselbe Referenz.
    const requestMessages: Record<string, unknown> = { en: cached.en }
    expect(() => deepCopy(cached, requestMessages)).toThrow(/read only property 'imprint'/)
    // Ohne eingefrorenes Ziel geht dieselbe Kopie durch.
    expect(() => deepCopy(cached, {})).not.toThrow()
  })
})
