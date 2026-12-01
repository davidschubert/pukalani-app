import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemovedMembership } from '../../control/shared/labelReconcile'
import { mutateUserLabels } from '../../core/server/utils/userLabels'
import type { RunLeaseCreateData, RunLeaseRow, RunLeaseStore, RunLeaseUpdateData } from '../../core/server/utils/runLease'

/**
 * DER STÜNDLICHE ABGLEICH: LABEL OHNE ZUGANG ⇒ WEG (SEC-024, 2026-11-13).
 *
 * „Zugang entziehen" prüft seit SEC-024 nach und meldet einen Fehlschlag —
 * aber eine Meldung räumt nichts auf. Der Lauf holt nach, was hängen blieb:
 * je `community_members`-Zeile mit `status='removed'` das Konto lesen, und
 * trägt es noch das Label (oder das Moderations-Label) dieser Community, ohne
 * dass eine Zeile MIT Zugang existiert ⇒ Abweichung.
 *
 * Echt laufen: die Logik UND der eine Schreiber (`mutateUserLabels`) gegen
 * einen Konto-Speicher. Nachgebildet: der Leser des Control Plane.
 */

const logs: Array<{ level: string, name: string, data: Record<string, unknown> }> = []
const log = (level: 'info' | 'warn' | 'error', name: string, data: Record<string, unknown> = {}) => {
  logs.push({ level, name, data })
}
vi.stubGlobal('logEvent', log)
vi.stubGlobal('createError', (input: { status: number, statusText: string, data?: unknown }) =>
  Object.assign(new Error(input.statusText), { statusCode: input.status, data: input.data }))

const {
  reconcileCommunityLabels,
  reconcileWithStoredState,
  resolveLabelReconcileMode,
  nextDemotedSince,
  parseLabelReconcileState,
  __resetLabelReconcileCursor,
  LABEL_RECONCILE_LEASE_SCOPE,
} = await import('../server/utils/labelReconcile')

const PROJECT = 'pool'

interface World {
  accounts: Record<string, string[]>
  removed: RemovedMembership[]
  /** Paare (communityId|userId) mit einer Zeile MIT Zugang. */
  access?: Set<string>
  /** Konten, deren Lesen wirft. */
  broken?: Set<string>
  /** SI1 b: `active`-Zeilen in stillgelegten Communities. */
  inDisabled?: RemovedMembership[]
  /** SI1 b: kürzlich geänderte `active`-Zeilen mit Rolle ohne Moderation. */
  demoted?: RemovedMembership[]
  /** `$updatedAt` je Zeile der Herabgestuften (fehlt ⇒ „jetzt"). */
  updatedAt?: Record<string, string>
  /** Paare (communityId|userId), deren Rolle JETZT moderiert (wieder hochgestuft). */
  moderates?: Set<string>
}

const EMPTY = { disabledCandidates: 0, disabledStale: 0, demotedCandidates: 0, demotedStale: 0 }

