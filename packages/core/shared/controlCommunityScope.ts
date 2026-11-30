import { z } from 'zod'

/**
 * Kennung einer Community als Parameter auf dem Kontroll-Host (KH2) — PURE,
 * Server und Seite lesen sie gleich. Appwrite-Ids: Buchstaben, Ziffern,
 * Punkt, Binde- und Unterstrich, höchstens 36 Zeichen, nicht mit einem
 * Sonderzeichen vorn. Alles andere ist „keine Wahl" (`null`), nie ein
 * Teilstück einer Abfrage.
 */
export const controlCommunityIdSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,35}$/)

export function parseControlCommunityParam(raw: unknown): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw
  const parsed = controlCommunityIdSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}
