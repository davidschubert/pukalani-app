import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { H3Event } from 'h3'
import { listAllRows } from '../../core/server/utils/listAllRows'
import { hashInviteToken } from '../server/utils/communityTeam'
import { CONTROL_LOCK_TABLE, controlLockSubject } from '../server/utils/controlLock'
import { createRaceTablesDB } from './support/raceTablesDB'

/**
 * PD1 c (2) und (3) — BEITRITT, ANNAHME UND KONTOLÖSCHUNG UNTER DER TEAM-SPERRE.
 *
 * Dieselbe Machart wie `controlRaceRules.test.ts`: echte Routen, echte Sperre
 * (`system_runs` in der Ablage), echte Regeln. Die Ablage gibt in JEDEM Aufruf
 * die Hand ab (`support/raceTablesDB.ts`), zwei Anfragen in `Promise.all`
 * lesen also beide, bevor eine schreibt. Einen Unique-Index kennt die Ablage
 * NICHT — was hier hält, hält über die Sperre, nicht über das Netz dahinter.
 *
 *  (1) Zwei gleichzeitige Beitritte desselben Kontos ⇒ eine Mitgliedschaft.
 *  (2) Annahme einer Einladung gleichzeitig mit der Besitz-Übergabe an dieselbe
 *      Person ⇒ die Community behält genau einen Owner.
 *  (3) Doppelklick auf „Annehmen" ⇒ eine Mitgliedschaft, beide Antworten ok.
 *  (4) Kontolöschung gleichzeitig mit einer Rollenänderung ⇒ ein Owner bleibt.
 *  (5) Kontolöschung über zwei Communities: Sperren sortiert, und eine nicht
 *      prüfbare Sperre bricht ab, bevor etwas geschrieben ist.
 */

const race = createRaceTablesDB()
const { tablesDB, table, seed, failingReads } = race

interface Identity { userId: string, projectId: string, email: string, name: string, emailVerified: boolean }
const identities = new Map<string, Identity>()

vi.mock('../server/utils/onboardingService', () => ({
  requireOnboardingCaller: async () => {},
  verifyRuntimeIdentity: async (_event: unknown, jwt: string) => {
    const found = identities.get(jwt)
    if (!found) throw Object.assign(new Error('Unauthorized'), { status: 401 })
    return found
  },
}))

vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
vi.stubGlobal('useRuntimeConfig', () => ({ public: { appwriteDatabaseId: 'main' } }))
vi.stubGlobal('useAppConfig', () => ({}))
vi.stubGlobal('requireOnboardingCaller', async () => {})
vi.stubGlobal('readValidatedBody', async (event: H3Event, parse: (input: unknown) => unknown) =>
  parse((event.context as { body: unknown }).body))
vi.stubGlobal('createAdminClient', () => ({ tablesDB }))
vi.stubGlobal('listAllRows', listAllRows)
vi.stubGlobal('toH3Error', (error: unknown) => error)
vi.stubGlobal('logEvent', () => {})
vi.stubGlobal('createError', (init: Record<string, unknown>) =>
  Object.assign(new Error(String(init.statusText)), init, { statusCode: init.status }))

type Handler = (event: H3Event) => Promise<unknown>
const load = async (path: string) => (await import(path)).default as unknown as Handler
const join = await load('../server/api/control/community/members/join.post')
const accept = await load('../server/api/control/community/members/accept.post')
const role = await load('../server/api/control/community/members/role.post')
const transfer = await load('../server/api/control/community/members/transfer.post')
const { eraseCommunityUserData } = await import('../server/utils/communityErasure')

const EVENT = { context: {} } as unknown as H3Event
const call = (handler: Handler, body: Record<string, unknown>) =>
  handler({ context: { body } } as unknown as H3Event)

/** Alle Anfragen zugleich; Ergebnis oder Fehler je Anfrage. */
async function together(...runs: Promise<unknown>[]) {
  const settled = await Promise.allSettled(runs)
  return {
    ok: settled.filter(entry => entry.status === 'fulfilled').map(entry => (entry as PromiseFulfilledResult<unknown>).value),
    failed: settled.filter(entry => entry.status === 'rejected').map(entry => (entry as PromiseRejectedResult).reason as { status?: number, data?: { code?: string } }),
  }
}

function identity(userId: string): Identity {
  const value = { userId, projectId: 'account', email: `${userId}@example.org`, name: userId, emailVerified: true }
  identities.set(`jwt-${userId}`, value)
  return value
}

const FUTURE = '2099-01-01T00:00:00.000Z'

function seedCommunity(id = 'c1', extra: Record<string, unknown> = {}) {
  seed('communities', {
    $id: id, projectId: 'account', name: `Community ${id}`, host: `${id}.example.org`, status: 'active',
    openRegistration: true, ...extra,
  })
}

function seedMember(id: string, userId: string, memberRole: string, communityId = 'c1') {
  identity(userId)
  return seed('community_members', {
    $id: id, communityId, runtimeProjectId: 'account', runtimeUserId: userId, role: memberRole, status: 'active',
    email: `${userId}@example.org`, removedAt: null,
  })
}

