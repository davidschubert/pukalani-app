/**
 * DIE RECHTSSEITEN VON branding.supply (Gerüst seit BS1 R1, 2026-09-07; seit
 * 2026-12-01 Davids Entwürfe aus Dateien — Abschnitt „DAVIDS ENTWÜRFE“ unten).
 *
 *   pnpm --filter branding seed:legal     # gegen apps/branding/.env
 *
 * ── WARUM EIN EIGENES SKRIPT NEBEN packages/pages/scripts/seed-legal-pages.ts
 * Das Layer-Skript legt die Vorlagen an, die eine COMMUNITY braucht: sie
 * sprechen den Kunden an („deine Community", „du bist Betreiber und damit der
 * Verantwortliche") und kennen nur zwei Slugs. Hier ist der Betreiber WIR —
 * und es fehlen die drei Abschnitte, die es sonst nirgends gibt: die
 * KI-Verarbeitung von Kundentexten, der Abruf fremder Websites und die
 * öffentliche Bewertung fremder Marken (Plan §2, §9 Frage 2). Ein Vorlagentext
 * über fremde Communities auf der eigenen Seite wäre schlechter als keiner.
 *
 * ── WAS HIER STAND UND WAS AUSDRÜCKLICH NICHT (bis 2026-12-01) ───────────
 * Für Impressum und AGB NUR das Gerüst: Überschriften plus je ein
 * `[AUSFÜLLEN: …]`-Marker, der sagt, was dort hingehört (Datenschutz: s. den
 * Absatz „Vorläufige Fassung statt Gerüst" weiter unten). **Kein erfundener Rechtstext, keine geratene Anschrift,
 * keine erfundene Zusage.** Die Grundfassung liefert Davids Generator (Paket
 * R2), die drei Besonderheiten schreiben wir aus dem Faktenblatt (§1.2), und
 * geprüft wird alles beim Anwaltstermin (R3). Gefüllt wird im Dashboard unter
 * /dashboard/pages — genau dafür liegen die Texte im CMS und nicht im Repo.
 *
 * Zwei Abschnitte sind bewusst LEER und trotzdem benannt (§9 Frage 3):
 * „Vertreter in der Union (Art. 27 DSGVO)" und „Verbraucherstreitbeilegung
 * (§ 36 VSBG)". Die Antwort des Anwalts ist dann ein eingesetzter Satz und
 * kein Umbau der Seite.
 *
 * ── `status: 'published'` — DIE ABWEICHUNG VOM LAYER-SKRIPT, MIT GRUND ────
 * Das Layer-Skript legt `draft` an („ein leerer Rechtstext live ist schlimmer
 * als keiner"), und für eine Kunden-Community stimmt das. Hier nicht: das
 * AGB-Häkchen im Registrierformular VERLINKT die AGB-Seite, und der Fuß
 * verlinkt alle drei. Ein 404 hinter dem Häkchen wäre schlechter als ein
 * ehrlicher Entwurf — das ist Davids Entscheidung 7 („sofort, mit Entwurf und
 * sichtbarem Hinweis"). Die Ehrlichkeit trägt die App-Ansage
 * `pukalani.pages.draftNotice`: „Entwurf, in anwaltlicher Prüfung" als ERSTER
 * Block plus `noindex` (packages/pages/shared/pageDraftNotice.ts). In R3
 * fällt beides weg, die Zeilen bleiben.
 *
 * ── IDEMPOTENT ───────────────────────────────────────────────────────────
 * Je slug+locale: eine vorhandene Zeile bleibt UNBERÜHRT — auch und gerade,
 * wenn David sie schon gefüllt hat. Ein 409 aus einem Wettlauf gilt als
 * „schon da". Ein zweiter Lauf ändert deshalb nichts.
 *
 * ── DATENSCHUTZ: VORLÄUFIGE FASSUNG STATT GERÜST (2026-11-12) ────────────
 * Seit die Anmeldung offen ist, trägt `privacy` kein Gerüst mehr, sondern den
 * Übergangstext aus `legalPrivacyInterim.ts` (Davids Entscheidung vom
 * 2026-11-12: ehrlich sagen, was heute geschieht; der Anwalt ersetzt ihn).
 * Impressum und AGB bleiben Gerüst.
 *
 * Auf einer Instanz, auf der das Gerüst schon LIEGT, greift die Regel oben:
 * die Zeile bleibt unberührt. Der Weg dorthin ist ein eigener, ausdrücklicher
 * Schalter:
 *
 *   pnpm --filter branding seed:legal --replace-scaffold=privacy
 *
 * Er ersetzt den Text einer vorhandenen Zeile NUR, wenn sie noch einen
 * Gerüst-Marker trägt (`[AUSFÜLLEN:` / `[FILL IN:`). Eine Zeile, die jemand
 * im Dashboard bearbeitet hat, trägt keinen mehr — sie bleibt, wie sie ist,
 * und der Lauf sagt es. Titel, Status und Reihenfolge fasst der Schalter nie
 * an. Ein zweiter Lauf ändert nichts.
 *
 * ── DEN ÜBERGANGSTEXT NACHZIEHEN (2026-11-14) ────────────────────────────
 * Derselbe Schalter ersetzt auch eine Zeile, die WORTGLEICH eine frühere
 * Fassung aus dem Repo trägt (`PRIVACY_INTERIM_SUPERSEDED_SHA256`, Prüfsumme
 * über den ganzen Text). Das ist der Weg, auf dem eine geänderte Aussage im
 * Übergangstext auf eine Instanz kommt, auf der die Fassung davor schon
 * liegt. Die Regel dahinter bleibt dieselbe: ersetzt wird nur, was nachweislich
 * unverändert aus dem Repo stammt — ein im Dashboard geändertes Zeichen, und
 * die Zeile bleibt unberührt.
 *
 * ── DAVIDS ENTWÜRFE AUS DEN DATEIEN (2026-12-01) ─────────────────────────
 * Impressum, Datenschutz, AGB und die neue Widerrufsseite kommen seit
 * 2026-12-01 aus Davids Markdown-Dateien unter `apps/branding/legal/` — 1:1,
 * nur die erste Zeile (`# Titel`) fällt weg, weil die Seite ihren Titel aus
 * der Spalte `title` zeigt. Die Dateien sind „Entwurf zur anwaltlichen
 * Prüfung“; offene Angaben stehen dort in eckigen Klammern. Auf Production
 * kommen sie mit
 *
 *   pnpm --filter branding seed:legal --replace-scaffold=imprint,privacy,terms
 *
 * (die Widerrufsseite legt schon der Lauf ohne Schalter an). Ersetzt wird wie
 * bisher nur Gerüst oder nachweislich unveränderter Repo-Text — dazu zählt
 * jetzt auch die vorläufige Datenschutz-Fassung aus `legalPrivacyInterim.ts`.
 * Wer eine dieser Dateien später durch eine neue Fassung ersetzt, trägt die
 * Prüfsumme der alten in `LEGAL_FILE_SUPERSEDED_SHA256` ein, sonst bleibt die
 * Zeile auf der Instanz unberührt.
 */
