/**
 * DIE RECHTSSEITEN VON pukalani.studio (seit 2026-12-01).
 *
 *   pnpm --filter portfolio seed:legal                       # gegen apps/portfolio/.env
 *   pnpm --filter portfolio seed:legal --replace=imprint,privacy,terms,withdrawal --backup=<ordner>
 *
 * Impressum, Datenschutz, AGB und Widerrufsbelehrung kommen 1:1 aus Davids
 * Dateien unter `apps/portfolio/legal/` („Entwurf zur anwaltlichen Prüfung“);
 * nur die erste Zeile (`# Titel`) fällt weg, weil die Seite ihren Titel aus
 * der Spalte `title` zeigt. Vorher lief hier das Vorlagen-Skript des
 * pages-Layers — dessen Vorlagen sind für KUNDEN-Communities geschrieben, nicht
 * für die eigene Studio-Seite.
 *
 * ── WAS DER LAUF TUT ─────────────────────────────────────────────────────
 *  - Fehlt eine Zeile (slug+locale), legt er sie VERÖFFENTLICHT an: die
 *    Fußzeile verlinkt jede veröffentlichte Rechtsseite, und dass es ein
 *    Entwurf ist, sagen der Hinweis in der Datei und
 *    `pukalani.pages.draftNotice` (Kasten + `noindex`).
 *  - Eine VORHANDENE Zeile bleibt unberührt — außer ihr Slug steht in
 *    `--replace=…`. Dann ersetzt er NUR den Text (Titel, Status, Reihenfolge
 *    gehören dem Dashboard) und schreibt den alten Text vorher nach
 *    `--backup=<ordner>/<slug>-<locale>.md`. Ohne `--backup` kein Ersetzen:
 *    die Studio-Texte vor dem 2026-12-01 waren veröffentlichte, im Dashboard
 *    gepflegte Fassungen; sie sollen nach dem Tausch noch greifbar sein.
 *    Davids Entscheidung vom 2026-12-01: alle vier ersetzen.
 *  - Trägt die Zeile den Text schon, ändert er nichts. Ein zweiter Lauf ist
 *    deshalb folgenlos.
 */
import '../../../scripts/lib/assert-target.mjs'
import { Client, ID, Query, TablesDB } from 'node-appwrite'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const endpoint = process.env.NUXT_PUBLIC_APPWRITE_ENDPOINT
const projectId = process.env.NUXT_PUBLIC_APPWRITE_PROJECT_ID
const databaseId = process.env.NUXT_PUBLIC_APPWRITE_DATABASE_ID
const apiKey = process.env.NUXT_APPWRITE_MIGRATIONS_KEY ?? process.env.NUXT_APPWRITE_KEY

if (!endpoint || !projectId || !databaseId || !apiKey) {
  console.error('✗ Env unvollständig — NUXT_PUBLIC_APPWRITE_{ENDPOINT,PROJECT_ID,DATABASE_ID} + NUXT_APPWRITE_KEY setzen (--env-file).')
  process.exit(1)
}

const LOCALES = ['de', 'en'] as const
type Locale = (typeof LOCALES)[number]
type Slug = 'imprint' | 'privacy' | 'terms' | 'withdrawal'

const TITLE_LINE = /^#\s+(.+)\n+/

/** Eine Datei aus `apps/portfolio/legal/`: Titel aus der ersten Zeile, Rest 1:1. */
function legalFile(name: string): { title: string, body: string } {
  const text = readFileSync(new URL(`../legal/${name}`, import.meta.url), 'utf8')
  const match = TITLE_LINE.exec(text)
  if (!match) throw new Error(`${name}: erste Zeile ist kein „# Titel“`)
  return { title: match[1]!.trim(), body: text.slice(match[0].length).trimEnd() }
}

