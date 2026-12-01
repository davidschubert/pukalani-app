import { Client, Query, TablesDB } from 'node-appwrite'
import {
  ROLES_WITHOUT_MODERATOR_LABEL,
  communityGrantsAccess,
  membershipGrantsAccess,
  roleCarriesModeratorLabel,
  type DemotedMembershipList,
  type DisabledMembershipList,
  type LabelReconcileReader,
  type RemovedMembership,
  type RemovedMembershipPage,
} from '../../shared/labelReconcile'
import { COMMUNITY_MEMBERS_TABLE, type CommunityMemberRow } from '../../shared/types/communityMember'
import { COMMUNITIES_TABLE, type TenantRow } from '../../shared/types/tenantRecord'

/**
 * LESER DES LABEL-ABGLEICHS (SEC-024, seit 2026-11-13) — dieselbe Bauart wie
 * `createPastDueNoticeReader`: Cross-Projekt-Read mit dem read-only-Schlüssel
 * `NUXT_PLATFORM_CONTROL_*` (Scope `rows.read`), Verbindungsdaten EXPLIZIT bei
 * der Registrierung, ohne `H3Event` (der Aufrufer ist ein Intervall-Plugin der
 * Platform-App). `community_members` gehört dem Control Plane (A14); die
 * Platform-App bekommt nur Kennungen.
 *
 * ZWEI FRAGEN:
 *  1. `listRemoved` — alle `status='removed'` des Runtime-Projekts, nach `$id`
 *     geordnet, seitenweise mit ausdrücklichem `Query.limit`. Höchstens `limit`
 *     Zeilen je Lauf; was darüber liegt, wird NICHT still abgeschnitten —
 *     `nextCursor` sagt, wo der nächste Lauf weitermacht.
 *  2. `hasAccess` — gibt es für dasselbe Paar (Community, Konto) eine Zeile MIT
 *     Zugang? Der Unique-Index `uq_member` (control-023) lässt je Paar nur EINE
 *     Zeile zu, und eine neue Einladung stellt GENAU DIESE Zeile wieder auf
 *     `active` (control/api/control/community/members/accept.post.ts, Zweig
 *     `current`); `join.post.ts` legt nur an, wenn es keine gibt. Die Frage
 *     klingt also überflüssig — sie wird trotzdem FRISCH gestellt, unmittelbar
 *     vor dem Entzug: zwischen `listRemoved` und dem Schreiben kann die Person
 *     neu eingeladen worden sein, und dann wäre die gelesene `removed`-Zeile
 *     schon Geschichte.
 *
 *
 * SEIT SI1 b (2026-11-17) DREI WEITERE — der Lauf fand vorher nur `removed`:
 *  3. `listActiveInDisabled` — `active`-Zeilen in STILLGELEGTEN Communities
 *     (das Stilllegen konnte einzelne Zeilen nicht umstellen). Erst die
 *     stillgelegten Communities des Runtime-Projekts (Index `idx_status`,
 *     aus `tenants` mitkopiert), dann deren `active`-Zeilen je 100 Kennungen
 *     (Index `idx_community_status`). Und `hasAccess` fragt seitdem auch den
 *     Status der Community: `active`-Zeile in einer stillgelegten Community ist
 *     KEIN Zugang — frisch gefragt, eine wieder eingeschaltete Community schon.
 *  4. `listDemoted` — `active`-Zeilen mit einer Rolle OHNE Moderations-Label,
 *     geändert ab `since`, älteste zuerst (Appwrites eigener Index auf
 *     `$updatedAt`). Eine Herabstufung ist ein `updateRow` auf genau diese Zeile
 *     (`members/role.post.ts`) und bewegt `$updatedAt`.
 *  5. `moderatesNow` — trägt die Zeile des Paars JETZT eine Rolle MIT
 *     Moderations-Label? Frisch gefragt, unmittelbar vor dem Entzug.
 *
 * LESESTELLEN (seit 2026-12-01, SI1 b Rest): alle drei Listen geben eine
 * Lesestelle zurück, die der Lauf über Neustarts hinweg aufhebt
 * (`system_runs` im Pool-Projekt, siehe labelReconcile.ts). Darum ist die
 * Lesestelle über Läufe hinweg ein VERGLEICHSWERT (`$id >`, `$updatedAt >=`)
 * und nie `Query.cursorAfter`: der braucht die Zeile noch, und eine gelöschte
 * Zeile (Konto-Löschung) ließe jeden späteren Lauf scheitern. Innerhalb eines
 * Laufs blättert `listDemoted` mit `cursorAfter` (die Zeile ist gerade gelesen).
 * `listDemoted` liest seitdem ÄLTESTE zuerst: nur aufsteigend heißt „bis zu
 * dieser Zeit gelesen" auch „alles davor gesehen".
 *
 * BEWUSST KEIN CACHE (wie beim Zahlungs-Leser): einmal pro Stunde, und ein
 * Cache wäre hier genau die Stelle, an der eine Rückkehr noch alt aussieht.
 */

