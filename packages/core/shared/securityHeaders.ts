import { CSP_REPORT_PATH } from './cspReport'

/**
 * SCHUTZ-KOPFZEILEN AUS EINER STELLE (SEC-006, seit 2026-11-16).
 *
 * Vorher sendete kein Host HSTS, `nosniff` kam nur dort, wo nginx es zufällig
 * setzte, und API-Antworten wie Dateien trugen gar nichts. Die Regeln stehen
 * hier pur (testbar ohne Nitro); gesetzt werden sie von
 * `server/plugins/security-headers.ts` — für JEDE Antwort, nicht nur für
 * SSR-Seiten.
 *
 * Bewusst NICHT hier: `frame-ancestors`. Diese eine Kopfzeile kennt
 * Embed-Erlaubnis und Verbots-Liste und entsteht weiter nur in
 * `server/utils/frameAncestors.ts`. Ebenso bewusst KEIN `X-Frame-Options`:
 * `frame-ancestors` deckt es, und XFO kann die Erlaubnisliste des
 * Embed-Produkts (`/embed` in fremden Seiten) gar nicht ausdrücken — ein
 * `SAMEORIGIN` daneben bräche jede Einbettung in Browsern, die XFO
 * auswerten.
 */

/**
 * EIN JAHR (Stufe 2, seit 2026-11-16). Stufe 1 war ein Tag: einige Stunden
 * lang live auf allen acht Hosts, jede Seite, jede API und das eingebettete
 * Produkt liefen normal — erst danach das Jahr (Davids Entscheidung: zwei
 * Stufen). KEIN `includeSubDomains` (Kundendomains und Unter-Adressen, die
 * nicht diese App bedient — einzige Ausnahme der Apex der Betreiber-Zone,
 * `HSTS_ZONE_APEX_HOST` unten), KEIN `preload` — HSTS ist schwer zurückzunehmen:
 * ein Browser, der den Wert einmal gesehen hat, hält sich bis zum Ablauf
 * daran, auch wenn der Server ihn längst nicht mehr sendet. Zurück geht nur
 * langsam: einen kleinen Wert senden und warten, bis die alten Zusagen in den
 * Browsern abgelaufen sind. `null` schaltet HSTS ab.
 */
export const HSTS_MAX_AGE_SECONDS: number | null = 31536000

/**
 * DER APEX DER BETREIBER-ZONE — der EINE Host, dessen HSTS `includeSubDomains`
 * trägt (SE1 b, Davids Entscheidung 2026-12-02).
 *
 * Warum NUR er: `includeSubDomains` am Apex gilt für die GANZE Zone
 * `*.pukalani.app` — das ist der Zweck, und nur der Apex kann ihn erfüllen.
 * Dieselbe Zusage an einem Unter-Host (`www.`, `admin.`, `account.`, eine
 * Community) deckte nur dessen eigene Unter-Adressen und brächte nichts. An
 * einer KUNDENDOMAIN wäre sie ein Übergriff: sie bände Unter-Adressen des
 * Kunden, die diese App nie bedient. Darum ein genauer Namensvergleich, kein
 * „endet auf". Derselbe Name steht in `packages/control/schemas/tenant.ts`
 * (`OPERATOR_APEX`; core darf control nicht kennen) — ein Test in control
 * hält beide gleich.
 */
export const HSTS_ZONE_APEX_HOST = 'pukalani.app'