function seedInvite(id: string, email: string, inviteRole: string, token: string, communityId = 'c1') {
  seed('community_invites', {
    $id: id, communityId, email, role: inviteRole, tokenHash: hashInviteToken(token), status: 'pending',
    expiresAt: FUTURE, invitedBy: 'u-owner', acceptedBy: '',
  })
}

const membersOf = (userId: string, communityId = 'c1') =>
  [...table('community_members').values()].filter(row => row.communityId === communityId && row.runtimeUserId === userId)

const activeOwners = (communityId = 'c1') =>
  [...table('community_members').values()]
    .filter(row => row.communityId === communityId && row.status === 'active' && row.role === 'owner')

beforeEach(() => {
  race.reset()
  identities.clear()
})

// ── (1) Beitritt ────────────────────────────────────────────────────────────

describe('(1) Beitritt unter der Team-Sperre', () => {
  it('zwei gleichzeitige Beitritte desselben Kontos (Kommentar UND Stimme) ⇒ eine Mitgliedschaft', async () => {
    seedCommunity()
    identity('u-new')
    const result = await together(
      call(join, { jwt: 'jwt-u-new', communityId: 'c1', trigger: 'contribution' }),
      call(join, { jwt: 'jwt-u-new', communityId: 'c1', trigger: 'contribution' }),
    )

    expect(result.failed).toEqual([])
    expect((result.ok as { outcome: string }[]).map(entry => entry.outcome).sort()).toEqual(['joined', 'member'])
    expect(membersOf('u-new')).toHaveLength(1)
    expect(table(CONTROL_LOCK_TABLE).size).toBe(0)
  })

  // Drei, nicht zehn: die Sperre wartet zusammen 1,8 s, dann 409 `busy` —
  // die Runtime macht daraus `unavailable`, der nächste Auslöser versucht es
  // neu (Grenze in docs/plans/offen/PD1.md).
  it('drei gleichzeitige Beitritte verschiedener Konten ⇒ jedes genau einmal, keine Sperre bleibt', async () => {
    seedCommunity()
    const users = ['u-1', 'u-2', 'u-3']
    users.forEach(identity)
    const result = await together(...users.map(userId =>
      call(join, { jwt: `jwt-${userId}`, communityId: 'c1', trigger: 'registration' })))

    expect(result.failed).toEqual([])
    for (const userId of users) expect(membersOf(userId)).toHaveLength(1)
    expect(table(CONTROL_LOCK_TABLE).size).toBe(0)
  })

  it('ist die Sperre nicht prüfbar, entsteht keine Mitgliedschaft (fail-closed)', async () => {
    seedCommunity()
    identity('u-new')
    failingReads.set(CONTROL_LOCK_TABLE, () => Object.assign(new Error('Server Error'), { code: 500 }))
    await expect(call(join, { jwt: 'jwt-u-new', communityId: 'c1', trigger: 'registration' }))
      .rejects.toMatchObject({ status: 503 })
    expect(membersOf('u-new')).toHaveLength(0)
  })
})

// ── (2) + (3) Annahme einer Einladung ───────────────────────────────────────

describe('(2) Annahme einer Einladung gleichzeitig mit der Besitz-Übergabe', () => {
  it('die Annahme stuft den neuen Owner nicht zurück ⇒ genau ein Owner bleibt', async () => {
    seedCommunity()
    seedMember('m-owner', 'u-owner', 'owner')
    seedMember('m-x', 'u-x', 'editor')
    seedInvite('inv-x', 'u-x@example.org', 'moderator', 'a'.repeat(64))

    const result = await together(
      call(accept, { jwt: 'jwt-u-x', token: 'a'.repeat(64) }),
      call(transfer, { jwt: 'jwt-u-owner', communityId: 'c1', memberId: 'm-x' }),
    )

    expect(result.failed).toEqual([])
    expect(activeOwners().map(row => row.$id)).toEqual(['m-x'])
    expect(table(CONTROL_LOCK_TABLE).size).toBe(0)
  })
})

