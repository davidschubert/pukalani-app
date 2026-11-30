import { Client, Query, TablesDB } from 'node-appwrite'
import type {
  PoolCommunityMember,
  PoolCommunityMembers,
  PoolCommunityRoster,
  PoolCommunitySummary,
} from '../../../core/server/utils/controlCommunityScope'
import { COMMUNITY_MEMBERS_TABLE, type CommunityMemberRow } from '../../shared/types/communityMember'
import { COMMUNITIES_TABLE, type TenantRow } from '../../shared/types/tenantRecord'

/**
 * KH2 — die Antwort auf den core-Vertrag `registerPoolCommunityRoster`:
 * „welche Communities hat dieses Pool-Projekt?" und „wer hat in Community X
 * Zugang?". Gelesen wird über den read-only-Cross-Projekt-Key, mit dem auch
 * die übrigen Community-Resolver der Platform-App lesen.
 *
 * BEWUSST OHNE ZWISCHENSPEICHER: die Betreiber-Ansicht soll den Stand JETZT
 * zeigen (ein gerade entzogener Zugang darf nicht noch eine Minute in der
 * Liste stehen), und sie wird selten geöffnet.
 *
 * FAIL-CLOSED: ein Lesefehler wirft. Anders als beim Ehemaligen-Zeichen hängt
 * hier die Frage „wessen Daten darf die Seite zeigen?" daran.
 *
 * Nur Mitgliedschaften MIT ZUGANG (`status: 'active'`) — derselbe Maßstab wie
 * das Site-Label (A5) und der Rollen-Resolver nebenan.
 */

export interface PoolCommunityRosterOptions {
  endpoint: string
  projectId: string
  apiKey: string
  databaseId: string
  /** Obergrenze je Community (Notanker, gemeldet über `truncated`). */
  memberCap?: number
}

const PAGE = 100
const COMMUNITY_CAP = 2_000
const MEMBER_CAP = 5_000

/** Pure (unit-getestet): Zeile → Auswahl-Eintrag. */
export function toPoolCommunitySummary(row: Pick<TenantRow, '$id' | 'name' | 'host' | 'status'>): PoolCommunitySummary {
  return { id: row.$id, name: row.name || row.host || row.$id, host: row.host ?? '', status: row.status }
}

/** Pure (unit-getestet): Mitgliedschafts-Zeile → Mitglied. */
export function toPoolCommunityMember(row: Pick<CommunityMemberRow, 'runtimeUserId' | 'role' | '$createdAt'>): PoolCommunityMember {
  return { userId: row.runtimeUserId, role: row.role, joinedAt: row.$createdAt }
}

export function createPoolCommunityRoster(options: PoolCommunityRosterOptions): PoolCommunityRoster {
  const tablesDB = new TablesDB(
    new Client().setEndpoint(options.endpoint).setProject(options.projectId).setKey(options.apiKey),
  )
  const memberCap = options.memberCap ?? MEMBER_CAP

  return {
    async listCommunities(runtimeProjectId: string): Promise<PoolCommunitySummary[]> {
      if (!runtimeProjectId) return []
      const out: PoolCommunitySummary[] = []
      let cursor: string | undefined
      while (out.length < COMMUNITY_CAP) {
        const { rows } = await tablesDB.listRows<TenantRow>({
          databaseId: options.databaseId,
          tableId: COMMUNITIES_TABLE,
          queries: [
            Query.equal('projectId', runtimeProjectId),
            Query.equal('mode', 'pool'),
            Query.select(['$id', 'name', 'host', 'status']),
            Query.limit(PAGE),
            ...(cursor ? [Query.cursorAfter(cursor)] : []),
          ],
        })
        out.push(...rows.map(toPoolCommunitySummary))
        if (rows.length < PAGE) break
        cursor = rows.at(-1)!.$id
      }
      return out.sort((a, b) => a.name.localeCompare(b.name))
    },

    async listActiveMembers(communityId: string, runtimeProjectId: string): Promise<PoolCommunityMembers> {
      if (!communityId || !runtimeProjectId) return { members: [], truncated: false }
      const members: PoolCommunityMember[] = []
      let cursor: string | undefined
      let truncated = false
      for (;;) {
        const { rows } = await tablesDB.listRows<CommunityMemberRow>({
          databaseId: options.databaseId,
          tableId: COMMUNITY_MEMBERS_TABLE,
          queries: [
            Query.equal('communityId', communityId),
            Query.equal('runtimeProjectId', runtimeProjectId),
            Query.equal('status', 'active'),
            Query.select(['$id', '$createdAt', 'runtimeUserId', 'role']),
            Query.limit(PAGE),
            ...(cursor ? [Query.cursorAfter(cursor)] : []),
          ],
        })
        for (const row of rows) {
          if (row.runtimeUserId) members.push(toPoolCommunityMember(row))
        }
        if (rows.length < PAGE) break
        if (members.length >= memberCap) {
          truncated = true
          break
        }
        cursor = rows.at(-1)!.$id
      }
      return { members, truncated }
    },
  }
}