function build(world: World, options: { maxCandidates?: number, now?: string } = {}) {
  const users = {
    get: vi.fn(async ({ userId }: { userId: string }) => {
      if (world.broken?.has(userId)) throw new Error('Appwrite hiccup')
      const labels = world.accounts[userId]
      if (!labels) throw Object.assign(new Error('User not found'), { code: 404 })
      return { $id: userId, labels: [...labels] }
    }),
    updateLabels: vi.fn(async ({ userId, labels }: { userId: string, labels: string[] }) => {
      world.accounts[userId] = [...labels]
      return { $id: userId, labels }
    }),
  }
  const reader = {
    listRemoved: vi.fn(async (runtimeProjectId: string, { limit, after }: { limit: number, after: string | null }) => {
      expect(runtimeProjectId).toBe(PROJECT)
      const start = after ? world.removed.findIndex(row => row.rowId === after) + 1 : 0
      const rows = world.removed.slice(start, start + limit)
      const more = start + limit < world.removed.length
      return { rows, nextCursor: more ? rows.at(-1)!.rowId : null }
    }),
    hasAccess: vi.fn(async (_project: string, communityId: string, userId: string) =>
      world.access?.has(`${communityId}|${userId}`) ?? false),
    // Nachgebildet nur so weit, wie die Logik die Lesestelle sieht: eine
    // Zeilen-Id, hinter der es weitergeht (die Block-Rechnung prüft der Leser-Test).
    listActiveInDisabled: vi.fn(async (runtimeProjectId: string, { limit, after }: { limit: number, after: { communityAfter: string | null, rowAfter: string | null } | null }) => {
      expect(runtimeProjectId).toBe(PROJECT)
      const all = world.inDisabled ?? []
      const start = after?.rowAfter ? all.findIndex(r => r.rowId === after.rowAfter) + 1 : 0
      const rows = all.slice(start, start + limit)
      const more = start + limit < all.length
      return { rows, truncated: more, next: more ? { communityAfter: null, rowAfter: rows.at(-1)!.rowId } : null }
    }),
    listDemoted: vi.fn(async (runtimeProjectId: string, { limit, since }: { limit: number, since: string }) => {
      expect(runtimeProjectId).toBe(PROJECT)
      const at = (r: RemovedMembership) => world.updatedAt?.[r.rowId] ?? '2026-11-17T11:59:00.000Z'
      const all = (world.demoted ?? [])
        .filter(r => Date.parse(at(r)) >= Date.parse(since))
        .sort((a, b) => Date.parse(at(a)) - Date.parse(at(b)))
      const rows = all.slice(0, limit)
      const more = all.length > limit
      return { rows, truncated: more, resumeSince: more ? at(rows.at(-1)!) : null }
    }),
    moderatesNow: vi.fn(async (_project: string, communityId: string, userId: string) =>
      world.moderates?.has(`${communityId}|${userId}`) ?? false),
  }
  const deps = {
    reader,
    runtimeProjectId: PROJECT,
    getUserLabels: async (userId: string) => {
      const user = await users.get({ userId }).catch((error: { code?: number }) => {
        if (error.code === 404) return null
        throw error
      })
      return user ? user.labels : null
    },
    revoke: async (communityId: string, userId: string) => {
      const result = await mutateUserLabels(users, userId, { remove: [communityId, `mod${communityId}`] })
      return { revoked: result.ok }
    },
    revokeModerator: async (communityId: string, userId: string) => {
      const result = await mutateUserLabels(users, userId, { remove: [`mod${communityId}`] })
      return { revoked: result.ok }
    },
    maxCandidates: options.maxCandidates,
    now: () => Date.parse(options.now ?? '2026-11-17T12:00:00.000Z'),
  }
  return { users, reader, deps }
}

function row(rowId: string, communityId: string, userId: string): RemovedMembership {
  return { rowId, communityId, userId }
}

