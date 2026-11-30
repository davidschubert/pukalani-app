import type { H3Event } from 'h3'
import { parseControlCommunityParam } from '../../shared/controlCommunityScope'

/**
 * EINE COMMUNITY AUF DEM KONTROLL-HOST WÄHLEN (KH2, Davids Entscheidung
 * 2026-11-30: „Ja, je Community").
 *
 * Auf dem Kontroll-Host gibt es keinen Mandanten (`00.tenant.ts`), darum
 * scopt dort nichts von selbst — und darum ist dort fast jede Route zu
 * (`01.control-center.ts`). Betreiber-Seiten, die Daten EINER Community
 * zeigen, bekommen die Community als ausdrücklichen Parameter
 * (`?community=<communities.$id>`), und dieser Helfer ist die EINE Prüfung
 * dafür:
 *
 *  - nur auf dem Kontroll-Host (sonst 404 — auf einem Mandanten-Host gilt
 *    weiter der Mandant des Hosts, im Silo gibt es keine Communities);
 *  - nur mit registriertem Leser (sonst 503 `community_scope_unavailable`);
 *  - ohne gültige Kennung 400 `community_required` — ohne Wahl keine Daten;
 *  - nur eine Community DIESES Laufzeit-Projekts (sonst 404
 *    `unknown_community`, dieselbe Antwort für „gibt es nicht" und „gehört
 *    einem anderen Projekt").
 *
 * Die Rechte-Prüfung (`requirePermission`) bleibt Sache der Route und steht
 * VOR diesem Aufruf. Die Mitglieder kommen aus `community_members` mit
 * Zugang (`status: 'active'`) — derselbe Maßstab wie das Site-Label (A5).
 *
 * Die Antwort ist die Grenze: eine Route liest danach NUR Konten aus
 * `members`. Was sich keiner Community zuordnen lässt (Betreiber-Protokoll,
 * Lösch-Kopien, Dateien), bekommt diesen Weg nicht (OPEN-ITEMS-COMPLETE
 * „KH2").
 */

export interface PoolCommunitySummary {
  /** `communities.$id` — dieselbe Kennung wie das Site-Label. */
  id: string
  name: string
  host: string
  /** `active` | `disabled` (stillgelegt). */
  status: string
}

export interface PoolCommunityMember {
  userId: string
  /** Community-Rolle (owner, admin, moderator, editor, viewer). */
  role: string
  /** `$createdAt` der Mitgliedschafts-Zeile = Beitritt. */
  joinedAt: string
}

export interface PoolCommunityMembers {
  members: PoolCommunityMember[]
  /** Die Obergrenze des Lesers wurde erreicht — die Liste ist unvollständig. */
  truncated: boolean
}

/**
 * Leser des Control Plane (Implementierung im control-Layer, verdrahtet in
 * der App wie die übrigen Community-Resolver). Beide Fragen WERFEN bei einem
 * Lesefehler — hier hängt Zugriff daran, nicht ein Hinweis-Zeichen.
 */
export interface PoolCommunityRoster {
  listCommunities: (runtimeProjectId: string) => Promise<PoolCommunitySummary[]>
  listActiveMembers: (communityId: string, runtimeProjectId: string) => Promise<PoolCommunityMembers>
}

let roster: PoolCommunityRoster | null = null

export function registerPoolCommunityRoster(next: PoolCommunityRoster): void {
  roster = next
}

export function getPoolCommunityRoster(): PoolCommunityRoster | null {
  return roster
}

/** Nur für Tests. */
export function __resetPoolCommunityRoster(): void {
  roster = null
}

const UNAVAILABLE = 'community_scope_unavailable'

function requireRoster(event: H3Event): PoolCommunityRoster {
  if (event.context.controlCenter !== true) {
    throw createError({ status: 404, statusText: 'Not found' })
  }
  if (!roster) {
    throw createError({ status: 503, statusText: 'Service Unavailable', data: { code: UNAVAILABLE } })
  }
  return roster
}

function runtimeProjectOf(event: H3Event): string {
  const projectId = useRuntimeConfig(event).public.appwriteProjectId
  if (!projectId) {
    throw createError({ status: 503, statusText: 'Service Unavailable', data: { code: UNAVAILABLE } })
  }
  return projectId
}

function unavailable(where: string, error: unknown): never {
  console.error(JSON.stringify({
    level: 'error',
    code: 'control_community_scope.read_failed',
    where,
    message: error instanceof Error ? error.message : String(error),
  }))
  throw createError({ status: 503, statusText: 'Service Unavailable', data: { code: UNAVAILABLE } })
}

/** Alle Communities des Laufzeit-Projekts dieser App (für die Auswahl). */
export async function listControlCommunities(event: H3Event): Promise<PoolCommunitySummary[]> {
  const reader = requireRoster(event)
  const projectId = runtimeProjectOf(event)
  try {
    return await reader.listCommunities(projectId)
  }
  catch (error) {
    unavailable('listCommunities', error)
  }
}

export interface ControlCommunityScope extends PoolCommunityMembers {
  community: PoolCommunitySummary
}

/** Die gewählte Community samt Mitgliedern mit Zugang — oder ein Fehler. */
export async function requireControlCommunity(event: H3Event): Promise<ControlCommunityScope> {
  const reader = requireRoster(event)
  const communityId = parseControlCommunityParam(getQuery(event).community)
  if (!communityId) {
    throw createError({ status: 400, statusText: 'Bad Request', data: { code: 'community_required' } })
  }
  const projectId = runtimeProjectOf(event)

  let communities: PoolCommunitySummary[]
  try {
    communities = await reader.listCommunities(projectId)
  }
  catch (error) {
    unavailable('listCommunities', error)
  }
  const community = communities.find(entry => entry.id === communityId)
  if (!community) {
    throw createError({ status: 404, statusText: 'Not found', data: { code: 'unknown_community' } })
  }

  try {
    const { members, truncated } = await reader.listActiveMembers(community.id, projectId)
    return { community, members, truncated }
  }
  catch (error) {
    unavailable('listActiveMembers', error)
  }
}