const FILES: Record<Slug, Record<Locale, string>> = {
  imprint: { de: 'impressum-de.md', en: 'legal-notice-en.md' },
  privacy: { de: 'datenschutz-de.md', en: 'privacy-en.md' },
  terms: { de: 'agb-de.md', en: 'terms-en.md' },
  withdrawal: { de: 'widerruf-de.md', en: 'withdrawal-en.md' },
}

// Titel NEUER Zeilen: kurz, sie stehen in der Fußzeile. Impressum und
// Datenschutz gibt es schon; ihre Titel bleiben, wie sie im Dashboard stehen.
const TITLES: Record<Slug, Record<Locale, string>> = {
  imprint: { de: 'Impressum', en: 'Imprint' },
  privacy: { de: 'Datenschutzerklärung', en: 'Privacy policy' },
  terms: { de: 'AGB', en: 'Terms' },
  withdrawal: { de: 'Widerruf', en: 'Withdrawal' },
}

const SORT_ORDER: Record<Slug, number> = { imprint: 90, privacy: 91, terms: 92, withdrawal: 93 }
const SLUGS = Object.keys(FILES) as Slug[]

function argValue(name: string): string | undefined {
  return process.argv.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3)
}

const replaceSlugs = new Set((argValue('replace') ?? '').split(',').map(part => part.trim()).filter(Boolean))
for (const slug of replaceSlugs) {
  if (!SLUGS.includes(slug as Slug)) {
    console.error(`✗ --replace: unbekannter Slug „${slug}" (bekannt: ${SLUGS.join(', ')}).`)
    process.exit(1)
  }
}
const backupDir = argValue('backup')
if (replaceSlugs.size > 0 && !backupDir) {
  console.error('✗ --replace braucht --backup=<ordner> — der alte Text wird vor dem Ersetzen dort abgelegt.')
  process.exit(1)
}

const tablesDB = new TablesDB(new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey))

console.log(`Rechtsseiten für pukalani.studio — ${projectId} @ ${endpoint}`)

let created = 0
let replaced = 0
let skipped = 0

for (const locale of LOCALES) {
  for (const slug of SLUGS) {
    const { body } = legalFile(FILES[slug][locale])
    const existing = await tablesDB.listRows({
      databaseId,
      tableId: 'pages',
      queries: [Query.equal('slug', slug), Query.equal('locale', locale), Query.limit(1)],
    })
    const row = existing.rows[0]

    if (row) {
      if (row.body === body) {
        console.log(`↷ ${slug} (${locale}) trägt den Text schon — unberührt`)
        skipped++
        continue
      }
      if (!replaceSlugs.has(slug)) {
        console.log(`↷ ${slug} (${locale}) existiert — unberührt (ersetzen nur mit --replace=${slug})`)
        skipped++
        continue
      }
      if (!existsSync(backupDir!)) mkdirSync(backupDir!, { recursive: true })
      const backupFile = join(backupDir!, `${slug}-${locale}.md`)
      writeFileSync(backupFile, typeof row.body === 'string' ? row.body : '')
      // NUR der Text. Titel, Status und Reihenfolge gehören dem Dashboard.
      await tablesDB.updateRow({ databaseId, tableId: 'pages', rowId: row.$id, data: { body } })
      console.log(`✔ ${slug} (${locale}) ersetzt — alter Text in ${backupFile}`)
      replaced++
      continue
    }

    try {
      await tablesDB.createRow({
        databaseId,
        tableId: 'pages',
        rowId: ID.unique(),
        data: { slug, locale, title: TITLES[slug][locale], body, status: 'published', sortOrder: SORT_ORDER[slug] },
      })
      console.log(`✔ ${slug} (${locale}) angelegt — veröffentlicht`)
      created++
    }
    catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && (error as { code: number }).code === 409) {
        console.log(`↷ ${slug} (${locale}) — 409, Wettlauf: schon da`)
        skipped++
        continue
      }
      throw error
    }
  }
}

console.log(`\nFertig: ${created} angelegt, ${replaced} ersetzt, ${skipped} übersprungen.`)