describe('reconcileCommunityLabels', () => {
  beforeEach(() => {
    logs.length = 0
    __resetLabelReconcileCursor()
  })

  it('dry-run zählt und schreibt NIE', async () => {
    const world: World = { accounts: { u1: ['cA'] }, removed: [row('r1', 'cA', 'u1')] }
    const { users, deps } = build(world)
    const result = await reconcileCommunityLabels('dry-run', deps)
    expect(result).toEqual({ mode: 'dry-run', candidates: 1, stale: 1, revoked: 0, failed: 0, skipped: 0, truncated: false, ...EMPTY })
    expect(users.updateLabels).not.toHaveBeenCalled()
    expect(world.accounts.u1).toEqual(['cA'])
    // Probelauf: IMMER eine Zeile mit den Anzahlen.
    expect(logs.filter(l => l.name === 'community_label.reconcile')).toHaveLength(1)
  })

  it('apply entzieht nur bei `removed` ohne Zeile mit Zugang — Betreiber-Rollen, Bestand und fremde Communities bleiben', async () => {
    const world: World = {
      accounts: {
        u1: ['admin', 'cA', 'modcA', 'cOther'],
        u2: ['cA'], // wieder eingeladen: Zeile mit Zugang
        u3: ['cLegacy'], // Bestand ohne Zeile: kein Kandidat
        u4: ['moderator'], // entfernt, Label schon weg
      },
      removed: [row('r1', 'cA', 'u1'), row('r2', 'cA', 'u2'), row('r4', 'cA', 'u4')],
      access: new Set(['cA|u2']),
    }
    const { deps } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toEqual({ mode: 'apply', candidates: 3, stale: 1, revoked: 1, failed: 0, skipped: 1, truncated: false, ...EMPTY })
    expect(world.accounts).toEqual({
      u1: ['admin', 'cOther'],
      u2: ['cA'],
      u3: ['cLegacy'],
      u4: ['moderator'],
    })
    // Je Entzug eine Zeile mit Kennungen — keine Namen, keine Adressen.
    const revokedLines = logs.filter(l => l.name === 'community_label.reconcile_revoked')
    expect(revokedLines.map(l => l.data)).toEqual([{ userId: 'u1', communityId: 'cA' }])
  })

  it('auch ein hängendes Moderations-Label allein ist eine Abweichung', async () => {
    const world: World = { accounts: { u1: ['modcA'] }, removed: [row('r1', 'cA', 'u1')] }
    const { deps } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result.revoked).toBe(1)
    expect(world.accounts.u1).toEqual([])
  })

  it('ist wiederholbar: der zweite Lauf findet nichts mehr', async () => {
    const world: World = { accounts: { u1: ['cA'], u2: ['cB'] }, removed: [row('r1', 'cA', 'u1'), row('r2', 'cB', 'u2')] }
    const { deps, users } = build(world)
    await reconcileCommunityLabels('apply', deps)
    users.updateLabels.mockClear()
    const second = await reconcileCommunityLabels('apply', deps)
    expect(second).toMatchObject({ candidates: 2, stale: 0, revoked: 0, failed: 0 })
    expect(users.updateLabels).not.toHaveBeenCalled()
  })

  it('gelöschte Konten (404) werden übersprungen', async () => {
    const world: World = { accounts: {}, removed: [row('r1', 'cA', 'u-weg')] }
    const { deps } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toMatchObject({ candidates: 1, stale: 0, skipped: 1, failed: 0 })
  })

  it('der Fehler eines Kontos bricht den Lauf nicht ab und zählt als `failed`', async () => {
    const world: World = {
      accounts: { u1: ['cA'], u2: ['cA'] },
      removed: [row('r1', 'cA', 'u1'), row('r2', 'cA', 'u2')],
      broken: new Set(['u1']),
    }
    const { deps } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toMatchObject({ candidates: 2, failed: 1, revoked: 1 })
    expect(world.accounts.u2).toEqual([])
  })

  it('der Deckel wird gemeldet, und der nächste Lauf macht dahinter weiter', async () => {
    const world: World = {
      accounts: { u1: ['cA'], u2: ['cA'], u3: ['cA'] },
      removed: [row('r1', 'cA', 'u1'), row('r2', 'cA', 'u2'), row('r3', 'cA', 'u3')],
    }
    const { deps } = build(world, { maxCandidates: 2 })
    const first = await reconcileCommunityLabels('apply', deps)
    expect(first).toMatchObject({ candidates: 2, revoked: 2, truncated: true })
    expect(logs.some(l => l.name === 'community_label.reconcile_truncated')).toBe(true)
    const second = await reconcileCommunityLabels('apply', deps)
    expect(second).toMatchObject({ candidates: 1, revoked: 1, truncated: false })
    expect(world.accounts).toEqual({ u1: [], u2: [], u3: [] })
  })
})