export interface LabelReconcileReaderOptions {
  endpoint: string
  projectId: string
  apiKey: string
  databaseId: string
}

/** Zeilen je Abfrage (Appwrite-Obergrenze für eine Seite ist großzügiger). */
const PAGE_SIZE = 100

/** Höchstens so viele stillgelegte Communities je Lauf (Frage 3). */
export const MAX_DISABLED_COMMUNITIES = 1000

/** Kennungen je `Query.equal` (Appwrites Grenze für Werte-Listen ist 100). */
const IDS_PER_QUERY = 100

function toMembership(row: CommunityMemberRow): RemovedMembership {
  return { rowId: row.$id, communityId: row.communityId, userId: row.runtimeUserId }
}

export function createLabelReconcileReader(options: LabelReconcileReaderOptions): LabelReconcileReader {
  const tablesDB = new TablesDB(
    new Client().setEndpoint(options.endpoint).setProject(options.projectId).setKey(options.apiKey),
  )
  return createLabelReconcileReaderFor(tablesDB, options.databaseId)
}

/** Dieselbe Logik mit einem fertigen Client — für Tests. */
export function createLabelReconcileReaderFor(tablesDB: TablesDB, databaseId: string): LabelReconcileReader {
  return {
    async listRemoved(runtimeProjectId, { limit, after }): Promise<RemovedMembershipPage> {
      if (!runtimeProjectId || limit <= 0) return { rows: [], nextCursor: null }
      const collected: RemovedMembership[] = []
      let cursor = after
      // Eine Zeile MEHR holen als erlaubt: nur so lässt sich „genau am Deckel
      // fertig" von „dahinter geht es weiter" unterscheiden.
      while (collected.length <= limit) {
        const want = Math.min(PAGE_SIZE, limit + 1 - collected.length)
        const { rows } = await tablesDB.listRows<CommunityMemberRow>({
          databaseId,
          tableId: COMMUNITY_MEMBERS_TABLE,
          queries: [
            Query.equal('status', 'removed'),
            Query.equal('runtimeProjectId', runtimeProjectId),
            ...(cursor ? [Query.greaterThan('$id', cursor)] : []),
            Query.orderAsc('$id'),
            Query.limit(want),
          ],
        })
        for (const row of rows) collected.push(toMembership(row))
        if (rows.length < want) break
        cursor = rows.at(-1)?.$id ?? null
        if (!cursor) break
      }
      if (collected.length > limit) {
        const page = collected.slice(0, limit)
        return { rows: page, nextCursor: page.at(-1)?.rowId ?? null }
      }
      return { rows: collected, nextCursor: null }
    },

    async hasAccess(runtimeProjectId, communityId, userId): Promise<boolean> {
      const { rows } = await tablesDB.listRows<CommunityMemberRow>({
        databaseId,
        tableId: COMMUNITY_MEMBERS_TABLE,
        queries: [
          Query.equal('communityId', communityId),
          Query.equal('runtimeProjectId', runtimeProjectId),
          Query.equal('runtimeUserId', userId),
          // Mehr als eine Zeile verbietet uq_member; 5 ist das Netz für einen
          // Datenfehler, der sonst eine `active`-Zeile hinter einer anderen verbärge.
          Query.limit(5),
        ],
      })
      if (!rows.some(row => membershipGrantsAccess(row.status))) return false
      // SI1 b: eine `active`-Zeile in einer stillgelegten Community ist KEIN
      // Zugang. Frisch gelesen — ist sie wieder eingeschaltet, bleibt das Label.
      try {
        const community = await tablesDB.getRow<TenantRow>({
          databaseId,
          tableId: COMMUNITIES_TABLE,
          rowId: communityId,
          queries: [Query.select(['status'])],
        })
        return communityGrantsAccess(community.status)
      }
      catch (error) {
        // Community gibt es nicht mehr ⇒ niemand hat dort Zugang. Jede andere
        // Störung wirft (der Lauf zählt `failed` und entzieht NICHT).
        if ((error as { code?: unknown } | null)?.code === 404) return false
        throw error
      }
    },

    async listActiveInDisabled(runtimeProjectId, { limit, after }): Promise<DisabledMembershipList> {
      if (!runtimeProjectId || limit <= 0) return { rows: [], truncated: false, next: null }
      // 1. Die stillgelegten Communities dieses Runtime-Projekts (nur Kennungen),
      //    nach `$id`, hinter der Lesestelle.
      const disabledIds: string[] = []
      let communitiesCapped = false
      let communityCursor: string | null = after?.communityAfter ?? null
      while (disabledIds.length <= MAX_DISABLED_COMMUNITIES) {
        const want = Math.min(PAGE_SIZE, MAX_DISABLED_COMMUNITIES + 1 - disabledIds.length)
        const { rows }: { rows: TenantRow[] } = await tablesDB.listRows<TenantRow>({
          databaseId,
          tableId: COMMUNITIES_TABLE,
          queries: [
            Query.equal('status', 'disabled'),
            Query.equal('projectId', runtimeProjectId),
            ...(communityCursor ? [Query.greaterThan('$id', communityCursor)] : []),
            Query.orderAsc('$id'),
            Query.select(['$id']),
            Query.limit(want),
          ],
        })
        for (const row of rows) disabledIds.push(row.$id)
        if (rows.length < want) break
        communityCursor = rows.at(-1)?.$id ?? null
        if (!communityCursor) break
      }
      if (disabledIds.length > MAX_DISABLED_COMMUNITIES) {
        disabledIds.length = MAX_DISABLED_COMMUNITIES
        communitiesCapped = true
      }

      // 2. Deren `active`-Zeilen, je 100 Kennungen ein Block, im Block nach `$id`.
      //    Der ERSTE Block setzt bei `rowAfter` fort (er war angefangen).
      const collected: RemovedMembership[] = []
      let doneUpTo: string | null = after?.communityAfter ?? null
      let rowAfter: string | null = after?.rowAfter ?? null
      for (let start = 0; start < disabledIds.length; start += IDS_PER_QUERY) {
        const ids = disabledIds.slice(start, start + IDS_PER_QUERY)
        let cursor = rowAfter
        const before = collected.length
        while (collected.length <= limit) {
          const want = Math.min(PAGE_SIZE, limit + 1 - collected.length)
          const { rows }: { rows: CommunityMemberRow[] } = await tablesDB.listRows<CommunityMemberRow>({
            databaseId,
            tableId: COMMUNITY_MEMBERS_TABLE,
            queries: [
              Query.equal('communityId', ids),
              Query.equal('status', 'active'),
              Query.equal('runtimeProjectId', runtimeProjectId),
              ...(cursor ? [Query.greaterThan('$id', cursor)] : []),
              Query.orderAsc('$id'),
              Query.limit(want),
            ],
          })
          for (const row of rows) collected.push(toMembership(row))
          if (rows.length < want) break
          cursor = rows.at(-1)?.$id ?? null
          if (!cursor) break
        }
        if (collected.length > limit) {
          // Deckel mitten im Block: der nächste Lauf liest DIESEN Block ab der
          // letzten übergebenen Zeile weiter. Kam aus diesem Block noch keine
          // Zeile auf die Seite, beginnt er ihn von vorn (eine Zeilen-Id aus
          // einem anderen Block wäre hier kein Vergleichswert).
          const rows = collected.slice(0, limit)
          const resumeRow = limit > before ? (rows.at(-1)?.rowId ?? null) : rowAfter
          return { rows, truncated: true, next: { communityAfter: doneUpTo, rowAfter: resumeRow } }
        }
        doneUpTo = ids.at(-1) ?? doneUpTo
        rowAfter = null
      }
      if (communitiesCapped) {
        // Mehr stillgelegte Communities als ein Lauf liest: weiter HINTER der
        // letzten, deren Zeilen ganz gelesen sind.
        return { rows: collected, truncated: true, next: { communityAfter: doneUpTo, rowAfter: null } }
      }
      return { rows: collected, truncated: false, next: null }
    },

    async listDemoted(runtimeProjectId, { limit, since }): Promise<DemotedMembershipList> {
      if (!runtimeProjectId || limit <= 0 || ROLES_WITHOUT_MODERATOR_LABEL.length === 0) {
        return { rows: [], truncated: false, resumeSince: null }
      }
      const collected: Array<{ membership: RemovedMembership, updatedAt: string }> = []
      let cursor: string | null = null
      while (collected.length <= limit) {
        const want = Math.min(PAGE_SIZE, limit + 1 - collected.length)
        const { rows }: { rows: CommunityMemberRow[] } = await tablesDB.listRows<CommunityMemberRow>({
          databaseId,
          tableId: COMMUNITY_MEMBERS_TABLE,
          queries: [
            Query.equal('status', 'active'),
            Query.equal('runtimeProjectId', runtimeProjectId),
            Query.equal('role', [...ROLES_WITHOUT_MODERATOR_LABEL]),
            Query.greaterThanEqual('$updatedAt', since),
            // Älteste zuerst (Kopf, „LESESTELLEN"); `$id` macht die Reihenfolge
            // bei gleicher Zeit fest.
            Query.orderAsc('$updatedAt'),
            Query.orderAsc('$id'),
            Query.limit(want),
            ...(cursor ? [Query.cursorAfter(cursor)] : []),
          ],
        })
        for (const row of rows) collected.push({ membership: toMembership(row), updatedAt: row.$updatedAt })
        if (rows.length < want) break
        cursor = rows.at(-1)?.$id ?? null
        if (!cursor) break
      }
      if (collected.length > limit) {
        const page = collected.slice(0, limit)
        return { rows: page.map(entry => entry.membership), truncated: true, resumeSince: page.at(-1)?.updatedAt ?? since }
      }
      return { rows: collected.map(entry => entry.membership), truncated: false, resumeSince: null }
    },

    async moderatesNow(runtimeProjectId, communityId, userId): Promise<boolean> {
      const { rows } = await tablesDB.listRows<CommunityMemberRow>({
        databaseId,
        tableId: COMMUNITY_MEMBERS_TABLE,
        queries: [
          Query.equal('communityId', communityId),
          Query.equal('runtimeProjectId', runtimeProjectId),
          Query.equal('runtimeUserId', userId),
          Query.limit(5),
        ],
      })
      return rows.some(row => membershipGrantsAccess(row.status) && roleCarriesModeratorLabel(row.role))
    },
  }
}
