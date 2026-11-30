/**
 * Migration control-043: Vorgabe der Spalte `communities.plan` von `free`
 * auf `basic` (BT1 f).
 *
 * Die Spalte stammt aus `tenants.plan` (control-013, damals ein Enum mit
 * `free`/`pro`/`business`) und wurde mit control-029 als Text-Spalte nach
 * `communities` gespiegelt — mitsamt der Vorgabe `free`. Seit P4 heißen die
 * Pläne `basic`/`personal`/`pro`. Wird die Spalte geleert (ein Skript setzt
 * `plan: null`), füllt Appwrite sie mit der Vorgabe: dann steht `free` in der
 * Zeile. Das Programm liest es als `basic` (`normalizeTenantPlan`) — kein
 * Fehler, aber ein Name, den es sonst nirgends mehr gibt, in Datenbank und
 * Protokoll (gesehen im Bühnen-Lauf vom 2026-11-21: „B plan free statt pro").
 *
 * NUR DIE VORGABE: bestehende Zeilen mit `free` bleiben, wie sie sind (Appwrite
 * ändert sie beim Umstellen der Vorgabe nicht, und `normalizeTenantPlan` liest
 * sie weiter als `basic`). Kein Index, keine neue Spalte — `schema.probe` im
 * Manifest bleibt bei control-040, nur `latest` zieht nach.
 *
 * Idempotent: steht die Vorgabe schon auf `basic`, tut der Lauf nichts. Fehlt
 * die Tabelle (`communities` entsteht erst mit control-029), ebenso.
 *
 * ── ZIEL-INSTANZ: NUR DAS CONTROL PLANE ────────────────────────────────────
 *
 *   pnpm migrate --app control --only control-043
 *
 * RÜCKWEG: dieselbe Datei mit `free` statt `basic` — die Wirkung ist für das
 * Programm in beiden Richtungen dieselbe.
 *
 * Benötigte Key-Scopes: tables.read, columns.read, columns.write.
 */
import '../../../../scripts/lib/assert-target.mjs'
import { Client, TablesDB } from 'node-appwrite'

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

const TABLE = 'communities'
const COLUMN = 'plan'
const NEW_DEFAULT = 'basic'

function hasCode(error: unknown, code: number): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code
}

console.log(`Migration control-043 gegen ${endpoint} / Projekt ${projectId} / DB ${databaseId}`)

let column: { type?: string, required?: boolean, default?: unknown } | null
try {
  column = await tablesDB.getColumn({ databaseId, tableId: TABLE, key: COLUMN }) as { type?: string, required?: boolean, default?: unknown }
}
catch (error) {
  if (!hasCode(error, 404)) throw error
  column = null
}

if (!column) {
  console.log(`↷ ${TABLE}.${COLUMN} gibt es hier nicht — nichts zu tun`)
  process.exit(0)
}
if (column.default === NEW_DEFAULT) {
  console.log(`↷ Vorgabe von ${TABLE}.${COLUMN} steht schon auf ${NEW_DEFAULT}`)
  process.exit(0)
}
if (column.type !== 'varchar' && column.type !== 'string') {
  // Ein Enum wie einst in control-013 kennt `basic` nicht — umstellen hieße,
  // die Werte-Liste zu ändern. Lieber laut abbrechen als raten.
  throw new Error(`${TABLE}.${COLUMN} ist vom Typ "${column.type}", erwartet war eine Text-Spalte — Migration erweitern statt raten.`)
}
if (column.required) {
  throw new Error(`${TABLE}.${COLUMN} ist eine Pflicht-Spalte; eine Pflicht-Spalte hat keine Vorgabe — nichts umzustellen.`)
}

console.log(`vorher: Vorgabe ${JSON.stringify(column.default)}`)
// destruktiv-ok: ändert NUR die Vorgabe einer optionalen Text-Spalte (Größe,
// Name und Pflicht bleiben); bestehende Zeilen fasst Appwrite dabei nicht an.
await tablesDB.updateVarcharColumn({ databaseId, tableId: TABLE, key: COLUMN, required: false, xdefault: NEW_DEFAULT })
console.log(`✔ Vorgabe von ${TABLE}.${COLUMN} → ${NEW_DEFAULT}`)
console.log('✔ Migration control-043 fertig')
