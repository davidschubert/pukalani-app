import { Query } from 'node-appwrite'
import type { PoolPeopleResponse } from '../../../../shared/types/admin'
import {
  filterPoolPeople,
  joinMembersWithAccounts,
  pagePoolPeople,
  parsePoolPeopleSort,
  sortPoolPeople,
  type PoolAccountInput,
} from '../../../../shared/poolPeople'

/**
 * PERSONEN EINER COMMUNITY auf dem Kontroll-Host (KH2, Davids Entscheidung
 * 2026-11-30). Nur dort: `requireControlCommunity` antwortet auf jedem
 * anderen Host 404 — auf einem Mandanten-Host und im Silo bleibt
 * `/api/admin/users` der Weg.
 *
 * Gelesen werden NUR die Konten aus der Mitgliederliste der gewählten
 * Community (`community_members` mit Zugang); ohne Wahl gibt es nichts.
 * Kein `labels`-Feld in der Antwort — es nennt die übrigen Communities eines
 * Kontos.
 *
 * Nur lesend. Sperren, Löschen, Sitzungen und Export wirken auf das KONTO
 * und damit in allen Communities; sie bleiben auf dem Kontroll-Host zu.
 */
export default defineEventHandler(async (event): Promise<PoolPeopleResponse> => {
  requirePermission(event, 'users.manage')
  const { community, members, truncated } = await requireControlCommunity(event)

  const query = getQuery(event)
  const search = String(query.search ?? '').slice(0, 200)
  const page = Math.max(1, Number(query.page ?? 1) || 1)
  const sort = parsePoolPeopleSort(query.sort)
  const dir = query.dir === 'asc' ? 'asc' : 'desc'

  // ZUGRIFF FESTHALTEN wie die Gesamtliste (BE-021): ein Eintrag je
  // Betreiber und Community in 15 Minuten, der Suchbegriff nie.
  await recordAuditView(event, `pool-user-list:${event.context.user?.$id ?? ''}:${community.id}`, {
    action: 'user.list_viewed',
    targetType: 'community',
    targetId: community.id,
    targetName: community.name,
    metadata: { searched: search.trim().length > 0 },
  })

  const accounts: PoolAccountInput[] = []
  if (members.length > 0) {
    const admin = createAdminClient(event)
    const ids = [...new Set(members.map(member => member.userId))]
    for (let i = 0; i < ids.length; i += 100) {
      const batch = ids.slice(i, i + 100)
      const res = await admin.users.list({ queries: [Query.equal('$id', batch), Query.limit(batch.length)] })
        .catch((error) => { throw toH3Error(error, 'Could not list people') })
      accounts.push(...res.users)
    }
  }

  const rows = sortPoolPeople(filterPoolPeople(joinMembersWithAccounts(members, accounts), search), sort, dir)
  return {
    community,
    total: rows.length,
    truncated,
    users: pagePoolPeople(rows, page),
  }
})
