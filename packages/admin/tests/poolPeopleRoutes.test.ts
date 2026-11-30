import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'
import { requirePermission } from '../../core/server/utils/requirePermission'
import {
  __resetPoolCommunityRoster,
  listControlCommunities,
  type PoolCommunityRoster,
  registerPoolCommunityRoster,
  requireControlCommunity,
} from '../../core/server/utils/controlCommunityScope'
import type { PoolCommunityListResponse, PoolPeopleResponse } from '../shared/types/admin'

/**
 * KH2 — PERSONEN JE COMMUNITY auf dem Kontroll-Host, Isolationsbeweis mit
 * ZWEI Communities (Davids Entscheidung 2026-11-30: „Ja, je Community").
 *
 * Echte Handler, echte Wachen (`requirePermission`, `requireControlCommunity`
 * aus dem Core). Nachgebildet sind nur die Naht zum Control Plane (der Leser
 * `PoolCommunityRoster`) und Appwrites Konten-Liste. Die Konten-Liste ist mit
 * Absicht UNDICHT gebaut: sie gibt auf jede Abfrage ALLE Konten des Pools
 * zurück. So beweist der Test, dass die Grenze in der Route steht und nicht
 * an Appwrites Filter hängt.
 *
 * Gefragt wird: A sieht keine Daten von B (und umgekehrt), ohne Wahl gibt es
 * nichts, eine fremde oder erfundene Community wird abgewiesen, auf einem
 * Mandanten-Host und im Silo gibt es die Routen nicht, nur der Betreiber
 * kommt durch, und ohne Leser lehnt die Route ab statt alles zu zeigen.
 */

const COMMUNITIES = [
  { id: 'c-anker', name: 'Anker', host: 'anker.test', status: 'active' },
  { id: 'c-bienen', name: 'Bienen', host: 'bienen.test', status: 'active' },
]

const MEMBERS: Record<string, { userId: string, role: string, joinedAt: string }[]> = {
  'c-anker': [
    { userId: 'u-a1', role: 'owner', joinedAt: '2026-10-01T00:00:00.000Z' },
    { userId: 'u-beide', role: 'viewer', joinedAt: '2026-10-02T00:00:00.000Z' },
  ],
  'c-bienen': [
    { userId: 'u-b1', role: 'owner', joinedAt: '2026-10-03T00:00:00.000Z' },
    { userId: 'u-beide', role: 'moderator', joinedAt: '2026-10-04T00:00:00.000Z' },
  ],
}

function account($id: string, name: string, labels: string[] = []) {
  return {
    $id,
    name,
    email: `${$id}@example.test`,
    prefs: {},
    labels,
    $createdAt: '2026-09-01T00:00:00.000Z',
    accessedAt: '2026-11-29T00:00:00.000Z',
    emailVerification: true,
    status: true,
  }
}

/** Alle Konten des Pools — auch der Betreiber und Konten ohne Community. */
const POOL_ACCOUNTS = [
  account('u-a1', 'Anna Anker'),
  account('u-beide', 'Bea Beide', ['c-anker', 'c-bienen']),
  account('u-b1', 'Ben Bienen'),
  account('u-niemand', 'Nora Niemand'),
  account('u-op', 'Olga Operator', ['admin']),
]

const listedQueries: unknown[] = []

function makeError(input: { status?: number, statusText?: string, data?: unknown }) {
  return Object.assign(new Error(input.statusText ?? 'error'), input)
}

const roster: PoolCommunityRoster = {
  listCommunities: async projectId => projectId === 'account' ? COMMUNITIES : [],
  listActiveMembers: async (communityId, projectId) => ({
    members: projectId === 'account' ? (MEMBERS[communityId] ?? []) : [],
    truncated: false,
  }),
}

interface Who { $id: string, name: string, labels: string[] }
const OPERATOR: Who = { $id: 'u-op', name: 'Olga Operator', labels: ['admin'] }
const INSTANCE_MODERATOR: Who = { $id: 'u-mod', name: 'Mo', labels: ['moderator'] }
const COMMUNITY_OWNER: Who = { $id: 'u-a1', name: 'Anna Anker', labels: ['c-anker'] }