describe('SI1 b — stillgelegte Community, Umstellung gescheitert', () => {
  beforeEach(() => {
    logs.length = 0
    __resetLabelReconcileCursor()
  })

  it('apply: aktive Zeile in stillgelegter Community + Label ⇒ beide Labels weg, eigenes Zählfeld', async () => {
    const world: World = {
      accounts: { u1: ['admin', 'cA', 'modcA', 'cOther'] },
      removed: [],
      inDisabled: [row('m1', 'cA', 'u1')],
    }
    const { deps, reader } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toEqual({
      mode: 'apply', candidates: 0, stale: 1, revoked: 1, failed: 0, skipped: 0, truncated: false,
      disabledCandidates: 1, disabledStale: 1, demotedCandidates: 0, demotedStale: 0,
    })
    // Betreiber-Rolle und fremde Community bleiben.
    expect(world.accounts.u1).toEqual(['admin', 'cOther'])
    // Die Zugangs-Frage wurde unmittelbar davor gestellt.
    expect(reader.hasAccess).toHaveBeenCalledWith(PROJECT, 'cA', 'u1')
    expect(logs.filter(l => l.name === 'community_label.reconcile_revoked').map(l => l.data))
      .toEqual([{ userId: 'u1', communityId: 'cA', case: 'disabled' }])
  })

  /**
   * WELCHE ZAHL SAGT „HIER STEHT NOCH EINE ZEILE AUF active"? (N14, 2026-11-18)
   * Der Lauf nimmt nur das Label; die Zeile im Control Plane bleibt `active`
   * (er liest dort nur). Nach dem ersten Entzug hängt kein Label mehr —
   * `disabledStale` fällt deshalb auf 0, obwohl die Zeile unverändert dasteht.
   * Das dauerhafte Zeichen ist `disabledCandidates`: es bleibt über 0, bis
   * jemand die Zeile im Control Plane umstellt.
   */
  it('zweiter Lauf nach dem Entzug: disabledStale ist 0, disabledCandidates zählt die Zeile weiter', async () => {
    const world: World = { accounts: { u1: ['cA', 'modcA'] }, removed: [], inDisabled: [row('m1', 'cA', 'u1')] }
    const { deps, users } = build(world)

    const first = await reconcileCommunityLabels('apply', deps)
    expect(first).toMatchObject({ revoked: 1, disabledCandidates: 1, disabledStale: 1 })
    expect(world.accounts.u1).toEqual([])

    users.updateLabels.mockClear()
    const second = await reconcileCommunityLabels('apply', deps)
    expect(second).toMatchObject({ stale: 0, revoked: 0, failed: 0, disabledCandidates: 1, disabledStale: 0 })
    expect(users.updateLabels).not.toHaveBeenCalled()
  })

  it('dry-run zählt nur', async () => {
    const world: World = { accounts: { u1: ['cA'] }, removed: [], inDisabled: [row('m1', 'cA', 'u1')] }
    const { deps, users } = build(world)
    const result = await reconcileCommunityLabels('dry-run', deps)
    expect(result).toMatchObject({ stale: 1, revoked: 0, disabledCandidates: 1, disabledStale: 1 })
    expect(users.updateLabels).not.toHaveBeenCalled()
    expect(world.accounts.u1).toEqual(['cA'])
  })

  it('Gegenprobe: Community inzwischen wieder aktiv (Zugang frisch gefragt) ⇒ nichts', async () => {
    const world: World = {
      accounts: { u1: ['cA', 'modcA'] },
      removed: [],
      inDisabled: [row('m1', 'cA', 'u1')],
      access: new Set(['cA|u1']),
    }
    const { deps, users } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toMatchObject({ stale: 0, revoked: 0, skipped: 1, disabledCandidates: 1, disabledStale: 0 })
    expect(users.updateLabels).not.toHaveBeenCalled()
    expect(world.accounts.u1).toEqual(['cA', 'modcA'])
  })

  it('der Deckel der Liste wird gemeldet', async () => {
    const world: World = {
      accounts: { u1: ['cA'], u2: ['cA'] },
      removed: [],
      inDisabled: [row('m1', 'cA', 'u1'), row('m2', 'cA', 'u2')],
    }
    const { deps } = build(world)
    const result = await reconcileCommunityLabels('apply', { ...deps, maxDisabledCandidates: 1 })
    expect(result).toMatchObject({ truncated: true, disabledCandidates: 1, revoked: 1 })
    expect(logs.some(l => l.name === 'community_label.reconcile_truncated' && l.data.list === 'disabled')).toBe(true)
    // Seit 2026-12-01 mit Lesestelle: der nächste Lauf liest DAHINTER weiter.
    const second = await reconcileCommunityLabels('apply', { ...deps, maxDisabledCandidates: 1 })
    expect(second).toMatchObject({ truncated: false, disabledCandidates: 1, revoked: 1 })
    expect(world.accounts).toEqual({ u1: [], u2: [] })
  })

  it('scheitert die Liste, zählt das als `failed`, und die `removed`-Zeilen laufen trotzdem', async () => {
    const world: World = { accounts: { u1: ['cA'] }, removed: [row('r1', 'cA', 'u1')] }
    const { deps, reader } = build(world)
    reader.listActiveInDisabled.mockRejectedValueOnce(new Error('control plane down'))
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toMatchObject({ failed: 1, revoked: 1 })
    expect(logs.some(l => l.name === 'community_label.reconcile_read_failed' && l.data.list === 'disabled')).toBe(true)
  })
})

