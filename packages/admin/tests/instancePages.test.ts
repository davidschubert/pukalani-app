import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { Capability } from '../../core/shared/types/authz'
import { ADMIN_TABS, INSTANCE_PAGE_DATA_API, instanceDataServedAt, visibleAdminTabs } from '../shared/instancePages'

/**
 * KH1 (2026-11-30): auf account.pukalani.app zeigte die Konfiguration nur
 * „Konnte nicht geladen werden" — die Seite war am Kontroll-Host zu Hause,
 * ihre Daten-Route nicht. Geprüft wird gegen die ECHTE Präfix-Liste aus
 * packages/core/app/app.config.ts, nicht gegen eine Kopie.
 */
const CORE_CONFIG = readFileSync(fileURLToPath(new URL('../../core/app/app.config.ts', import.meta.url)), 'utf8')
const LIVE_PREFIXES = [...(/controlApiPrefixes:\s*\[([^\]]*)\]/.exec(CORE_CONFIG)?.[1] ?? '').matchAll(/'([^']+)'/g)].map(m => m[1]!)

const PAGES_DIR = fileURLToPath(new URL('../app/pages', import.meta.url))
const everyone = (_: Capability) => true

function vueFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? vueFiles(join(dir, entry.name)) : entry.name.endsWith('.vue') ? [join(dir, entry.name)] : [])
}

/** `dashboard/admin/index.vue` → `/dashboard/admin`, `users/[id].vue` → `/dashboard/users/[id]`. */
function pagePath(file: string): string {
  return `/${relative(PAGES_DIR, file).replace(/\.vue$/, '')}`.replace(/\/index$/, '')
}

describe('Instanz-Seiten auf dem Kontroll-Host (KH1)', () => {
  it('die Präfix-Liste ist gelesen', () => {
    expect(LIVE_PREFIXES.length).toBeGreaterThan(10)
  })

  it('zeigt dort genau Konfiguration, Integrationen, Produkte, System und Personen (KH2)', () => {
    const served = Object.keys(INSTANCE_PAGE_DATA_API)
      .filter(page => instanceDataServedAt(INSTANCE_PAGE_DATA_API[page]!, 'control', LIVE_PREFIXES))
    expect(served.sort()).toEqual([
      '/dashboard/admin/config',
      '/dashboard/admin/integrations',
      '/dashboard/admin/products',
      '/dashboard/system',
      '/dashboard/users',
    ])
  })

  it('Personen nur über die Route mit Community-Wahl, nie die Gesamtliste (KH2)', () => {
    expect(INSTANCE_PAGE_DATA_API['/dashboard/users']).toBe('/api/admin/pool/users')
    // Die Detailseite wirkt auf das Konto in allen Communities — sie bleibt zu.
    expect(instanceDataServedAt(INSTANCE_PAGE_DATA_API['/dashboard/users/[id]']!, 'control', LIVE_PREFIXES)).toBe(false)
    for (const api of ['/api/admin/users', '/api/admin/audit', '/api/admin/gdpr-exports', '/api/admin/storage']) {
      expect(instanceDataServedAt(api, 'control', LIVE_PREFIXES), api).toBe(false)
    }
  })

  it('lässt Silo, Einzelbetrieb und Mandanten-Host unberührt', () => {
    for (const place of ['single-tenant', 'community'] as const) {
      for (const api of Object.values(INSTANCE_PAGE_DATA_API)) {
        expect(instanceDataServedAt(api, place, []), `${place} ${api}`).toBe(true)
      }
    }
  })

  it('der Admin-Eintrag führt dort auf die Konfiguration, nicht ins gesperrte Protokoll', () => {
    expect(visibleAdminTabs('control', LIVE_PREFIXES, everyone).map(tab => tab.key))
      .toEqual(['config', 'integrations', 'products'])
    // Gegenprobe: im Silo bleibt das Protokoll der erste Reiter.
    expect(visibleAdminTabs('single-tenant', LIVE_PREFIXES, everyone)[0]?.key).toBe('audit')
    // Capability bleibt Pflicht.
    expect(visibleAdminTabs('control', LIVE_PREFIXES, c => c === 'audit.read')).toEqual([])
  })

  it('ohne Präfixe ist dort keine Instanz-Seite erreichbar (fail-closed)', () => {
    expect(visibleAdminTabs('control', [], everyone)).toEqual([])
    for (const api of Object.values(INSTANCE_PAGE_DATA_API)) {
      expect(instanceDataServedAt(api, 'control', [])).toBe(false)
    }
  })

  it('jede Betreiber-Seite nennt ihre Daten-Route — und zwar die aus der Liste', () => {
    const operatorPages = vueFiles(PAGES_DIR)
      .map(file => ({ file, src: readFileSync(file, 'utf8') }))
      .filter(({ src }) => /definePageMeta\([^)]*dashboardScope:\s*'operator'/.test(src))
    expect(operatorPages.length).toBeGreaterThan(8)
    for (const { file, src } of operatorPages) {
      const path = pagePath(file)
      // Die Hülle `/dashboard/admin` (admin.vue) rendert nur Reiter; ihre
      // Index-Seite (admin/index.vue) trägt die Daten-Route.
      if (relative(PAGES_DIR, file) === 'dashboard/admin.vue') continue
      const declared = /controlApi:\s*'([^']+)'/.exec(src)?.[1]
      expect(declared, `${path}: controlApi fehlt`).toBeTruthy()
      expect(declared, path).toBe(INSTANCE_PAGE_DATA_API[path])
    }
  })

  it('jeder Admin-Reiter hat eine Daten-Route', () => {
    for (const tab of ADMIN_TABS) {
      expect(INSTANCE_PAGE_DATA_API[tab.to], tab.to).toMatch(/^\/api\/admin\//)
    }
  })
})
