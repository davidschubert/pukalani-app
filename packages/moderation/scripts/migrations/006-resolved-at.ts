/**
 * Migration moderation-006: `reports.resolvedAt` (BP1 d, Davids Entscheidung
 * 2026-12-12 „Jetzt bauen").
 *
 * Der Zeitpunkt der Erledigung stand bisher im `$updatedAt` der Zeile: ein
 * späterer Schreibvorgang an einer erledigten Meldung ließ die 90 Tage des
 * Beleg-Lösch-Laufs neu beginnen. Jetzt hat er eine eigene Spalte, die
 * `resolveReportsForTarget` setzt. Alte Zeilen bleiben leer (Lesen fällt auf
 * `$updatedAt` zurück — kein Backfill nötig, nichts wird verkürzt).
 *
 * Dazu ein Index auf `resolvedAt` (die Abfrage sortiert danach).
 *
 * REIHENFOLGE: erst diese Migration, dann der Code. (Neuer Code ohne Spalte
 * scheitert beim Erledigen mit 400.)
 *
 *   pnpm migrate --app <app> --only moderation-006
 *
 * Benötigte Key-Scopes: tables.* (Migrations-Key). Idempotent (409 ⇒ weiter).
 */
import '../../../../scripts/lib/assert-target.mjs'
import { Client, Query, TablesDB } from 'node-appwrite'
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

const db = databaseId
const tableId = 'reports'
const tablesDB = new TablesDB(new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey))
const { indexStep } = createIndexSteps(tablesDB, db)

function hasCode(error: unknown, code: number): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code
}

console.log(`Migration moderation-006 gegen ${endpoint} / Projekt ${projectId} / DB ${db}`)

try {
  await tablesDB.createDatetimeColumn({ databaseId: db, tableId, key: 'resolvedAt', required: false })
  console.log('✔ Column reports.resolvedAt')
}
catch (error) {
  if (hasCode(error, 404)) {
    console.log('↷ Tabelle reports existiert nicht auf dieser Instanz — übersprungen')
    process.exit(0)
  }
  if (!hasCode(error, 409)) throw error
  console.log('↷ Column reports.resolvedAt (existiert bereits)')
}

for (let i = 0; i < 600; i++) {
  const { columns } = await tablesDB.listColumns({ databaseId: db, tableId, queries: [Query.limit(200)] })
  if (columns.every(c => c.status === 'available')) break
  await new Promise(resolve => setTimeout(resolve, 100))
}

await indexStep('Index reports.idx_resolvedAt', { tableId, key: 'idx_resolvedAt', type: 'key', columns: ['resolvedAt'] })

console.log('✔ Migration moderation-006 fertig')
