/**
 * Wächter für die Rechtsseiten-Vorlagen einer Community (Audit-Befund S7;
 * seit 2026-12-01 Davids Texte aus `legal/community/`): sie bleiben als
 * ENTWURF erkennbar, stimmen 1:1 mit Davids Dateien überein und gehen durch
 * den Markdown-Parser des Core, den die Seiten wirklich rendern.
 *
 * Geprüft werden Eigenschaften und die Gleichheit mit den Dateien, nicht der
 * Wortlaut — der gehört Davids Dateien.
 */
import { describe, expect, it } from 'vitest'
import { LEGAL_TEMPLATE_DRAFT_NOTES, LEGAL_TEMPLATE_SLUGS, legalTemplateLocale, legalTemplates } from '../shared/legalTemplates'
import { LEGAL_TEMPLATE_TEXTS } from '../shared/legalTemplateTexts'
import { createPageUpsertSchema } from '../schemas/page'
import { parseMarkdown } from '../../core/shared/markdown'
// @ts-expect-error — reines .mjs ohne Typen
import { renderModule } from '../scripts/build-legal-templates.mjs'
import { readFileSync } from 'node:fs'

const schema = createPageUpsertSchema()

describe('Rechtsseiten-Vorlagen (Befund S7)', () => {
  it('kennt Impressum, Datenschutz, Nutzungsbedingungen und Widerruf, hinten in der Navigation', () => {
    for (const locale of ['de', 'en']) {
      const templates = legalTemplates(locale)
      expect(templates.map(t => t.slug)).toEqual([...LEGAL_TEMPLATE_SLUGS])
      expect(LEGAL_TEMPLATE_SLUGS).toEqual(['imprint', 'privacy', 'terms', 'withdrawal'])
      expect(templates.every(t => t.sortOrder >= 90)).toBe(true)
    }
  })

  it('fällt für unbekannte Sprachen auf Englisch zurück (nie leer)', () => {
    expect(legalTemplateLocale('de-AT')).toBe('de')
    expect(legalTemplateLocale('fr')).toBe('en')
    expect(legalTemplateLocale(null)).toBe('en')
    expect(legalTemplates('fr')).toEqual(legalTemplates('en'))
  })

  it('stimmt mit Davids Dateien überein (erzeugtes Modul ist aktuell)', () => {
    const current = readFileSync(new URL('../shared/legalTemplateTexts.ts', import.meta.url), 'utf8')
    expect(current, 'node packages/pages/scripts/build-legal-templates.mjs ausführen').toBe(renderModule())
    for (const locale of ['de', 'en'] as const) {
      for (const template of legalTemplates(locale)) expect(template.body).toBe(LEGAL_TEMPLATE_TEXTS[locale][template.slug])
    }
  })

  it('trägt den Entwurfs-Hinweis am Anfang', () => {
    for (const locale of ['de', 'en'] as const) {
      for (const template of legalTemplates(locale)) expect(template.body.startsWith(LEGAL_TEMPLATE_DRAFT_NOTES[locale])).toBe(true)
    }
  })

  it('ist als Seite gültig (dasselbe Schema wie der Editor) und ein Entwurf', () => {
    for (const locale of ['de', 'en'] as const) {
      for (const template of legalTemplates(locale)) {
        const parsed = schema.safeParse({
          slug: template.slug,
          locale,
          title: template.title,
          body: template.body,
          status: 'draft',
          sortOrder: template.sortOrder,
        })
        expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
      }
    }
  })

  it('nutzt nur Markdown, das MarkdownContent auch rendert', () => {
    for (const locale of ['de', 'en'] as const) {
      for (const template of legalTemplates(locale)) {
        const blocks = parseMarkdown(template.body)
        expect(blocks.length).toBeGreaterThan(2)
        expect(blocks[0]!.type).toBe('quote')
        // Keine Konstrukte ohne Renderer (horizontale Linien, Tabellen) —
        // die würden als nackter Text im Rechtstext landen.
        expect(template.body).not.toMatch(/^\s*(---|\|)/m)
        // Überschriften nur h2/h3: tiefer kann der Parser nicht abbilden.
        expect(template.body).not.toMatch(/^#{4,}\s/m)
      }
    }
  })
})