describe('SI1 b — Herabstufung ohne Besuch', () => {
  beforeEach(() => {
    logs.length = 0
    __resetLabelReconcileCursor()
  })

  it('herabgestuft + Moderations-Label ⇒ NUR das Moderations-Label fällt', async () => {
    const world: World = {
      accounts: { u1: ['moderator', 'cA', 'modcA', 'modcOther'] },
      removed: [],
      demoted: [row('m1', 'cA', 'u1')],
    }
    const { deps, reader } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toEqual({
      mode: 'apply', candidates: 0, stale: 1, revoked: 1, failed: 0, skipped: 0, truncated: false,
      disabledCandidates: 0, disabledStale: 0, demotedCandidates: 1, demotedStale: 1,
    })
    // Zugehörigkeit, Betreiber-Rolle und fremdes Moderations-Label bleiben.
    expect(world.accounts.u1).toEqual(['moderator', 'cA', 'modcOther'])
    expect(reader.moderatesNow).toHaveBeenCalledWith(PROJECT, 'cA', 'u1')
    expect(reader.hasAccess).not.toHaveBeenCalled()
    // Das Fenster: 26 Stunden vor „jetzt".
    expect(reader.listDemoted).toHaveBeenCalledWith(PROJECT, expect.objectContaining({ since: '2026-11-16T10:00:00.000Z' }))
    expect(logs.filter(l => l.name === 'community_label.reconcile_revoked').map(l => l.data))
      .toEqual([{ userId: 'u1', communityId: 'cA', case: 'demoted' }])
  })

  it('dry-run zählt nur', async () => {
    const world: World = { accounts: { u1: ['cA', 'modcA'] }, removed: [], demoted: [row('m1', 'cA', 'u1')] }
    const { deps, users } = build(world)
    const result = await reconcileCommunityLabels('dry-run', deps)
    expect(result).toMatchObject({ stale: 1, revoked: 0, demotedStale: 1 })
    expect(users.updateLabels).not.toHaveBeenCalled()
  })

  it('Gegenprobe: wieder hochgestuft (Rolle frisch gelesen) ⇒ nichts', async () => {
    const world: World = {
      accounts: { u1: ['cA', 'modcA'] },
      removed: [],
      demoted: [row('m1', 'cA', 'u1')],
      moderates: new Set(['cA|u1']),
    }
    const { deps, users } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toMatchObject({ stale: 0, revoked: 0, skipped: 1, demotedStale: 0 })
    expect(users.updateLabels).not.toHaveBeenCalled()
    expect(world.accounts.u1).toEqual(['cA', 'modcA'])
  })

  it('Konto ohne Moderations-Label ⇒ keine Rückfrage, kein Schreiben', async () => {
    const world: World = { accounts: { u1: ['cA'] }, removed: [], demoted: [row('m1', 'cA', 'u1')] }
    const { deps, users, reader } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toMatchObject({ stale: 0, revoked: 0, demotedCandidates: 1, demotedStale: 0 })
    expect(reader.moderatesNow).not.toHaveBeenCalled()
    expect(users.updateLabels).not.toHaveBeenCalled()
  })

  it('stillgelegt UND herabgestuft: einmal beide Labels weg, kein zweiter Schreibvorgang', async () => {
    const world: World = {
      accounts: { u1: ['cA', 'modcA'] },
      removed: [],
      inDisabled: [row('m1', 'cA', 'u1')],
      demoted: [row('m1', 'cA', 'u1')],
    }
    const { deps, users } = build(world)
    const result = await reconcileCommunityLabels('apply', deps)
    expect(result).toMatchObject({ stale: 1, revoked: 1, disabledStale: 1, demotedStale: 0 })
    expect(users.updateLabels).toHaveBeenCalledTimes(1)
    expect(world.accounts.u1).toEqual([])
  })

  it('ist wiederholbar: der zweite Lauf schreibt nichts', async () => {
    const world: World = { accounts: { u1: ['cA', 'modcA'] }, removed: [], demoted: [row('m1', 'cA', 'u1')] }
    const { deps, users } = build(world)
    await reconcileCommunityLabels('apply', deps)
    users.updateLabels.mockClear()
    const second = await reconcileCommunityLabels('apply', deps)
    expect(second).toMatchObject({ stale: 0, revoked: 0, demotedCandidates: 1 })
    expect(users.updateLabels).not.toHaveBeenCalled()
  })
})

