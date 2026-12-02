import type { H3Event } from 'h3'
import { withRuleLock, type RuleLockOptions } from '../../../core/server/utils/ruleLock'

/**
 * Die Sperre für Regeln „erst lesen, dann schreiben" (BE-013) — seit
 * 2026-11-23 im Core (`core/server/utils/ruleLock.ts`), weil auch der Core sie
 * braucht („nie der letzte aktive Admin"). Hier stehen nur noch die alten
 * Namen, damit die Control-Routen und ihre Tests unverändert bleiben.
 */
export {
  RULE_LOCK_BUSY_CODE as CONTROL_LOCK_BUSY_CODE,
  RULE_LOCK_PAUSES_MS as CONTROL_LOCK_PAUSES_MS,
  RULE_LOCK_STALL_MS as CONTROL_LOCK_STALL_MS,
  RULE_LOCK_TABLE as CONTROL_LOCK_TABLE,
  ruleLockStore as controlLockStore,
  ruleLockSubject as controlLockSubject,
  withRuleLock as withControlLock,
} from '../../../core/server/utils/ruleLock'
export type { RuleLockOptions as ControlLockOptions } from '../../../core/server/utils/ruleLock'

/**
 * DIE TEAM-SPERRE FÜR MEHRERE COMMUNITIES (PD1 c 3) — für Arbeit, die die
 * Teams mehrerer Communities zugleich ändert (Kontolöschung).
 *
 * FESTE REIHENFOLGE: die Kennungen werden sortiert und ohne Doppelte der Reihe
 * nach genommen, jede innerhalb der vorigen. Zwei solche Läufe warten so nie
 * gegenseitig aufeinander (A hält c1 und wartet auf c2, B hält c2 und wartet
 * auf c1 — das gibt es mit gleicher Reihenfolge nicht). Die Einzel-Routen
 * halten nur EINE Team-Sperre und können niemanden blockieren, der auf sie
 * wartet. Gelöst wird in umgekehrter Reihenfolge (jede Sperre im `finally`
 * ihres eigenen Abschnitts).
 *
 * Eine belegte Sperre wird abgewartet wie bei `withControlLock`; bleibt sie
 * belegt, wirft der Lauf 409 `busy`, bevor `work` läuft — nichts ist halb
 * getan.
 */
export async function withTeamLocks<T>(
  event: H3Event | undefined,
  communityIds: readonly string[],
  work: () => Promise<T>,
  options: Pick<RuleLockOptions, 'store' | 'pausesMs' | 'nowMs'> = {},
): Promise<T> {
  const ordered = [...new Set(communityIds)].sort()
  const step = async (index: number): Promise<T> => {
    const communityId = ordered[index]
    if (communityId === undefined) return await work()
    return await withRuleLock(event, { ...options, scope: 'team', subject: communityId }, () => step(index + 1))
  }
  return await step(0)
}