/**
 * DAUER DER ZONEN-ZUSAGE am Apex, in STUFEN (SE1 b, Davids Entscheidung
 * 2026-12-02: jede Stufe ein eigener Pull Request, die nächste nur mit Davids
 * Ja — der Wert lässt sich nicht schneller zurücknehmen, als er gilt):
 *   Stufe 1: 300        (5 Minuten) — live 2026-12-02 (Build e74aaad1)
 *   Stufe 2: 86400      (ein Tag) — live 2026-12-02 (Build 041e718e)
 *   Stufe 3: 31536000   (ein Jahr) — AKTIV, Davids Ja vom 2026-12-02; ENDSTAND
 * Bestandsaufnahme vor Stufe 1: `docs/plans/offen/SE1.md` (b). KEIN `preload`
 * in keiner Stufe — `preload` wäre eine eigene, spätere Entscheidung.
 * Zurück: `null` — der Apex sendet dann wieder `HSTS_MAX_AGE_SECONDS` ohne
 * Zusatz. Das hilft nach dieser Stufe nur noch BEGRENZT: ein Browser, der die
 * Jahres-Zusage einmal gesehen hat, hält sie bis zu ihrem Ablauf, also bis zu
 * einem Jahr, auch für jede Unter-Adresse der Zone. Wirklich zurück geht nur
 * `max-age=0; includeSubDomains` am Apex, und auch das erreicht nur Browser,
 * die den Apex danach noch einmal besuchen.
 */
export const HSTS_ZONE_MAX_AGE_SECONDS: number | null = 31536000

/**
 * Turnstile lädt sein Skript von hier (`TurnstileWidget.vue`, `SCRIPT_URL`).
 * Ein Test hält beide Stellen zusammen.
 */
export const TURNSTILE_SCRIPT_ORIGIN = 'https://challenges.cloudflare.com'

/**
 * Ist das ein Host, auf dem HSTS nichts verloren hat? Ein `localhost`, das
 * sich einen Tag lang HTTPS merkt, sperrt jeden anderen lokalen Dienst auf
 * demselben Namen aus — die Falle trifft Entwickler, nicht Angreifer.
 *
 * Leer oder fehlend gilt als lokal: h3 fällt ohne `Host` auf `localhost`
 * zurück, und genau so kommen die internen Abrufe (i18n-self-fetch,
 * Fehlerseiten-Durchgang) an. Eine öffentliche Antwort ohne Host gibt es
 * hinter nginx nicht.
 */
export function isLocalRequestHost(host: string | null | undefined): boolean {
  const raw = (host ?? '').trim().toLowerCase()
  if (!raw) return true
  // IPv6 in eckigen Klammern behält seine Doppelpunkte, der Port steht danach.
  const name = raw.startsWith('[')
    ? raw.slice(0, raw.indexOf(']') + 1)
    : raw.replace(/:\d*$/, '')
  if (name === 'localhost' || name === '127.0.0.1' || name === '[::1]') return true
  return name.endsWith('.localhost') || name.endsWith('.test')
}

/**
 * Ist das GENAU der Apex der Betreiber-Zone? Groß-/Kleinschreibung zählt
 * nicht (DNS-Namen sind gleich, Browser schicken klein), ein Port auch nicht
 * (`pukalani.app:443` ist derselbe Host, und HSTS gilt je Name, nie je Port —
 * RFC 6797 § 8.1). Ein Punkt am Ende (`pukalani.app.`) ist ein ANDERER Name
 * für den Browser und bekommt die Zusage nicht.
 */
export function isZoneApexHost(host: string | null | undefined): boolean {
  const name = (host ?? '').trim().toLowerCase().replace(/:\d*$/, '')
  return name === HSTS_ZONE_APEX_HOST
}

/** Der Wert der HSTS-Kopfzeile für einen Host, `null` = keine Kopfzeile. */
export function hstsHeaderValue(
  host: string | null | undefined,
  hstsMaxAge: number | null = HSTS_MAX_AGE_SECONDS,
  zoneMaxAge: number | null = HSTS_ZONE_MAX_AGE_SECONDS,
): string | null {
  if (hstsMaxAge === null || isLocalRequestHost(host)) return null
  if (zoneMaxAge !== null && isZoneApexHost(host)) return `max-age=${zoneMaxAge}; includeSubDomains`
  return `max-age=${hstsMaxAge}`
}