describe('resolveLabelReconcileMode', () => {
  it('kennt genau drei Werte; alles andere ist „off" plus Fehler', () => {
    expect(resolveLabelReconcileMode('off')).toEqual({ mode: 'off', invalid: false })
    expect(resolveLabelReconcileMode('dry-run')).toEqual({ mode: 'dry-run', invalid: false })
    expect(resolveLabelReconcileMode('apply')).toEqual({ mode: 'apply', invalid: false })
    expect(resolveLabelReconcileMode(undefined)).toEqual({ mode: 'off', invalid: false })
    expect(resolveLabelReconcileMode('yes')).toEqual({ mode: 'off', invalid: true })
    expect(resolveLabelReconcileMode(true)).toEqual({ mode: 'off', invalid: true })
  })
})

/**
 * DIE LESESTELLEN ÜBERLEBEN DEN NEUSTART (SI1 b Rest, 2026-12-01).
 *
 * Bis dahin lebte die Lesestelle der `removed`-Zeilen nur im Prozess, die
 * zwei `active`-Listen hatten keine, und das Fenster der Herabstufungen war
 * fest 26 h — eine Herabstufung während eines längeren Stillstands fand der
 * Lauf nie. Jetzt trägt die Lauf-Sperre in `system_runs` die Lesestellen.
 * Ein „Neustart" ist hier `__resetLabelReconcileCursor()`: danach weiß der
 * Prozess nichts mehr, nur der Store.
 */
class MemoryLeaseStore implements RunLeaseStore {
  rows = new Map<string, RunLeaseRow>()
  failLatest = false
  async latest(scope: string, subject: string) {
    if (this.failLatest) throw Object.assign(new Error('table missing'), { code: 404 })
    const mine = [...this.rows.values()].filter(r => r.scope === scope && r.subject === subject)
    return mine.sort((a, b) => b.seq - a.seq)[0] ?? null
  }

  async create(id: string, data: RunLeaseCreateData) {
    if (this.rows.has(id)) throw Object.assign(new Error('conflict'), { code: 409 })
    const row: RunLeaseRow = { $id: id, finishedAt: '', outcome: '', ...data }
    this.rows.set(id, row)
    return row
  }

  async update(id: string, data: RunLeaseUpdateData) {
    const row = { ...this.rows.get(id)!, ...data }
    this.rows.set(id, row)
    return row
  }

  async remove(id: string) {
    this.rows.delete(id)
  }

  isConflict(error: unknown) {
    return (error as { code?: number }).code === 409
  }
}