interface Probe {
  who?: Who | null
  query?: Record<string, string>
  controlCenter?: boolean
}

interface Run<T> { status: number, result?: T, error?: { status?: number, data?: { code?: string } } }

async function run<T>(load: () => Promise<{ default: unknown }>, probe: Probe = {}): Promise<Run<T>> {
  vi.stubGlobal('defineEventHandler', (fn: unknown) => fn)
  vi.stubGlobal('createError', makeError)
  vi.stubGlobal('getQuery', () => probe.query ?? {})
  vi.stubGlobal('useRuntimeConfig', () => ({ public: { appwriteProjectId: 'account', appwriteDatabaseId: 'main' } }))
  vi.stubGlobal('requirePermission', requirePermission)
  vi.stubGlobal('requireControlCommunity', requireControlCommunity)
  vi.stubGlobal('listControlCommunities', listControlCommunities)
  vi.stubGlobal('recordAuditView', async () => {})
  vi.stubGlobal('toH3Error', (error: unknown) => error)
  vi.stubGlobal('createAdminClient', () => ({
    users: {
      list: async (input: { queries?: unknown[] }) => {
        listedQueries.push(input.queries)
        return { total: POOL_ACCOUNTS.length, users: POOL_ACCOUNTS }
      },
    },
  }))

  const event = {
    context: {
      user: probe.who === null ? undefined : (probe.who ?? OPERATOR),
      ...(probe.controlCenter === false ? {} : { controlCenter: true }),
    },
  } as unknown as H3Event
  const handler = (await load()).default as (event: H3Event) => Promise<T>
  try {
    return { status: 200, result: await handler(event) }
  }
  catch (thrown) {
    const error = thrown as { status?: number, data?: { code?: string } }
    return { status: error.status ?? 500, error }
  }
}

const loadUsers = () => import('../server/api/admin/pool/users.get')
const loadCommunities = () => import('../server/api/admin/pool/communities.get')

beforeEach(() => {
  registerPoolCommunityRoster(roster)
  listedQueries.length = 0
})

afterEach(() => {
  __resetPoolCommunityRoster()
  vi.unstubAllGlobals()
})

describe('GET /api/admin/pool/users — zwei Communities', () => {
  it('Anker sieht nur ihre Mitglieder, nichts von Bienen', async () => {
    const { status, result } = await run<PoolPeopleResponse>(loadUsers, { query: { community: 'c-anker' } })
    expect(status).toBe(200)
    expect(result!.community.id).toBe('c-anker')
    expect(result!.users.map(user => user.$id).sort()).toEqual(['u-a1', 'u-beide'])
    expect(result!.total).toBe(2)
  })

  it('Bienen sieht nur ihre Mitglieder, nichts von Anker', async () => {
    const { result } = await run<PoolPeopleResponse>(loadUsers, { query: { community: 'c-bienen' } })
    expect(result!.users.map(user => user.$id).sort()).toEqual(['u-b1', 'u-beide'])
  })

  it('ein Konto in beiden zeigt je Community die Rolle DIESER Community — und keine Labels', async () => {
    const anker = (await run<PoolPeopleResponse>(loadUsers, { query: { community: 'c-anker' } })).result!
    const bienen = (await run<PoolPeopleResponse>(loadUsers, { query: { community: 'c-bienen' } })).result!
    expect(anker.users.find(user => user.$id === 'u-beide')?.role).toBe('viewer')
    expect(bienen.users.find(user => user.$id === 'u-beide')?.role).toBe('moderator')
    // Die Labels nennen die übrigen Communities eines Kontos.
    for (const user of [...anker.users, ...bienen.users]) {
      expect(Object.keys(user)).not.toContain('labels')
      expect(JSON.stringify(user)).not.toContain(user.role === 'viewer' ? 'c-bienen' : 'c-anker')
    }
  })

  it('fragt Appwrite nur nach den Konten der gewählten Community', async () => {
    await run<PoolPeopleResponse>(loadUsers, { query: { community: 'c-anker' } })
    const queries = JSON.stringify(listedQueries)
    expect(queries).toContain('u-a1')
    expect(queries).not.toContain('u-b1')
  })

  it('die Suche läuft nur über die Mitglieder der Community', async () => {
    const { result } = await run<PoolPeopleResponse>(loadUsers, { query: { community: 'c-anker', search: 'Ben' } })
    expect(result!.users).toEqual([])
  })
})

