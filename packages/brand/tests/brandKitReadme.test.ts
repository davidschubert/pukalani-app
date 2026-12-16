import { describe, expect, it } from 'vitest'
import { escapeBrandKitReadmeInline, renderBrandKitReadme } from '../shared/brandKitReadme'

/**
 * K8 (Audit §2.12 Nr. 6): der Markenname ist Nutzereingabe und steht in der
 * Überschrift von `README.md`. Er darf dort keinen Link, kein Bild und kein
 * HTML erzeugen — und der Normalfall bleibt lesbar.
 */
function readme(title: string): string {
  return renderBrandKitReadme({ title, stand: '2026-09-09', files: [], marks: 0 }, 'de')
}

describe('README.md — der Markenname in der Überschrift', () => {
  it('entschärft einen Link im Namen', () => {
    const out = readme('[Klick](https://evil.example)')
    expect(out).toContain('\\[Klick\\]\\(https://evil.example\\)')
    expect(out).not.toMatch(/(^|[^\\])\[Klick\]\(/m)
  })

  it('entschärft ein Bild und HTML im Namen', () => {
    const out = readme('![x](a.png) <b>fett</b>')
    expect(out).toContain('\\!\\[x\\]\\(a.png\\) \\<b\\>fett\\</b\\>')
  })

  it('lässt einen gewöhnlichen Namen unverändert', () => {
    expect(readme('Kailua Coffee Co.').split('\n')[0]).toBe('# Brand Kit — Kailua Coffee Co.')
  })

  it('bleibt eine Zeile und fällt ohne Namen auf „Brand" zurück', () => {
    expect(readme('Zwei\nZeilen').split('\n')[0]).toBe('# Brand Kit — Zwei Zeilen')
    expect(readme('  ').split('\n')[0]).toBe('# Brand Kit — Brand')
  })

  it('escapet genau Markdown-Zeichen, sonst nichts', () => {
    expect(escapeBrandKitReadmeInline('A & B – 100 %')).toBe('A & B – 100 %')
    expect(escapeBrandKitReadmeInline('a*b_c')).toBe('a\\*b\\_c')
  })
})