describe('Lesestellen über Neustarts (system_runs)', () => {
  beforeEach(() => {
    logs.length = 0
    __resetLabelReconcileCursor()
  })

  it('removed: nach dem Neustart geht es HINTER der letzten Zeile weiter, nicht vorn', async () => {
    const world: World = {
      accounts: { u1: ['cA'], u2: ['cA'], u3: ['cA'] },
      removed: [row('r1', 'cA', 'u1'), row('r2', 'cA', 'u2'), row('r3', 'cA', 'u3')],
    }
    const store = new MemoryLeaseStore()
    const { deps, reader } = build(world, { maxCandidates: 2 })
    await reconcileWithStoredState(deps, store)
    __resetLabelReconcileCursor()
    const second = await reconcileWithStoredState(deps, store)
    expect(reader.listRemoved).toHaveBeenLastCalledWith(PROJECT, { limit: 2, after: 'r2' })
    expect(second).toMatchObject({ candidates: 1, revoked: 1 })
    // Gegenprobe: ohne Store (Prozess-Lesestelle gelöscht) begänne er vorn.
    __resetLabelReconcileCursor()
    await reconcileCommunityLabels('apply', deps)
    expect(reader.listRemoved).toHaveBeenLastCalledWith(PROJECT, { limit: 2, after: null })
  })

  it('stillgelegt: die Lesestelle der Liste überlebt den Neustart', async () => {
    const world: World = {
      accounts: { u1: ['cA'], u2: ['cA'] },
      removed: [],
      inDisabled: [row('m1', 'cA', 'u1'), row('m2', 'cA', 'u2')],
    }
    const store = new MemoryLeaseStore()
    const { deps, reader } = build(world)
    await reconcileWithStoredState({ ...deps, maxDisabledCandidates: 1 }, store)
    __resetLabelReconcileCursor()
    const second = await reconcileWithStoredState({ ...deps, maxDisabledCandidates: 1 }, store)
    expect(reader.listActiveInDisabled).toHaveBeenLastCalledWith(PROJECT, { limit: 1, after: { communityAfter: null, rowAfter: 'm1' } })
    expect(second).toMatchObject({ disabledCandidates: 1, revoked: 1, truncated: false })
    expect(world.accounts).toEqual({ u1: [], u2: [] })
  })

  it('Herabstufung während drei Tagen Stillstand: der nächste Lauf liest ab dem letzten Lauf, nicht nur 26 h', async () => {
    const world: World = {
      accounts: { u1: ['cA', 'modcA'] },
      removed: [],
      demoted: [row('m1', 'cA', 'u1')],
      // Herabgestuft eine Stunde nach dem letzten Lauf — vor drei Tagen.
      updatedAt: { m1: '2026-11-17T13:00:00.000Z' },
    }
    const store = new MemoryLeaseStore()
    // Letzter Lauf vor dem Stillstand (die Zeile gab es da noch nicht).
    const before = build({ ...world, demoted: [] }, { now: '2026-11-17T12:00:00.000Z' })
    await reconcileWithStoredState(before.deps, store)
    __resetLabelReconcileCursor()

    const after = build(world, { now: '2026-11-20T12:00:00.000Z' })
    const result = await reconcileWithStoredState(after.deps, store)
    // Das Fenster beginnt dort, wo der letzte volle Lauf aufhörte (Laufbeginn − 26 h).
    expect(after.reader.listDemoted).toHaveBeenCalledWith(PROJECT, expect.objectContaining({ since: '2026-11-16T10:00:00.000Z' }))
    expect(result).toMatchObject({ demotedStale: 1, revoked: 1 })
    expect(world.accounts.u1).toEqual(['cA'])

    // Gegenprobe: ohne aufgehobene Lesestelle (fest 26 h) wäre sie nicht dabei.
    __resetLabelReconcileCursor()
    world.accounts.u1 = ['cA', 'modcA']
    const fresh = build(world, { now: '2026-11-20T12:00:00.000Z' })
    const missed = await reconcileCommunityLabels('apply', fresh.deps)
    expect(missed).toMatchObject({ demotedCandidates: 0, revoked: 0 })
  })

  it('der Deckel der Herabstufungen: der nächste Lauf rückt auf die letzte gelesene Zeit vor', async () => {
    const world: World = {
      accounts: { u1: ['cA', 'modcA'], u2: ['cB', 'modcB'], u3: ['cC', 'modcC'] },
      removed: [],
      demoted: [row('m1', 'cA', 'u1'), row('m2', 'cB', 'u2'), row('m3', 'cC', 'u3')],
      updatedAt: { m1: '2026-11-17T01:00:00.000Z', m2: '2026-11-17T02:00:00.000Z', m3: '2026-11-17T03:00:00.000Z' },
    }
    const store = new MemoryLeaseStore()
    const { deps, reader } = build(world)
    const first = await reconcileWithStoredState({ ...deps, maxDemotedCandidates: 2 }, store)
    expect(first).toMatchObject({ truncated: true, demotedCandidates: 2, revoked: 2 })
    __resetLabelReconcileCursor()
    const second = await reconcileWithStoredState({ ...deps, maxDemotedCandidates: 2 }, store)
    expect(reader.listDemoted).toHaveBeenLastCalledWith(PROJECT, { limit: 2, since: '2026-11-17T02:00:00.000Z' })
    expect(second).toMatchObject({ truncated: false, revoked: 1 })
    expect(world.accounts.u3).toEqual(['cC'])
  })

  it('scheitert das Lesen einer Liste, bleibt ihre Lesestelle stehen', async () => {
    const world: World = { accounts: {}, removed: [] }
    const store = new MemoryLeaseStore()
    const { deps } = build(world, { now: '2026-11-17T12:00:00.000Z' })
    await reconcileWithStoredState(deps, store)
    const later = build(world, { now: '2026-11-19T12:00:00.000Z' })
    later.reader.listDemoted.mockRejectedValueOnce(new Error('control plane down'))
    await reconcileWithStoredState(later.deps, store)
    const latest = await store.latest(LABEL_RECONCILE_LEASE_SCOPE, PROJECT)
    expect(parseLabelReconcileState(latest?.detail).demotedSince).toBe('2026-11-16T10:00:00.000Z')
    expect(latest?.outcome).toBe('partial')
  })

  it('räumt die Vorgänger-Zeile ab: es bleibt EINE Zeile', async () => {
    const store = new MemoryLeaseStore()
    const { deps } = build({ accounts: {}, removed: [] })
    await reconcileWithStoredState(deps, store)
    await reconcileWithStoredState(deps, store)
    await reconcileWithStoredState(deps, store)
    expect([...store.rows.values()].map(r => [r.seq, r.outcome])).toEqual([[3, 'done']])
  })

  it('läuft ein anderer Prozess (Sperre frisch), läuft dieser NICHT', async () => {
    const store = new MemoryLeaseStore()
    const { deps, reader } = build({ accounts: {}, removed: [] })
    await store.create('busy', {
      scope: LABEL_RECONCILE_LEASE_SCOPE,
      subject: PROJECT,
      seq: 1,
      startedAt: '2026-11-17T11:59:00.000Z',
      heartbeatAt: '2026-11-17T11:59:00.000Z',
      detail: '',
    })
    const result = await reconcileWithStoredState(deps, store)
    expect(result).toMatchObject({ candidates: 0, stale: 0 })
    expect(reader.listRemoved).not.toHaveBeenCalled()
    expect(logs.some(l => l.name === 'community_label.reconcile_busy')).toBe(true)
  })

  it('ist system_runs nicht lesbar, läuft der Lauf trotzdem (Lesestelle im Prozess) und sagt es', async () => {
    const store = new MemoryLeaseStore()
    store.failLatest = true
    const world: World = { accounts: { u1: ['cA'] }, removed: [row('r1', 'cA', 'u1')] }
    const { deps } = build(world)
    const result = await reconcileWithStoredState(deps, store)
    expect(result).toMatchObject({ revoked: 1 })
    expect(logs.some(l => l.name === 'community_label.reconcile_state_unavailable' && l.data.stage === 'acquire')).toBe(true)
  })

  it('der Probelauf schreibt nichts, auch keine Lesestelle', async () => {
    const store = new MemoryLeaseStore()
    const world: World = { accounts: { u1: ['cA'] }, removed: [row('r1', 'cA', 'u1')] }
    const { deps } = build(world)
    await reconcileCommunityLabels('dry-run', deps)
    expect(store.rows.size).toBe(0)
  })
})