describe('GET /api/admin/pool/users — abgewiesen', () => {
  it('ohne Wahl 400 community_required, kein Konto gelesen', async () => {
    const { status, error } = await run(loadUsers)
    expect(status).toBe(400)
    expect(error?.data?.code).toBe('community_required')
    expect(listedQueries).toEqual([])
  })

  it.each(['../c-anker', 'c anker', '', 'x'.repeat(40)])('kaputte Kennung %j: 400', async (community) => {
    const { status } = await run(loadUsers, { query: { community } })
    expect(status).toBe(400)
    expect(listedQueries).toEqual([])
  })

  it('erfundene oder fremde Community: 404 unknown_community', async () => {
    for (const community of ['c-erfunden', 'c-anderes-projekt']) {
      const { status, error } = await run(loadUsers, { query: { community } })
      expect(status, community).toBe(404)
      expect(error?.data?.code).toBe('unknown_community')
    }
    expect(listedQueries).toEqual([])
  })

  it('auf einem Mandanten-Host und im Silo gibt es die Route nicht (404)', async () => {
    const { status } = await run(loadUsers, { query: { community: 'c-anker' }, controlCenter: false })
    expect(status).toBe(404)
    expect(listedQueries).toEqual([])
  })

  it('ohne Leser des Control Plane 503, nie die Konten aller Communities', async () => {
    __resetPoolCommunityRoster()
    const { status, error } = await run(loadUsers, { query: { community: 'c-anker' } })
    expect(status).toBe(503)
    expect(error?.data?.code).toBe('community_scope_unavailable')
    expect(listedQueries).toEqual([])
  })

  it('Lesefehler im Control Plane: 503, kein Konto gelesen', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    registerPoolCommunityRoster({ ...roster, listActiveMembers: async () => { throw new Error('control down') } })
    const { status } = await run(loadUsers, { query: { community: 'c-anker' } })
    expect(status).toBe(503)
    expect(listedQueries).toEqual([])
  })
})

describe('Rollen (OPS-009): nur der Betreiber', () => {
  for (const load of [loadUsers, loadCommunities]) {
    it('ohne Anmeldung 401', async () => {
      expect((await run(load, { who: null, query: { community: 'c-anker' } })).status).toBe(401)
    })
    it('Instanz-Moderator 403', async () => {
      expect((await run(load, { who: INSTANCE_MODERATOR, query: { community: 'c-anker' } })).status).toBe(403)
    })
    it('Owner einer Community 403 — auch für die eigene', async () => {
      expect((await run(load, { who: COMMUNITY_OWNER, query: { community: 'c-anker' } })).status).toBe(403)
    })
    it('Betreiber 200', async () => {
      expect((await run(load, { query: { community: 'c-anker' } })).status).toBe(200)
    })
  }
})

describe('GET /api/admin/pool/communities', () => {
  it('nennt die Communities des Pool-Projekts', async () => {
    const { result } = await run<PoolCommunityListResponse>(loadCommunities)
    expect(result!.communities.map(entry => entry.id)).toEqual(['c-anker', 'c-bienen'])
  })

  it('nur auf dem Kontroll-Host', async () => {
    expect((await run(loadCommunities, { controlCenter: false })).status).toBe(404)
  })

  it('ohne Leser 503', async () => {
    __resetPoolCommunityRoster()
    expect((await run(loadCommunities)).status).toBe(503)
  })
})
