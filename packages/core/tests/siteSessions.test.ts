import { beforeEach, describe, expect, it, vi } from 'vitest'
import { sessionAuthLabel } from '../shared/sessionMethod'

/**
 * Welche Seite ist eine Seiten-Sitzung (PK1-EIN, system-043): Schreiber und
 * Leser der Tabelle `site_sessions` und das Wort in der Sitzungsliste.
 */

const rows = new Map<string, { $id: string, userId: string, host: string }>()
const deleted: string[] = []
let failWith: { code: number } | null = null
const logs: string[] = []

vi.mock('../server/lib/appwrite', () => ({
  createAdminClient: () => ({
    tablesDB: {
      createRow: async ({ rowId, data }: { rowId: string, data: { userId: string, host: string } }) => {
        if (failWith) throw Object.assign(new Error('x'), failWith)
        if (rows.has(rowId)) throw Object.assign(new Error('exists'), { code: 409 })
        rows.set(rowId, { $id: rowId, ...data })
      },
      listRows: async () => {
        if (failWith) throw Object.assign(new Error('x'), failWith)
        return { rows: [...rows.values()] }
      },
      deleteRow: async ({ rowId }: { rowId: string }) => {
        deleted.push(rowId)
        rows.delete(rowId)
      },
    },
  }),
}))
vi.mock('../server/utils/logEvent', () => ({ logEvent: (_l: string, event: string) => { logs.push(event) } }))

const event = {} as never
const t = (key: string) => (key === 'account.sessions.method.server' ? 'Community-Seite' : key)

beforeEach(() => {
  rows.clear()
  deleted.length = 0
  failWith = null
  logs.length = 0
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { appwriteDatabaseId: 'db' } }))
})

describe('Seiten-Sitzung: welche Seite', () => {
  it('merkt den Host und liefert ihn für lebende Sitzungen', async () => {
    const { rememberSiteSession, siteSessionHosts } = await import('../server/utils/siteSessions')
    await rememberSiteSession(event, 'u1', 's1', 'meine-seite.de')
    await rememberSiteSession(event, 'u1', 's1', 'meine-seite.de') // 409 ist kein Fehler
    expect((await siteSessionHosts(event, 'u1', ['s1', 's2'])).get('s1')).toBe('meine-seite.de')
    expect(logs).toEqual([])
  })

  it('räumt Zeilen ab, deren Sitzung nicht mehr lebt, und fremde Konten bleiben außen', async () => {
    const { rememberSiteSession, siteSessionHosts } = await import('../server/utils/siteSessions')
    await rememberSiteSession(event, 'u1', 'alt', 'a.de')
    await rememberSiteSession(event, 'u2', 'fremd', 'b.de')
    const hosts = await siteSessionHosts(event, 'u1', ['neu'])
    expect(hosts.size).toBe(0)
    expect(deleted).toEqual(['alt'])
    expect(hosts.has('fremd')).toBe(false)
  })

  it('Fehler enden leer und im Log, fehlende Tabelle (404) ohne Lärm', async () => {
    const { rememberSiteSession, siteSessionHosts } = await import('../server/utils/siteSessions')
    failWith = { code: 404 }
    await rememberSiteSession(event, 'u1', 's1', 'a.de')
    expect((await siteSessionHosts(event, 'u1', ['s1'])).size).toBe(0)
    expect(logs).toEqual(['auth.site_session_label_failed'])
    failWith = { code: 500 }
    expect((await siteSessionHosts(event, 'u1', ['s1'])).size).toBe(0)
    expect(logs).toEqual(['auth.site_session_label_failed', 'auth.site_session_label_failed'])
  })

  it('ohne Host oder Sitzung schreibt nichts', async () => {
    const { rememberSiteSession } = await import('../server/utils/siteSessions')
    await rememberSiteSession(event, 'u1', 's1', '')
    expect(rows.size).toBe(0)
  })
})

describe('sessionAuthLabel', () => {
  it('nennt bei einer Seiten-Sitzung die Seite, sonst nur das Wort', () => {
    expect(sessionAuthLabel({ provider: 'server', siteHost: 'meine-seite.de' }, t)).toBe('Community-Seite: meine-seite.de')
    expect(sessionAuthLabel({ provider: 'server', siteHost: '' }, t)).toBe('Community-Seite')
    expect(sessionAuthLabel({ provider: 'server' }, t)).toBe('Community-Seite')
    // Gegenprobe: ein anderer Weg zeigt nie einen Host.
    expect(sessionAuthLabel({ provider: 'email', siteHost: 'x.de' }, (k) => k)).toBe('account.sessions.method.email')
  })
})