import '../../../scripts/lib/assert-target.mjs'
import { Client, ID, Query, TablesDB } from 'node-appwrite'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PRIVACY_INTERIM_BODY, PRIVACY_INTERIM_SUPERSEDED_SHA256 } from './legalPrivacyInterim.ts'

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

interface Scaffold {
  slug: 'imprint' | 'privacy' | 'terms' | 'withdrawal'
  sortOrder: number
  title: Record<Locale, string>
  body: Record<Locale, string>
}

const TITLE_LINE = /^#\s+(.+)\n+/

/** Eine Datei aus `apps/branding/legal/`: Titel aus der ersten Zeile, Rest 1:1. */
function legalFile(name: string): { title: string, body: string } {
  const text = readFileSync(new URL(`../legal/${name}`, import.meta.url), 'utf8')
  const match = TITLE_LINE.exec(text)
  if (!match) throw new Error(`${name}: erste Zeile ist kein „# Titel“`)
  return { title: match[1]!.trim(), body: text.slice(match[0].length).trimEnd() }
}

function fromFiles(de: string, en: string): Pick<Scaffold, 'title' | 'body'> {
  const fileDe = legalFile(de)
  const fileEn = legalFile(en)
  return { title: { de: fileDe.title, en: fileEn.title }, body: { de: fileDe.body, en: fileEn.body } }
}

const imprint = fromFiles('impressum-de.md', 'legal-notice-en.md')
const privacy = fromFiles('datenschutz-de.md', 'privacy-en.md')
const terms = fromFiles('agb-de.md', 'terms-en.md')
const withdrawal = fromFiles('widerruf-de.md', 'withdrawal-en.md')

// Titel NEUER Zeilen. Vorhandene Zeilen behalten ihren Titel (s. unten: der
// Schalter fasst nur den Text an); die bisherigen drei Titel bleiben deshalb
// auch hier, die Widerrufsseite nimmt den Titel aus der Datei.
const SCAFFOLDS: Scaffold[] = [
  { slug: 'imprint', sortOrder: 100, title: { de: 'Impressum', en: 'Imprint' }, body: imprint.body },
  { slug: 'privacy', sortOrder: 110, title: { de: 'Datenschutz', en: 'Privacy' }, body: privacy.body },
  { slug: 'terms', sortOrder: 120, title: { de: 'AGB', en: 'Terms' }, body: terms.body },
  { slug: 'withdrawal', sortOrder: 130, title: withdrawal.title, body: withdrawal.body },
]

/**
 * Prüfsummen früherer Fassungen der Dateien unter `apps/branding/legal/`, je
 * Slug und Sprache (s. Kopf). Heute leer: die Dateien vom 2026-12-01 sind die
 * ersten.
 */
const LEGAL_FILE_SUPERSEDED_SHA256: Partial<Record<Scaffold['slug'], Record<Locale, string[]>>> = {}

const tablesDB = new TablesDB(new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey))

