/**
 * Erzeugt `shared/legalTemplateTexts.ts` aus Davids Dateien unter
 * `legal/community/` (seit 2026-12-01).
 *
 *   node packages/pages/scripts/build-legal-templates.mjs
 *
 * WARUM ERZEUGT: die Vorlagen braucht der Server (Nitro-Bündel), das
 * Silo-Skript und das Pool-Nachrüst-Skript (beide reines Node). Eine Datei zur
 * Laufzeit zu lesen, ginge im Bündel nicht; die Texte als TS-Konstanten von
 * Hand abzuschreiben, ließe sie von Davids Dateien wegdriften. Deshalb sind
 * die `.md`-Dateien die Quelle, dieses Skript schreibt sie 1:1 (ohne die
 * Titelzeile) in ein Modul, und `tests/legal-templates.test.ts` ist rot,
 * sobald beide auseinanderlaufen.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const DIR = new URL('../legal/community/', import.meta.url)
const OUT = new URL('../shared/legalTemplateTexts.ts', import.meta.url)

/** slug → Dateiname je Sprache. Die Reihenfolge ist die der Fußzeile. */
export const LEGAL_TEMPLATE_FILES = {
  imprint: { de: 'impressum-de.md', en: 'legal-notice-en.md' },
  privacy: { de: 'datenschutz-de.md', en: 'privacy-en.md' },
  terms: { de: 'agb-de.md', en: 'terms-en.md' },
  withdrawal: { de: 'widerruf-de.md', en: 'withdrawal-en.md' },
}

const TITLE_LINE = /^#\s+.+\n+/

/** Der Text einer Datei ohne die Titelzeile — sonst unverändert. */
export function templateBody(name) {
  const text = readFileSync(new URL(name, DIR), 'utf8')
  if (!TITLE_LINE.test(text)) throw new Error(`${name}: erste Zeile ist kein „# Titel“`)
  const body = text.replace(TITLE_LINE, '').trimEnd()
  // Als Template-Literal geschrieben: diese drei Zeichenfolgen würden es brechen.
  if (/[`\\]|\$\{/.test(body)) throw new Error(`${name}: enthält \` \\ oder \${ — nicht als Template-Literal schreibbar`)
  return body
}

export function renderModule() {
  const lines = [
    '// ERZEUGT von packages/pages/scripts/build-legal-templates.mjs aus',
    '// packages/pages/legal/community/*.md — nicht von Hand ändern.',
    '',
    'export const LEGAL_TEMPLATE_TEXTS = {',
  ]
  for (const locale of ['de', 'en']) {
    lines.push(`  ${locale}: {`)
    for (const [slug, files] of Object.entries(LEGAL_TEMPLATE_FILES)) {
      lines.push(`    ${slug}: \`${templateBody(files[locale])}\`,`)
    }
    lines.push('  },')
  }
  lines.push('} as const', '')
  return lines.join('\n')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync(OUT, renderModule())
  console.log(`✔ ${OUT.pathname}`)
}
