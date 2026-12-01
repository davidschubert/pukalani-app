/**
 * Davids Rechtstexte unter `apps/portfolio/legal/` (seit 2026-12-01) werden
 * vom Einspiel-Skript `scripts/seed-studio-legal.ts` in die Tabelle `pages` geschrieben — 1:1, ohne Umformung. Dieser Test prüft nur, dass jede Datei so
 * gebaut ist, wie der Weg sie braucht: Titel in der ersten Zeile, beide
 * Sprachen, und nichts, was der Markdown-Parser des Core
 * (`packages/core/shared/markdown.ts`) nicht kann — keine Tabellen, kein HTML.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MAX_PAGE_BODY } from '../../../packages/pages/schemas/page'

const DIR = new URL('../legal/', import.meta.url)
const PAIRS = [
  ['impressum-de.md', 'legal-notice-en.md'],
  ['datenschutz-de.md', 'privacy-en.md'],
  ['agb-de.md', 'terms-en.md'],
  ['widerruf-de.md', 'withdrawal-en.md'],
] as const
const FILES = PAIRS.flat()

function read(name: string): string {
  return readFileSync(new URL(name, DIR), 'utf8')
}

describe('portfolio: Rechtstexte als Dateien', () => {
  it('liegen vollständig vor, je Text Deutsch und Englisch', () => {
    expect(readdirSync(DIR).filter(name => name.endsWith('.md')).sort()).toEqual([...FILES].sort())
  })

  it('beginnen mit dem Titel und tragen keinen zweiten', () => {
    for (const name of FILES) {
      const text = read(name)
      expect(text, name).toMatch(/^# \S/)
      expect(text.split('\n').filter(line => line.startsWith('# ')), name).toHaveLength(1)
    }
  })

  it('bleiben im Umfang des Parsers: keine Tabelle, kein HTML', () => {
    for (const name of FILES) {
      const text = read(name)
      expect(text, name).not.toMatch(/^\|/m)
      expect(text.replace(/^> /gm, ''), name).not.toMatch(/[<>]/)
    }
  })

  it('passt in die Spalte pages.body', () => {
    for (const name of FILES) expect(read(name).length).toBeLessThan(MAX_PAGE_BODY)
  })
})
