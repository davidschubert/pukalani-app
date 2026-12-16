/**
 * Migration system-043: Tabelle `site_sessions` — WELCHE Community-Seite eine
 * Seiten-Sitzung ist (PK1-EIN). Appwrite nennt eine Sitzung, die unser Server
 * beim Wechsel auf eine eigene Domain anlegt (`users.createSession`), nur
 * `server`; der Host steht nirgends. Die Sitzungsliste im Konto sagt dadurch
 * „Community-Seite", aber nicht welche.
 *
 * ── DAS SCHEMA ──────────────────────────────────────────────────────────
 *  userId  varchar 36,  Pflicht — das Konto
 *  host    varchar 255, Pflicht — der Host der Seite (klein, ohne Port)
 * Die Zeilen-Id IST die Sitzungs-Id (Appwrite: höchstens 36 Zeichen, eine
 * Zeile je Sitzung, ein zweiter Versuch endet im 409). Der Zeitpunkt steht in
 * `$createdAt`. KEINE IP-Adresse und kein Gerät: das weiß Appwrite schon.
 *
 * Server-only (`permissions: []`, `rowSecurity: false`): gelesen und
 * geschrieben wird nur mit dem Admin-Client (`core/server/utils/siteSessions.ts`).
 * Index `idx_user` (key) trägt die eine Abfrage „Seiten-Sitzungen dieses Kontos".
 *
 * Auskunft und Löschung: `packages/system/server/utils/userDataContributor.ts`.
 * Verwaiste Zeilen (Sitzung abgelaufen oder beendet) räumt die Sitzungsliste
 * beim Lesen ab. Fehlt die Tabelle, bleibt alles wie vorher („Community-Seite").
 *
 * Der `system`-Layer läuft auf JEDER Instanz. Zerstört nichts, legt nur an,
 * wiederholbar.
 *
 *   pnpm migrate --app <app> --only system-043
 */
import '../../../../scripts/lib/assert-target.mjs'
import { Client, Query, TablesDB, TablesDBIndexType } from 'node-appwrite'
import { createIndexSteps } from '../../../../scripts/migrations-lib/indexRetry.mts'

const endpoint = process.env.NUXT_PUBLIC_APPWRITE_ENDPOINT
const projectId = process.env.NUXT_PUBLIC_APPWRITE_PROJECT_ID
const databaseId = process.env.NUXT_PUBLIC_APPWRITE_DATABASE_ID

const apiKey = process.env.NUXT_APPWRITE_MIGRATIONS_KEY ?? process.env.NUXT_APPWRITE_KEY
if (!process.env.NUXT_APPWRITE_MIGRATIONS_KEY) {
  console.warn('⚠️  NUXT_APPWRITE_MIGRATIONS_KEY nicht gesetzt — Fallback auf NUXT_APPWRITE_KEY.')
}
if (!endpoint || !projectId || !apiKey || !databaseId) {
  console.error('Fehlende Env-Vars — über den Runner aufrufen: pnpm migrate --app <app>')
  process.exit(1)
}

const tablesDB = new TablesDB(new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey))
const { indexStep } = createIndexSteps(tablesDB, databaseId)

function hasCode(error: unknown, code: number): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code
}
async function step(label: string, run: () => Promise<unknown>) {
  try {
    await run()
    console.log(`✔ ${label}`)
  }
  catch (error) {
    if (hasCode(error, 409)) {
      console.log(`↷ ${label} (existiert bereits)`)
      return
    }
    throw error
  }
}
/** Vorab-Prüfung statt blindem 409 (Muster system-036). Query.limit ist Pflicht. */
async function ensureColumn(tableId: string, key: string, create: () => Promise<unknown>) {
  try {
    const { columns } = await tablesDB.listColumns({ databaseId: databaseId!, tableId, queries: [Query.limit(200)] })
    if (columns.some(column => column.key === key)) {
      console.log(`↷ Column ${tableId}.${key} (existiert bereits)`)
      return
    }
  }
  catch {
    // Table fehlt o. Ä. — step() unten meldet es sauber
  }
  await step(`Column ${tableId}.${key}`, create)
}
async function waitForColumns(tableId: string) {
  for (let i = 0; i < 300; i++) {
    const { columns } = await tablesDB.listColumns({ databaseId: databaseId!, tableId, queries: [Query.limit(200)] })
    if (columns.length > 0 && columns.every(c => c.status === 'available')) return
    await new Promise(r => setTimeout(r, 100))
  }
  throw new Error(`Columns von "${tableId}" wurden nicht verfügbar`)
}

console.log(`Migration system-043 gegen ${endpoint} / Projekt ${projectId} / DB ${databaseId}`)

const TABLE = 'site_sessions'

await step(`Table ${TABLE}`, () => tablesDB.createTable({
  databaseId,
  tableId: TABLE,
  name: 'Site Sessions',
  // Leer + rowSecurity aus: NUR der Admin-Client kommt heran (s. Kopf).
  permissions: [],
  rowSecurity: false,
}))

await ensureColumn(TABLE, 'userId', () => tablesDB.createStringColumn({
  databaseId, tableId: TABLE, key: 'userId', size: 36, required: true,
}))
await ensureColumn(TABLE, 'host', () => tablesDB.createStringColumn({
  databaseId, tableId: TABLE, key: 'host', size: 255, required: true,
}))

await waitForColumns(TABLE)

await indexStep(`Index ${TABLE}.idx_user`, {
  tableId: TABLE, key: 'idx_user', type: TablesDBIndexType.Key, columns: ['userId'],
})

console.log('✔ Migration system-043 fertig')
