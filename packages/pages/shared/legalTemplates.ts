/**
 * Vorlagen für die Rechtsseiten einer Community (Audit-Befund S7, Teil 1;
 * seit 2026-12-01 Davids Texte).
 *
 * WARUM es Vorlagen sind und keine fertigen Texte: der KUNDE ist Betreiber
 * seiner Community — Impressum, Datenschutz, Nutzungsbedingungen und
 * Widerrufsbelehrung sind SEINE Angaben. Die Texte stammen 1:1 aus Davids
 * Dateien unter `packages/pages/legal/community/` („Entwurf zur anwaltlichen
 * Prüfung“); was der Betreiber einsetzen oder entscheiden muss, steht dort in
 * eckigen Klammern. `shared/legalTemplateTexts.ts` ist daraus ERZEUGT
 * (`scripts/build-legal-templates.mjs`), der Test hält beide gleich.
 *
 *  - jede Vorlage startet mit dem Entwurfs-Hinweis aus Davids Datei,
 *  - die Rows entstehen als ENTWURF (`status: 'draft'`), nie veröffentlicht:
 *    ein unfertiger Rechtstext live ist schlimmer als keiner,
 *  - die Titel sind kurz (sie stehen in der Fußzeile); die Titelzeile der
 *    Datei fällt deshalb weg.
 *
 * Daten-Modul ohne Laufzeit-Coupling (der einzige Import ist ein TYP, dazu die
 * erzeugten Texte): der Seed-Helfer im Server, das Silo-Skript und das
 * Nachrüst-Skript im Control Plane teilen sich EINE Quelle.
 *
 * Markdown-Subset: nur was core/shared/markdown.ts parst — der Test prüft es.
 */
import type { LegalPageSlug } from './types/page'
import { LEGAL_TEMPLATE_TEXTS } from './legalTemplateTexts.ts'

/**
 * Was WIR SEEDEN — eine echte Teilmenge der Rechts-Slugs (`LEGAL_PAGE_SLUGS`
 * in types/page.ts beantwortet die andere Frage: „gehört in den Fuß"). Die
 * zwei Listen bleiben getrennt, weil eine Community ihre AGB „agb" nennen
 * darf, ohne dass wir dafür eine Vorlage hätten.
 *
 * Das `satisfies` ist der Draht dazwischen: fiele ein Slug drüben aus der
 * Rechts-Liste, bräche diese Zeile — statt dass wir still eine Vorlage
 * anlegen, die anschliessend in der Hauptnavigation landet.
 */
export const LEGAL_TEMPLATE_SLUGS = ['imprint', 'privacy', 'terms', 'withdrawal'] as const satisfies readonly LegalPageSlug[]
export type LegalTemplateSlug = (typeof LEGAL_TEMPLATE_SLUGS)[number]

/** Sprachen, für die es eine Vorlage gibt. Alles andere bekommt die englische. */
export const LEGAL_TEMPLATE_LOCALES = ['de', 'en'] as const

/** Der Entwurfs-Hinweis am Anfang jeder Vorlage — auch Tests und Skripte prüfen darauf. */
export const LEGAL_TEMPLATE_DRAFT_NOTES = {
  de: '> **Entwurf zur anwaltlichen Prüfung',
  en: '> **Draft for legal review',
} as const

export interface LegalTemplate {
  slug: LegalTemplateSlug
  /** Position in der Seiten-Navigation — Rechtsseiten stehen hinten. */
  sortOrder: number
  title: string
  /** Markdown-Body, 1:1 aus Davids Datei (ohne Titelzeile). */
  body: string
}

const TITLES: Record<'de' | 'en', Record<LegalTemplateSlug, string>> = {
  de: { imprint: 'Impressum', privacy: 'Datenschutz', terms: 'Nutzungsbedingungen', withdrawal: 'Widerruf' },
  en: { imprint: 'Imprint', privacy: 'Privacy', terms: 'Terms', withdrawal: 'Withdrawal' },
}

function templatesFor(locale: 'de' | 'en'): LegalTemplate[] {
  return LEGAL_TEMPLATE_SLUGS.map((slug, index) => ({
    slug,
    sortOrder: 90 + index,
    title: TITLES[locale][slug],
    body: LEGAL_TEMPLATE_TEXTS[locale][slug],
  }))
}

const TEMPLATES: Record<'de' | 'en', LegalTemplate[]> = {
  de: templatesFor('de'),
  en: templatesFor('en'),
}

/** 'de', 'de-AT' … → de; alles andere → en (bewusster Fallback, nie leer). */
export function legalTemplateLocale(locale: string | null | undefined): 'de' | 'en' {
  return String(locale ?? '').toLowerCase().startsWith('de') ? 'de' : 'en'
}

/** Die Vorlagen in der passenden Sprache, in Navigations-Reihenfolge. */
export function legalTemplates(locale: string | null | undefined): LegalTemplate[] {
  return TEMPLATES[legalTemplateLocale(locale)]
}
