import type { H3Event } from 'h3'
import { resolveFrameAncestors } from '../utils/frameAncestors'
import { analyticsScriptOrigins } from '../../shared/analyticsScript'
import {
  TURNSTILE_SCRIPT_ORIGIN,
  addScriptNonce,
  baseSecurityHeaders,
  createCspNonce,
  resolveScriptCspMode,
  scriptCspEnforce,
  scriptCspReportOnly,
  type ScriptCspMode,
} from '../../shared/securityHeaders'

/**
 * SCHUTZ-KOPFZEILEN (Embed-Vorarbeit E0, seit 2026-11-16 SEC-006) — zwei
 * Haken, zwei Reichweiten.
 *
 * `request` läuft für JEDE Antwort: Seiten, `/api/*`, `/_nuxt/*`,
 * public-Dateien, Fehler. Hier stehen die Kopfzeilen, die für alles gelten
 * (`shared/securityHeaders.ts`). Bewusst SO FRÜH: eine Route oder Middleware,
 * die strenger sein will (`referrer-policy: no-referrer` auf einer Seite mit
 * Token in der Adresse), setzt ihren Wert danach selbst und gewinnt, weil
 * `setResponseHeader` ersetzt statt anzuhängen.
 *
 * `render:html` gibt den Skripten, die Nuxt und Unhead selbst schreiben, die
 * Nonce dieser Antwort (nur bei scharfer Regel, SE1 a).
 *
 * `render:response` trifft nur SSR-Seiten: `frame-ancestors` (nur Dokumente
 * werden geframet; der Wert entsteht allein in `utils/frameAncestors.ts`),
 * die Skript-CSP (scharf oder beobachtend, `pukalani.csp.scripts`) und das
 * Entfernen von `x-powered-by: Nuxt`.
 *
 * Die Haken-Logik steht als benannte Funktionen da, damit der Test sie an
 * einer echten h3-App laufen lassen kann (`tests/securityHeaders.test.ts`).
 */

/**
 * Den Host ROH aus der Kopfzeile, NICHT über `getRequestURL`: dieser Haken
 * läuft VOR `00.host-header.ts`, ein kaputter Host würde dort werfen — und
 * Nitro verschluckt Fehler aus dem `request`-Haken still, die Antwort ginge
 * dann ganz ohne Schutz-Kopfzeilen hinaus. Für die einzige Frage hier
 * („lokal oder nicht?") reicht der rohe Wert.
 */
export function applyBaseSecurityHeaders(event: H3Event): void {
  setResponseHeaders(event, baseSecurityHeaders(getHeader(event, 'host')))
}

/**
 * Nitro reicht `response.headers` als Abbild der Node-Antwort herein (Nuxts
 * Renderer kopiert alles, was am Event steht, hinein und setzt es danach
 * erneut). Darum stehen die Basis-Kopfzeilen aus dem `request`-Haken hier
 * schon drin und werden NICHT doppelt: `setResponseHeaders` ersetzt je Name.
 * Was eine Middleware am Event gesetzt hat, wandert mit und überlebt — wie
 * in `html-no-cache.ts`.
 *
 * `x-powered-by` muss an BEIDEN Stellen weg: Nuxt setzt es auch direkt am
 * Event, ein Löschen nur im Objekt käme beim Absenden wieder.
 */
export async function applyDocumentSecurityHeaders(
  response: { headers?: Record<string, string> },
  event: H3Event,
  options: { scriptCsp: ScriptCspMode | 'off', extraScriptOrigins: string[], wasm?: boolean },
): Promise<void> {
  const value = await resolveFrameAncestors(event, getRequestURL(event).pathname)
  removeResponseHeader(event, 'x-powered-by')
  const headers: Record<string, string> = { ...response.headers }
  delete headers['x-powered-by']
  delete headers['content-security-policy-report-only']
  const nonce = readCspNonce(event)
  if (options.scriptCsp === 'enforce' && nonce) {
    headers['content-security-policy'] = `frame-ancestors ${value}; ${scriptCspEnforce(options.extraScriptOrigins, nonce, { wasm: options.wasm })}`
  }
  else {
    headers['content-security-policy'] = `frame-ancestors ${value}`
    // Scharf ohne Nonce heißt: `render:html` lief für diese Antwort nicht
    // (kein HTML aus Nuxts Renderer). Dann beobachten statt blind sperren.
    if (options.scriptCsp !== 'off') {
      headers['content-security-policy-report-only'] = scriptCspReportOnly(options.extraScriptOrigins, { wasm: options.wasm })
    }
  }
  response.headers = headers
}