console.log(`Rechtsseiten für branding.supply — ${projectId} @ ${endpoint}`)

/**
 * `--replace-scaffold=privacy[,imprint,…]` — s. Kopf. Unbekannte Slugs sind ein
 * Abbruch und kein stilles Nichts: ein Tippfehler soll nicht wie „nichts zu
 * tun" aussehen.
 */
const replaceArg = process.argv.find(arg => arg.startsWith('--replace-scaffold='))
const replaceSlugs = new Set((replaceArg?.slice('--replace-scaffold='.length) ?? '').split(',').map(part => part.trim()).filter(Boolean))
for (const slug of replaceSlugs) {
  if (!SCAFFOLDS.some(scaffold => scaffold.slug === slug)) {
    console.error(`✗ --replace-scaffold: unbekannter Slug „${slug}" (bekannt: ${SCAFFOLDS.map(scaffold => scaffold.slug).join(', ')}).`)
    process.exit(1)
  }
}

/** Trägt ein Text noch einen Gerüst-Marker? Nur dann darf er ersetzt werden. */
const SCAFFOLD_MARKERS = ['[AUSFÜLLEN:', '[FILL IN:']
function isScaffold(body: unknown): boolean {
  return typeof body === 'string' && SCAFFOLD_MARKERS.some(marker => body.includes(marker))
}

/**
 * Trägt die Zeile WORTGLEICH eine frühere Fassung aus dem Repo? Für `privacy`
 * zählen die vorläufige Fassung aus `legalPrivacyInterim.ts` und ihre
 * Vorgänger, für jeden Slug die Prüfsummen in `LEGAL_FILE_SUPERSEDED_SHA256`.
 */
function isSupersededRepoText(slug: Scaffold['slug'], locale: Locale, body: unknown): boolean {
  if (typeof body !== 'string') return false
  const hash = createHash('sha256').update(body, 'utf8').digest('hex')
  if (LEGAL_FILE_SUPERSEDED_SHA256[slug]?.[locale].includes(hash)) return true
  if (slug !== 'privacy') return false
  return body === PRIVACY_INTERIM_BODY[locale] || PRIVACY_INTERIM_SUPERSEDED_SHA256[locale].includes(hash)
}

let created = 0
let skipped = 0
let replaced = 0

for (const locale of LOCALES) {
  for (const scaffold of SCAFFOLDS) {
    const existing = await tablesDB.listRows({
      databaseId,
      tableId: 'pages',
      queries: [
        Query.equal('slug', scaffold.slug),
        Query.equal('locale', locale),
        Query.limit(1),
      ],
    })
    const row = existing.rows[0]
    if (row) {
      if (!replaceSlugs.has(scaffold.slug)) {
        console.log(`↷ ${scaffold.slug} (${locale}) existiert — unberührt`)
        skipped++
        continue
      }
      if (row.body === scaffold.body[locale]) {
        console.log(`↷ ${scaffold.slug} (${locale}) trägt den Text schon — unberührt`)
        skipped++
        continue
      }
      const superseded = isSupersededRepoText(scaffold.slug, locale, row.body)
      if (!isScaffold(row.body) && !superseded) {
        console.log(`↷ ${scaffold.slug} (${locale}) ist weder Gerüst noch eine frühere Fassung aus dem Repo (im Dashboard bearbeitet) — unberührt`)
        skipped++
        continue
      }
      // NUR der Text. Titel, Status und Reihenfolge gehören dem Dashboard.
      await tablesDB.updateRow({
        databaseId,
        tableId: 'pages',
        rowId: row.$id,
        data: { body: scaffold.body[locale] },
      })
      console.log(superseded
        ? `✔ ${scaffold.slug} (${locale}) — frühere Fassung aus dem Repo durch die aktuelle ersetzt`
        : `✔ ${scaffold.slug} (${locale}) — Gerüst durch den Text aus dem Repo ersetzt`)
      replaced++
      continue
    }

    try {
      await tablesDB.createRow({
        databaseId,
        tableId: 'pages',
        rowId: ID.unique(),
        data: {
          slug: scaffold.slug,
          locale,
          title: scaffold.title[locale],
          body: scaffold.body[locale],
          // Siehe Kopf: bewusst veröffentlicht, weil Fuß und AGB-Häkchen
          // darauf zeigen — die Ehrlichkeit trägt `pukalani.pages.draftNotice`.
          status: 'published',
          sortOrder: scaffold.sortOrder,
        },
      })
      console.log(`✔ ${scaffold.slug} (${locale}) angelegt — veröffentlicht`)
      created++
    }
    catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && (error as { code: number }).code === 409) {
        console.log(`↷ ${scaffold.slug} (${locale}) — 409, Wettlauf: schon da`)
        skipped++
        continue
      }
      throw error
    }
  }
}

console.log(`\nFertig: ${created} angelegt, ${replaced} ersetzt, ${skipped} übersprungen.`)
console.log('Prüfen: /dashboard/pages — die Texte sind Davids Entwürfe zur anwaltlichen Prüfung (R3).')