describe('(3) Doppelklick auf „Annehmen"', () => {
  it('zwei gleichzeitige Annahmen derselben Einladung ⇒ eine Mitgliedschaft, beide Antworten ok', async () => {
    seedCommunity()
    seedMember('m-owner', 'u-owner', 'owner')
    identity('u-guest')
    seedInvite('inv-g', 'u-guest@example.org', 'editor', 'b'.repeat(64))

    const result = await together(
      call(accept, { jwt: 'jwt-u-guest', token: 'b'.repeat(64) }),
      call(accept, { jwt: 'jwt-u-guest', inviteId: 'inv-g' }),
    )

    expect(result.failed).toEqual([])
    expect(result.ok).toEqual([
      expect.objectContaining({ ok: true, communityId: 'c1', role: 'editor' }),
      expect.objectContaining({ ok: true, communityId: 'c1', role: 'editor' }),
    ])
    expect(membersOf('u-guest')).toHaveLength(1)
    expect(table('community_invites').get('inv-g')).toMatchObject({ status: 'accepted', acceptedBy: 'u-guest' })
  })

  it('eine angenommene Einladung öffnet nach dem Entfernen die Tür nicht noch einmal', async () => {
    seedCommunity()
    identity('u-guest')
    seedInvite('inv-g', 'u-guest@example.org', 'editor', 'b'.repeat(64))
    await call(accept, { jwt: 'jwt-u-guest', inviteId: 'inv-g' })
    const row = membersOf('u-guest')[0]!
    row.status = 'removed'

    await expect(call(accept, { jwt: 'jwt-u-guest', inviteId: 'inv-g' }))
      .rejects.toMatchObject({ status: 400 })
    expect(membersOf('u-guest')[0]?.status).toBe('removed')
  })

  it('eine von einem ANDEREN Konto angenommene Einladung bleibt ungültig', async () => {
    seedCommunity()
    identity('u-guest')
    seedInvite('inv-g', 'u-guest@example.org', 'editor', 'b'.repeat(64))
    table('community_invites').get('inv-g')!.status = 'accepted'
    table('community_invites').get('inv-g')!.acceptedBy = 'u-somebody-else'

    await expect(call(accept, { jwt: 'jwt-u-guest', inviteId: 'inv-g' }))
      .rejects.toMatchObject({ status: 400 })
    expect(membersOf('u-guest')).toHaveLength(0)
  })
})

// ── (4) + (5) Kontolöschung ─────────────────────────────────────────────────

describe('(4) Kontolöschung gleichzeitig mit einer Rollenänderung', () => {
  beforeEach(() => {
    seedCommunity()
    seedMember('m-a', 'u-a', 'owner')
    seedMember('m-b', 'u-b', 'owner')
  })

  it('A löscht sein Konto, während A in einem zweiten Reiter B zum Admin macht ⇒ ein Owner bleibt', async () => {
    const result = await together(
      eraseCommunityUserData(EVENT, 'account', 'u-a', ''),
      call(role, { jwt: 'jwt-u-a', communityId: 'c1', memberId: 'm-b', role: 'admin' }),
    )

    // Je nachdem, wer die Sperre zuerst hat: entweder ist B schon Admin und A
    // bleibt als verwaister Owner-Platz stehen, oder A ist schon weg und die
    // Rollenänderung findet keinen Handelnden mehr (403). Nie beides.
    expect(activeOwners()).toHaveLength(1)
    expect(result.ok.length + result.failed.length).toBe(2)
    for (const failure of result.failed) expect(failure.status).toBe(403)
    expect(table(CONTROL_LOCK_TABLE).size).toBe(0)
  })

  it('B wird zum Admin, DANN löscht A ⇒ A bleibt als letzter Owner (entpersonalisiert)', async () => {
    await call(role, { jwt: 'jwt-u-a', communityId: 'c1', memberId: 'm-b', role: 'admin' })
    const erased = await eraseCommunityUserData(EVENT, 'account', 'u-a', '')

    expect(erased.retained).toEqual([expect.objectContaining({ communityId: 'c1', reason: 'last_owner' })])
    expect(table('community_members').get('m-a')).toMatchObject({ role: 'owner', status: 'active', email: '' })
  })
})

describe('(5) Kontolöschung über mehrere Communities', () => {
  it('nimmt die Team-Sperren sortiert und lässt keine stehen', async () => {
    seedCommunity('c2')
    seedCommunity('c1')
    seedMember('m-z2', 'u-z', 'viewer', 'c2')
    seedMember('m-z1', 'u-z', 'viewer', 'c1')
    const subjects: string[] = []
    const createRow = tablesDB.createRow
    tablesDB.createRow = (async (args: { tableId: string, data: Record<string, unknown> }) => {
      if (args.tableId === CONTROL_LOCK_TABLE) subjects.push(String(args.data.subject))
      return await (createRow as (a: unknown) => Promise<unknown>)(args)
    }) as typeof createRow
    try {
      const erased = await eraseCommunityUserData(EVENT, 'account', 'u-z', '')
      expect(erased.deleted).toBe(2)
    }
    finally {
      tablesDB.createRow = createRow
    }

    expect(subjects).toEqual([controlLockSubject('c1'), controlLockSubject('c2')])
    expect(table(CONTROL_LOCK_TABLE).size).toBe(0)
  })

  it('ist die Sperre nicht prüfbar, bricht die Löschung ab, bevor etwas geschrieben ist', async () => {
    seedCommunity()
    seedMember('m-z', 'u-z', 'viewer')
    failingReads.set(CONTROL_LOCK_TABLE, () => Object.assign(new Error('Server Error'), { code: 500 }))

    await expect(eraseCommunityUserData(EVENT, 'account', 'u-z', '')).rejects.toMatchObject({ status: 503 })
    expect(table('community_members').get('m-z')).toMatchObject({ status: 'active', email: 'u-z@example.org' })
  })
})
