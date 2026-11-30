import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRaceTablesDB } from './support/raceTablesDB'

/**
 * KH2 — der Leser hinter `registerPoolCommunityRoster`: Communities eines
 * Pool-Projekts und ihre Mitglieder MIT ZUGANG.
 *
 * Gegen die nachgebaute Ablage, die `equal`, `cursorAfter` und `limit`
 * wirklich auswertet. Die Fragen, an denen der Leser still Daten einer
 * fremden Community durchließe: filtert er auf die Community, auf das
 * Projekt und auf `status: 'active'`? Jede Probe hat eine Gegenprobe mit
 * Zeilen, die NICHT kommen dürfen.
 */

const race = createRaceTablesDB()

vi.mock('node-appwrite', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node-appwrite')>()
  return {
    ...actual,
    TablesDB: vi.fn(function () {
      return { listRows: (input: { databaseId?: string, tableId: string, queries?: string[] }) => race.tablesDB.listRows(input) }
    }),
  }
})

const { createPoolCommunityRoster, toPoolCommunitySummary } = await import('../server/utils/poolCommunityRoster')
const { COMMUNITIES_TABLE } = await import('../shared/types/tenantRecord')
const { COMMUNITY_MEMBERS_TABLE } = await import('../shared/types/communityMember')

function roster(memberCap?: number) {
  return createPoolCommunityRoster({ endpoint: 'http://control.test/v1', projectId: 'control', apiKey: 'lese-schluessel', databaseId: 'main', ...(memberCap ? { memberCap } : {}) })
}

function community($id: string, name: string, projectId = 'account', mode = 'pool', status = 'active') {
  race.seed(COMMUNITIES_TABLE, { $id, name, host: `${$id}.test.local`, mode, projectId, status, tenantId: `t-${$id}` })
}

let memberSeq = 0
function member(communityId: string, runtimeUserId: string, status = 'active', runtimeProjectId = 'account', role = 'viewer') {
  memberSeq += 1
  race.seed(COMMUNITY_MEMBERS_TABLE, {
    $id: `m-${String(memberSeq).padStart(5, '0')}`,
    $createdAt: '2026-11-01T00:00:00.000Z',
    communityId,
    runtimeProjectId,
    runtimeUserId,
    role,
    status,
  })
}

beforeEach(() => {
  race.reset()
  memberSeq = 0
})

describe('listCommunities', () => {
  it('nur Pool-Communities DIESES Projekts, nach Namen sortiert', async () => {
    community('c-b', 'Bienen')
    community('c-a', 'Anker')
    community('c-x', 'Fremdes Projekt', 'anderes-projekt')
    community('c-s', 'Silo', 'account', 'silo')
    community('c-d', 'Stillgelegt', 'account', 'pool', 'disabled')

    const list = await roster().listCommunities('account')
    expect(list.map(entry => entry.id)).toEqual(['c-a', 'c-b', 'c-d'])
    expect(list.find(entry => entry.id === 'c-d')?.status).toBe('disabled')
  })

  it('ohne Projekt nichts', async () => {
    community('c-a', 'Anker')
    expect(await roster().listCommunities('')).toEqual([])
  })

  it('ein leerer Name fällt auf den Host zurück', () => {
    expect(toPoolCommunitySummary({ $id: 'c-1', name: '', host: 'eins.test', status: 'active' }).name).toBe('eins.test')
  })
})

describe('listActiveMembers — zwei Communities', () => {
  beforeEach(() => {
    member('c-a', 'u-a1', 'active', 'account', 'owner')
    member('c-a', 'u-a2')
    member('c-a', 'u-entfernt', 'removed')
    member('c-b', 'u-b1')
    member('c-a', 'u-anderes-projekt', 'active', 'anderes-projekt')
  })

  it('A sieht nur ihre Mitglieder mit Zugang', async () => {
    const { members, truncated } = await roster().listActiveMembers('c-a', 'account')
    expect(members.map(entry => entry.userId).sort()).toEqual(['u-a1', 'u-a2'])
    expect(members.find(entry => entry.userId === 'u-a1')?.role).toBe('owner')
    expect(truncated).toBe(false)
  })

  it('B sieht keines von A', async () => {
    const { members } = await roster().listActiveMembers('c-b', 'account')
    expect(members.map(entry => entry.userId)).toEqual(['u-b1'])
  })

  it('ohne Community oder Projekt nichts', async () => {
    expect((await roster().listActiveMembers('', 'account')).members).toEqual([])
    expect((await roster().listActiveMembers('c-a', '')).members).toEqual([])
  })
})

describe('listActiveMembers — Blättern und Obergrenze', () => {
  it('liest über mehrere Seiten', async () => {
    for (let i = 0; i < 230; i += 1) member('c-a', `u-${i}`)
    const { members, truncated } = await roster().listActiveMembers('c-a', 'account')
    expect(members).toHaveLength(230)
    expect(truncated).toBe(false)
  })

  it('meldet eine erreichte Obergrenze, statt still zu kappen', async () => {
    for (let i = 0; i < 250; i += 1) member('c-a', `u-${i}`)
    const { members, truncated } = await roster(100).listActiveMembers('c-a', 'account')
    expect(members.length).toBeLessThan(250)
    expect(truncated).toBe(true)
  })
})