describe('nextDemotedSince', () => {
  const windowStart = '2026-11-16T10:00:00.000Z'
  it('voller Lauf: das spätere von benutzter Zeit und Fenster-Beginn', () => {
    expect(nextDemotedSince({ used: '2026-11-10T00:00:00.000Z', windowStart, read: 'complete', resumeSince: null, previous: null })).toBe(windowStart)
    expect(nextDemotedSince({ used: '2026-11-17T00:00:00.000Z', windowStart, read: 'complete', resumeSince: null, previous: null })).toBe('2026-11-17T00:00:00.000Z')
  })
  it('Deckel: auf die letzte gelesene Zeit; gleiche Millisekunde ⇒ eine weiter', () => {
    expect(nextDemotedSince({ used: '2026-11-10T00:00:00.000Z', windowStart, read: 'truncated', resumeSince: '2026-11-12T00:00:00.000+00:00', previous: null })).toBe('2026-11-12T00:00:00.000Z')
    expect(nextDemotedSince({ used: '2026-11-10T00:00:00.000Z', windowStart, read: 'truncated', resumeSince: '2026-11-10T00:00:00.000Z', previous: null })).toBe('2026-11-10T00:00:00.001Z')
  })
  it('Lesefehler: die alte Lesestelle bleibt', () => {
    expect(nextDemotedSince({ used: windowStart, windowStart, read: 'failed', resumeSince: null, previous: null })).toBeNull()
    expect(nextDemotedSince({ used: '2026-11-10T00:00:00.000Z', windowStart, read: 'failed', resumeSince: null, previous: '2026-11-10T00:00:00.000Z' })).toBe('2026-11-10T00:00:00.000Z')
  })
  it('kaputtes Detail ⇒ vorn beginnen', () => {
    expect(parseLabelReconcileState('{"state":{"demotedSince":"gestern","removedAfter":5}}')).toEqual({ removedAfter: null, disabledAfter: null, demotedSince: null })
    expect(parseLabelReconcileState('nicht json')).toEqual({ removedAfter: null, disabledAfter: null, demotedSince: null })
  })
})