/** Die Nonce, die `applyScriptNonces` für DIESE Antwort gesetzt hat. */
function readCspNonce(event: H3Event): string {
  const nonce = (event.context as { cspNonce?: unknown }).cspNonce
  return typeof nonce === 'string' ? nonce : ''
}

/**
 * `render:html`: EINE Nonce je Antwort, an `event.context`, und an jedes
 * `<script` in Kopf, Body-Anfang und Body-Ende — NICHT an `body`, das
 * gerenderte App-HTML mit Inhalt von Konten (Begründung bei
 * `addScriptNonce`). Der Seiten-Cache (`pukalani.pageCache`) legt HTML und
 * Kopfzeilen ZUSAMMEN ab; ein Treffer liefert beide mit derselben Nonce aus
 * (60 s lang dieselbe, nur auf Seiten ohne Konten).
 */
export function applyScriptNonces(
  html: { head: string[], bodyPrepend: string[], bodyAppend: string[] },
  event: H3Event,
): void {
  const nonce = createCspNonce()
  ;(event.context as { cspNonce?: string }).cspNonce = nonce
  html.head = html.head.map(chunk => addScriptNonce(chunk, nonce))
  html.bodyPrepend = html.bodyPrepend.map(chunk => addScriptNonce(chunk, nonce))
  html.bodyAppend = html.bodyAppend.map(chunk => addScriptNonce(chunk, nonce))
}

/**
 * Fremde Skript-Quellen, die der Client-Code WIRKLICH lädt (per Suche
 * belegt, 2026-11-16): Turnstile und das Analytics-Skript. Kommt eine dazu,
 * gehört sie hier hinein — sonst sperrt die scharfe Regel sie (und meldet
 * sie), die beobachtende meldet sie nur.
 */
function knownScriptOrigins(): string[] {
  const appConfig = useAppConfig() as {
    pukalani?: { analytics?: { enabled?: boolean, provider?: string, src?: string, instance?: string } }
  }
  return [TURNSTILE_SCRIPT_ORIGIN, ...analyticsScriptOrigins(appConfig.pukalani?.analytics)]
}

/** `pukalani.csp.scripts` der App; im Dev-Server immer `off`. */
function scriptCspModeOf(): ScriptCspMode | 'off' {
  // Im Dev-Server bleibt die Skript-CSP aus: dort schieben Vite und die
  // DevTools eigene Skripte ein, und eine Meldung daraus sagte nichts über
  // das, was ausgeliefert wird.
  if (import.meta.dev) return 'off'
  const appConfig = useAppConfig() as { pukalani?: { csp?: { scripts?: unknown } } }
  return resolveScriptCspMode(appConfig.pukalani?.csp?.scripts)
}

/** `pukalani.csp.wasm` der App (`ScriptCspOptions` in `shared/securityHeaders.ts`). Nur `true` schaltet ein. */
function scriptCspWasmOf(): boolean {
  const appConfig = useAppConfig() as { pukalani?: { csp?: { wasm?: unknown } } }
  return appConfig.pukalani?.csp?.wasm === true
}

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    applyBaseSecurityHeaders(event)
  })
  nitroApp.hooks.hook('render:html', (html, { event }) => {
    if (scriptCspModeOf() === 'enforce') applyScriptNonces(html, event)
  })
  nitroApp.hooks.hook('render:response', async (response, { event }) => {
    const scriptCsp = scriptCspModeOf()
    await applyDocumentSecurityHeaders(response, event, {
      scriptCsp,
      extraScriptOrigins: scriptCsp === 'off' ? [] : knownScriptOrigins(),
      wasm: scriptCspWasmOf(),
    })
  })
})