/**
 * Die Kopfzeilen für ALLE Antworten (Seiten, API, Dateien, Fehler).
 *
 * `permissions-policy` sperrt nur, was kein Client-Code nutzt (Kamera,
 * Mikrofon, Standort — per Suche in packages/ und apps/ geprüft, 2026-11-16).
 * Braucht ein Produkt eine davon, gehört sie HIER heraus, nicht in eine
 * zweite Kopfzeile daneben.
 */
export function baseSecurityHeaders(
  host: string | null | undefined,
  hstsMaxAge: number | null = HSTS_MAX_AGE_SECONDS,
): Record<string, string> {
  const headers: Record<string, string> = {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  }
  const hsts = hstsHeaderValue(host, hstsMaxAge)
  if (hsts !== null) headers['strict-transport-security'] = hsts
  return headers
}

/** Dieselbe Form wie der Filter in `frameAncestors.ts` — der Wert landet unescaped im Kopf. */
const SAFE_ORIGIN = /^https?:\/\/[\w.[\]-]+(:(\d+|\*))?$/

/**
 * WIE STRENG DIE SKRIPT-REGEL EINER APP IST (SE1 a, seit 2026-11-30).
 *
 * `enforce`: der Browser FÜHRT NUR AUS, was von der eigenen Herkunft, einer
 * bekannten fremden Quelle oder aus einem Inline-Skript mit der Nonce DIESER
 * Antwort kommt — `Content-Security-Policy`, kein `'unsafe-inline'`.
 * `report-only`: die Beobachtung von Stufe 1 (`'unsafe-inline'`, der Browser
 * meldet nur). SCHUTZ ist im Core AN (CLAUDE.md, Config-Gates): eine App, die
 * beobachtend bleibt, schreibt das samt Grund in ihre `app.config.ts`.
 */
export type ScriptCspMode = 'enforce' | 'report-only'

export const SCRIPT_CSP_MODES: readonly ScriptCspMode[] = ['enforce', 'report-only']

/** Unbekannter oder fehlender Wert ⇒ `enforce` (Schutz fällt nicht still weg). */
export function resolveScriptCspMode(value: unknown): ScriptCspMode {
  return value === 'report-only' ? 'report-only' : 'enforce'
}

/** Die Teile hinter `script-src`, die beide Stufen teilen. */
function scriptCspTail(): string {
  return `object-src 'none'; base-uri 'self'; report-uri ${CSP_REPORT_PATH}`
}

/**
 * WEBASSEMBLY ÜBERSETZEN DÜRFEN (SE1 a, seit 2026-11-30), je App ein Schalter
 * (`pukalani.csp.wasm`, Core-Vorgabe AUS). Gesetzt NUR, wo eine Funktion im
 * Browser nachweislich WebAssembly übersetzt — heute die Hilfe: Nuxt Content
 * fragt dort Navigation, Seiten und Suche aus einer SQLite-Datenbank im
 * Browser ab (`@sqlite.org/sqlite-wasm`, `WebAssembly.instantiate`), und
 * einen Schalter gegen diese Browser-Datenbank hat das Modul nicht.
 *
 * Bewusst `'wasm-unsafe-eval'` und NIE `'unsafe-eval'`: es erlaubt nur das
 * Übersetzen von WebAssembly, kein `eval`/`new Function` für JavaScript.
 */
export interface ScriptCspOptions {
  wasm?: boolean
}

function scriptSrcExtras(options: ScriptCspOptions): string[] {
  return options.wasm ? ["'wasm-unsafe-eval'"] : []
}

function safeOrigins(extraScriptOrigins: string[]): string[] {
  return [...new Set(extraScriptOrigins.filter(o => SAFE_ORIGIN.test(o)))]
}

