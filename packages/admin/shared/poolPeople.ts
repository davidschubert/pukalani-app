import type { PoolPersonRow } from './types/admin'

/**
 * Personen EINER Community auf dem Kontroll-Host (KH2) — die PUREN Teile der
 * Route `GET /api/admin/pool/users`: Konten mit Mitgliedschaften verbinden,
 * suchen, sortieren, blättern.
 *
 * DIE GRENZE STEHT IN `joinMembersWithAccounts`: in die Antwort kommt nur ein
 * Konto, dessen Kennung in der Mitgliederliste der gewählten Community steht —
 * auch wenn die Abfrage bei Appwrite (warum auch immer) mehr zurückgäbe.
 */

export const POOL_PEOPLE_PAGE_SIZE = 25

export const POOL_PEOPLE_SORTS = ['name', 'email', 'role', 'joinedAt', '$createdAt'] as const
export type PoolPeopleSort = (typeof POOL_PEOPLE_SORTS)[number]

export interface PoolMemberInput {
  userId: string
  role: string
  joinedAt: string
}

/** Die Felder eines Appwrite-Kontos, die hier gebraucht werden. */
export interface PoolAccountInput {
  $id: string
  name: string
  email: string
  prefs?: unknown
  $createdAt: string
  accessedAt?: string
  emailVerification: boolean
  status: boolean
}

export function joinMembersWithAccounts(members: readonly PoolMemberInput[], accounts: readonly PoolAccountInput[]): PoolPersonRow[] {
  const byId = new Map(members.map(member => [member.userId, member]))
  const rows: PoolPersonRow[] = []
  const seen = new Set<string>()
  for (const account of accounts) {
    const member = byId.get(account.$id)
    if (!member || seen.has(account.$id)) continue
    seen.add(account.$id)
    const avatarUrl = (account.prefs as { avatarUrl?: unknown } | undefined)?.avatarUrl
    rows.push({
      $id: account.$id,
      name: account.name,
      email: account.email,
      avatarUrl: typeof avatarUrl === 'string' ? avatarUrl : '',
      role: member.role,
      joinedAt: member.joinedAt,
      $createdAt: account.$createdAt,
      accessedAt: account.accessedAt ?? '',
      emailVerification: account.emailVerification,
      status: account.status,
    })
  }
  return rows
}

export function parsePoolPeopleSort(raw: unknown): PoolPeopleSort {
  return (POOL_PEOPLE_SORTS as readonly unknown[]).includes(raw) ? raw as PoolPeopleSort : 'joinedAt'
}

export function filterPoolPeople(rows: readonly PoolPersonRow[], search: string): PoolPersonRow[] {
  const needle = search.trim().toLowerCase()
  if (!needle) return [...rows]
  return rows.filter(row => row.name.toLowerCase().includes(needle) || row.email.toLowerCase().includes(needle))
}

export function sortPoolPeople(rows: readonly PoolPersonRow[], sort: PoolPeopleSort, dir: 'asc' | 'desc'): PoolPersonRow[] {
  const factor = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => factor * String(a[sort]).localeCompare(String(b[sort])))
}

export function pagePoolPeople(rows: readonly PoolPersonRow[], page: number): PoolPersonRow[] {
  const safe = Math.max(1, Math.floor(page) || 1)
  return rows.slice((safe - 1) * POOL_PEOPLE_PAGE_SIZE, safe * POOL_PEOPLE_PAGE_SIZE)
}
