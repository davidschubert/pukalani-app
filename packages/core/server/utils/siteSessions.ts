import type { H3Event } from 'h3'
import { Query, type Models } from 'node-appwrite'
import { createAdminClient } from '../lib/appwrite'
import { logEvent } from './logEvent'

/**
 * WELCHE SEITE IST EINE SEITEN-SITZUNG? (PK1-EIN) — Schreiber und Leser der
 * Tabelle `site_sessions` (system-043). Appwrite nennt eine vom Server beim
 * Host-Wechsel angelegte Sitzung nur `server`; der Host steht hier.
 *
 * Reine ANZEIGE-Hilfe: nichts hängt davon ab, ob eine Zeile da ist. Jeder
 * Fehler (auch die fehlende Tabelle vor der Migration) endet in einer
 * Log-Zeile und lässt die Sitzungsliste wie vorher („Community-Seite").
 * NUR der Admin-Client: die Tabelle trägt keine Rechte für Konten.
 */
export const SITE_SESSIONS_TABLE = 'site_sessions'

/** Mehr Seiten-Sitzungen hat ein Konto nie (`SITE_SESSION_CAP` = 30). */
const LIST_LIMIT = 100

function errorCode(error: unknown): number | undefined {
  return typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'number'
    ? error.code
    : undefined
}

function databaseId(event: H3Event): string {
  return String(useRuntimeConfig(event).public.appwriteDatabaseId ?? '')
}

/** Merkt den Host einer eben angelegten Seiten-Sitzung. Best-effort, wirft nie. */
export async function rememberSiteSession(event: H3Event, userId: string, sessionId: string, host: string): Promise<void> {
  if (!userId || !sessionId || !host) return
  try {
    await createAdminClient(event).tablesDB.createRow({
      databaseId: databaseId(event),
      tableId: SITE_SESSIONS_TABLE,
      rowId: sessionId,
      data: { userId, host: host.slice(0, 255) },
    })
  }
  catch (error) {
    if (errorCode(error) === 409) return
    logEvent('warn', 'auth.site_session_label_failed', { op: 'remember', status: errorCode(error) ?? null })
  }
}

/**
 * Sitzungs-Id → Host für die Seiten-Sitzungen dieses Kontos, dazu räumt der
 * Aufruf Zeilen ab, deren Sitzung nicht mehr lebt (`liveSessionIds`). Leer
 * bei jedem Fehler.
 */
export async function siteSessionHosts(event: H3Event, userId: string, liveSessionIds: readonly string[]): Promise<Map<string, string>> {
  const hosts = new Map<string, string>()
  try {
    const { tablesDB } = createAdminClient(event)
    const tableId = SITE_SESSIONS_TABLE
    const { rows } = await tablesDB.listRows<Models.Row & { userId: string, host: string }>({
      databaseId: databaseId(event),
      tableId,
      queries: [Query.equal('userId', userId), Query.limit(LIST_LIMIT)],
    })
    const live = new Set(liveSessionIds)
    for (const row of rows) {
      if (row.userId !== userId) continue
      if (live.has(row.$id)) {
        hosts.set(row.$id, row.host)
        continue
      }
      await tablesDB.deleteRow({ databaseId: databaseId(event), tableId, rowId: row.$id })
        .catch((error: unknown) => {
          if (errorCode(error) !== 404) logEvent('warn', 'auth.site_session_label_failed', { op: 'prune', status: errorCode(error) ?? null })
        })
    }
  }
  catch (error) {
    // Tabelle fehlt (404) vor der Migration: wie vorher, ohne Lärm.
    if (errorCode(error) !== 404) logEvent('warn', 'auth.site_session_label_failed', { op: 'list', status: errorCode(error) ?? null })
  }
  return hosts
}