/**
 * `Content-Security-Policy-Report-Only` für SSR-Seiten — Stufe 1, nur
 * BEOBACHTEN.
 *
 * `'unsafe-inline'` steht drin, weil Nuxt seinen Payload und kleine
 * Start-Skripte inline ins HTML schreibt; ohne Nonce schlüge `'self'` allein
 * auf jeder Seite an, und das Signal ginge im Rauschen unter. Diese Stufe
 * fragt deshalb nur eines: lädt eine Seite Skripte von einer FREMDEN Quelle,
 * die wir nicht kennen?
 *
 * `report-uri` (SE1 a, seit 2026-11-17): der Browser schickt jeden Verstoß
 * an die eigene Annahme-Route (`CSP_REPORT_PATH`, relativ — also an den Host
 * der Seite). Bewusst NICHT der Eingang für Browser-Fehler: Erweiterungen
 * schieben Skripte in jede Seite und lösen Berichte aus, ohne dass die Seite
 * etwas falsch macht; die Route sortiert sie aus, zählt je Verstoß und
 * schreibt nichts über Personen (`shared/cspReport.ts`). `report-uri` und
 * nicht `report-to`: es braucht keine zweite Kopfzeile, und jeder Browser
 * versteht es.
 */
export function scriptCspReportOnly(extraScriptOrigins: string[], options: ScriptCspOptions = {}): string {
  const scriptSrc = ["'self'", "'unsafe-inline'", ...scriptSrcExtras(options), ...safeOrigins(extraScriptOrigins)].join(' ')
  return `script-src ${scriptSrc}; ${scriptCspTail()}`
}

/**
 * Die SCHARFE Skript-Regel (Stufe 3): `'self'`, die Nonce dieser Antwort und
 * die bekannten fremden Quellen. Bewusst OHNE `'strict-dynamic'`: damit
 * zählten `'self'` und die Quellen-Liste in neuen Browsern nicht mehr, und
 * jedes Skript, das ein erlaubtes Skript nachlädt, liefe ohne Prüfung der
 * Herkunft. So bleibt die Liste (`knownScriptOrigins()`) die EINE Stelle,
 * die sagt, woher Skripte kommen dürfen. `report-uri` bleibt: ein geblockter
 * Versuch landet in derselben Zählung wie vorher.
 *
 * Steht als ZWEITE Anweisung neben `frame-ancestors` in derselben Kopfzeile
 * (`applyDocumentSecurityHeaders`) — eine Kopfzeile, nicht zwei.
 */
export function scriptCspEnforce(extraScriptOrigins: string[], nonce: string, options: ScriptCspOptions = {}): string {
  if (!CSP_NONCE.test(nonce)) throw new Error('scriptCspEnforce: Nonce hat nicht die erwartete Form')
  const scriptSrc = ["'self'", `'nonce-${nonce}'`, ...scriptSrcExtras(options), ...safeOrigins(extraScriptOrigins)].join(' ')
  return `script-src ${scriptSrc}; ${scriptCspTail()}`
}

/** Base64 aus 16 Zufalls-Bytes: 24 Zeichen, Ende `==`. Nichts anderes landet im Kopf. */
const CSP_NONCE = /^[A-Za-z0-9+/]{22}==$/

/** Eine frische Nonce je Antwort (16 Bytes aus dem Zufall der Plattform). */
export function createCspNonce(): string {
  const bytes = new Uint8Array(16)
  globalThis.crypto.getRandomValues(bytes)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

/**
 * Jedem `<script`-Tag in einem HTML-STÜCK die Nonce geben, das noch keine
 * trägt.
 *
 * NUR für die Stücke, die Nuxt und Unhead SELBST schreiben (Kopf, Anfang und
 * Ende des Body: Payload, `window.__NUXT__`, Farbmodus, Analytics-Start) —
 * NIE für das gerenderte App-HTML (`htmlContext.body`). Darin steht Inhalt von
 * Konten; ein `<script>`, das dort durch eine Lücke hineinkäme, bekäme sonst
 * die Nonce mit, und die Regel schützte vor genau dem nicht, wofür es sie
 * gibt.
 */
export function addScriptNonce(chunk: string, nonce: string): string {
  if (!CSP_NONCE.test(nonce)) throw new Error('addScriptNonce: Nonce hat nicht die erwartete Form')
  return chunk.replace(/<script(?=[\s>])(?![^>]*\snonce=)/gi, `<script nonce="${nonce}"`)
}
